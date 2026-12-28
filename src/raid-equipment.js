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
 const DIFFICULTIES=Object.freeze([1,1,1,1,1,1,1].map((drops,i)=>Object.freeze({tier:i+1,stage:(i+1)*20,drops,topRate:i===0?100:i===6?50:40,mainMultiplier:1+i*.10,hpMultiplier:(i===6?1.25:1)*[1.15,1.25,1.4,1.55,1.7,1.85,2][i],atkMultiplier:(i===6?1.15:1)*[1.15,1.25,1.4,1.55,1.7,1.85,2][i]})));
 const emptySummary=()=>({startId:1,rounds:0,wins:0,losses:0,weapon:0,armor:0,kept:0,sold:0,gold:0,skipped:0});
 const fresh=()=>({v:3,next:1,items:[],equipped:{},presets:[],auto:false,filter:{enabled:false,main:[],sub:[],minSub:1,minTier:1},summary:emptySummary()});
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),int=(x,max=1e9)=>clamp(Math.floor(Number(x)||0),0,max);
 const gearTier=x=>clamp(int(x?.tier,7),1,7);
 const difficulty=tier=>DIFFICULTIES[clamp(int(tier,7),1,7)-1];
 const dropTable=tier=>{const d=difficulty(tier);return d.tier===1?[{tier:1,rate:100}]:[{tier:d.tier-1,rate:100-d.topRate},{tier:d.tier,rate:d.topRate}];};
 const rollTier=(d,rng)=>d.tier===1||rng()*100<d.topRate?d.tier:d.tier-1;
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
   seen.add(x.id);e.items.push({id:x.id,set:x.set,slot:x.slot,tier:gearTier(x),main:x.main,subs,plus:int(x.plus,15),locked:x.locked===true,favorite:x.favorite===true});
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
  const presetNames=new Set();
  for(const p of Array.isArray(raw.presets)?raw.presets:[]){
   if(e.presets.length>=20)break;
   if(!p||typeof p.name!=='string')continue;
   const name=p.name.trim().slice(0,40);if(!name||presetNames.has(name))continue;
   const loadout={},used=new Set();
   for(const hero of Object.keys(owned)){
    if(!Object.hasOwn(p.loadout||{},hero))continue;
    const slots=p.loadout[hero],out={};
    for(const slot of Object.keys(MAIN)){
     const x=map.get(slots?.[slot]);if(x?.slot!==slot||used.has(x.id))continue;
     out[slot]=x.id;used.add(x.id);
    }
    loadout[hero]=out;
   }
   presetNames.add(name);e.presets.push({name,loadout});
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
  return {id:'e'+e.next++,set,slot,tier:difficulty(tier).tier,main:choose(MAIN[slot],rng),subs,plus:0,locked:false,favorite:false};
 }
 function owner(e,id){for(const [hero,slots] of Object.entries(e.equipped))if(slots.weapon===id||slots.armor===id)return hero;return null;}
 function equip(e,owned,hero,id){
  const x=item(e,id);if(!Object.hasOwn(owned,hero)||!x)return false;
  const prev=owner(e,id);if(prev)delete e.equipped[prev][x.slot];
  (e.equipped[hero]??={})[x.slot]=id;return true;
 }
 function unequip(e,hero,slot){if(!Object.hasOwn(MAIN,slot)||!e.equipped[hero]?.[slot])return false;delete e.equipped[hero][slot];return true;}
 const saleValue=x=>10000+x.plus*2500;
 function ownerMap(e){const result=new Map();for(const [hero,slots] of Object.entries(e.equipped))for(const id of Object.values(slots))if(id)result.set(id,hero);return result;}
 function presetItems(e){const ids=new Set();for(const p of e.presets||[])for(const slots of Object.values(p.loadout))for(const id of Object.values(slots))if(id)ids.add(id);return ids;}
 function canSell(e,x,owners=ownerMap(e),reserved=presetItems(e)){return !!x&&!x.locked&&!x.favorite&&!owners.has(x.id)&&!reserved.has(x.id);}
 function saleQuote(e,ids){const wanted=new Set(ids),owners=ownerMap(e),reserved=presetItems(e),items=e.items.filter(x=>wanted.has(x.id)&&canSell(e,x,owners,reserved));return {items, gold:items.reduce((n,x)=>n+saleValue(x),0),skipped:wanted.size-items.length};}
 function sellMany(state,ids){const e=state.equipment,q=saleQuote(e,ids),removed=new Set(q.items.map(x=>x.id));if(removed.size){const map=index(e);e.items=e.items.filter(x=>!removed.has(x.id));for(const id of removed)map.delete(id);state.gold+=q.gold;}return {count:removed.size,gold:q.gold,skipped:q.skipped};}
 function sell(state,id){return sellMany(state,[id]).count===1;}
 function filterItems(e,f={}){
  const owners=ownerMap(e),reserved=presetItems(e);
  const result=e.items.filter(x=>(!f.slot||f.slot==='all'||x.slot===f.slot)&&(!f.set||f.set==='all'||x.set===f.set)&&(!f.tier||f.tier==='all'||gearTier(x)===Number(f.tier))&&(!f.main||f.main==='all'||x.main===f.main)&&(!f.sub?.length||x.subs.filter(([k,n])=>f.sub.includes(k)&&n-1>=(Number(f.subUp)||0)).length>=(Number(f.minSub)||1))&&(!f.plus||f.plus==='all'||x.plus>=Number(f.plus))&&(!f.last||Number(x.id.slice(1))>=e.summary.startId)&&(!f.status||f.status==='all'||(f.status==='free'&&!owners.has(x.id))||(f.status==='equipped'&&owners.has(x.id))||(f.status==='favorite'&&x.favorite)||(f.status==='locked'&&x.locked)||(f.status==='preset'&&reserved.has(x.id))||(f.status==='sellable'&&canSell(e,x,owners,reserved))));
  if(f.sort==='tier')result.sort((a,b)=>gearTier(b)-gearTier(a)||b.plus-a.plus);
  else if(f.sort==='plus')result.sort((a,b)=>b.plus-a.plus||gearTier(b)-gearTier(a));
  else if(f.sort==='new')result.sort((a,b)=>Number(b.id.slice(1))-Number(a.id.slice(1)));
  return result;
 }
 function savePreset(e,owned,name){name=String(name||'').trim().slice(0,40);if(!name)return false;const presets=e.presets??=[],existing=presets.findIndex(p=>p.name===name);if(existing<0&&presets.length>=20)return false;
  const loadout={};for(const hero of Object.keys(owned))loadout[hero]={...(e.equipped[hero]||{})};
  const p={name,loadout};if(existing<0)presets.push(p);else presets[existing]=p;return true;
 }
 function applyPreset(e,owned,name){
  const p=e.presets?.find(x=>x.name===name);if(!p)return false;
  const assigned=new Set(),next={};
  for(const [hero,slots] of Object.entries(p.loadout)){if(!Object.hasOwn(owned,hero))continue;next[hero]={};for(const slot of Object.keys(MAIN)){const id=slots[slot];if(!id)continue;const x=item(e,id);if(!x||x.slot!==slot||assigned.has(id))return false;next[hero][slot]=id;assigned.add(id);}}
  for(const [hero,slots] of Object.entries(e.equipped)){if(!Object.hasOwn(owned,hero)||Object.hasOwn(next,hero))continue;next[hero]={};for(const slot of Object.keys(MAIN)){const id=slots[slot];if(id&&!assigned.has(id))next[hero][slot]=id;}}
  e.equipped=next;return true;
 }
 function deletePreset(e,name){const i=e.presets?.findIndex(p=>p.name===name)??-1;if(i<0)return false;e.presets.splice(i,1);return true;}
 function upgradeCost(x){return 25000*(x.plus+1)}
 function enhance(state,id,rng=Math.random){
  const x=item(state.equipment,id);if(!x||x.plus>=15||state.gold<upgradeCost(x))return false;
  state.gold-=upgradeCost(x);x.plus++;
  if(x.plus%3===0){const available=x.subs.filter(s=>s[1]<5);if(available.length)choose(available,rng)[1]++;}
  return true;
 }
 function shouldSell(x,f){
  if(!f.enabled||x.locked||x.favorite)return false;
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
  for(let i=0;i<d.drops&&canEnter(e);i++)items.push(grant(e,state,roll(e,set,rng,rollTier(d,rng))));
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
 root.AUTOCHEST_EQUIPMENT=Object.freeze({CAP,SETS,STATS,MAIN,KEYS,DIFFICULTIES,difficulty,dropTable,gearTier,mainValue,raidStats,fresh,normalize,item,owner,ownerMap,presetItems,canSell,filterItems,saleQuote,sellMany,savePreset,applyPreset,deletePreset,equip,unequip,sell,saleValue,upgradeCost,enhance,roll,shouldSell,canEnter,start,reward,rewardBatch,loss,value,bonuses,applyDefense,applyStats,mitigate,EMPTY});
})(typeof window!=='undefined'?window:globalThis);
