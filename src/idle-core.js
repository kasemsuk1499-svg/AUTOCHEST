/* AUTOCHEST Idle Adventure rules — standalone, deterministic state helpers. */
(function(){'use strict';
 const KEY='AUTOCHEST_SAO_IDLE_V1';
 const MAX_LEVEL=100,MAX_STARS=5,MAX_LIMIT_STARS=5,LIMIT_LEVEL_STEP=20,OFFLINE_CAP_MS=8*60*60*1000;
 const limitStars=p=>number(p?.stars,1)>=MAX_STARS?Math.floor(clamp(number(p?.limitStars,0),0,MAX_LIMIT_STARS)):0;
 // Cumulative HP and attack bonus at the same level, before team synergies.
 const limitBonuses=[0,20,40,65,95,130];
 const limitBonusPct=p=>limitBonuses[limitStars(p)];
 const levelCap=p=>MAX_LEVEL+limitStars(p)*LIMIT_LEVEL_STEP;
 const FLOOR_RESET_EVENT=1,START_TICKETS=100,DUNGEON_REWARD_MULT=10,DUNGEON_ENTRY_COST=1000;
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const number=(n,fallback=0)=>Number.isFinite(Number(n))?Number(n):fallback;
 const BLESSING_COST=Object.freeze({gold:50000,exp:35000});
 const BLESSING_ODDS=Object.freeze({rare:60,epic:30,legendary:9,mythic:1});
 const BLESSINGS=Object.freeze(Object.fromEntries([["rare","power","พละกำลัง","PATK +15%",{"patk":0.15}],["rare","magic","พลังเวท","MATK +15%",{"matk":0.15}],["rare","life","ชีวิต","HP สูงสุด +20%",{"hp":0.2}],["rare","swift","ว่องไว","ความเร็วโจมตี +10%",{"speed":0.1}],["rare","precision","แม่นยำ","CRIT +10 จุดเปอร์เซ็นต์",{"crit":0.1}],["rare","fatal","พิฆาต","CRIT DMG +25 จุดเปอร์เซ็นต์",{"critDamage":0.25}],["rare","iron","ผิวเหล็ก","ลดดาเมจที่ได้รับ 10%",{"reduction":0.1}],["rare","wind","สายลม","หลบหลีก +5 จุดเปอร์เซ็นต์",{"dodge":0.05}],["rare","regen","ฟื้นฟู","ฟื้น HP 1% ทุกวินาที",{"regen":0.01}],["rare","drain","ดูดกลืน","ดูดเลือด 5%",{"lifesteal":0.05}],["epic","lightning","อัสนี","ความเร็วโจมตี +20%",{"speed":0.2}],["epic","hunter","นักล่า","ดาเมจต่อบอส +30%",{"boss":0.3}],["epic","massacre","สังหารหมู่","ดาเมจต่อศัตรูที่ไม่ใช่บอส +35%",{"mob":0.35}],["epic","curse","คำสาป","ดาเมจ DOT +30%",{"dot":0.3}],["epic","priest","นักบวช","ประสิทธิภาพฮีล +30%",{"heal":0.3}],["epic","holyshield","เกราะศักดิ์สิทธิ์","โล่ที่สร้าง +30%",{"shield":0.3}],["epic","assassin","นักฆ่า","ดาเมจ +40% ต่อเป้าหมาย HP ต่ำกว่า 30%",{"lowTarget":0.4}],["epic","berserk","คลุ้มคลั่ง","ATK +30% เมื่อ HP ตนเองต่ำกว่า 50%",{"lowSelf":0.3}],["epic","focus","สมาธิ","CRIT +20 จุดเปอร์เซ็นต์",{"crit":0.2}],["epic","sun","สุริยัน","ดาเมจสกิล +25%",{"skill":0.25}],["legendary","gale","วิญญาณวายุ","หลบหลีก +15 จุดเปอร์เซ็นต์",{"dodge":0.15}],["legendary","eternal","ชีวิตนิรันดร์","คืนชีพ HP 50% หนึ่งครั้งต่อการต่อสู้",{"revive":0.5}],["legendary","vampire","แวมไพร์","ดูดเลือด 20%",{"lifesteal":0.2}],["legendary","breakshield","ทลายเกราะ","ดาเมจโจมตีตรง 30% ทะลุโล่",{"pierce":0.3}],["legendary","fortress","ปราการ","ลดดาเมจที่ได้รับ 25%",{"reduction":0.25}],["legendary","greatcurse","มหาคำสาป","ดาเมจ DOT +60%",{"dot":0.6}],["legendary","war","เทพสงคราม","ดาเมจต่อบอส +70%",{"boss":0.7}],["legendary","slayer","เทพพิฆาต","CRIT DMG +80 จุดเปอร์เซ็นต์",{"critDamage":0.8}],["legendary","mirror","กระจกสะท้อน","สะท้อน 20% ของ HP ที่เสียจากการโจมตีตรง ไม่สะท้อนซ้ำ",{"reflect":0.2}],["legendary","haste","เร่งเวลา","ลดจำนวนโจมตีสะสมก่อนใช้สกิล 1 ครั้ง",{"charge":1}],["mythic","time","กาลเวลา","ลดจำนวนโจมตีสะสมก่อนใช้สกิล 2 ครั้ง",{"charge":2}],["mythic","eternalcurse","คำสาปนิรันดร์","DOT สามารถติดคริติคอลได้",{"dotCrit":true}],["mythic","immortal","อมตะ","รอดจากดาเมจถึงตายด้วย HP 1 และอมตะ 5 วินาที ครั้งเดียวต่อการต่อสู้",{"immortal":5}],["mythic","destruction","การทำลายล้าง","ดาเมจสกิล +100%",{"skill":1}],["mythic","thunder","เทพอัสนี","ความเร็วโจมตี +50%",{"speed":0.5}],["mythic","reaper","มัจจุราช","สังหารทันทีเมื่อโจมตีโดนและ HP เหลือต่ำกว่า 10% (ไม่รวมบอส)",{"execute":0.1}],["mythic","wealth","เทพแห่งโชคลาภ","Gold จากการฟาร์ม +15% ต่อสมาชิกที่เปิดใช้ สะสมแบบบวก",{"gold":0.15}],["mythic","wisdom","ปัญญาแห่งเทพ","EXP จากการฟาร์ม +15% ต่อสมาชิกที่เปิดใช้ สะสมแบบบวก",{"exp":0.15}],["mythic","illusion","เทพมายา","หลบหลีก +25 จุดเปอร์เซ็นต์",{"dodge":0.25}],["mythic","unbeaten","ผู้ไร้พ่าย","สังหารศัตรู: ATK +10% สะสมสูงสุด 100% จนจบการต่อสู้",{"killStack":0.1}]].map(([rarity,id,name,description,effects])=>[id,Object.freeze({rarity,id,name,description,effects:Object.freeze(effects)})])));
 function blessingSlots(p){
  const raw=p?.blessings,slots=[0,1].map(i=>typeof raw?.slots?.[i]==='string'&&Object.hasOwn(BLESSINGS,raw.slots[i])?raw.slots[i]:null);
  const targets=[0,1].map(i=>Array.isArray(raw?.targets?.[i])?[...new Set(raw.targets[i].filter(k=>typeof k==='string'&&Object.hasOwn(BLESSINGS,k)))]:[]);
  return {slots,active:raw?.active===1?1:0,targets};
 }
 function blessingFor(p){const b=p?.blessings,key=b?.slots?.[b.active===1?1:0];return typeof key==='string'&&Object.hasOwn(BLESSINGS,key)?BLESSINGS[key]:null}
 function protectedBlessing(key){return Object.hasOwn(BLESSINGS,key)&&['legendary','mythic'].includes(BLESSINGS[key].rarity)}
 function blessingRollStop(p,slot){const b=blessingSlots(p),key=b.slots[slot];return key&&b.targets[slot]?.includes(key)?'target':protectedBlessing(key)?'protected':''}
 function setBlessingTarget(state,id,slot,key,checked){const p=state.owned[id];if(!p||![0,1].includes(slot)||!Object.hasOwn(BLESSINGS,key))return false;const b=blessingSlots(p),set=new Set(b.targets[slot]);if(checked)set.add(key);else set.delete(key);b.targets[slot]=[...set];p.blessings=b;return true}
 function rollBlessing(state,id,slot,rng=Math.random,approvedKey=null){
  const p=state.owned[id];if(!p||![0,1].includes(slot)||state.gold<BLESSING_COST.gold||state.heroExp<BLESSING_COST.exp)return null;
  const old=blessingSlots(p),current=old.slots[slot];if(protectedBlessing(current)&&approvedKey!==current)return null;
  let n=Math.max(0,Math.min(.999999999,rng()))*100;
  let rarity='mythic';for(const [key,weight] of Object.entries(BLESSING_ODDS)){if(n<weight){rarity=key;break}n-=weight}
  const pool=Object.values(BLESSINGS).filter(b=>b.rarity===rarity),b=pool[Math.floor(Math.max(0,Math.min(.999999999,rng()))*pool.length)];
  old.slots[slot]=b.id;
  if(!old.slots[old.active])old.active=slot;
  p.blessings=old;state.gold-=BLESSING_COST.gold;state.heroExp-=BLESSING_COST.exp;return b;
 }
 function equipBlessing(state,id,slot){const p=state.owned[id];if(!p||![0,1].includes(slot))return false;const b=blessingSlots(p);if(!b.slots[slot])return false;b.active=slot;p.blessings=b;return true}
 function blessingFarmBonus(state){const b={gold:0,exp:0};for(const id of new Set(state.squad)){const e=blessingFor(state.owned[id])?.effects;if(e){b.gold+=e.gold||0;b.exp+=e.exp||0}}return b}
 function blessingRewards(reward,b){return {...reward,gold:Math.round(reward.gold*(1+(b?.gold||0))),exp:Math.round(reward.exp*(1+(b?.exp||0)))}}
 function blessedHero(hero,progress){
  const h=heroAtStars(hero,progress?.stars||1),b=blessingFor(progress)?.effects;if(!h||!b)return h;
  const p=h.passive||{},out={...h,blessingCharge:b.charge||0,passive:{name:p.name||'พรประจำตัว',...p,dodgeChance:Math.min(.75,(p.dodgeChance||0)+(b.dodge||0)),damageReduction:Math.min(.95,(p.damageReduction||0)+(b.reduction||0)),lifesteal:(p.lifesteal||0)+(b.lifesteal||0)}};
  if(h.guard&&b.shield)out.guard={...h.guard,selfShield:h.guard.selfShield*(1+b.shield),allyShield:h.guard.allyShield*(1+b.shield)};
  return out;
 }
 // Tutorial progress and awards live in the same account snapshot as currency.
 const TUTORIAL_REWARDS=Object.freeze([
  {gold:300,exp:0,tickets:0},{gold:400,exp:0,tickets:0},{gold:0,exp:300,tickets:0},
  {gold:500,exp:300,tickets:0},{gold:400,exp:300,tickets:0},{gold:800,exp:500,tickets:0},{gold:0,exp:300,tickets:4}
 ].map(Object.freeze));
 function tutorialState(raw,legacy=false){
  const step=Math.floor(clamp(number(raw?.step,0),0,TUTORIAL_REWARDS.length));
  const status=step===7?'complete':['new','available','active','paused'].includes(raw?.status)?raw.status:legacy?'available':'new';
  return {version:1,status,step,paid:Math.floor(clamp(number(raw?.paid,0),0,127))|((1<<step)-1),summons:Math.floor(clamp(number(raw?.summons,0),0,1e12))};
 }
 function tutorialStart(state){
  const t=state.tutorial;if(!t||t.status==='complete'||t.status==='active')return false;
  if(t.status==='new'||t.status==='available')t.summons=state.totalSummons;
  t.status='active';return true;
 }
 function tutorialPause(state){if(!state.tutorial||state.tutorial.status==='complete')return false;if(['new','available'].includes(state.tutorial.status))state.tutorial.summons=state.totalSummons;state.tutorial.status='paused';return true;}
 function tutorialAdvance(state,roster,signal='',storedTutorial=null){
  const t=state.tutorial;if(!t||t.status!=='active')return null;
  // A second open tab cannot reissue a reward already recorded in this account.
  if(storedTutorial)t.paid|=tutorialState(storedTutorial,true).paid;
  const passed=[
   ()=>state.totalSummons>=t.summons+10,
   ()=>signal==='team',
   ()=>signal==='placement',
   ()=>signal==='level',
   ()=>signal==='synergy'&&teamSynergies(state,roster).some(x=>x.active),
   ()=>state.clearedStage>=1,
   ()=>signal==='farm'&&farming(state)
  ][t.step]?.();
  if(!passed)return null;
  const index=t.step++,reward=(t.paid&(1<<index))?null:TUTORIAL_REWARDS[index];
  t.paid|=1<<index;
  if(reward){state.gold+=reward.gold;state.heroExp+=reward.exp;state.tickets+=reward.tickets;}
  if(t.step===7)t.status='complete';
  return {index,reward,complete:t.status==='complete'};
 }
 const initial=()=>({
  version:1,tutorial:tutorialState(),floorResetEvent:FLOOR_RESET_EVENT,accountEpoch:'',adventureReceipts:[],mode:'normal',nightmare:{stage:1,clearedStage:0,kills:0,bossRetryWaves:0,bossWins:0},stage:1,clearedStage:0,kills:0,bossRetryWaves:0,gold:3000,heroExp:1800,rubies:1200,tickets:START_TICKETS,universalShards:0,
  costumes:{},farmMode:'push',farmGoal:'gold',farmStages:{normal:1,nightmare:1},dungeonRepeat:true,favorites:[],squad:['asuna','kirito','silica'],owned:{
   asuna:{level:1,stars:1,shards:0},
   kirito:{level:1,stars:1,shards:0},
   silica:{level:1,stars:1,shards:0}
  },placements:{asuna:{col:2,row:6},kirito:{col:3,row:6},silica:{col:1,row:5}},autoBoss:true,autoWalk:true,autoBattle:true,speed:1,bossWins:0,totalSummons:0,farmTicketKills:0,offlineTicketMinutes:0,offlineBank:{minutes:0,gold:0,exp:0,rubies:0,tickets:0},lastSaved:Date.now()
 });
 const maxSquad=stage=>stage>=20?7:stage>=12?6:stage>=5?5:4;
 // Same 6x7 board as the original AUTOCHEST (friendly deployment: rows 4-6).
 const defaultCells=[[2,6],[3,6],[1,5],[4,5],[2,4],[3,4],[0,6]].map(([col,row])=>({col,row}));
 const allFriendlyCells=Array.from({length:3},(_,i)=>4+i)
   .flatMap(row=>Array.from({length:6},(_,col)=>({col,row})));
 function fillPlacements(state,saved){
  const placements={},occupied=new Set();
  // Reserve all valid saved positions first; an added or repaired unit must not displace others.
  for(const id of state.squad){
   const pos=saved&&saved[id],key=pos&&pos.col+':'+pos.row;
   const valid=pos&&Number.isInteger(pos.col)&&pos.col>=0&&pos.col<6&&
    Number.isInteger(pos.row)&&pos.row>=4&&pos.row<=6&&!occupied.has(key);
   if(valid){placements[id]={col:pos.col,row:pos.row};occupied.add(key)}
  }
  for(const [i,id] of state.squad.entries()){
   if(placements[id])continue;
   const preferred=defaultCells[i],cell=preferred&&!occupied.has(preferred.col+':'+preferred.row)?
    preferred:allFriendlyCells.find(p=>!occupied.has(p.col+':'+p.row));
   if(cell){placements[id]={col:cell.col,row:cell.row};occupied.add(cell.col+':'+cell.row)}
  }
  state.placements=placements;
  return placements;
 }
 const killsNeeded=stage=>6+Math.floor((stage-1)/5);
 // Waves are finite TFT encounters. The battle loop may not stream extra enemies mid-wave.
 const waveSize=stage=>Math.min(5,3+Math.floor((Math.max(1,stage)-1)/5));
 const STAGES_PER_FLOOR=5;
 const floorNumber=stage=>Math.ceil(Math.max(1,stage)/STAGES_PER_FLOOR);
 const bossStars=stage=>(Math.max(1,Math.floor(number(stage,1)))-1)%STAGES_PER_FLOOR+1;
 const floorCount=(roster=window.AUTOCHEST_CHARACTERS?.HEROES)=>Math.max(1,Object.keys(roster||{}).length);
 const maxStage=roster=>floorCount(roster)*STAGES_PER_FLOOR;
 // Preserve the original nine floors even if the hero script order is changed.
 // Register new heroes at the end of the loaded roster to append their floors.
 const ORIGINAL_FLOOR_BOSSES=['asuna','kirito','sinon','lisbeth','deathgun','heathcliff','silica','megumin','artoria'];
 function floorOrder(roster=window.AUTOCHEST_CHARACTERS?.HEROES){
  const ids=Object.keys(roster||{});
  return [...ORIGINAL_FLOOR_BOSSES.filter(id=>ids.includes(id)),...ids.filter(id=>!ORIGINAL_FLOOR_BOSSES.includes(id))];
 }
 function floorBossId(stage,roster){
  return floorOrder(roster)[floorNumber(stage)-1]||null;
 }
 // Normal enemies unlock cumulatively. Rates are per spawn, not per wave.
 function enemySpawnRates(stage,roster,excluded=[]){
  const pool=floorOrder(roster).slice(0,floorNumber(stage));
  const n=pool.length;
  const weighted=pool.map((id,i)=>({id,weight:n===1?1:n===2?.5:i===n-1?.5:i===n-2?.3:.2/(n-2)}));
  const available=weighted.filter(x=>!excluded.includes(x.id));
  const total=available.reduce((sum,x)=>sum+x.weight,0);
  return total?available.map(x=>({id:x.id,rate:x.weight/total})):[];
 }
 function pickEnemyId(stage,roster,rng=Math.random,excluded=[]){
  const rates=enemySpawnRates(stage,roster,excluded);
  if(!rates.length)return null;
  let roll=rng();
  for(const {id,rate} of rates){roll-=rate;if(roll<0)return id;}
  return rates[rates.length-1].id;
 }
 const nightmareUnlocked=state=>state.stage>=6||state.clearedStage>=5;
 const activeRun=state=>state.mode==='nightmare'?state.nightmare:state;
 const farmMaxStage=(state,mode=state.mode)=>{const r=mode==='nightmare'?state.nightmare:state;return Math.max(1,Math.min(r.stage,r.clearedStage||1));};
 const clampFarmStage=(state,stage,mode=state.mode)=>Math.floor(clamp(number(stage,1),1,farmMaxStage(state,mode)));
 const farming=state=>['manual','smart'].includes(state.farmMode);
 const battleStage=state=>farming(state)?clampFarmStage(state,state.farmStages?.[state.mode]):activeRun(state).stage;
 const FARM_GOALS=['gold','exp','rubies','tickets'];
 function farmRates(r){
  if(!(r?.seconds>0))return null;
  return Object.fromEntries(FARM_GOALS.map(k=>[k,(r[k]||0)*3600/r.seconds]));
 }
 function recordFarmWave(records,stage,seconds,kills,mode='normal'){
  if(!(seconds>0)||!Number.isFinite(seconds))return;
  const n=Math.max(0,Math.floor(number(kills,0))),r=farmReward(stage,mode);
  const old=records[stage]||{waves:0,seconds:0,gold:0,exp:0,rubies:0,tickets:0};
  const f=old.waves>=6?.8:1;
  records[stage]={waves:Math.min(6,old.waves+1),seconds:old.seconds*f+seconds,
   gold:old.gold*f+n*r.gold,exp:old.exp*f+n*r.exp,rubies:old.rubies*f+n*r.rubies,
   tickets:old.tickets*f+n*(mode==='nightmare'?2:1)/ECONOMY.killsPerTicket};
 }
 function smartFarmStage(state,records){
  const max=farmMaxStage(state),goal=FARM_GOALS.includes(state.farmGoal)?state.farmGoal:'gold';
  const current=clampFarmStage(state,state.farmStages?.[state.mode]);
  const coarse=[max,Math.ceil(max*.75),Math.ceil(max*.5),Math.ceil(max*.25),1];
  const measured=Object.keys(records).map(Number).filter(n=>n>=1&&n<=max&&records[n].waves>=2)
   .sort((a,b)=>(farmRates(records[b])?.[goal]||0)-(farmRates(records[a])?.[goal]||0)||b-a);
  const best=measured[0]||current;
  const candidates=[...new Set([...coarse,...[best-3,best-1,best+1,best+3].filter(n=>n>=1&&n<=max)])];
  if(candidates.includes(current)&&(records[current]?.waves||0)<2)return current;
  return candidates.find(n=>(records[n]?.waves||0)<2)||best;
 }
 const nightmareBossCount=stage=>floorNumber(stage)>=4?3:2;
 function nightmareStars(stage,rng=Math.random){
  const max=Math.min(5,floorNumber(stage)+1);
  return 1+Math.min(max-1,Math.floor(Math.max(0,Math.min(.999999,rng()))*max));
 }
 function nightmareBossIds(stage,roster,rng=Math.random){
  const main=floorBossId(stage,roster);if(!main)return [];
  const result=[main],count=nightmareBossCount(stage);
  const pool=floorOrder(roster).slice(0,floorNumber(stage));
  while(result.length<count){
   const eligible=pool.filter(id=>roster[id].effect!=='explosion'||!result.some(x=>roster[x].effect==='explosion'));
   const unused=eligible.filter(id=>!result.includes(id));
   const choices=unused.length?unused:eligible;
   if(!choices.length)break;
   result.push(choices[Math.min(choices.length-1,Math.max(0,Math.floor(rng()*choices.length)))]);
  }
  return result;
 }
 const canChallengeStage=(state,roster)=>state.stage<=maxStage(roster)&&(state.clearedStage||0)<state.stage;
 const nextEncounter=(state,roster)=>state.autoBoss&&canChallengeStage(state,roster)&&state.kills>=killsNeeded(state.stage)&&state.bossRetryWaves===0?'boss':'wave';
 function clearStage(state,roster){
  if(!canChallengeStage(state,roster))return false;
  state.clearedStage=state.stage;
  if(state.stage<maxStage(roster))state.stage++;
  state.kills=0;state.bossRetryWaves=0;
  return true;
 }
 const bossDefeated=state=>{state.bossRetryWaves=3;};
 const waveCleared=state=>{
  if(state.bossRetryWaves>0)state.bossRetryWaves--;
  return state.bossRetryWaves;
 };
 // Floor titles follow boss identity rather than a fixed floor index.
 const FLOOR_NAMES=Object.freeze({
  "asuna": "ทุ่งหญ้าแห่งประกายแสง",
  "kirito": "ป่าเงาดาบดำ",
  "sinon": "หุบเขากระสุนพิฆาต",
  "lisbeth": "วิหารช่างตีเหล็ก",
  "deathgun": "ปราการลอยฟ้าแห่งเงามรณะ",
  "heathcliff": "ป้อมปราการอัศวินศักดิ์สิทธิ์",
  "silica": "สวนแห่งมังกรน้อย",
  "megumin": "ลานอาคมระเบิดเพลิง",
  "artoria": "ราชธานีแห่งดาบศักดิ์สิทธิ์",
  "aqua": "วิหารวารีศักดิ์สิทธิ์",
  "kazuma": "ลานผจญภัยแห่งโชคชะตา",
  "maruko": "อาณาเขตจิ้งจอกมายา",
  "mamon": "ป่าพฤกษาอลเวง",
  "qingmei": "แดนเพลิงนิรันดร์",
  "minato": "ลานแห่งประกายแสงสีเหลือง",
  "itachi": "จันทราโลหิตแห่งภาพลวง",
  "valle": "วิหารมหาสมุทรสีคราม",
  "sarah": "แดนธารน้ำแข็งนิรันดร์",
  "daisy": "ยอดผาแห่งการพิพากษา",
  "mei": "หุบเขาพยัคฆ์ขาว",
  "rin": "ตำหนักมังกรสุริยันจันทรา",
  "madara": "สมรภูมิเทพสงครามอุจิวะ",
  "sukuna": "อาณาเขตแห่งราชาคำสาป",
  "subaru": "วงจรแห่งความตายและการย้อนเวลา",
  "klein": "ลานดาบวายุสีชาด"
});
 function stageName(stage,roster=window.AUTOCHEST_CHARACTERS?.HEROES){
  const id=floorBossId(stage,roster),hero=id&&roster?.[id];
  return (id&&Object.hasOwn(FLOOR_NAMES,id)?FLOOR_NAMES[id]:null)|| (hero?.name?'อาณาเขตแห่ง'+hero.name:'ดินแดนที่ '+floorNumber(stage));
 }
 // Gold grows at the same rate as EXP; spare farming gold covers stars and other sinks.
 const levelCost=level=>({gold:Math.round(52.5*Math.pow(level,1.25)),exp:Math.round(32*Math.pow(level,1.25)*1.15)});
 const shardsNeeded=stars=>stars>=MAX_STARS?0:stars===1?3:stars===2?6:stars===3?10:15;
 const shardsToMax=stars=>{let total=0;for(let n=stars;n<MAX_STARS;n++)total+=shardsNeeded(n);return total;};
 const ascendCost=stars=>250*stars*stars;
 // Costume ownership and equipment are independent of combat progression.
 const costumeDefs=(roster,id)=>Array.isArray(roster[id]?.costumes)?roster[id].costumes.filter(c=>c&&typeof c.id==='string'&&/^[a-z0-9_-]+$/.test(c.id)):[];
 function ownsCostume(state,roster,id,costumeId){
  const def=costumeDefs(roster,id).find(c=>c.id===costumeId);
  return !!(state.owned[id]&&def&&(def.unlock==='hero'||state.costumes?.[id]?.owned?.includes(costumeId)));
 }
 function grantCostume(state,roster,id,costumeId){
  if(!costumeDefs(roster,id).some(c=>c.id===costumeId))return false;
  const p=(state.costumes||(state.costumes={}))[id]||((state.costumes[id])={owned:[],equipped:''});
  if(!p.owned.includes(costumeId))p.owned.push(costumeId);
  return true;
 }
 function buyCostume(state,roster,id,costumeId){
  const def=costumeDefs(roster,id).find(c=>c.id===costumeId),price=def?.price;
  if(!state.owned[id]||!Number.isSafeInteger(price)||price<=0||ownsCostume(state,roster,id,costumeId)||state.rubies<price)return false;
  if(!grantCostume(state,roster,id,costumeId))return false;
  state.rubies-=price;return true;
 }
 function equipCostume(state,roster,id,costumeId=''){
  if(!state.owned[id]||costumeId&&!ownsCostume(state,roster,id,costumeId))return false;
  const p=(state.costumes||(state.costumes={}))[id]||(state.costumes[id]={owned:[],equipped:''});
  p.equipped=costumeId;return true;
 }
 function normalized(raw,roster){
  if(!raw||typeof raw!=='object'||raw.version!==1)return initial();
  const state=initial(),ids=Object.keys(roster);
  state.tutorial=tutorialState(raw.tutorial,true);
  state.accountEpoch=typeof raw.accountEpoch==='string'?raw.accountEpoch:'';
  state.adventureReceipts=Array.isArray(raw.adventureReceipts)?[...new Set(raw.adventureReceipts.filter(id=>typeof id==='string'&&id.length<=100))].slice(-64):[];
  for(const key of ['stage','kills','gold','heroExp','rubies','tickets','bossWins','totalSummons','universalShards'])
   state[key]=Math.floor(clamp(number(raw[key],key==='tickets'?10:state[key]),0,1e12));
  const resetFloor=number(raw.floorResetEvent,0)<FLOOR_RESET_EVENT;
  if(resetFloor){state.tickets+=100;state.stage=1;state.kills=0;state.bossWins=0;}
  state.stage=Math.max(1,state.stage);
  // Old saves keep their stage. Only a previously cleared final stage advances
  // automatically when a newly registered hero extends the published floors.
  state.clearedStage=resetFloor?0:Math.max(state.stage-1,Math.floor(clamp(number(raw.clearedStage,0),0,state.stage)));
  const resumeNext=state.clearedStage===state.stage&&state.stage<maxStage(roster);
  if(resumeNext){state.stage++;state.kills=0;}
  state.kills=clamp(state.kills,0,killsNeeded(state.stage));
  state.bossRetryWaves=resetFloor||resumeNext?0:Math.floor(clamp(number(raw.bossRetryWaves,0),0,3));
  const nr=raw.nightmare;
  if(nr&&typeof nr==='object'&&!resetFloor){
   const p=state.nightmare;
   p.stage=Math.floor(clamp(number(nr.stage,1),1,maxStage(roster)));
   p.clearedStage=Math.max(p.stage-1,Math.floor(clamp(number(nr.clearedStage,0),0,p.stage)));
   const advance=p.clearedStage===p.stage&&p.stage<maxStage(roster);
   if(advance)p.stage++;
   p.kills=advance?0:Math.floor(clamp(number(nr.kills,0),0,killsNeeded(p.stage)));
   p.bossRetryWaves=advance?0:Math.floor(clamp(number(nr.bossRetryWaves,0),0,3));
   p.bossWins=Math.floor(clamp(number(nr.bossWins,0),0,1e12));
  }
  state.mode=raw.mode==='nightmare'&&nightmareUnlocked(state)?'nightmare':'normal';
  state.dungeonRepeat=raw.dungeonRepeat!==false;
  state.farmMode=!resetFloor&&['push','manual','smart'].includes(raw.farmMode)?raw.farmMode:'push';
  state.farmGoal=FARM_GOALS.includes(raw.farmGoal)?raw.farmGoal:'gold';
  for(const mode of ['normal','nightmare'])state.farmStages[mode]=clampFarmStage(state,resetFloor?1:raw.farmStages?.[mode]??farmMaxStage(state,mode),mode);
  state.autoBoss=raw.autoBoss!==false;
  state.autoWalk=raw.autoWalk!==false;
  state.autoBattle=raw.autoBattle!==false;
  state.speed=1; // Legacy accelerated saves migrate to normal battle speed.
  state.lastSaved=clamp(number(raw.lastSaved,Date.now()),0,Date.now());
  state.farmTicketKills=Math.floor(clamp(number(raw.farmTicketKills,0),0,19));
  state.offlineTicketMinutes=Math.floor(clamp(number(raw.offlineTicketMinutes,0),0,29));
  if(raw.offlineBank&&typeof raw.offlineBank==='object'){
   for(const key of ['minutes','gold','exp','rubies','tickets'])
    state.offlineBank[key]=Math.floor(clamp(number(raw.offlineBank[key],0),0,1e12));
  }
  state.owned={};
  if(raw.owned&&typeof raw.owned==='object')for(const id of ids){
   const hero=raw.owned[id];if(!hero||typeof hero!=='object')continue;
   state.owned[id]={level:Math.floor(clamp(number(hero.level,1),1,levelCap(hero))),limitStars:limitStars(hero),
    stars:Math.floor(clamp(number(hero.stars,1),1,MAX_STARS)),
    shards:Math.floor(clamp(number(hero.shards,0),0,999999)),blessings:blessingSlots(hero)};
  }
  // Avoid a damaged save leaving the player with no usable team.
  if(!Object.keys(state.owned).length){
   for(const id of ['asuna','kirito','silica'].filter(id=>roster[id]))
    state.owned[id]={level:1,stars:1,shards:0};
  }
  for(const id of ids){
   const saved=raw.costumes?.[id];if(!saved||typeof saved!=='object')continue;
   const valid=new Set(costumeDefs(roster,id).map(c=>c.id));
   const owned=Array.isArray(saved.owned)?[...new Set(saved.owned)].filter(c=>valid.has(c)):[];
   state.costumes[id]={owned,equipped:''};
   if(typeof saved.equipped==='string'&&ownsCostume(state,roster,id,saved.equipped))state.costumes[id].equipped=saved.equipped;
  }
  state.favorites=Array.isArray(raw.favorites)?[...new Set(raw.favorites)].filter(id=>typeof id==='string'&&Object.hasOwn(roster,id)):[];
  state.squad=Array.isArray(raw.squad)?[...new Set(raw.squad)].filter(id=>state.owned[id]&&roster[id]).slice(0,maxSquad(state.stage)):[];
  if(!state.squad.length)state.squad=Object.keys(state.owned).slice(0,maxSquad(state.stage));
  fillPlacements(state,raw.placements);
  for(const id of Object.keys(state.owned))convertMaxShards(state,id,roster[id]);
  // Other entry points (e.g. Adventure) may not load the equipment runtime.
  // Preserve the payload rather than stripping it from older shared saves.
  if(window.AUTOCHEST_EQUIPMENT)state.equipment=window.AUTOCHEST_EQUIPMENT.normalize(raw.equipment,state.owned);
  else if(raw.equipment&&typeof raw.equipment==='object')state.equipment=raw.equipment;
  return state;
 }
 // Skill cadence is separate from normal attack speed and VFX timing.
 // No universal skill cooldown; attack charge and each skill's own cast/rest govern cadence.
 const SKILL_MIN_INTERVAL=0;
 // Compensate for removing the universal cooldown with two more charge actions.
 const skillAttackCount=hero=>hero?.effect==='passive'?0:hero?.effect==='fuga'?6:Math.max(1,Math.max(1,Math.floor(number(hero?.triggerEvery,4)))+(['madara','dragonNova','forwardDash'].includes(hero?.effect)?0:5)-(hero?.blessingCharge||0));
 const openingSkillStacks=hero=>hero?.effect==='dash'&&hero.passive?.openingDash?skillAttackCount(hero):0;
 const explosionCastSeconds=hero=>Math.max(1,number(hero?.castSeconds,5))+1;
 const explosionRestSeconds=rest=>Math.max(0,number(rest,2))+2;
 function consumeSkillAttack(actor,hero,clock,force=false){
  if(hero.effect==='passive'){actor.attacks=0;return false;}
  const need=skillAttackCount(hero);
  if(hero.effect==='madara'||hero.effect==='forwardDash'){if(!force&&(actor.attacks||0)<need){actor.attacks=(actor.attacks||0)+1;return false;}actor.attacks=0;actor.nextSkillAt=clock;return true;}
  actor.attacks=Math.min(need,(actor.attacks||0)+1);
  if(!force&&(actor.attacks<need||(SKILL_MIN_INTERVAL>0&&clock+1e-9<(actor.nextSkillAt||0))))return false;
  actor.attacks=0;actor.nextSkillAt=clock+SKILL_MIN_INTERVAL;return true;
 }
 const starCache=new WeakMap();
 const starKeys=new Set(['skillPower','triggerEvery','physicalDefense','magicDefense','physicalPenetration','magicPenetration','critChance','critDamage','cool','castSeconds','cloakDuration','cloakShotMultiplier','cloakCritBonus','executeThreshold','executeMultiplier','pierceRadius','pierceFreezeSeconds','slamRadius','passive','support','guard','debuff','cleave','normalSpread','fireTrail']);
 function heroAtStars(hero,stars=1){
  if(!hero)return hero;
  const n=clamp(Math.floor(number(stars,1)),1,MAX_STARS);
  if(n===1||!Array.isArray(hero.starUpgrades))return hero;
  let byStar=starCache.get(hero);if(!byStar){byStar=new Map();starCache.set(hero,byStar)}
  if(byStar.has(n))return byStar.get(n);
  const result={...hero};
  for(const step of [...hero.starUpgrades].sort((a,b)=>a.star-b.star)){
   if(step.star<2||step.star>n)continue;
   for(const [key,value] of Object.entries(step.patch||{})){
    if(!starKeys.has(key))continue;
    if(value&&typeof value==='object'&&!Array.isArray(value))result[key]=Object.freeze({...result[key],...value});
    else if(Number.isFinite(value))result[key]=value;
   }
  }
  const out=Object.freeze(result);byStar.set(n,out);return out;
 }
 // Defense growth is intentionally much slower than HP/ATK and capped.
 // PvE shadows have lower armor than players; bosses keep a stronger version of their identity.
 function defenseStats(hero,progress={},options={}){
  const level=clamp(number(progress.level,1),1,200),stars=clamp(number(progress.stars,1),1,MAX_STARS);
  const enemy=options.side==='enemy',scale=1+.22*(level-1)/(level+49)+.045*(stars-1)+(!enemy ? .012*limitStars(progress) : 0);
  let physical=number(hero?.physicalDefense),magic=number(hero?.magicDefense);
  if(options.tiger&&hero?.id==='mei'){physical=33;magic=17;}
  const form=options.form||hero?.form;
  if(hero?.id==='rin'){if(form==='Solar'){physical+=5;magic-=4;}else if(form==='Lunar'){physical-=4;magic+=5;}}
  const sideScale=enemy?(options.boss ? .90 : .72):1;
  const armor=n=>Math.round(clamp(n*scale*sideScale,0,enemy?55:60));
  return {physicalDefense:armor(physical),magicDefense:armor(magic),
   physicalPenetration:clamp(number(hero?.physicalPenetration),0,1),magicPenetration:clamp(number(hero?.magicPenetration),0,1)};
 }
 // A small common encounter compensation preserves the pacing while keeping
 // armor weaknesses meaningful. No character-specific HP offset cancels its armor.
 function defenseEncounterScale(level,boss=false){
  const t=clamp((number(level,1)-1)/139,0,1);
  return {hp:(boss ? .90 : .94)-.025*t,atk:1.025+.035*t};
 }
 function stats(hero,progress){
  if(!hero||!progress)return null;
  const level=Math.max(1,progress.level),star=clamp(Math.floor(number(progress.stars,1)),1,MAX_STARS);
  hero=heroAtStars(hero,star);
  const limitMultiplier=1+limitBonusPct(progress)/100;
  const b=blessingFor(progress)?.effects||{};
  return {
   hp:Math.round(hero.hp*(1+(level-1)*.11)*(1+(star-1)*.32)*(1+(b.hp||0))*limitMultiplier),
   atk:Math.round(hero.dmg*(1+(level-1)*.09)*(1+(star-1)*.26)*(1+(damageType(hero)==='magic'?b.matk||0:b.patk||0))*limitMultiplier),
   cool:Math.max(.28,hero.cool/(1+(b.speed||0))),range:hero.range,crit:Math.min(1,(hero.critChance||.05)+(b.crit||0)),
   critDamage:(hero.critDamage||1.5)+(b.critDamage||0),...defenseStats(hero,progress)
  };
 }
 // Deployed unique heroes activate only the highest reached threshold per tag.
 const factions={asuna:'sao',kirito:'sao',sinon:'sao',lisbeth:'sao',deathgun:'sao',heathcliff:'sao',silica:'sao',megumin:'konosuba',aqua:'konosuba',artoria:'fate'};
 const factionOf=h=>h.faction||factions[h.id];
 const damageType=h=>h?.damageType||(h?.team==='เวท'?'magic':'physical');
 const isTankHero=h=>h.team==='ป้องกัน'||!!h.guard;
 const isSupportHero=h=>!!(h.support?.healHp||h.support?.reviveHp||h.support?.attackUp||h.support?.physicalAttackUp||h.support?.magicAttackUp||h.support?.speedUp||h.passive?.healOnAttack||/SUPPORT|HEALER|REVIVER/i.test(h.role||''));
 const synergyDefs=[
  {id:'curse_king',name:'ราชาคำสาป',icon:'⛩️',match:h=>h.id==='sukuna',allAllies:true,noWildcard:true,tiers:[{count:1,crit:.20}]},
  {id:'konosuba_trio',name:'ปาร์ตี้มหาวิบัติ',icon:'🍀',match:h=>['kazuma','aqua','megumin'].includes(h.id),tiers:[{count:3,special:'เมกุมิน + อควา + คาซึมะมีชีวิตครบ (อาเธอเรียแทนผู้ที่ไม่ได้ลงทีมได้ 1 ตัว): EXPLOSION ซ้ำได้'}]},
  {id:'celestial_beast',name:'สัตว์สวรรค์',icon:'🦊',match:h=>factionOf(h)==='celestial_beast',allAllies:true,showFuture:true,tiers:[{count:2,atk:.35},{count:4,atk:.35,dotRecoveryDown:.40},{count:7,atk:.35,dotRecoveryDown:.40,phoenixRebirth:1}]},
  {id:'uchiha',name:'อุจิวะ',icon:'🔴',match:h=>h.clan==='uchiha',tiers:[{count:2,atk:.20,crit:.15}]},
  {id:'duo',name:'คู่ดาบแห่ง Aincrad',icon:'💞',match:h=>h.id==='asuna'||h.id==='kirito',tiers:[{count:2,speed:.08}]},
  {id:'physical',name:'กายภาพ',icon:'⚔️',match:h=>damageType(h)==='physical',showFuture:true,tiers:[{count:2,physicalAtk:.10},{count:3,physicalAtk:.18},{count:5,physicalAtk:.25},{count:7,physicalAtk:.35}]},
  {id:'mage',name:'เวท',icon:'🔮',match:h=>damageType(h)==='magic',showFuture:true,tiers:[{count:2,magicAtk:.10},{count:3,magicAtk:.18},{count:5,magicAtk:.25},{count:7,magicAtk:.35}]},
  {id:'tank',rows:[4],allAllies:true,name:'ป้องกัน',icon:'🛡️',match:isTankHero,showFuture:true,tiers:[{count:2,openingShield:.20},{count:4,openingShield:.40},{count:7,openingShield:.70}]},
  {id:'support',allAllies:true,name:'สนับสนุน',icon:'✚',match:isSupportHero,showFuture:true,tiers:[{count:2,hp:.10,supportHeal:.15},{count:4,hp:.20,supportHeal:.30},{count:7,hp:.35,supportHeal:.50}]}
 ];
 // Studio catalogs derive from the same rules used in combat, including future tiers.
 const tagVfxTriggers=t=>[...new Set([
  ...(['hp','atk','physicalAtk','magicAtk','dotDamage','speed','crit','openingShield'].some(k=>t[k])?['opening']:[]),
  ...(t.supportHeal?['heal']:[]),...(t.dotRecoveryDown?['dotRecovery']:[]),...(t.phoenixRebirth?['revive']:[]),
  ...(t.special?['special']:[])
 ])];
 const blessingTriggerFor=Object.freeze({regen:'regen',lifesteal:'lifesteal',revive:'revive',immortal:'immortal',reflect:'reflect',execute:'execute',dodge:'dodge',killStack:'killStack',dotCrit:'dotCrit',charge:'skill',heal:'heal'});
 const blessingVfxTriggers=b=>[...new Set(Object.keys(b.effects).map(k=>blessingTriggerFor[k]||'opening'))];
 const vfxTriggerLabels=Object.freeze({opening:'เริ่มเวฟ / บอส',heal:'ฮีลสำเร็จ',dotRecovery:'DOT ลดฮีล / โล่',revive:'คืนชีพ',special:'คอมโบพิเศษ',regen:'ฟื้นฟูจากพร',lifesteal:'ดูดเลือด',immortal:'พรช่วยรอดตาย',reflect:'สะท้อนดาเมจ',execute:'สังหารทันที',dodge:'หลบหลีกสำเร็จ',killStack:'สะสมพลังจากสังหาร',dotCrit:'DOT ติดคริ',skill:'ใช้สกิล'});
 function tagVfxCatalog(){return Object.fromEntries([...new Set(synergyDefs.flatMap(d=>d.tiers.flatMap(tagVfxTriggers)))].map(e=>[e,vfxTriggerLabels[e]]));}
 function blessingVfxCatalog(){return Object.fromEntries([...new Set(Object.values(BLESSINGS).flatMap(blessingVfxTriggers))].map(e=>[e,vfxTriggerLabels[e]]));}
 // PvE monsters never receive team tags; PvP can explicitly permit both player teams later.
 const teamTagsAllowed=(side,mode='pve')=>side==='ally'||(mode==='pvp'&&side==='enemy');
 function rinForm(state,roster){
  let difference=0;
  for(const id of new Set(state.squad))if(id!=='rin'&&roster[id]&&state.owned[id])
   difference+=damageType(roster[id])==='physical'?1:-1;
  return difference>0?'Solar':difference<0?'Lunar':'Harmony';
 }
 function partyHero(state,roster,id){
  const h=roster[id];
  if(id!=='rin'||!h)return h;
  const form=rinForm(state,roster);
  return {...h,form,damageType:form==='Solar'?'physical':'magic'};
 }
 function teamSynergies(state,roster,side='ally',mode='pve'){
  if(!teamTagsAllowed(side,mode))return [];
  const ids=[...new Set(state.squad)].filter(id=>state.owned[id]&&roster[id]);
  const wildcard=ids.find(id=>roster[id].tagWildcard===true)||null;
  return synergyDefs.map(def=>{
   const available=Object.keys(roster).filter(id=>{
    if(id==='rin'&&(def.id==='physical'||def.id==='mage')){
     const form=rinForm(state,roster);
     return def.id==='physical'?form!=='Lunar':form!=='Solar';
    }
    return def.match({...roster[id],id});
   });
   const tiers=def.showFuture&&available.length?def.tiers:def.tiers.filter(t=>t.count<=available.length);
   const members=ids.filter(id=>available.includes(id));
   // One virtual count per tag, only when it reaches an existing threshold exactly.
   // Native members remain unchanged: membership-only effects never spread to the wildcard.
   const assistedBy=!def.noWildcard&&wildcard&&tiers.some(t=>t.count===members.length+1)?wildcard:null;
   const effectiveCount=members.length+(assistedBy?1:0);
   const active=tiers.filter(t=>t.count<=effectiveCount).at(-1)||null;
   const next=tiers.find(t=>t.count>effectiveCount)||null;
   const eligible=(def.allAllies?ids:members).filter(id=>!def.rows||def.rows.includes((state.placements?.[id]||defaultCells[state.squad.indexOf(id)])?.row));
   const recipients=active?eligible:[];
   return {...def,available,members,eligible,recipients,tiers,active,next,assistedBy,effectiveCount};
  }).filter(tag=>tag.tiers.length);
 }
 function synergyBonus(id,tags){
  const bonus={hp:0,atk:0,physicalAtk:0,magicAtk:0,dotDamage:0,speed:0,crit:0,openingShield:0,supportHeal:0,dotRecoveryDown:0,phoenixRebirth:0};
  for(const tag of tags)if(tag.active&&(tag.recipients||tag.members).includes(id))
   for(const key of Object.keys(bonus))if(!['supportHeal','phoenixRebirth'].includes(key)||tag.members.includes(id))bonus[key]+=tag.active[key]||0;
  return bonus;
 }
 function teamHeroStats(state,roster,id,progress=state.owned[id],tags=teamSynergies(state,roster)){
  const unit=partyHero(state,roster,id),base=stats(unit,progress);if(!base)return null;
  const eq=window.AUTOCHEST_EQUIPMENT,s=eq?eq.applyStats(base,eq.bonuses(state.equipment,id)):base;
  const source=state.squad.includes('rin')&&state.owned.rin&&roster.rin&&tags.length;
  const form=source?rinForm(state,roster):null;
  const p=source?heroAtStars(roster.rin,(id==='rin'?progress:state.owned.rin).stars).passive:null;
  const magic=damageType(unit)==='magic';
  const aura=!p||!state.squad.includes(id)?0:form==='Harmony'?p.balancedAura:(form==='Lunar')===magic?p.aura:0;
  const b=synergyBonus(id,tags);
  return {...s,dotDamage:b.dotDamage,openingShield:b.openingShield,supportHeal:b.supportHeal,dotRecoveryDown:b.dotRecoveryDown,phoenixRebirth:!!b.phoenixRebirth,hp:Math.round(s.hp*(1+b.hp)),atk:Math.round(s.atk*(1+b.atk+aura+(damageType(unit)==='magic'?b.magicAtk:b.physicalAtk))),cool:Math.max(.28,s.cool/(1+b.speed)),crit:Math.min(1,s.crit+b.crit)};
 }
 function power(state,roster){
  const tags=teamSynergies(state,roster);
  return state.squad.reduce((sum,id)=>{
   const base=stats(partyHero(state,roster,id),state.owned[id]),s=teamHeroStats(state,roster,id,state.owned[id],tags);
   if(!s||!base)return sum;
   const critRatio=(1+s.crit*(s.critDamage-1))/(1+base.crit*(base.critDamage-1));
   return sum+Math.round(s.atk*10*base.cool/s.cool*critRatio+s.hp*.3*(1+(s.physicalDefense+s.magicDefense)/200));
  },0);
 }
 // Fixed endgame budget, independent of roster size. Rebalance only when hero power ceiling rises.
 const ENDGAME_STAGE=50,ENDGAME_CAP_STAGE=70;
 const ENDGAME_BOSS_HP=400000,ENDGAME_BOSS_ATK=3500;
 const ENDGAME_BOSS_HP_CAP=600000,ENDGAME_BOSS_ATK_CAP=5500;
 const ENDGAME_MOB_HP=40000,ENDGAME_MOB_ATK=1000;
 const ENDGAME_MOB_HP_CAP=60000,ENDGAME_MOB_ATK_CAP=1500;
 // Preserve Valle's 120-level extension and all existing floors.
 // Celestial beasts #6/#7 append floors 20–21 (stages 96–105).
 // Extend the current highest floor (116–120) to Lv.160 without changing stages 1–115.
 const ENEMY_LEVEL_CAP=160,ENEMY_LEVEL_TIERS=Object.freeze([
  {start:81,end:85,bonus:20},
  {start:96,end:105,bonus:20},
  {start:116,end:120,bonus:20}
 ]);
 const enemyLevel=stage=>{
  const n=Math.floor(number(stage,1));
  const previous=Math.round(1+(MAX_LEVEL-1)*clamp((n-1)/(ENDGAME_CAP_STAGE-1),0,1));
  return Math.min(ENEMY_LEVEL_CAP,previous+ENEMY_LEVEL_TIERS.reduce((sum,t)=>sum+Math.round(t.bonus*clamp((n-t.start+1)/(t.end-t.start+1),0,1)),0));
 };
 function monster(stage,boss=false){
  const n=clamp(Math.floor(number(stage,1))-1,0,ENDGAME_CAP_STAGE-1);
  const early=Math.min(n,19),late=Math.max(0,Math.min(n,ENDGAME_STAGE-1)-19),t=late/(ENDGAME_STAGE-20);
  const endgame=clamp((n-(ENDGAME_STAGE-1))/(ENDGAME_CAP_STAGE-ENDGAME_STAGE),0,1);
  const hpBase=boss?1100:175,atkBase=boss?55:15;
  const hpTarget=boss?ENDGAME_BOSS_HP:ENDGAME_MOB_HP,atkTarget=boss?ENDGAME_BOSS_ATK:ENDGAME_MOB_ATK;
  const hpCap=boss?ENDGAME_BOSS_HP_CAP:ENDGAME_MOB_HP_CAP,atkCap=boss?ENDGAME_BOSS_ATK_CAP:ENDGAME_MOB_ATK_CAP;
  const hp20=hpBase*Math.pow(1.145,early),atk20=atkBase*Math.pow(1.098,early);
  // Level progress drives the same bounded stat curve; never apply an extra player-level multiplier.
  const hp=Math.round(hp20*Math.pow(hpTarget/(hpBase*Math.pow(1.145,19)),t)*(1+endgame*(hpCap/hpTarget-1)));
  const atk=Math.round(atk20*Math.pow(atkTarget/(atkBase*Math.pow(1.098,19)),t)*(1+endgame*(atkCap/atkTarget-1)));
  const level=enemyLevel(stage);
  const extension=Math.max(1,level/MAX_LEVEL);
  return {level,hp:Math.round(hp*extension),atk:Math.round(atk*extension),delay:boss?1.45:2.15};
 }
 // Boss stars primarily unlock skills; avoid multiplying the exponential stage curve by full player stat growth.
 const enemyBalanceCache=new WeakMap();
 function enemyHero(hero,stars=1,boss=false){
  if(hero?.enemyBalance){
   let variant=enemyBalanceCache.get(hero);
   if(!variant){const {enemyBalance,...base}=hero;variant=Object.freeze({...base,...enemyBalance});enemyBalanceCache.set(hero,variant);}
   hero=variant;
  }
  const h=heroAtStars(hero,stars);
  if(!h||!boss||!h.support)return h;
  // Bosses have huge HP pools; percent healing must not stall the 35-second encounter.
  return {...h,support:{...h.support,healHp:Math.min(h.support.healHp||0,.10)}};
 }
 function enemyStats(hero,stage,boss=false,mode='normal',randomStars=1){
  const night=mode==='nightmare',stars=boss?bossStars(stage):night?clamp(Math.floor(randomStars),1,MAX_STARS):1,h=enemyHero(hero,stars,boss),base=monster(stage,boss);
  // Nightmare bosses each retain full boss stats plus their difficulty bonus.
  const hpScale=night?(boss?1.35:1.15):1,atkScale=night?(boss?1.30:1.10):1;
  const defense=defenseStats(h,{level:base.level,stars},{side:'enemy',boss});
  const pace=h.physicalDefense||h.magicDefense?defenseEncounterScale(base.level,boss):{hp:1,atk:1};
  return {...defense,stars,level:base.level,hp:Math.max(1,Math.round(base.hp*clamp(.8+h.hp/3000,.8,1.3)*(1+(stars-1)*.03)*hpScale*pace.hp)),
   atk:Math.round(base.atk*clamp(.9+h.dmg/900,.9,1.1)*(1+(stars-1)*.02)*atkScale*pace.atk),
   delay:Math.max(.75,h.cool*1.2),crit:h.critChance||.05,critDamage:h.critDamage||1.5};
 }
 // Economy balance: speed up levelling without devaluing duplicate hero shards.
 const ECONOMY=Object.freeze({farm:3,farmGold:1.5,farmExp:1.5,farmRubies:1.25,boss:3,offline:5,bossRubies:3,killsPerTicket:20,offlineMinutesPerTicket:30});
 function farmReward(stage,mode='normal'){
  const mult=mode==='nightmare'?2:1;
  return {gold:Math.round((28+stage*8)*ECONOMY.farm*ECONOMY.farmGold*mult),exp:Math.round((18+stage*5)*ECONOMY.farm*ECONOMY.farmExp*mult),rubies:Math.round((3+floorNumber(stage))*mult*ECONOMY.farmRubies)};
 }
 function bossReward(stage,mode='normal'){
  const mult=mode==='nightmare'?2:1;
  return {gold:Math.round((420+stage*110)*ECONOMY.boss*mult),exp:Math.round((280+stage*70)*ECONOMY.boss*mult),
   rubies:Math.round((75+stage*8)*ECONOMY.bossRubies*mult),tickets:(stage%STAGES_PER_FLOOR===0?5:3)*mult};
 }
 // Daily resource trials share the account's roster, not its stage progression.
 function dungeonTiers(state,roster){
  return [5,...Array.from({length:Math.floor(maxStage(roster)/10)},(_,i)=>(i+1)*10)].filter(stage=>stage<=maxStage(roster)).map((stage,i)=>({stage,tier:i+1,unlocked:state.clearedStage>=stage}));
 }
 function dungeonReward(kind,stage){
  if(!['gold','exp'].includes(kind))return 0;
  return Math.round(bossReward(stage,'normal')[kind]*DUNGEON_REWARD_MULT);
 }
 function dungeonUnlocked(state,kind,stage,roster){
  return ['gold','exp'].includes(kind)&&dungeonTiers(state,roster).some(t=>t.stage===stage&&t.unlocked);
 }
 function canEnterDungeon(state,kind,stage,roster){
  return dungeonUnlocked(state,kind,stage,roster)&&state.rubies>=DUNGEON_ENTRY_COST;
 }
 function payDungeonEntry(state,kind,stage,roster){
  if(!canEnterDungeon(state,kind,stage,roster))return false;
  state.rubies-=DUNGEON_ENTRY_COST;return true;
 }
 function claimDungeon(state,kind,stage,roster,now=Date.now()){
  if(!dungeonUnlocked(state,kind,stage,roster))return 0;
  const amount=dungeonReward(kind,stage);
  if(kind==='gold')state.gold+=amount;else state.heroExp+=amount;
  return amount;
 }
 function offlineLoot(lastSaved,now,stage,carry=0,mode='normal'){
  const mult=mode==='nightmare'?2:1;
  const ms=clamp(now-lastSaved,0,OFFLINE_CAP_MS);
  const mins=Math.floor(ms/60000);
  const total=Math.max(0,Math.min(ECONOMY.offlineMinutesPerTicket-1,Math.floor(number(carry,0))))+mins*mult;
  return {minutes:mins,gold:mins*(24+stage*6)*ECONOMY.offline*mult,exp:mins*(14+stage*4)*ECONOMY.offline*mult,
   rubies:mins*(4+floorNumber(stage))*mult,tickets:Math.floor(total/ECONOMY.offlineMinutesPerTicket),ticketRemainder:total%ECONOMY.offlineMinutesPerTicket};
 }
 function awardFarmKill(state,stage=battleStage(state),bonus=blessingFarmBonus(state)){
  const reward=blessingRewards(farmReward(stage,state.mode),bonus);
  state.gold+=reward.gold;state.heroExp+=reward.exp;state.rubies+=reward.rubies;
  const kills=(state.farmTicketKills||0)+(state.mode==='nightmare'?2:1);
  const tickets=Math.floor(kills/ECONOMY.killsPerTicket);
  state.farmTicketKills=kills%ECONOMY.killsPerTicket;state.tickets+=tickets;
  return {...reward,tickets};
 }
 function spendLevel(state,id){
  const h=state.owned[id];if(!h||h.level>=levelCap(h))return false;
  const cost=levelCost(h.level);if(state.gold<cost.gold||state.heroExp<cost.exp)return false;
  state.gold-=cost.gold;state.heroExp-=cost.exp;h.level++;return true;
 }
 const isMaxHero=p=>!!p&&p.stars>=MAX_STARS&&limitStars(p)>=MAX_LIMIT_STARS&&p.level>=levelCap(p);
 // Overflow currency is a long-term targeted reward, not a cheap replacement for summons.
 const shardExchangeRate=hero=>[0,3,6,15,40,100][hero?.cost]||0;
 const heroExchangeCost=hero=>shardExchangeRate(hero)*10;
 const universalShardYield=hero=>[0,1,2,5,20,50][hero?.cost]||1;
 // Preserve 5-star duplicate conversion; universal shards fund limit breaks.
 function limitCost(p,hero){const n=limitStars(p);return {shards:(15+5*n)*universalShardYield(hero),gold:ascendCost(MAX_STARS+n)};}
 function canLimitBreak(state,id,hero=window.AUTOCHEST_CHARACTERS?.HEROES?.[id]){
  const p=state.owned[id];if(!p||!hero||p.stars<MAX_STARS||limitStars(p)>=MAX_LIMIT_STARS||p.level<levelCap(p))return false;
  const c=limitCost(p,hero);return state.universalShards>=c.shards&&state.gold>=c.gold;
 }
 function limitBreak(state,id,hero=window.AUTOCHEST_CHARACTERS?.HEROES?.[id]){
  if(!canLimitBreak(state,id,hero))return false;
  const p=state.owned[id],c=limitCost(p,hero);state.universalShards-=c.shards;state.gold-=c.gold;p.limitStars=limitStars(p)+1;return true;
 }
 function convertMaxShards(state,id,hero=window.AUTOCHEST_CHARACTERS?.HEROES?.[id]){
  const p=state.owned[id];if(!p)return 0;
  const n=Math.max(0,p.shards-shardsToMax(p.stars));
  const gained=n*universalShardYield(hero);
  if(n){state.universalShards=(state.universalShards||0)+gained;p.shards-=n;}return gained;
 }
 function exchangeOffer(state,roster,id){
  const hero=roster[id],rate=shardExchangeRate(hero),p=state.owned[id];
  if(!rate||p?.stars>=MAX_STARS)return null;
  if(!p)return {kind:'unlock',amount:1,cost:heroExchangeCost(hero)};
  const missing=Math.max(0,shardsNeeded(p.stars)-p.shards);
  if(!missing)return null;
  const amount=Math.min(missing,Math.floor((state.universalShards||0)/rate));
  return {kind:'shards',amount:Math.max(1,amount),cost:Math.max(1,amount)*rate,rate};
 }
 function exchangeHero(state,roster,id){
  const offer=exchangeOffer(state,roster,id);
  if(!offer||state.universalShards<offer.cost)return null;
  state.universalShards-=offer.cost;
  if(offer.kind==='unlock')state.owned[id]={level:1,stars:1,shards:0};
  else state.owned[id].shards+=offer.amount;
  return offer;
 }
 function ascend(state,id){
  const h=state.owned[id];if(!h||h.stars>=MAX_STARS)return false;
  const need=shardsNeeded(h.stars),cost=ascendCost(h.stars);
  if(h.shards<need||state.gold<cost)return false;
  h.shards-=need;state.gold-=cost;h.stars++;convertMaxShards(state,id);return true;
 }
 function summonCost(state,count){
  const ticketRolls=Math.min(count,Math.max(0,Math.floor((state.tickets||0)/2)));
  return {tickets:ticketRolls*2,rubies:(count-ticketRolls)*240};
 }
 function summonOdds(roster){
  // Fixed rarity buckets. Split each bucket evenly among its current heroes.
  // If a bucket is absent, normalize only the populated buckets.
  const tierRates={1:.55,2:.30,3:.14,4:Object.values(roster).some(h=>h.cost===5)?.008:.01,5:.002};
  const entries=Object.entries(roster).filter(([,h])=>tierRates[h.cost]>0);
  const counts={};for(const [,h] of entries)counts[h.cost]=(counts[h.cost]||0)+1;
  const total=Object.keys(counts).reduce((sum,t)=>sum+tierRates[t],0);
  return entries.map(([id,h])=>({id,rate:tierRates[h.cost]/total/counts[h.cost]}));
 }
 function drawDetailed(state,roster,count,rng=Math.random){
  if(!Number.isInteger(count)||count<=0||count>100)return null;
  const cost=summonCost(state,count),odds=summonOdds(roster);
  if(state.rubies<cost.rubies||!odds.length)return null;
  const rewards=[];
  state.tickets-=cost.tickets;state.rubies-=cost.rubies;
  for(let i=0;i<count;i++){
   let roll=clamp(rng(),0,.999999999999),id=odds[odds.length-1].id;
   for(const entry of odds){if(roll<entry.rate){id=entry.id;break}roll-=entry.rate;}
   const isNew=!state.owned[id];
   let universal=0;
   if(isNew)state.owned[id]={level:1,stars:1,shards:0};
   else {state.owned[id].shards++;universal=convertMaxShards(state,id,roster[id]);}
   rewards.push({id,isNew,shards:isNew||universal?0:1,universal});state.totalSummons++;
  }
  return {count,cost,rewards};
 }
 function draw(state,roster,count,rng=Math.random){
  return drawDetailed(state,roster,count,rng)?.rewards.map(u=>u.id)||null;
 }
 window.AUTOCHEST_IDLE_CORE=Object.freeze({tagVfxCatalog,blessingVfxCatalog,tagVfxTriggers,blessingVfxTriggers,BLESSINGS,BLESSING_COST,BLESSING_ODDS,blessingSlots,blessingFor,protectedBlessing,blessingRollStop,setBlessingTarget,rollBlessing,equipBlessing,blessingFarmBonus,blessingRewards,blessedHero,KEY,MAX_LEVEL,ENEMY_LEVEL_CAP,MAX_STARS,MAX_LIMIT_STARS,LIMIT_LEVEL_STEP,limitStars,limitBonusPct,levelCap,limitCost,canLimitBreak,limitBreak,OFFLINE_CAP_MS,FLOOR_RESET_EVENT,START_TICKETS,ECONOMY,DUNGEON_REWARD_MULT,DUNGEON_ENTRY_COST,dungeonTiers,dungeonReward,canEnterDungeon,payDungeonEntry,claimDungeon,
  initial,TUTORIAL_REWARDS,tutorialState,tutorialStart,tutorialPause,tutorialAdvance,maxSquad,defaultCells,fillPlacements,killsNeeded,waveSize,nextEncounter,bossDefeated,waveCleared,stageName,STAGES_PER_FLOOR,floorNumber,bossStars,floorCount,maxStage,floorBossId,nightmareUnlocked,activeRun,nightmareBossCount,nightmareStars,nightmareBossIds,enemySpawnRates,pickEnemyId,canChallengeStage,clearStage,levelCost,shardsNeeded,shardsToMax,ascendCost,
  normalized,costumeDefs,ownsCostume,grantCostume,buyCostume,equipCostume,farmMaxStage,clampFarmStage,farming,battleStage,FARM_GOALS,farmRates,recordFarmWave,smartFarmStage,heroAtStars,defenseStats,defenseEncounterScale,damageType,SKILL_MIN_INTERVAL,skillAttackCount,openingSkillStacks,consumeSkillAttack,explosionCastSeconds,explosionRestSeconds,stats,rinForm,partyHero,teamTagsAllowed,teamSynergies,synergyBonus,isTankHero,isSupportHero,teamHeroStats,power,monster,enemyHero,enemyStats,farmReward,awardFarmKill,bossReward,offlineLoot,spendLevel,ascend,isMaxHero,convertMaxShards,universalShardYield,shardExchangeRate,heroExchangeCost,exchangeOffer,exchangeHero,draw,summonCost,summonOdds,drawDetailed});
})();
