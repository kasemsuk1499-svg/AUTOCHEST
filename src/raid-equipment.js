/* Raid equipment: compact, versioned save data and deterministic rule helpers. */
(function(root){'use strict';
 const CAP=5000, SETS=Object.freeze({milim:{name:'ทำลายล้าง',damage:.20},saitama:{name:'ทะลวง',penetration:.30},imu:{name:'ผู้ปกครอง',blockBonus:.20}});
 // Values are percentage points, except range (cells).
 const STATS=Object.freeze({
  atk:['โจมตี',16,4],hp:['HP',20,4],pdef:['ป้องกันกายภาพ',20,4],mdef:['ป้องกันเวท',20,4],
  crit:['อัตราคริติคอล',20,4],critDamage:['ดาเมจคริ',35,4],range:['ระยะโจมตี',.75,.10],
  reduction:['ลดความเสียหาย',15,2],block:['อัตราบล็อก',25,4],move:['ความเร็วเคลื่อนที่',20,4],speed:['ความเร็วโจมตี',0,4]
 });
 const SHARED=['atk','hp','pdef','mdef'],MAIN={weapon:[...SHARED,'crit','critDamage','range'],armor:[...SHARED,'reduction','block','move']},KEYS=Object.keys(STATS);
 const DIFFICULTIES=Object.freeze([1,2,2,3,3,4,5].map((drops,i)=>Object.freeze({tier:i+1,stage:(i+1)*20,drops,mainMultiplier:1+i*.10,hpMultiplier:i===6?1.25:1,atkMultiplier:i===6?1.15:1})));
 const emptySummary=()=>({startId:1,rounds:0,wins:0,losses:0,weapon:0,armor:0,kept:0,sold:0,gold:0,skipped:0});
 const fresh=()=>({v:2,next:1,items:[],equipped:{},auto:false,filter:{enabled:false,main:[],sub:[],minSub:1,minTier:1},summary:emptySummary()});
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),int=(x,max=1e9)=>clamp(Math.floor(Number(x)||0),0,max);
 const gearTier=x=>clamp(int(x?.tier,7),1,7);
 const difficulty=tier=>DIFFICULTIES[clamp(int(tier,7),1,7)-1];
 const MAIN_VALUES=DIFFICULTIES.map(d=>Object.fromEntries(KEYS.map(k=>[k,Math.round(STATS[k][1]*d.mainMultiplier*100)/100])));
 const mainValue=x=>(MAIN_VALUES[x.tier-1]||MAIN_VALUES[0])[x.main];
 function raidStats(base,tier){const d=difficulty(tier);return {...base,hp:Math.round(base.hp*3*d.hpMultiplier),atk:Math.round(base.atk*.85*d.atkMultiplier),stars:1,delay:1.65};}
 const validList=(a,keys)=>Array.isArray(a)?[...new Set(a.filter(k=>keys.includes(k)))]:[];
 function normalize(raw,owned={}){
  const e=fresh();if(!raw||typeof raw!=='object')return e;
  e.auto=raw.auto===true;
  const filter=raw.filter||{};e.filter={enabled:filter.enabled===true,main:validList(filter.main,KEYS),sub:validList(filter.sub,KEYS),minSub:clamp(int(filter.minSub,4),1,4),minTier:clamp(int(filter.minTier,7),1,7)};
  const seen=new Set();
  for(const x of Array.isArray(raw.items)?raw.items:[]){
   if(e.items.length>=CAP)break;
   if(!x||typeof x.id!=='string'||!/^e[1-9][0-9]{0,12}$/.test(x.id)||seen.has(x.id)||!Object.hasOwn(MAIN,x.slot)||!Object.hasOwn(SETS,x.set)||!MAIN[x.slot].includes(x.main))continue;
   const subs=[],used=new Set();let budget=Math.floor(int(x.plus,15)/3);
   for(const s of Array.isArray(x.subs)?x.subs:[]){
    if(!Array.isArray(s)||!KEYS.includes(s[0])||used.has(s[0])||subs.length===4)continue;
    const add=Math.min(budget,clamp(int(s[1],5),1,5)-1);budget-=add;subs.push([s[0],1+add]);used.add(s[0]);
   }
   if(subs.length!==4)continue;
   seen.add(x.id);e.items.push({id:x.id,set:x.set,slot:x.slot,tier:gearTier(x),main:x.main,subs,plus:int(x.plus,15),locked:x.locked===true});
   e.next=Math.max(e.next,Number(x.id.slice(1))+1);
  }
  const map=new Map(e.items.map(x=>[x.id,x])),assigned=new Set();
  for(const hero of Object.keys(owned)){
   const slots=raw.equipped?.[hero];if(!slots)continue;
   for(const slot of Object.keys(MAIN)){
    const x=map.get(slots[slot]);if(x?.slot!==slot||assigned.has(x.id))continue;
    (e.equipped[hero]??={})[slot]=x.id;assigned.add(x.id);
   }
  }
  e.next=Math.max(e.next,int(raw.next,9999999999999));
  for(const k of Object.keys(e.summary))e.summary[k]=int(raw.summary?.[k],1e12);
  return e;
 }
 const caches=new WeakMap();
 function index(e){let c=caches.get(e);if(!c){c=new Map(e.items.map(x=>[x.id,x]));caches.set(e,c);}return c;}
 function item(e,id){return index(e).get(id)}
 const choose=(a,rng)=>a[Math.min(a.length-1,Math.max(0,Math.floor(rng()*a.length)))];
 function roll(e,set='milim',rng=Math.random,tier=1){
  if(!Object.hasOwn(SETS,set))return null;
  const slot=rng()<.5?'weapon':'armor',pool=KEYS.slice(),subs=[];
  for(let i=0;i<4;i++){const k=choose(pool,rng);pool.splice(pool.indexOf(k),1);subs.push([k,1]);}
  return {id:'e'+e.next++,set,slot,tier:difficulty(tier).tier,main:choose(MAIN[slot],rng),subs,plus:0,locked:false};
 }
 function owner(e,id){for(const [hero,slots] of Object.entries(e.equipped))if(slots.weapon===id||slots.armor===id)return hero;return null;}
 function equip(e,owned,hero,id){
  const x=item(e,id);if(!Object.hasOwn(owned,hero)||!x)return false;
  const prev=owner(e,id);if(prev)delete e.equipped[prev][x.slot];
  (e.equipped[hero]??={})[x.slot]=id;return true;
 }
 function unequip(e,hero,slot){if(!Object.hasOwn(MAIN,slot)||!e.equipped[hero]?.[slot])return false;delete e.equipped[hero][slot];return true;}
 const saleValue=x=>10000+x.plus*2500;
 function sell(state,id){const e=state.equipment,x=item(e,id);if(!x||x.locked||owner(e,id))return false;e.items.splice(e.items.indexOf(x),1);index(e).delete(id);state.gold+=saleValue(x);return true;}
 function upgradeCost(x){return 25000*(x.plus+1)}
 function enhance(state,id,rng=Math.random){
  const x=item(state.equipment,id);if(!x||x.plus>=15||state.gold<upgradeCost(x))return false;
  state.gold-=upgradeCost(x);x.plus++;
  if(x.plus%3===0){const available=x.subs.filter(s=>s[1]<5);if(available.length)choose(available,rng)[1]++;}
  return true;
 }
 function shouldSell(x,f){
  if(!f.enabled)return false;
  const mainOk=!f.main.length||f.main.includes(x.main);
  const subOk=!f.sub.length||x.subs.filter(s=>f.sub.includes(s[0])).length>=f.minSub;
  return !(mainOk&&subOk&&gearTier(x)>=difficulty(f.minTier).tier);
 }
 const canEnter=e=>e.items.length<CAP;
 function start(e){e.summary={...emptySummary(),startId:e.next}}
 function grant(e,state,x){
  const s=e.summary;s[x.slot]++;
  if(shouldSell(x,e.filter)){const gold=saleValue(x);state.gold+=gold;s.sold++;s.gold+=gold;return {item:x,sold:true,gold};}
  e.items.push(x);index(e).set(x.id,x);s.kept++;return {item:x,sold:false,gold:0};
 }
 function rewardBatch(state,set='milim',tier=1,rng=Math.random){
  const e=state.equipment;if(!canEnter(e)||!Object.hasOwn(SETS,set))return null;
  const d=difficulty(tier),s=e.summary,items=[];s.rounds++;s.wins++;
  for(let i=0;i<d.drops&&canEnter(e);i++)items.push(grant(e,state,roll(e,set,rng,d.tier)));
  const skipped=d.drops-items.length;s.skipped=(s.skipped||0)+skipped;
  return {items,tier:d.tier,skipped,kept:items.filter(x=>!x.sold).length,sold:items.filter(x=>x.sold).length};
 }
 function reward(state,set='milim',rng=Math.random){return rewardBatch(state,set,1,rng)?.items[0]||null;}
 function loss(e){e.summary.rounds++;e.summary.losses++;}
 const value=(x,main,k)=>main?STATS[k][1]:Math.round(STATS[k][2]*x*100)/100;
 const EMPTY=Object.freeze({atk:0,hp:0,pdef:0,mdef:0,crit:0,critDamage:0,range:0,reduction:0,block:0,move:0,speed:0,damage:0,penetration:0,blockBonus:0});
 function bonuses(e,hero){
  const slots=e?.equipped?.[hero];if(!slots)return EMPTY;
  const a=item(e,slots.weapon),b=item(e,slots.armor),out={...EMPTY};
  for(const x of [a,b])if(x){out[x.main]+=mainValue(x);for(const [k,n] of x.subs)out[k]+=value(n,false,k);}
  for(const k of KEYS)if(k!=='range')out[k]/=100;
  if(a&&b&&a.set===b.set)Object.assign(out,SETS[a.set]);
  return out;
 }
 function applyDefense(h,g){return {...h,physicalDefense:h.physicalDefense*(1+g.pdef),magicDefense:h.magicDefense*(1+g.mdef),
  physicalPenetration:1-(1-h.physicalPenetration)*(1-g.penetration),magicPenetration:1-(1-h.magicPenetration)*(1-g.penetration)};}
 function applyStats(s,g){return {...applyDefense(s,g),hp:Math.round(s.hp*(1+g.hp)),atk:Math.round(s.atk*(1+g.atk)),crit:Math.min(1,s.crit+g.crit),critDamage:s.critDamage+g.critDamage,cool:Math.max(.28,s.cool/(1+g.speed)),range:s.range+g.range,gearMove:g.move};}
 function mitigate(raw,g,rng=Math.random){if(!g||raw<=0)return {raw,blocked:false};const blocked=g.block>0&&rng()<Math.min(1,g.block);return {raw:raw*(1-clamp(g.reduction,0,.90))*(blocked?1-clamp(.5+g.blockBonus,0,.95):1),blocked};}
 root.AUTOCHEST_EQUIPMENT=Object.freeze({CAP,SETS,STATS,MAIN,KEYS,DIFFICULTIES,difficulty,gearTier,mainValue,raidStats,fresh,normalize,item,owner,equip,unequip,sell,saleValue,upgradeCost,enhance,roll,shouldSell,canEnter,start,reward,rewardBatch,loss,value,bonuses,applyDefense,applyStats,mitigate,EMPTY});
})(typeof window!=='undefined'?window:globalThis);
