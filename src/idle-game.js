/* AUTOCHEST IDLE v0.14 — autonomous stage combat and SAO progression. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const HEROES=window.AUTOCHEST_CHARACTERS?.HEROES;
const CORE=window.AUTOCHEST_IDLE_CORE;
const EQ=window.AUTOCHEST_EQUIPMENT,RAID=window.AUTOCHEST_RAID;
// The effective hero is immutable for a given star/blessing/side combination.
const combatHeroCache=new WeakMap();
function combatHero(actor){
 if(!actor)return undefined;
 if(actor.id==='__dummy')return actor.trialArmor;
 if(!HEROES[actor.id])return undefined;
 const ally=actor.side==='ally',stars=(ally?actor.progress?.stars:actor.stars)||1,boss=!!actor.boss,blessing=ally?CORE.blessingFor(actor.progress):null;
 const tiger=!!actor.tigerUntil,level=(ally?actor.progress?.level:actor.level)||1,limit=ally?CORE.limitStars(actor.progress):0,form=actor.rinForm,domain=TFT.sukunaDomainActive(actor,stageClock),cached=combatHeroCache.get(actor);
 if(cached&&cached.id===actor.id&&cached.ally===ally&&cached.stars===stars&&cached.boss===boss&&cached.blessing===blessing&&cached.tiger===tiger&&cached.level===level&&cached.limit===limit&&cached.form===form&&cached.domain===domain&&cached.gear===actor.gear)return cached.hero;
 const base=ally?CORE.blessedHero(actor.id==='rin'?{...HEROES.rin,damageType:actor.damageType}:HEROES[actor.id],actor.progress):CORE.enemyHero(HEROES[actor.id],stars,boss);
 let hero={...base,...CORE.defenseStats(base,{level,stars,limitStars:limit},{side:actor.side,boss,tiger,form}),...(domain?{globalRange:true}:{}),...(tiger&&base.passive?.tigerMove?{move:base.passive.tigerMove}:{})};
 if(ally&&actor.gear){hero={...EQ.applyDefense(hero,actor.gear),range:hero.range+actor.gear.range,melee:!TFT.isRanged(base),move:hero.move*(1+actor.gear.move)};}
 combatHeroCache.set(actor,{id:actor.id,ally,stars,boss,blessing,tiger,level,limit,form,domain,gear:actor.gear,hero});return hero;
}
const TFT=window.AUTOCHEST_TFT_COMBAT;
const HeroStats=window.AUTOCHEST_HERO_STATS;
const bearRage=(actor,hero=combatHero(actor))=>TFT.berserkActive(actor,hero);
const bearSpeed=actor=>bearRage(actor)?1+(combatHero(actor).passive.berserkSpeed||0):1;
const EMPTY_BLESSING_FX=Object.freeze({});
const blessingFx=actor=>actor?.side==='ally'?CORE.blessingFor(actor.progress)?.effects||EMPTY_BLESSING_FX:EMPTY_BLESSING_FX;
const VFX=window.AUTOCHEST_VFX;
const DOMAIN_VFX=window.AUTOCHEST_SUKUNA_DOMAIN_VFX;
const SUKUNA_CUTIN_SECONDS=1.2;
let domainPause=0;
function domainArena(){return $(trialContext?'trialArena':'stageViewport');}
function domainPaused(){return domainPause>1e-8&&!backgroundSession&&!document.hidden;}
function syncDomainScene(){
 if(backgroundSession||!DOMAIN_VFX)return;
 const active=!!(trialContext||combat)&&[...fighters,...enemies].some(u=>u.id==='sukuna'&&u.hp>0&&u.alive!==false&&TFT.sukunaDomainActive(u,stageClock));
 DOMAIN_VFX.sync(domainArena(),active,domainPaused());
}
function clearDomainScene(arena=domainArena()){domainPause=0;DOMAIN_VFX?.clear(arena);}
function startDomainPresentation(actor,revived=false){
 if(backgroundSession||document.hidden)return;
 domainPause=SUKUNA_CUTIN_SECONDS;
 pose(actor,true);position(actor);
 DOMAIN_VFX?.start(domainArena(),actor,actorImages(actor).art||HEROES.sukuna.images.art,revived);
 visualEffect('sukunaDomainOpen',actor);
}
function consumeDomainPause(dt){
 if(!domainPause)return false;
 if(backgroundSession||document.hidden){domainPause=0;return false;}
 domainPause=Math.max(0,domainPause-Math.max(0,dt));syncDomainScene();return true;
}
let assetWarmReady=false;
function setText(node,value){const text=String(value);if(node&&node.textContent!==text)node.textContent=text;}
function setWidth(node,value){if(node&&node.style.width!==value)node.style.width=value;}
// Shield is a separate visual layer; its width is based on max HP, not current HP.
function syncShieldBar(actor){
 if(backgroundSession)return;
 const bar=(actor.hpbar||actor.bar)?.parentElement;if(!bar)return;
 const ratio=actor.hp>0&&actor.alive!==false?Math.min(1,Math.max(0,(actor.shield||0)/Math.max(1,actor.maxHp))):0;
 if(actor.shieldBarRatio===ratio)return;
 actor.shieldBarRatio=ratio;
 bar.classList.toggle('shield-visible',ratio>0);
 bar.style.setProperty('--shield-width',(ratio*100)+'%');
}
if(!TFT)throw Error('TFT combat module missing: src/idle-tft-combat.js');
if(!HEROES||!CORE)throw Error('Character and Idle Core modules must be loaded before idle-game.js');
const IDS=Object.keys(HEROES);
const rarityOrder=()=>[...IDS].sort((a,b)=>HEROES[b].cost-HEROES[a].cost);
const partyHero=id=>CORE.partyHero(state,HEROES,id);
const attackTypeLabel=h=>CORE.damageType(h)==='magic'?'MATK':'PATK';
const attackTypeName=h=>CORE.damageType(h)==='magic'?'เวทมนตร์':'กายภาพ';
const attackTypeMark=h=>'<span class="hero-damage-type '+CORE.damageType(h)+'" title="'+attackTypeName(h)+'">'+(CORE.damageType(h)==='magic'?'✦':'⚔')+'</span>';
const isTankHero=CORE.isTankHero;
const isSupportHero=CORE.isSupportHero;
const roleMark=h=>isTankHero(h)?'<span class="hero-role-type tank" title="ป้องกัน" aria-label="ป้องกัน">⛨</span>':isSupportHero(h)?'<span class="hero-role-type support" title="ซัพพอร์ต" aria-label="ซัพพอร์ต">✚</span>':attackTypeMark(h);
const heroNameMarks=h=>'<span class="hero-type-marks">'+roleMark(h)+'</span><span class="hero-name-text">'+escapeText(h.name)+'</span>';
const rarityClass=h=>'rarity-'+h.rarity.toLowerCase();
const rarityBadge=h=>'<span class="rarity-badge '+rarityClass(h)+'">'+h.rarity+'</span>';
if(!IDS.length)throw Error('No SAO heroes registered');
const safe=(fn,alternative)=>{try{return fn()}catch(_){return alternative}};
const fmt=v=>Math.floor(v).toLocaleString('en-US');
const escapeText=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const NAV=window.AUTOCHEST_NAV;
const studioTrialId=new URLSearchParams(location.search).get('studioTrial');
const studioMode=!!studioTrialId&&!!HEROES[studioTrialId];
let loaded=studioMode?null:safe(()=>JSON.parse(localStorage.getItem(CORE.KEY)),null);
let state=CORE.normalized(loaded,HEROES);
if(EQ&&!state.equipment)state.equipment=EQ.fresh();
const run=()=>CORE.activeRun(state),night=()=>state.mode==='nightmare';
 const costumeAssets=new Map();
 const costumeKey=(id,c)=>id+'/'+c;
 const costumeImages=(id,c)=>costumeAssets.get(costumeKey(id,c));
 function heroImages(id,side='ally'){
  const c=state.costumes?.[id]?.equipped;
  return side==='ally'&&c&&CORE.ownsCostume(state,HEROES,id,c)&&costumeImages(id,c)||HEROES[id].images;
 }
 function actorCostume(actor){
  if(actor.side!=='ally')return null;
  // A trial costume is a visual override only, including an explicit original outfit.
  if(Object.hasOwn(actor,'trialCostume'))return costumeImages(actor.id,actor.trialCostume)||(studioMode&&actor.trialCostume?{...HEROES[actor.id].images,id:actor.trialCostume}:null);
  if(trialContext?.id===actor.id)return costumeImages(actor.id,trialContext.costume)||(studioMode&&trialContext.costume?{...HEROES[actor.id].images,id:trialContext.costume}:null);
  const c=state.costumes?.[actor.id]?.equipped;
  return c&&CORE.ownsCostume(state,HEROES,actor.id,c)?costumeImages(actor.id,c)||null:null;
 }
 function actorImages(actor){const h=HEROES[actor.id];return actor.tigerUntil&&h.formImages?h.formImages:actorCostume(actor)||h.images;}
 function costumeFxFor(actor){return actorCostume(actor)?.fx||null;}
 function warmActor(actor){
  if(!assetWarmReady||document.hidden||backgroundSession||!HEROES[actor?.id]||!VFX)return;
  const costume=actorCostume(actor),images=costume||HEROES[actor.id].images;
  VFX.warmAssets([images.idle,images.attack,...Object.values(HEROES[actor.id].formImages||{})]);VFX.preloadActor(HEROES[actor.id],costume?.fx||null,costume?.id||'');
 }
 function warmActiveActors(){if(trial){for(const actor of [...trial.fighters,...trial.enemies])warmActor(actor);}else for(const actor of [...fighters,...enemies])warmActor(actor);}
 function probeCostumeFx(url){
  return new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src=url;});
 }
 function probeCostumeImage(base){
  return new Promise(resolve=>{
   const tryImage=ext=>{const img=new Image();img.onload=()=>resolve(base+'.'+ext);img.onerror=()=>ext==='png'?tryImage('gif'):resolve(null);img.src=base+'.'+ext;};
   tryImage('png');
  });
 }
 function syncCostumeSprites(id){
  for(const actor of fighters)if(actor.id===id){pose(actor,actor.attackUntil>stageClock);warmActor(actor);}
 }
 async function loadCostumeAssets(){
  await Promise.all(IDS.flatMap(id=>CORE.costumeDefs(HEROES,id).map(async def=>{
   const folder='./assets/heroes/'+id+'/costumes/'+def.id+'/';
   const [art,idle,attack]=await Promise.all(['art','idle','attack'].map(slot=>probeCostumeImage(folder+slot)));
   const fx={};
   if(art&&idle&&attack)await Promise.all(Object.entries(def.fx||{}).map(async ([event,config])=>{
    if(!config||typeof config.file!=='string'||!/^[a-z0-9_-]+\.(png|gif|svg|webp)$/i.test(config.file))return;
    const src=folder+'vfx/'+config.file;
    if(await probeCostumeFx(src))fx[event]={...config,src};
   }));
   costumeAssets.set(costumeKey(id,def.id),art&&idle&&attack?{art,idle,attack,fx,id:def.id}:null);
   syncCostumeSprites(id);
  })));
  renderPanels();
  if(skillView&&!$('skillModal').hidden&&skillView.source!=='enemy')openSkill(skillView.id,skillView.source,skillView.unit);
 }
 function costumeHtml(id){
  const defs=CORE.costumeDefs(HEROES,id);if(!defs.length)return '';
  const current=state.costumes?.[id]?.equipped||'',owned=!!state.owned[id];
  return '<section class="costume-section"><h3>👗 คอสตูม</h3><div class="costume-grid">'+
   [{id:'',name:'ชุดดั้งเดิม'},...defs].map(def=>{
    const images=def.id?costumeImages(id,def.id):HEROES[id].images;
    const has=owned&&(!def.id||CORE.ownsCostume(state,HEROES,id,def.id)),active=has&&current===def.id&&!!images;
    const sale=owned&&!has&&Number.isSafeInteger(def.price)&&def.price>0;
    const status=!images?(costumeAssets.has(costumeKey(id,def.id))?'รอไฟล์รูป':'กำลังตรวจรูป'):sale?'ซื้อชุด':!has?'🔒 ยังไม่ได้เป็นเจ้าของ':active?'✓ สวมใส่อยู่':def.id?'สวมใส่':'ถอดคอสตูม';
    return '<div class="costume-item'+(active?' active':'')+'">'+(images?'<img loading="lazy" src="'+escapeText(images.art)+'" alt="">':'<div class="costume-placeholder">👗</div>')+
     '<strong>'+escapeText(def.name||def.id)+'</strong>'+(def.rarity?'<span class="costume-rarity '+(def.rarity==='EPIC'?'epic':def.rarity==='LEGENDARY'?'legendary':'')+'">'+escapeText(def.rarity)+'</span>':'')+(def.price&&!has?'<small class="costume-price">💎 '+fmt(def.price)+'</small>':'')+
     '<button type="button" class="control-btn" data-costume-hero="'+id+'" data-costume-id="'+escapeText(def.id)+'"'+(sale?' data-costume-buy="1"':'')+(!images||(!has&&!sale)||active?' disabled':'')+'>'+status+'</button><button type="button" class="control-btn costume-trial" data-trial-hero="'+id+'" data-trial-costume="'+escapeText(def.id)+'"'+(!images?' disabled':'')+'>▶ ทดลองสกิล</button></div>';
   }).join('')+'</div><small>เปลี่ยนรูปลักษณ์และ VFX ตามชุด · ไม่เปลี่ยนค่าสเตตัส</small></section>';
 }
 let skillView=null;
 function purchaseCostume(id,c){
  const def=CORE.costumeDefs(HEROES,id).find(x=>x.id===c);
  if(!def||!costumeImages(id,c)||CORE.ownsCostume(state,HEROES,id,c))return;
  if(state.rubies<def.price){toast('💎 Rubies ไม่พอ · ต้องใช้ '+fmt(def.price));return;}
  if(!window.confirm('ซื้อ '+def.name+' ของ '+HEROES[id].name+' ในราคา '+fmt(def.price)+' Rubies?'))return;
  if(!CORE.buyCostume(state,HEROES,id,c))return;
  save();renderPanels();
  if(skillView&&!$('skillModal').hidden)openSkill(skillView.id,skillView.source,skillView.unit);
  toast('👗 ซื้อคอสตูมสำเร็จ · กดสวมใส่ได้เลย');
 }
 function selectCostume(id,c){
  if(c&&!costumeImages(id,c)||!CORE.equipCostume(state,HEROES,id,c))return;
  syncCostumeSprites(id);save();renderPanels();
  if(skillView&&!$('skillModal').hidden)openSkill(skillView.id,skillView.source,skillView.unit);
  toast(c?'👗 สวมคอสตูมแล้ว':'👗 กลับชุดดั้งเดิมแล้ว');
 }

let dungeon=null,dungeonTierKey='';
const dungeonName=kind=>kind==='raid'?'เรดบอส · '+raidBossFor(dungeon).name:kind==='gold'?'ดันเจี้ยนทอง':'ดันเจี้ยน EXP';
const floorResetGift=!!loaded&&loaded.version===1&&Number(loaded.floorResetEvent||0)<CORE.FLOOR_RESET_EVENT;
let suppressSave=false;
if(loaded){
 const offlineStage=floorResetGift?Math.max(1,Number(loaded.stage)||1):CORE.battleStage(state);
 const newLoot=CORE.offlineLoot(Number(loaded.lastSaved)||Date.now(),Date.now(),offlineStage,state.offlineTicketMinutes,floorResetGift?'normal':state.mode);
 state.offlineTicketMinutes=newLoot.ticketRemainder;
 state.offlineBank.rubies+=newLoot.rubies;
 state.offlineBank.tickets+=newLoot.tickets;
 state.offlineBank.minutes+=newLoot.minutes;
 state.offlineBank.gold+=newLoot.gold;
 state.offlineBank.exp+=newLoot.exp;
}
let pending=state.offlineBank;
let selected=state.squad[0]||Object.keys(state.owned)[0]||IDS[0];
let skillReturnFocus=null,managementPanel=null,managementFocus=null;
let summonBusy=false,summonTimer=0,lastSummon=null;
let trial=null,trialContext=null,trialReturnFocus=null;
let formationMode=false,shots=[],fireTrails=[];
let allyRevives=new Map(),fallenEnemies=[];
let bossTime=0,combat=null,enemies=[],fighters=[],stageClock=0,respawn=1.8,waveCount=0,travel=0,travelDistance=0,encounters=0,lastFrame=0,lastSave=0,lastHUD=0,toastTimer=0;
let logLines=['✦ เริ่มการผจญภัย SAO IDLE แล้ว!'];
let backgroundSession=null,backgroundTimer=0,frameRequest=0;
const GRID_COLS=6,GRID_ROWS=7,ALLY_START_ROW=4;
const boardPoint=(col,row)=>({x:(col+.5)*100/GRID_COLS,y:(row+.5)*100/GRID_ROWS});
const friendlyCell=(col,row)=>Number.isInteger(col)&&Number.isInteger(row)&&
  col>=0&&col<GRID_COLS&&row>=ALLY_START_ROW&&row<GRID_ROWS;
const cellAtClient=(clientX,clientY)=>{
 const r=$('boardGrid').getBoundingClientRect();
 const col=Math.floor((clientX-r.left)/r.width*GRID_COLS);
 const row=Math.floor((clientY-r.top)/r.height*GRID_ROWS);
 return friendlyCell(col,row)?{col,row}:null;
};
let boardGesture=null,ignoreInspectUntil=0,dragGhost=null,dropHighlight=null;
// Hero-shaped enemies share art and skills with the player's SAO roster.
// Normal enemies unlock with their assigned floor, including former boss-only heroes.
// Floor bosses use the whole registered roster, including boss-only heroes.
const battleStage=()=>CORE.battleStage(state),farming=()=>CORE.farming(state);
let farmRecords={},farmRecordKey='',farmWave=null,farmElapsed=0,farmOptionKey='';
function farmSignature(){
 return JSON.stringify([state.mode,state.squad.map(id=>[id,state.owned[id]?.level,state.owned[id]?.stars,state.placements[id]])]);
}
function syncFarmRecords(){
 const key=farmSignature();if(key!==farmRecordKey){farmRecords={};farmRecordKey=key;}
}
function finishFarmWave(){
 if(!farmWave)return;
 const sample=farmWave;farmWave=null;syncFarmRecords();
 if(sample.key!==farmRecordKey)return;
 CORE.recordFarmWave(farmRecords,sample.stage,Math.max(.1,farmElapsed),sample.kills,state.mode);
 if(state.farmMode==='smart'){
  const next=CORE.smartFarmStage(state,farmRecords);
  if(next!==battleStage()){state.farmStages[state.mode]=next;log('✦ Smart Farm → ด่าน '+next);}
 }
}
function renderFarmControls(){
 const mode=$('farmMode'),stage=$('farmStage'),goal=$('farmGoal');if(!mode||!stage||!goal)return;
 syncFarmRecords();
 const max=CORE.farmMaxStage(state),key=state.mode+':'+max;
 if(key!==farmOptionKey){stage.replaceChildren(...Array.from({length:max},(_,i)=>new Option('ด่าน '+(i+1),String(i+1))));farmOptionKey=key;}
 mode.value=state.farmMode;stage.value=String(CORE.clampFarmStage(state,state.farmStages[state.mode]));goal.value=state.farmGoal;
 mode.disabled=!!dungeon;stage.disabled=!!dungeon||state.farmMode!=='manual';goal.disabled=!!dungeon||state.farmMode!=='smart';
 const s=battleStage(),r=farmRecords[s],rates=CORE.farmRates(r);
 if($('farmQuickSummary'))setText($('farmQuickSummary'),NAV?(state.farmMode==='smart'?'Smart Farm':state.farmMode==='manual'?'ล็อกด่าน '+CORE.clampFarmStage(state,state.farmStages[state.mode]):'เลือกด่าน / Smart'):dungeon?.kind==='raid'?'RAID · '+raidBossFor(dungeon).name:dungeon?'ดันเจี้ยน · '+(dungeon.kind==='gold'?'Gold':'EXP'):state.farmMode==='smart'?'Smart Farm · ด่าน '+s:state.farmMode==='manual'?'ล็อกฟาร์ม · ด่าน '+s:'ดันด่าน · AUTO FARM');
 const leave=$('farmLeaveActivity');if(leave){leave.hidden=!dungeon;leave.disabled=!dungeon;setText(leave,dungeon?.kind==='raid'?'หยุดเรดเพื่อตั้งค่าฟาร์ม':'หยุดดันเจี้ยนเพื่อตั้งค่าฟาร์ม');}
 $('farmStatus').textContent=(farming()?'ฟาร์มด่าน '+s+' · ด่านหลัก '+run().stage+' · ไม่ท้าบอส':'ดันด่าน '+run().stage)+' · '+(state.farmMode==='smart'?'ประเมินจากเวฟจริง':'ไม่เสียค่าเข้า');
 $('farmRates').textContent=rates?'ต่อชั่วโมง (ประมาณจาก '+r.waves+' เวฟ): '+fmt(Math.round(rates.gold*(1+CORE.blessingFarmBonus(state).gold)))+' G · '+fmt(Math.round(rates.exp*(1+CORE.blessingFarmBonus(state).exp)))+' EXP · '+fmt(rates.rubies)+' 💎 · '+rates.tickets.toFixed(1)+' 🎟':'ยังไม่มีตัวอย่าง · รอจบเวฟแรก';
}
const enemyLimit=()=>CORE.waveSize(battleStage());
const waveSlots=[[1,0],[4,0],[2,1],[0,1],[5,1]]; // finite TFT wave formation
const near=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*.65);
const reach=id=>Math.min(41,Math.max(10,HEROES[id].range*8.1+2));
function moveTo(actor,target,r,dt){
 const dx=target.x-actor.x,dy=(target.y-actor.y)*.65,d=Math.hypot(dx,dy);
 if(d<=r+.3){actor.walking=false;return true}
 const step=Math.min(d-r+.4,Math.max(0,(actor.move||80)*dt*.20));
 if(d>0.01){actor.x+=dx/d*step;actor.y+=(dy/d*step)/.65}
 actor.x=Math.max(5,Math.min(95,actor.x));
 actor.y=Math.max(5,Math.min(95,actor.y));
 actor.walking=step>.04;
 return false;
}

// On the original 6x7 board the defending team stays on its own half.
// This lets attackers advance into the battlefield instead of being intercepted at spawn.
const DEFENDER_FRONT_Y=(ALLY_START_ROW+.07)*100/GRID_ROWS; // just inside allied territory
const INVADER_FRONT_Y=(ALLY_START_ROW-.42)*100/GRID_ROWS;   // move past enemy spawn lanes
function defenderApproach(actor,target,t){
 const x=actor.x,y=actor.y;
 if(near(actor,target)>reach(actor.id)+.3)moveTo(actor,target,reach(actor.id),t);
 actor.y=Math.max(DEFENDER_FRONT_Y,actor.y);
 actor.walking=Math.hypot(actor.x-x,actor.y-y)>.045;
 return near(actor,target)<=reach(actor.id)+.3;
}
// Enemy melee units rush to the actual target. Ranged units must first approach
// the front line instead of camping at a spawn tile, then strafe while shooting.
function invaderApproach(foe,target,t){
 const base=HEROES[foe.id],isRanged=TFT.isRanged(base);
 const x=foe.x,y=foe.y;
 const r=reach(foe.id);
 const advancing=foe.y<INVADER_FRONT_Y&&target.y>foe.y+6;
 if(advancing){
  const goal={x:Math.max(9,Math.min(91,target.x)),y:Math.min(INVADER_FRONT_Y+3,target.y-6)};
  moveTo(foe,goal,1.5,t);
 }else{
  const closerRange=isRanged?Math.min(r,23):r;
  moveTo(foe,target,closerRange,t);
  if(isRanged&&near(foe,target)<=closerRange+.35){
   // Active strafing gives ranged attackers visible motion between shots.
   const phase=foe.strideSeed||0;
   const desired=Math.max(12,Math.min(88,target.x+Math.sin(stageClock*1.25+phase*1.8)*8));
   const drift=Math.max(-foe.move*t*.035,Math.min(foe.move*t*.035,desired-foe.x));
   foe.x=Math.max(6,Math.min(94,foe.x+drift));
  }
 }
 foe.walking=Math.hypot(foe.x-x,foe.y-y)>.035;
 // Stop movement briefly for the attack pose, then resume pursuit.
 if(foe.attackUntil>stageClock)foe.walking=false;
 return near(foe,target)<=r+.3;
}
function invaderPatrol(foe,t){
 // If every allied hero is cloaked, search toward the last known frontline.
 const fallback={x:50,y:DEFENDER_FRONT_Y+3};
 if(foe.y<INVADER_FRONT_Y)moveTo(foe,fallback,3,t);
 else foe.walking=false;
}
// Studio Flip X normalizes artwork to face right. Runtime facing is independent of side.
function applyModelFacing(actor){
 if(backgroundSession||!actor.img||!actor.modelAppearance)return;
 const {scale,flip}=actor.modelAppearance,dir=actor.facing||(actor.side==='enemy'?-1:1);
 if(actor.node&&actor.renderedFacing!==dir){actor.node.style.setProperty('--actor-facing',String(dir));actor.renderedFacing=dir;}
 const modelTransform=(dir*(flip.flipX?-scale:scale))+' '+(flip.flipY?-scale:scale);
 if(actor.modelScale!==modelTransform){actor.modelScale=modelTransform;actor.img.style.setProperty('--model-scale',modelTransform);actor.img.style.translate=flip.flipY?'0 '+(-100*scale)+'%':'';}
 const strike=flip.flipX?'-6px':'6px';
 if(actor.strikeLocalX!==strike){actor.strikeLocalX=strike;actor.img.style.setProperty('--strike-local-x',strike);}
}
function faceDirection(actor,dx,threshold=.025){
 if(!Number.isFinite(dx)||Math.abs(dx)<=threshold)return;
 const dir=dx<0?-1:1;
 if(actor.facing!==dir){actor.facing=dir;applyModelFacing(actor);}
}
function faceTarget(actor,target){
 if(target)faceDirection(actor,target.x-actor.x,.30);
}
function pursueFacing(actor,target,hero,dt,side){
 const x=actor.x,result=TFT.pursue(actor,target,hero,dt,side);
 // While striking, keep the last attack direction; otherwise walk facing actual motion.
 if(!(actor.attackUntil>stageClock)){
  if(result.moved)faceDirection(actor,actor.x-x,.008);
  else faceTarget(actor,target);
 }
 return result;
}
function pose(actor,attack){
 if(backgroundSession||!actor.img)return;
 // Explosion uses the attack artwork throughout casting, including paused/frozen casts.
 const casting=HEROES[actor.id]?.effect==='explosion'&&!!actor.castUntil&&!actor.exhausted&&actor.alive!==false&&actor.hp>0;
 const slot=attack||casting?'attack':'idle',image=actorImages(actor)[slot];
 if(actor.sprite!==image){actor.img.src=image;actor.sprite=image}
 const scale=VFX?.modelScale(HEROES[actor.id],slot,actorCostume(actor)?.id||'')??HEROES[actor.id]?.visual?.modelScaleDefaults?.[slot]??1;
 const flip=VFX?.modelFlip?.(HEROES[actor.id],slot,actorCostume(actor)?.id||'')||{};
 actor.modelAppearance={scale,flip};applyModelFacing(actor);
}
// Translate on the compositor instead of restarting a 280ms CSS transition each frame.
let arenaSize={width:0,height:0};
function refreshArenaSize(){
 const arena=$('stageViewport');
 arenaSize={width:arena.clientWidth,height:arena.clientHeight};
 for(const actor of [...fighters,...enemies])position(actor);
 for(const shot of shots)positionShot(shot);
 for(const f of fireTrails)positionFireTrail(f);
}
function setArenaPosition(node,x,y,angle=null,artTransform=''){
 if(backgroundSession||!node)return;
 const px=x*arenaSize.width/100,py=y*arenaSize.height/100;
 const transform='translate3d('+px.toFixed(2)+'px,'+py.toFixed(2)+'px,0) translate(-50%,-50%)'+(angle===null?'':' rotate('+angle+'rad)')+artTransform;
 if(node.style.transform!==transform)node.style.transform=transform;
}
function setShotVisualPosition(node,x,y,angle){
 if(!node)return;
 const offset=VFX?.visualOffset({offsetX:Number(node.dataset.fxOffsetX)||0,offsetY:Number(node.dataset.fxOffsetY)||0},arenaSize)||{x:0,y:0};
 setArenaPosition(node,x+offset.x*100/Math.max(1,arenaSize.width),y+offset.y*100/Math.max(1,arenaSize.height),angle+(Number(node.dataset.fxRotation)||0)*Math.PI/180,VFX?.flipTransform?.({flipX:node.dataset.fxFlipX==='true',flipY:node.dataset.fxFlipY==='true'})||'');
}
function positionShot(shot){const angle=shot.pierce?Math.atan2(shot.pierce.dy*arenaSize.height/TFT.H,shot.pierce.dx*arenaSize.width/TFT.W):shot.target?Math.atan2((shot.target.y-shot.y)*arenaSize.height,(shot.target.x-shot.x)*arenaSize.width):null;setShotVisualPosition(shot.node,shot.x,shot.y,angle||0)}
// Optional system effects never change combat state.
function systemEffect(event,actor){
 if(backgroundSession||!actor)return;
 const spec=VFX?.systemSpec(event);if(spec)renderVfxRegion(spec,actor);
}
function blessingVfx(actor,event,at=actor){
 if(backgroundSession||actor?.side!=='ally'||!VFX?.hasScope('blessing'))return;
 const b=CORE.blessingFor(actor.progress),spec=b&&CORE.blessingVfxTriggers(b).includes(event)&&VFX.scopeSpec('blessing',event);
 if(spec)renderVfxRegion(spec,at);
}
function tagVfx(actor,event,at=actor){
 if(backgroundSession||actor?.side!=='ally'||!VFX?.hasScope('tag')||trialContext)return;
 for(const t of actor.vfxTags||[]){
  if(!t.events.includes(event))continue;
  if(event==='opening'&&t.shieldOnly&&!(actor.shield>0))continue;
  if(event==='heal'&&!t.member||event==='revive'&&!t.member)continue;
  const spec=VFX.scopeSpec('tag',event);if(spec)renderVfxRegion(spec,at);return;
 }
}
function tagVfxFor(id,tags){return tags.filter(t=>t.active&&t.recipients.includes(id)).map(t=>({key:t.id+'-'+t.active.count,events:CORE.tagVfxTriggers(t.active),member:t.members.includes(id),assistedBy:t.assistedBy,shieldOnly:!!t.active.openingShield}));}
function openingScopeVfx(){
 const rin=fighters.find(u=>u.id==='rin'&&u.hp>0);
 if(rin)for(const u of fighters)if(u.hp>0&&(rin.rinForm==='Harmony'||rin.damageType===u.damageType))
  visualEffect(rinEvent(rin,'Blessing'),rin,u.x,u.y);
 if(backgroundSession||(!VFX?.hasScope('tag')&&!VFX?.hasScope('blessing')))return;
 for(const u of fighters)if(u.hp>0&&u.alive!==false){tagVfx(u,'opening');blessingVfx(u,'opening');}
}
function systemStatusActive(actor,event){
 if(actor.hp<=0||actor.alive===false)return false;
 switch(event){
 case 'antiHeal':return TFT.debuffValue(actor,'healDown',stageClock)>0;
 case 'shieldDown':return TFT.debuffValue(actor,'shieldDown',stageClock)>0;
 case 'damageDown':return TFT.debuffValue(actor,'attackDown',stageClock)>0;
 case 'vulnerability':return TFT.debuffValue(actor,'vulnerability',stageClock)>0;
 case 'frozen':return TFT.isFrozen(actor,stageClock);
 case 'taunt':return (actor.tauntUntil||0)>stageClock;
 case 'immune':return TFT.isImmortal(actor,stageClock);
 case 'systemShield':return (actor.shield||0)>0;
 case 'bossAura':return !!actor.boss;
 case 'castingAura':return !!actor.castUntil&&!actor.totsukaCast&&!actor.exhausted;
 default:return false;
 }
}
function syncSystemStatuses(actor){
 if(backgroundSession||!actor?.node)return;
 const specs=VFX?.activeSystemStatuses();if(!specs?.length&&!actor.systemVfx)return;
 const nodes=actor.systemVfx||(actor.systemVfx=new Map());
 for(const [event,node] of nodes)if(!systemStatusActive(actor,event)||!VFX.systemSpec(event)||node.parentElement!==actor.node){disposeVisual(node);nodes.delete(event);}
 for(const [event,spec] of specs){
  if(!systemStatusActive(actor,event))continue;
  let node=nodes.get(event);
  if(!node){
   node=el('span',{class:'image-vfx system-status-vfx'});node.style.animation='none';
   const artSpec={...spec,delayMs:0,airtimeMs:0};
   const region=VFX.geometry(artSpec,arenaSize,{x:0,y:0},null);
   VFX.placeRegion(node,artSpec,region);node.style.left='calc(50% + '+region.left+'px)';node.style.top='calc(50% + '+region.top+'px)';
   actor.node.appendChild(node);nodes.set(event,node);node.dataset.arenaWidth=String(arenaSize.width);
  }else if(node.dataset.arenaWidth!==String(arenaSize.width)){
   const region=VFX.geometry(spec,arenaSize,{x:0,y:0},null);
   node.style.left='calc(50% + '+region.left+'px)';node.style.top='calc(50% + '+region.top+'px)';node.style.width=region.width+'px';node.style.height=region.height+'px';
   const art=node.firstElementChild;if(art){art.style.width=region.width+'px';art.style.height=region.height+'px';}
   node.dataset.arenaWidth=String(arenaSize.width);
  }
 }
}
// Persistent actor-local effect: one node, no per-frame timer or allocations.
function syncSubaruAura(actor){
 if(backgroundSession||!actor.node||actor.id!=='subaru')return;
 let aura=actor.subaruAuraNode;
 if(!actor.subaruImmortal||actor.hp<=0||actor.alive===false){
  if(aura){disposeVisual(aura);actor.subaruAuraNode=null;}return;
 }
 if(aura?.parentElement===actor.node&&aura.dataset.arenaWidth===String(arenaSize.width))return;
 if(aura)disposeVisual(aura);
 const spec=VFX?.getSpec(HEROES.subaru,'subaruImmortal',costumeFxFor(actor),actorCostume(actor)?.id||'');
 if(!spec)return;
 aura=el('span',{class:'image-vfx system-status-vfx subaru-immortal-vfx'});
 aura.style.animation='none';
 const conf={...spec,mode:'point',delayMs:0,airtimeMs:0,loopFrames:true};
 const region=VFX.geometry(conf,arenaSize,{x:0,y:0},null);
 VFX.placeRegion(aura,conf,region);
 aura.style.left='calc(50% + '+region.left+'px)';aura.style.top='calc(50% + '+region.top+'px)';
 aura.dataset.arenaWidth=String(arenaSize.width);actor.node.appendChild(aura);actor.subaruAuraNode=aura;
}
function position(actor){
 if(backgroundSession||!actor?.node)return;
 syncShieldBar(actor);
 setArenaPosition(actor.node,actor.x,actor.y);
 actor.node.classList.toggle('walking',!!actor.walking&&actor.attackUntil<=stageClock);
 actor.node.classList.toggle('frozen',actor.hp>0&&TFT.isFrozen(actor,stageClock)&&!(actor.tsukuyomiUntil>stageClock));
 actor.node.classList.toggle('tsukuyomi',actor.hp>0&&actor.tsukuyomiUntil>stageClock);
 actor.node.classList.toggle('sealed',!!actor.sealed);
 // The floating Sharingan counter was removed; stack state remains in combat only.
 actor.node.classList.toggle('explosion-casting',actor.hp>0&&!!actor.castUntil&&!actor.totsukaCast&&!actor.exhausted);
 actor.node.classList.toggle('explosion-exhausted',actor.hp>0&&!!actor.exhausted);
 actor.node.classList.toggle('cloaked',actor.hp>0&&actor.alive!==false&&actor.cloakUntil>stageClock);
 actor.node.classList.toggle('immortal',TFT.isImmortal(actor,stageClock));
 if(actor.id==='subaru')syncSubaruAura(actor);
 actor.node.classList.toggle('sukuna-domain',actor.hp>0&&TFT.sukunaDomainActive(actor,stageClock));
 if(actor.id==='sukuna'){
  const active=actor.hp>0&&actor.alive!==false&&TFT.sukunaDomainActive(actor,stageClock),immortal=actor.hp>0&&actor.alive!==false&&TFT.isImmortal(actor,stageClock);
  const spec=immortal?VFX?.getSpec(HEROES.sukuna,'sukunaImmortal',costumeFxFor(actor),actorCostume(actor)?.id||''):null;
  DOMAIN_VFX?.actorAura(actor,active,immortal,spec,arenaSize,VFX);
 }
 actor.node.classList.toggle('guard-shield',actor.hp>0&&(actor.shield||0)>0);
 actor.node.classList.toggle('taunting',actor.hp>0&&(actor.tauntUntil||0)>stageClock);
 actor.node.classList.toggle('heal-down',actor.hp>0&&TFT.debuffValue(actor,'healDown',stageClock)>0);
 actor.node.classList.toggle('weakened',actor.hp>0&&TFT.debuffValue(actor,'attackDown',stageClock)>0);
 actor.node.classList.toggle('vulnerable',actor.hp>0&&TFT.debuffValue(actor,'vulnerability',stageClock)>0);
 actor.node.classList.toggle('support-buffed',actor.hp>0&&(TFT.attackBuff(actor,stageClock)>0||TFT.debuffValue(actor,'speedUp',stageClock)>0||bearRage(actor)));
 syncSystemStatuses(actor);
}
// The original AUTOCHEST board is fixed. Movement happens within its 6x7 cells.
function travelScene(){
 $('stageViewport').classList.remove('travelling');
}
function renderGrid(){
 const selectedCell=state.placements?.[selected];
 $('boardGrid').innerHTML=Array.from({length:GRID_ROWS},(_,row)=>
  Array.from({length:GRID_COLS},(_,col)=>{
   const ally=row>=ALLY_START_ROW,enemy=row<=2;
   const occupied=state.squad.find(id=>state.placements?.[id]?.col===col&&state.placements?.[id]?.row===row);
   const current=selectedCell?.col===col&&selectedCell?.row===row;
   const cls='board-cell '+(ally?'ally-cell formation-row-'+row:enemy?'enemy-cell':'mid-cell')+
    (occupied?' occupied-cell':'')+(current?' selected-cell':'');
   return ally?'<button type="button" class="'+cls+'" data-col="'+col+'" data-row="'+row+
    '" aria-label="ช่องทีม คอลัมน์ '+(col+1)+' แถว'+formationRowName(row)+'" title="แถว'+formationRowName(row)+'">'+
    (current?'<span class="board-selected-marker">✦</span>':'')+'</button>':
    '<div class="'+cls+'" aria-hidden="true"></div>';
  }).join('')).join('');
}
function moveHeroToCell(id,col,row){
 if(!state.squad.includes(id)||!friendlyCell(col,row))return false;
 const current=state.placements[id];
 if(current?.col===col&&current?.row===row)return false;
 const swapping=state.squad.find(other=>other!==id&&state.placements[other]?.col===col&&state.placements[other]?.row===row);
 if(swapping&&current)state.placements[swapping]={...current};
 state.placements[id]={col,row};
 for(const unit of fighters){
  const p=state.placements[unit.id];if(!p)continue;
  const target=boardPoint(p.col,p.row);
  if(unit.id===id||unit.id===swapping){
   unit.x=target.x;unit.y=target.y;unit.startX=target.x;
   unit.walking=false;position(unit);
  }
 }
 for(const unit of fighters)applyLiveHeroStats(unit.id);
 selected=id;renderGrid();renderTeam();renderHeroes();renderSelected();updateResources();save('placement');
 toast('♟️ วาง '+HEROES[id].name+' ที่ช่อง '+(col+1)+' / '+(row-3));
 return true;
}
const el=(tag,attrs={},inner='')=>{
 const node=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));
 if(inner)node.innerHTML=inner;
 return node;
};
function save(signal=''){
 if(backgroundSession?.batch){backgroundSession.savePending=true;return;}
 if(studioMode||suppressSave){lastSave=performance.now();return}
 // Do not let an already open tab overwrite a newly rerolled account.
 const stored=safe(()=>JSON.parse(localStorage.getItem(CORE.KEY)),null);
 if(stored?.version===1&&(stored.accountEpoch||'')!==state.accountEpoch){
  suppressSave=true;location.reload();return;
 }
 if(stored?.tutorial&&state.tutorial){const prior=CORE.tutorialState(stored.tutorial,true);if(prior.step>state.tutorial.step)state.tutorial={...prior};else state.tutorial.paid|=prior.paid;}
 const tutorialResult=window.AUTOCHEST_TUTORIAL_UI?CORE.tutorialAdvance?.(state,HEROES,signal,stored?.tutorial):null;
 state.lastSaved=Date.now();
 safe(()=>localStorage.setItem(CORE.KEY,JSON.stringify(state)),null);
 if(tutorialResult&&!document.hidden)window.AUTOCHEST_TUTORIAL_UI?.earned(tutorialResult);
 lastSave=performance.now();
}
function log(msg){
 logLines.unshift(msg);logLines=logLines.slice(0,3);
 if(!backgroundSession)$('battleLog').textContent=logLines.join('   ·   ');
}
function toast(msg){
 if(backgroundSession)return;
 const n=$('toast');n.textContent=msg;n.classList.add('show');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('show'),2300);
}
function teamStats(){
 const tags=CORE.teamSynergies(state,HEROES);return state.squad.map(id=>CORE.teamHeroStats(state,HEROES,id,state.owned[id],tags)).filter(Boolean);
}
// Stage backgrounds: upload matching PNG files under assets/backgrounds.
const STAGE_BACKGROUNDS=[
 './assets/backgrounds/grassland.png',
 './assets/backgrounds/forest.png',
 './assets/backgrounds/iron-valley.png',
 './assets/backgrounds/night-temple.png',
 './assets/backgrounds/sky-castle.png'
];
let stageBackgroundTheme=-1;
function updateStageBackground(stage){
 const theme=CORE.floorNumber(stage)-1,key=dungeon?'dungeon:'+dungeon.kind+(dungeon.kind==='raid'?':'+raidBossFor(dungeon).id:''):state.mode+':'+theme;
 if(key===stageBackgroundTheme)return;
 stageBackgroundTheme=key;
 const arena=$('stageViewport'),src=dungeon?.kind==='raid'?raidBossFor(dungeon).arena:dungeon?'./assets/backgrounds/dungeon-'+dungeon.kind+'.png':CORE.floorBossId(stage,HEROES)==='mamon'?'./assets/backgrounds/mamon-remodel.webp':night()?'./assets/backgrounds/nightmare-floor-'+String(theme+1).padStart(2,'0')+'.png':STAGE_BACKGROUNDS[theme]||('./assets/backgrounds/floor-'+String(theme+1).padStart(2,'0')+'.png');
 arena.classList.toggle('nightmare-arena',!dungeon&&night());
 arena.classList.toggle('gold-dungeon',dungeon?.kind==='gold');arena.classList.toggle('exp-dungeon',dungeon?.kind==='exp');
 // Restore the existing CSS background while the next image is loading or absent.
 arena.style.removeProperty('background-image');
 arena.style.removeProperty('background-size');
 arena.style.removeProperty('background-position');
 arena.style.removeProperty('background-repeat');
 if(!src)return;
 const img=new Image();
 img.onload=()=>{
  if(stageBackgroundTheme!==key)return;
  arena.style.backgroundImage='url('+JSON.stringify(src)+')';
  arena.style.backgroundSize='cover';
  arena.style.backgroundPosition='center';
  arena.style.backgroundRepeat='no-repeat';
 };
 img.src=src;
}
function renderDungeonControls(){
 const type=$('dungeonType'),tier=$('dungeonTier');if(!type||!tier)return;
 const tiers=CORE.dungeonTiers(state,HEROES),key=tiers.map(t=>t.stage+':'+t.unlocked).join('|');
 if(key!==dungeonTierKey){
  const previous=Number(tier.value);tier.replaceChildren(...tiers.map(t=>{const o=new Option('ระดับ '+t.tier+' · '+(t.unlocked?'ผ่าน Normal '+t.stage:'🔒 ผ่าน Normal '+t.stage),String(t.stage));o.disabled=!t.unlocked;return o}));
  tier.value=String(tiers.find(t=>t.stage===previous&&t.unlocked)?.stage||tiers.filter(t=>t.unlocked).at(-1)?.stage||tiers[0]?.stage||5);
  dungeonTierKey=key;
 }
 const kind=type.value,stage=Number(tier.value);
 $('dungeonRemaining').textContent='💎 '+fmt(CORE.DUNGEON_ENTRY_COST)+' / รอบ';
 $('dungeonRepeat').checked=state.dungeonRepeat;
 $('dungeonReward').textContent='ชนะรับ '+fmt(CORE.dungeonReward(kind,stage))+' '+(kind==='gold'?'Gold':'EXP')+' · ค่าเข้า '+fmt(CORE.DUNGEON_ENTRY_COST)+' 💎'+(state.rubies<CORE.DUNGEON_ENTRY_COST?' · รูบี้ไม่พอ':'');
 const active=!!dungeon&&dungeon.kind!=='raid';
 const canSwitch=!!NAV&&!active;
 $('enterDungeonBtn').disabled=studioMode||(canSwitch?false:!!dungeon)||!CORE.canEnterDungeon(state,kind,stage,HEROES);
 setText($('enterDungeonBtn'),active?'กำลังเล่นดันเจี้ยน':dungeon?.kind==='raid'&&canSwitch?'เปลี่ยนเป็นดันเจี้ยน':'⚔ เข้าดันเจี้ยน');
 type.disabled=tier.disabled=canSwitch?false:!!dungeon;
 const stop=$('dungeonStopBtn');if(stop){stop.hidden=!active;stop.disabled=!active;}
 $('dungeonReward').textContent=dungeon?.kind==='raid'?(NAV?'กำลังเล่น Raid · '+$('dungeonReward').textContent+' · ต้องยืนยันหยุดเรดก่อนเริ่ม':'กำลังต่อสู้ RAID BOSS'):dungeon?'ชนะ '+dungeon.wins+' รอบ · รับสะสม '+fmt(dungeon.earned)+' '+(dungeon.kind==='gold'?'Gold':'EXP')+' · จ่าย '+fmt(dungeon.spent)+' 💎 · '+(state.dungeonRepeat?'AUTO REPEAT ON':'จบแล้วกลับด่านหลัก'):$('dungeonReward').textContent;
}
function syncMusicScene(){
 // A wave's travel/respawn remains battle music; resource farming has its own theme.
 const scene=trial?'battle':managementPanel||!$('skillModal').hidden||formationMode?'menu':dungeon?'dungeon':combat?.boss?'boss':state.autoBattle?'battle':'menu';
 window.AUTOCHEST_AUDIO?.setScene?.(scene);
}
function updateResources(){
 if(backgroundSession)return;
 syncMusicScene();
 setText($('goldValue'),fmt(state.gold));
 setText($('expValue'),fmt(state.heroExp));
 setText($('rubyValue'),fmt(state.rubies));
 setText($('ticketValue'),fmt(state.tickets));
 setText($('teamPower'),fmt(CORE.power(state,HEROES)));
 if(EQ)renderRaidStatus();
 const p=run(),stage=battleStage(),bossCount=night()?CORE.nightmareBossCount(stage):1;
 setText($('stageName'),(night()?'☾ NIGHTMARE · ':'')+CORE.stageName(stage));
 updateStageBackground(stage);
 setText($('stageNumber'),fmt(stage)+' / '+fmt(CORE.maxStage(HEROES)));
 if($('floorProgress'))setText($('floorProgress'),(night()?'NM FLOOR ':'FLOOR ')+CORE.floorNumber(stage)+' / '+CORE.floorCount(HEROES));
 const floorBoss=HEROES[CORE.floorBossId(stage,HEROES)];
 if($('floorBossName'))setText($('floorBossName'),floorBoss?'👑 '+floorBoss.name+' · '+'★'.repeat(CORE.bossStars(stage))+(night()?' · บอส '+bossCount+' ตัว':''):'ยังไม่มีบอสประจำชั้น');
 setText($('bestStage'),String(p.stage).padStart(2,'0'));
 if(!NAV){
  setText($('normalModeBtn'),'NORMAL · '+state.stage);
  setText($('nightmareModeBtn'),CORE.nightmareUnlocked(state)?'☾ NIGHTMARE · '+state.nightmare.stage:'🔒 NIGHTMARE · ผ่าน Normal 5');
  $('normalModeBtn').classList.toggle('selected',!dungeon&&!night());$('nightmareModeBtn').classList.toggle('selected',!dungeon&&night());
  $('nightmareModeBtn').disabled=!CORE.nightmareUnlocked(state);
 }else renderModeNavigation();
 const need=CORE.killsNeeded(p.stage);
 setText($('killCounter'),p.kills+' / '+need);
 $('killFill').style.width=Math.min(100,p.kills/need*100)+'%';
 setText($('teamCount'),state.squad.length+' / '+CORE.maxSquad(state.stage));
 setText($('ownedCount'),Object.keys(state.owned).length+' / '+IDS.length);
 setText($('autoBossBtn'),state.autoBoss?'🔄 AUTO BOSS ON':'⏸ AUTO BOSS OFF');
 $('autoBossBtn').classList.toggle('selected',state.autoBoss);
 refreshFormationControls();
 const floorComplete=!CORE.canChallengeStage(p,HEROES);
 $('challengeBtn').disabled=floorComplete||!!combat?.boss||p.kills<need;
 setText($('challengeBtn'),floorComplete?'🏆 ถึงขอบเขตชั้นปัจจุบัน · ฟาร์มต่อ':combat?.boss?'👑 บอสเหลือ '+enemies.length+' ตัว':p.kills<need?'👑 ปลดล็อกบอส '+p.kills+'/'+need:night()?'👑 ท้าบอส '+bossCount+' ตัว!':'👑 ท้าทาย '+(floorBoss?.name||'บอส')+'!');
 $('bossTimer').hidden=!combat?.boss;
 $('fightLabel').classList.toggle('boss-mode',!!combat?.boss);
 setText($('fightLabel'),combat?.boss?'BOSS BATTLE':combat?'WAVE '+waveCount:'WAVE READY');
 if(combat?.boss){setText($('bossCountdown'),Math.max(0,Math.ceil(bossTime)))}
 const farm=CORE.blessingRewards(CORE.farmReward(stage,state.mode),farmWave?.bonus||CORE.blessingFarmBonus(state));
 setText($('farmGain'),'+'+fmt(farm.gold)+' G / +'+fmt(farm.exp)+' EXP / +'+fmt(farm.rubies)+' 💎 · 🎟 '+state.farmTicketKills+'/'+CORE.ECONOMY.killsPerTicket);
 $('autoBossBtn').disabled=!!dungeon||farming();
  if(farming()&&!dungeon){$('autoBossBtn').textContent='🔒 AUTO BOSS OFF · FARM';$('autoBossBtn').classList.remove('selected');$('challengeBtn').disabled=true;$('challengeBtn').textContent='🪙 โหมดฟาร์ม · ไม่ท้าบอส';$('killCounter').textContent=p.kills+' / '+need+' · ด่านหลัก';}
 setText($('farmGainLabel'),dungeon?'รางวัลเมื่อชนะ':'รางวัลต่อศัตรู');
 if(dungeon){
  setText($('stageName'),dungeonName(dungeon.kind));
  setText($('stageNumber'),'ระดับ '+dungeon.tier);
  setText($('floorProgress'),'RESOURCE DUNGEON');
  setText($('floorBossName'),'👑 ผู้พิทักษ์ · ความยากแบบผ่อนปรน');
  setText($('bestStage'),String(state.stage).padStart(2,'0'));
  setText($('killCounter'),'0 / 1');
  $('killFill').style.width=Math.max(0,Math.min(100,(1-(combat?.hp||0)/Math.max(1,combat?.maxHp||1))*100))+'%';
  $('challengeBtn').disabled=false;$('challengeBtn').textContent='↩ ออกจากดันเจี้ยน';
  setText($('fightLabel'),'DUNGEON');
  if(dungeon.kind==='raid'){
   setText($('floorProgress'),'RAID BOSS');setText($('floorBossName'),'👑 '+raidBossFor(dungeon).name+' · '+HEROES[raidBossFor(dungeon).id].subtitle);
   setText($('fightLabel'),'RAID BATTLE');setText($('farmGain'),'เซ็ต'+EQ.SETS[raidBossFor(dungeon).set].name+' ×'+EQ.difficulty(dungeon.tier).drops);setText($('challengeBtn'),'↩ ออกจากเรด');
  }else setText($('farmGain'),'+'+fmt(CORE.dungeonReward(dungeon.kind,dungeon.stage))+' '+(dungeon.kind==='gold'?'Gold':'EXP'));
 }
 renderDungeonControls();renderFarmControls();updateSummonWallet();
 refreshUpgradeAvailability();
 window.AUTOCHEST_TUTORIAL_UI?.refresh();
}
let navigationKey='';
function renderModeNavigation(){
 if(!NAV||!$('modeCurrent')||backgroundSession)return;
 const m=NAV.describe(state,dungeon,{stage:battleStage(),formation:formationMode,nightmareUnlocked:CORE.nightmareUnlocked(state),bossName:dungeon?.kind==='raid'?raidBossFor(dungeon).name:''});
 const key=JSON.stringify([m,state.stage,state.nightmare.stage]);
 if(key===navigationKey)return;navigationKey=key;
 const banner=$('modeCurrent');banner.dataset.mode=m.active;banner.dataset.paused=String(formationMode||!state.autoBattle);
 setText($('modeCurrentName'),m.title);setText($('modeCurrentDetail'),m.detail);setText($('modeCurrentStatus'),m.status);
 setText($('normalModeLabel'),'ด่าน '+state.stage);setText($('nightmareModeLabel'),m.nightmareUnlocked?'ด่าน '+state.nightmare.stage:'🔒 ผ่านด่าน 5');
 $('nightmareModeBtn').disabled=!m.nightmareUnlocked;
 const directoryNightmare=document.querySelector('[data-mode-switch="nightmare"]');
 if(directoryNightmare)directoryNightmare.disabled=!m.nightmareUnlocked;
 const directoryLabel=$('directoryNightmareLabel');if(directoryLabel)setText(directoryLabel,m.nightmareUnlocked?'ดันด่าน Nightmare · ด่าน '+state.nightmare.stage:'🔒 ผ่าน Normal 5 ก่อน');
 for(const tile of document.querySelectorAll('[data-mode-tile]')){
  const active=tile.dataset.modeTile===m.active;tile.dataset.active=String(active);
  if(tile.tagName==='BUTTON')tile.setAttribute('aria-pressed',String(active));
 }
}
function refreshFormationControls(){
 const form=$('formationBtn'),auto=$('autoBattleBtn'),label=$('formationStatus');
 if(!form||!auto||!label)return;
 form.textContent=formationMode?'✅ จัดทัพเสร็จ · เล่นต่อ':'♟️ จัดทัพ (พักการต่อสู้)';
 form.classList.toggle('active',formationMode);
 form.setAttribute('aria-pressed',String(formationMode));
 auto.textContent=state.autoBattle?'⚔️ AUTO ON':'⏸ AUTO OFF';
 const quickFormation=$('formationQuickBtn'),quickAuto=$('autoQuickBtn');
 if(quickFormation){
  quickFormation.textContent=formationMode?'✅ จัดทัพเสร็จ · สู้ต่อ':'♟️ จัดทัพ / วางตัว';
  quickFormation.classList.toggle('editing',formationMode);
  quickFormation.setAttribute('aria-pressed',String(formationMode));
 }
 if(quickAuto){
  quickAuto.textContent=state.autoBattle?'⚔️ AUTO ON':'⏸ AUTO OFF';
  quickAuto.classList.toggle('off',!state.autoBattle);
  quickAuto.setAttribute('aria-pressed',String(state.autoBattle));
 }
 auto.classList.toggle('off',!state.autoBattle);
 auto.setAttribute('aria-pressed',String(state.autoBattle));
 renderModeNavigation();
 const editing=formationMode||!!boardGesture?.active;
 label.textContent=editing?'♟️ พักต่อสู้ชั่วคราว · ปล่อยฮีโร่เพื่อจัดทีม':state.autoBattle?'⚔️ TFT Auto กำลังต่อสู้ · ลากจัดทีมได้เลย':'⏸ ปิด Auto · ยังลากจัดทีมได้';
 label.classList.toggle('editing',editing);
 $('stageViewport').classList.toggle('formation-active',editing);
 const hint=$('swapHelp');
 if(hint)hint.textContent='ลากฮีโร่จากคลังหรือทีมลงสนาม · ลากทับตัวเดิมเพื่อสลับ';
}
function setFormationMode(value){
 formationMode=!!value;
 if(formationMode){
  for(const f of fighters){
   const slot=state.placements?.[f.id];if(!slot)continue;
   const place=boardPoint(slot.col,slot.row);
   f.x=place.x;f.y=place.y;f.walking=false;
   f.attackUntil=0;pose(f,false);position(f);
  }
  toast('♟️ พักการต่อสู้ชั่วคราว · จัดทัพได้เลย');
 }else toast(state.autoBattle?'⚔️ TFT Auto ต่อสู้ต่อแล้ว':'⏸ Auto ยังปิดอยู่');
 refreshFormationControls();renderTeam();syncMusicScene();
}
function syncFormationRoster(signal=''){
 buildFighters(true);renderPanels();save(signal);
}
function swapSquadMember(oldId,newId){
 if(!state.owned[newId]||state.squad.includes(newId)||!state.squad.includes(oldId))return false;
 const index=state.squad.indexOf(oldId),slot=state.placements[oldId];
 state.squad[index]=newId;
 selected=newId;
 if(slot)state.placements[newId]={...slot};
 delete state.placements[oldId];
 CORE.fillPlacements(state,state.placements);
 syncFormationRoster('team');
 toast('↔️ สลับ '+HEROES[oldId].name+' → '+HEROES[newId].name);
 return true;
}
function canLevel(id){
 const p=state.owned[id];if(!p||p.level>=CORE.levelCap(p))return false;
 const need=CORE.levelCost(p.level);
 return state.gold>=need.gold&&state.heroExp>=need.exp;
}
function canStar(id){
 const p=state.owned[id];return !!p&&(p.stars<CORE.MAX_STARS?p.shards>=CORE.shardsNeeded(p.stars)&&state.gold>=CORE.ascendCost(p.stars):CORE.canLimitBreak(state,id,HEROES[id]));
}
function readyUpgrade(id){return canLevel(id)||canStar(id)}
function starReadyLabel(id){
 const p=state.owned[id];return canStar(id)?p.stars>=CORE.MAX_STARS?'✦ ปลดดาวม่วง '+(CORE.limitStars(p)+1):'★ อัป '+(p.stars+1)+' ดาว':'';
}
function progressStars(p,empty=false){
 if(!p)return empty?'☆'.repeat(CORE.MAX_STARS):'';
 const purple=CORE.limitStars(p);return (purple?'<b class="limit-stars">'+'★'.repeat(purple)+'</b>':'')+'★'.repeat(p.stars-purple)+(empty?'☆'.repeat(CORE.MAX_STARS-p.stars):'');
}
function upgradeOptionLabel(id){
 const p=state.owned[id];
 return HEROES[id].rarity+' · '+(state.favorites.includes(id)?'★ ':'')+HEROES[id].name+
  (CORE.isMaxHero(p)?' · MAX':p?' · Lv.'+p.level:' · ล็อก')+(canStar(id)?' · '+starReadyLabel(id):canLevel(id)?' · ↑ Lv.':'');
}
function syncReadyMark(node,id,team=false){
 const star=canStar(id),level=canLevel(id);
 node.classList.toggle('is-upgrade-ready',star||level);
 node.classList.toggle('is-star-ready',star);
 const mark=node.querySelector(team?'.team-ready':'.collection-ready');
 if(mark){
  const label=star?starReadyLabel(id):level?'⬆ อัปเลเวล':'';
  setText(mark,star&&team?'★↑':team&&level?'⬆':label);
  if(mark.title!==label)mark.title=label;if(mark.getAttribute('aria-label')!==label)mark.setAttribute('aria-label',label);
 }
}
function levelBatch(id,maximum=5){
 const p=state.owned[id];if(!p)return {count:0,gold:0,exp:0};
 let gold=state.gold,exp=state.heroExp,paidGold=0,paidExp=0,lvl=p.level,count=0;
 while(count<maximum&&lvl<CORE.levelCap(p)){
  const cost=CORE.levelCost(lvl);
  if(gold<cost.gold||exp<cost.exp)break;
  gold-=cost.gold;exp-=cost.exp;paidGold+=cost.gold;paidExp+=cost.exp;lvl++;count++;
 }
 return {count,gold:paidGold,exp:paidExp};
}
function neededMaterials(price,have,label){return have>=price?'✓ '+label+' พร้อม':'ขาด '+fmt(price-have)+' '+label}
const formationRowName=row=>({4:'หน้า',5:'กลาง',6:'หลัง'})[row]||'';
const synergyRowLabel=t=>t.rows?'แถว'+t.rows.map(formationRowName).join(' / '):'ทุกแถว';
function synergyEffect(t){
 if(t.special)return t.special;
 return [['hp','HP ทั้งทีม'],['openingShield','โล่เริ่มเวฟ (% HP สูงสุด)'],['supportHeal','ฮีลเฉพาะผู้สนับสนุน'],['atk','ATK ทุกประเภท'],['physicalAtk','PATK'],['magicAtk','MATK'],['dotDamage','DMG ต่อเนื่อง'],['dotRecoveryDown','DOT ลดฮีลและการสร้างโล่'],['speed','ความเร็วโจมตี'],['crit','CRIT']].filter(([k])=>t[k]).map(([k,label])=>label+(k==='dotRecoveryDown'?' ':' +')+Math.round(t[k]*100)+(k==='crit'?' จุด%':'%')).concat(t.phoenixRebirth?['สัตว์สวรรค์ทุกตัวคืนชีพ 60% HP แล้วอมตะ 10 วิในชีวิตสุดท้าย']:[]).join(' · ');
}
function renderSynergies(){
 const box=$('teamSynergies');if(!box)return;
 const tags=CORE.teamSynergies(state,HEROES),active=tags.filter(t=>t.active);
 $('synergyCount').textContent=active.length+' แท็กทำงาน';
 box.innerHTML=tags.sort((a,b)=>Number(!!b.active)-Number(!!a.active)||b.effectiveCount-a.effectiveCount).map(t=>{
  const target=t.next?.count||t.active?.count||t.tiers[0].count;
  return '<div class="synergy-row '+(t.active?'synergy-active':'')+'"><div class="synergy-line"><strong>'+t.icon+' '+escapeText(t.name)+'</strong><b>'+t.effectiveCount+'/'+target+(t.active?' ✓':'')+'</b></div>'+
   '<div class="synergy-effect">'+(t.active?escapeText(synergyEffect(t.active)):'ยังไม่ทำงาน')+'</div>'+
   (t.assistedBy?'<small>⚔ อาเธอเรียช่วยเติม +1 ('+t.members.length+' จริง + 1)</small>':'')+
   (t.rows?'<div class="synergy-row-rule">♟ '+synergyRowLabel(t)+' · '+(t.active?'รับโบนัส '+t.recipients.length+'/'+(t.allAllies?state.squad.length:t.members.length)+' ตัว':'นับสมาชิกทุกแถว')+'</div>':'')+
   '<div class="synergy-tier-line">'+t.tiers.map(x=>'<span class="'+(t.active?.count===x.count?'reached':'')+'">'+x.count+' ตัว · '+escapeText(synergyEffect(x))+'</span>').join('')+'</div>'+
   '<div class="synergy-members">'+t.available.map(id=>{const deployed=t.members.includes(id),eligible=t.eligible.includes(id),receives=t.recipients.includes(id);return '<span class="'+(deployed?'deployed ':'')+(receives?'receives ':'')+(deployed&&!eligible?'wrong-row':'')+'" title="'+escapeText(HEROES[id].name+(deployed&&t.rows?' · แถว'+formationRowName(state.placements?.[id]?.row)+' · '+(!eligible?'ผิดแถว ไม่รับโบนัส':receives?'ได้รับโบนัส':'รอเปิดแท็ก'):''))+'"><img loading="lazy" src="'+heroImages(id).art+'" alt="'+escapeText(HEROES[id].name)+'"></span>'}).join('')+'</div>'+
   (t.id==='celestial_beast'?'<small>ลดฮีลและการสร้างโล่จาก DOT ใช้ค่าที่แรงที่สุดของแต่ละสถานะ ไม่บวกกับแหล่งอื่น · รีเฟรชเวลา · เพดาน 95%</small>':'')+
    (t.next?'<small>ขาดอีก '+(t.next.count-t.effectiveCount)+' ตัวสำหรับขั้นถัดไป</small>':'<small>ครบขั้นสูงสุด</small>')+'</div>';
 }).join('');
}
function renderTeam(){
 renderSynergies();
 const magic=state.squad.filter(id=>CORE.damageType(partyHero(id))==='magic').length;
 $('teamDamageMix').innerHTML='<span class="physical">⚔ กายภาพ '+(state.squad.length-magic)+'</span><span class="magic">✦ เวท '+magic+'</span>';
 $('teamSlots').innerHTML=Array.from({length:CORE.maxSquad(state.stage)},(_,i)=>{
  const id=state.squad[i];
  if(!id)return '<button type="button" class="team-slot empty" data-slot="empty" aria-label="ช่องทีมว่าง">＋<small>ว่าง</small></button>';
  const t=partyHero(id),p=state.owned[id],ready=readyUpgrade(id);
  return '<button type="button" class="team-slot '+(selected===id?'active ':'')+
   (ready?'is-upgrade-ready ':'')+(canStar(id)?'is-star-ready ':'')+
   rarityClass(t)+
   '" data-slot="'+id+'" aria-label="เลือก '+escapeText(t.name)+' เลเวล '+p.level+' '+p.stars+' ดาว">'+
   '<span class="team-level">'+(CORE.isMaxHero(p)?'MAX':'Lv.'+p.level)+'</span>'+rarityBadge(t)+
   '<img loading="lazy" src="'+heroImages(id).idle+'" alt="">'+
   '<strong title="'+escapeText(t.name)+'">'+heroNameMarks(t)+'</strong>'+
   '<span class="team-stars" title="'+p.stars+' ดาว'+(CORE.limitStars(p)?' · ดาวม่วง '+CORE.limitStars(p):'')+'">'+progressStars(p)+'</span>'+
   '<span class="team-ready" title="'+(canStar(id)?starReadyLabel(id):'อัปเลเวลได้')+'">'+(canStar(id)?'★↑':'⬆')+'</span></button>';
 }).join('');
}
// Keep the collection at two rows on the standard four-column desktop grid.
const heroPageSize=8;
let heroPage=0, favoritesOnly=false;
function filterHeroes(ids,prefix){
 const q=($('filterQuery'+prefix)?.value||'').trim().toLocaleLowerCase();
 const damageType=$('filterDamage'+prefix)?.value||'',tier=$('filterTier'+prefix)?.value||'',role=$('filterRole'+prefix)?.value||'',tag=$('filterTag'+prefix)?.value||'',status=$('filterStatus'+prefix)?.value||'',sort=$('filterSort'+prefix)?.value||'rarity';
 const tags=CORE.teamSynergies(state,HEROES);
 const memberTags=id=>tags.filter(t=>t.available.includes(id));
 const faction=id=>HEROES[id].faction||(id==='artoria'?'fate':['aqua','megumin'].includes(id)?'konosuba':['asuna','kirito','sinon','lisbeth','deathgun','heathcliff','silica'].includes(id)?'sao':'');
 return ids.filter(id=>{
  if(prefix==='Collection'&&favoritesOnly&&!state.favorites.includes(id))return false;
  const h=partyHero(id),p=state.owned[id],mt=memberTags(id);
  const hay=[id,h.name,h.subtitle,h.role,h.team,h.rarity,attackTypeLabel(h),attackTypeName(h),faction(id),h.faction==='celestial_beast'?'สัตว์สวรรค์':'',...(h.traits||[]),...mt.map(t=>t.name)].join(' ').toLocaleLowerCase();
  return (!q||q.split(/\s+/).every(x=>hay.includes(x)))&&(!damageType||CORE.damageType(h)===damageType)&&(!tier||h.rarity===tier)&&(!role||(role==='สนับสนุน'?isSupportHero(h):role==='ป้องกัน'?isTankHero(h):h.team===role))&&(!tag||faction(id)===tag||mt.some(t=>t.id===tag))&&(!status||(status==='owned'&&p)||(status==='locked'&&!p)||(status==='ready'&&readyUpgrade(id))||(status==='starready'&&canStar(id))||(status==='max'&&CORE.isMaxHero(p))||(status==='unfinished'&&p&&!CORE.isMaxHero(p))||(status==='team'&&state.squad.includes(id)));
 }).sort((a,b)=>{
  const pa=state.owned[a],pb=state.owned[b];
  if(prefix==='Collection'||prefix==='Upgrade'){const fav=Number(state.favorites.includes(b))-Number(state.favorites.includes(a));if(fav)return fav;}
  if(sort==='name')return HEROES[a].name.localeCompare(HEROES[b].name,'th');
  if(sort==='level')return (pb?.level||0)-(pa?.level||0)||HEROES[b].cost-HEROES[a].cost;
  if(sort==='stars')return (pb?.stars||0)-(pa?.stars||0)||HEROES[b].cost-HEROES[a].cost;
  if(sort==='starready')return Number(canStar(b))-Number(canStar(a))||HEROES[b].cost-HEROES[a].cost;
  if(sort==='ready')return Number(readyUpgrade(b))-Number(readyUpgrade(a))||HEROES[b].cost-HEROES[a].cost;
  return HEROES[b].cost-HEROES[a].cost;
 });
}
function createHeroFilters(prefix,host,mode,refresh){
 const tags=CORE.teamSynergies(state,HEROES),tagOptions=new Map([['celestial_beast','🦊 สัตว์สวรรค์']]);
 for(const t of tags)if(!tagOptions.has(t.id))tagOptions.set(t.id,t.name);

 const opt=(items)=>items.map(([v,n])=>'<option value="'+escapeText(v)+'">'+escapeText(n)+'</option>').join('');
 const select=(id,label,items)=>'<select id="'+id+prefix+'" aria-label="'+label+'">'+opt(items)+'</select>';
 const root=el('div',{class:'hero-filter-bar'});
 root.innerHTML='<div class="hero-search-line"><input type="search" id="filterQuery'+prefix+'" placeholder="🔎 ค้นหาชื่อ / ID / แท็ก" aria-label="ค้นหาฮีโร่"><button type="button" class="filter-clear">ล้าง</button></div><div class="hero-filter-grid">'+
  select('filterTier','ระดับ',[['','ทุกเทียร์'],...['LR','UR','SSR','SR','R'].map(x=>[x,x])])+
  select('filterDamage','ประเภทพลังโจมตี',[['','ทุกประเภท ATK'],['physical','⚔ กายภาพ'],['magic','✦ เวทมนตร์']])+
  select('filterRole','อาชีพ',[['','ทุกอาชีพ'],...['นักรบ','เวท','ยิงไกล','ป้องกัน','สนับสนุน'].map(x=>[x,x])])+
  select('filterTag','แท็ก',[['','ทุกแท็ก'],...tagOptions])+
  (mode==='collection'?select('filterStatus','สถานะ',[['','ทุกสถานะ'],['owned','มีแล้ว'],['locked','ยังไม่มี'],['ready','พร้อมอัป'],['starready','⭐ พร้อมอัปดาว'],['unfinished','ยังไม่ MAX'],['max','MAX'],['team','ในทีม']]):'')+
  select('filterSort','เรียงลำดับ',[['rarity','เทียร์สูงก่อน'],['name','ชื่อ A–Z / ก–ฮ'],['level','เลเวลสูงก่อน'],['stars','ดาวสูงก่อน'],['ready','พร้อมอัปก่อน'],['starready','พร้อมอัปดาวก่อน']])+
  '</div><small id="filterCount'+prefix+'" class="hero-filter-count"></small>';
 host.before(root);
 root.addEventListener('input',e=>{if(e.target.matches('input,select'))refresh()});
 root.querySelector('.filter-clear').addEventListener('click',()=>{root.querySelector('input').value='';for(const n of root.querySelectorAll('select'))n.selectedIndex=0;refresh()});
}
function renderHeroes(){
 const ids=filterHeroes(IDS,'Collection'),pages=Math.max(1,Math.ceil(ids.length/heroPageSize));
 const favBtn=$('heroFavoritesToggle');if(favBtn){favBtn.setAttribute('aria-pressed',String(favoritesOnly));favBtn.textContent='★ ตัวโปรด ('+state.favorites.length+')';}
 heroPage=Math.min(heroPage,pages-1);
 if($('filterCountCollection'))$('filterCountCollection').textContent='พบ '+ids.length+' / '+IDS.length+' ตัว'+(ids.length?' · แสดง '+(heroPage*heroPageSize+1)+'–'+Math.min(ids.length,(heroPage+1)*heroPageSize):'');
 const nav=$('heroPageNav');if(nav){nav.hidden=pages<=1;$('heroPageLabel').textContent=(heroPage+1)+' / '+pages;$('heroPrevPage').disabled=heroPage===0;$('heroNextPage').disabled=heroPage>=pages-1;}
 $('heroList').innerHTML=ids.slice(heroPage*heroPageSize,(heroPage+1)*heroPageSize).map(id=>{
  const t=partyHero(id),p=state.owned[id],ready=readyUpgrade(id);
  return '<div class="hero-entry"><button type="button" class="hero-card '+(!p?'locked ':'')+
   (selected===id?'active ':'')+(ready?'is-upgrade-ready ':'')+(canStar(id)?'is-star-ready ':'')+rarityClass(t)+'" data-hero="'+id+'">'+rarityBadge(t)+
   '<img loading="lazy" src="'+heroImages(id).art+'" alt="">'+
   '<strong>'+heroNameMarks(t)+'</strong>'+
   '<span class="collection-level">'+(p?(CORE.isMaxHero(p)?'✓ MAX':'LEVEL '+p.level+(p.level>=CORE.levelCap(p)?' / '+CORE.levelCap(p):'')):'🔒 ไม่ได้ปลดล็อก')+'</span>'+
   '<span class="collection-stars">'+progressStars(p,true)+'</span>'+
   '<span class="collection-ready" title="'+(canStar(id)?starReadyLabel(id):'อัปเลเวลได้')+'">'+(canStar(id)?starReadyLabel(id):'⬆ อัปเลเวล')+'</span></button>'+
   '<button type="button" class="hero-info-btn" data-skill-hero="'+id+'" aria-label="ดูสกิล '+escapeText(t.name)+'">ⓘ</button>'+
   '<button type="button" class="hero-favorite-btn '+(state.favorites.includes(id)?'is-favorite':'')+'" data-favorite-hero="'+id+'" aria-pressed="'+state.favorites.includes(id)+'" title="'+(state.favorites.includes(id)?'นำออกจากตัวโปรด':'ตั้งเป็นตัวโปรด')+'" aria-label="ตัวโปรด '+escapeText(t.name)+'">'+(state.favorites.includes(id)?'★':'☆')+'</button></div>';
 }).join('')||'<p class="hero-filter-empty">ไม่พบฮีโร่ที่ตรงกับตัวกรอง</p>';
}
let studioPage=0,studioFavorites=false,studioPortrait='idle';
const studioPageSize=12;
function studioCard(id,team=false){
 const h=partyHero(id),p=state.owned[id],on=selected===id;
 return '<button type="button" class="studio-hero '+rarityClass(h)+(on?' is-selected':'')+(!p?' is-locked':'')+'" data-studio-hero="'+id+'" aria-pressed="'+on+'" title="'+escapeText(h.name)+'">'+
 '<span class="studio-card-top">'+rarityBadge(h)+(state.squad.includes(id)?'<b class="studio-equipped">✓</b>':'')+'</span><img loading="lazy" decoding="async" src="'+heroImages(id).idle+'" alt="">'+
 '<strong>'+escapeText(h.name)+'</strong><small>'+(p?'Lv.'+p.level+' · '+progressStars(p,true):'ยังไม่มี')+'</small>'+
 (team?'':readyUpgrade(id)?'<span class="studio-ready">↑</span>':'')+'</button>';
}
function renderStudio(){
 if(managementPanel?.id!=='panel-upgrade'||!$('studioRoster'))return;
 const cap=CORE.maxSquad(state.stage),ids=filterHeroes(IDS,'Studio').filter(id=>!studioFavorites||state.favorites.includes(id)),pages=Math.max(1,Math.ceil(ids.length/studioPageSize));
 studioPage=Math.min(studioPage,pages-1);
 setText($('studioTeamCount'),state.squad.length+'/'+cap);setText($('studioOwnedCount'),Object.keys(state.owned).length+'/'+IDS.length);
 setText($('studioPower'),'⚔ '+fmt(CORE.power(state,HEROES)));
 $('studioTeam').innerHTML=Array.from({length:cap},(_,i)=>state.squad[i]?studioCard(state.squad[i],true):'<div class="studio-hero studio-empty"><b>＋</b><small>ว่าง</small></div>').join('');
 $('studioRoster').innerHTML=ids.slice(studioPage*studioPageSize,(studioPage+1)*studioPageSize).map(id=>studioCard(id)).join('')||'<p class="hero-filter-empty">ไม่พบฮีโร่</p>';
 setText($('studioPageLabel'),(studioPage+1)+' / '+pages+' · '+ids.length+' ตัว');
 $('studioPrev').disabled=studioPage===0;$('studioNext').disabled=studioPage>=pages-1;
 $('studioFavorite').setAttribute('aria-pressed',String(studioFavorites));
}
function studioView(mode){const grid=document.querySelector('.hero-studio-grid');if(!grid)return;grid.dataset.studioView=mode;$('studioRosterTab').setAttribute('aria-pressed',String(mode==='roster'));$('studioDetailTab').setAttribute('aria-pressed',String(mode==='detail'));grid.querySelector('.hero-studio-detail').scrollTop=0;}
function studioHeroTools(id){
 return '<div class="studio-hero-tools"><button type="button" data-studio-portrait aria-label="สลับรูปตัวละคร">'+(studioPortrait==='idle'?'ดูภาพอาร์ต':'ดูโมเดล')+'</button><button type="button" data-studio-favorite aria-pressed="'+state.favorites.includes(id)+'" aria-label="ตัวโปรด">'+(state.favorites.includes(id)?'★':'☆')+'</button></div>';
}
let blessingExpanded=false,blessingGuideExpanded=false;
let blessingFilterExpanded=false,blessingFilterSlot=0,blessingRun=null,blessingTimer=0,blessingMessage='',blessingFightersDirty=false;
const blessingCanPay=()=>state.gold>=CORE.BLESSING_COST.gold&&state.heroExp>=CORE.BLESSING_COST.exp;
function stopBlessingRun(message='',refresh=true){
 clearTimeout(blessingTimer);blessingTimer=0;blessingRun=null;blessingMessage=message;
 if(refresh&&!document.hidden&&!backgroundSession){syncBlessingView();updateResources();}
}
function blessingAutoAllowed(id){return !studioMode&&!suppressSave&&!document.hidden&&selected===id&&!!state.owned[id]&&!$('heroDetails').hidden&&!!$('blessingPanel')?.open&&managementPanel?.id==='panel-upgrade'&&!managementPanel.hidden}
function blessingAfterRoll(id){blessingFightersDirty=true;save();syncBlessingView();updateResources();}
function blessingStatusText(r){return r?'กำลังสุ่มสล็อต '+(r.slot+1)+' · '+r.count+' ครั้ง · ใช้ Gold '+fmt(r.count*CORE.BLESSING_COST.gold)+' / EXP '+fmt(r.count*CORE.BLESSING_COST.exp):blessingMessage;}
function syncBlessingView(){
 const panel=$('blessingPanel'),p=state.owned[selected];if(!panel||!p)return;
 const cfg=CORE.blessingSlots(p),active=CORE.blessingFor(p),running=!!blessingRun,can=blessingCanPay();
 const setText=(n,v)=>{if(n&&n.textContent!==String(v))n.textContent=v;};
 setText(panel.querySelector('[data-blessing-summary]'),(active?.name||'ยังไม่มีพร')+' · '+cfg.slots.filter(Boolean).length+'/2');
 const bonus=CORE.blessingFarmBonus(state);
 setText(panel.querySelector('[data-blessing-bonus]'),'ทีมฟาร์ม: Gold +'+Math.round(bonus.gold*100)+'% · EXP +'+Math.round(bonus.exp*100)+'%');
 panel.querySelectorAll('.blessing-slot').forEach((node,i)=>{
  const b=CORE.BLESSINGS[cfg.slots[i]],on=!!b&&cfg.active===i;
  const cls='blessing-slot '+(b?b.rarity:'empty')+(on?' equipped':'');
  if(node.className!==cls)node.className=cls;
  setText(node.querySelector('small'),'สล็อต '+(i+1)+' · '+(b?b.rarity.toUpperCase():'ว่าง'));
  setText(node.querySelector('strong'),b?.name||'ยังไม่มีพร');
  setText(node.querySelector('p'),b?.description||'รีเพื่อรับพร');
  const equip=node.querySelector('[data-blessing-equip]'),roll=node.querySelector('[data-blessing-roll]');
  setText(equip,on?'✓ ใช้งาน':'เลือกใช้');if(equip)equip.disabled=!b||on||running;if(roll)roll.disabled=!can||running;
 });
 const filter=$('blessingFilter');
 if(filter){
  const slot=blessingFilterSlot,targets=cfg.targets[slot];
  setText(filter.querySelector('[data-blessing-target-count]'),targets.length+' เป้าหมาย');
  filter.querySelectorAll('[data-blessing-filter-slot]').forEach(n=>{
   const i=Number(n.dataset.blessingFilterSlot);setText(n,'สล็อต '+(i+1)+' · '+cfg.targets[i].length+' พร');n.setAttribute('aria-pressed',String(i===slot));n.disabled=running;
  });
  filter.querySelectorAll('[data-blessing-target]').forEach(n=>{n.checked=targets.includes(n.dataset.blessingTarget);n.disabled=running;});
  const status=filter.querySelector('.blessing-run-status'),label=blessingStatusText(blessingRun);
  if(status){setText(status,label);status.hidden=!label;}
  const start=filter.querySelector('[data-blessing-start]'),stop=filter.querySelector('[data-blessing-stop]');
  if(start){start.dataset.blessingStart=String(slot);start.hidden=running;start.disabled=running||!can||!targets.length;}
  if(stop)stop.hidden=!running;
 }
 const hero=partyHero(selected),stats=CORE.teamHeroStats(state,HEROES,selected,p);
 if(stats){
  HeroStats.sync($('heroDetails'),HeroStats.rows(CORE.blessedHero(hero,p),stats));
  const skillList=$('heroDetails').querySelector('.studio-skill-summary ul');if(skillList){const html=studioSkillLines(selected,hero,p,stats).map(line=>'<li>'+escapeText(line)+'</li>').join('');if(skillList.innerHTML!==html)skillList.innerHTML=html;}
  for(const [step,next] of [[p.level<CORE.levelCap(p)?'level':null,{...p,level:p.level+1}],[p.stars<CORE.MAX_STARS?'star':null,{...p,stars:p.stars+1}]]){
   if(!step)continue;
   const n=CORE.teamHeroStats(state,HEROES,selected,next),fields=$('heroDetails').querySelectorAll('[data-blessing-stat-preview="'+step+'"] b');
   if(n){setText(fields[0],'+'+fmt(n.hp-stats.hp));setText(fields[1],'+'+fmt(n.atk-stats.atk));}
  }
 }
}

function scheduleBlessingRoll(){clearTimeout(blessingTimer);blessingTimer=setTimeout(()=>runBlessingStep(),220);}
function runBlessingStep(){
 const r=blessingRun;if(!r||r.phase!=='running')return;
 if(!blessingAutoAllowed(r.id)){stopBlessingRun('หยุดอัตโนมัติเมื่อออกจากหน้าพร',false);return;}
 const p=state.owned[r.id],cfg=CORE.blessingSlots(p),key=cfg.slots[r.slot];
 if(!cfg.targets[r.slot].length){stopBlessingRun('ไม่มีพรเป้าหมาย');return;}
 const reason=CORE.blessingRollStop(p,r.slot);
 if(reason==='target'){stopBlessingRun('พบพรเป้าหมาย '+CORE.BLESSINGS[key].name+' · รี '+r.count+' ครั้ง');return;}
 if(!blessingCanPay()){stopBlessingRun('Gold หรือ EXP ไม่พอ · รี '+r.count+' ครั้ง');return;}
 const b=CORE.rollBlessing(state,r.id,r.slot,Math.random,key);if(!b){stopBlessingRun('หยุด: ไม่สามารถรีพรได้');return;}
 r.count++;blessingAfterRoll(r.id);
 const result=CORE.blessingRollStop(state.owned[r.id],r.slot);
 if(result==='target'){stopBlessingRun('พบพรเป้าหมาย '+b.name+' · รี '+r.count+' ครั้ง');toast('✦ พบพรเป้าหมาย '+b.name);return;}
 scheduleBlessingRoll();
}
function startBlessingRun(slot){
 if(blessingRun||![0,1].includes(slot)||!blessingAutoAllowed(selected))return;
 const cfg=CORE.blessingSlots(state.owned[selected]);if(!cfg.targets[slot].length){toast('ติ๊กเลือกพรเป้าหมายก่อน');return;}
 blessingRun={id:selected,slot,count:0,phase:'running'};blessingMessage='';runBlessingStep();
}
function blessingSearchHtml(id,cfg,can){
 const slot=blessingFilterSlot,targets=cfg.targets[slot],r=blessingRun?.id===id?blessingRun:null;
 const status=blessingStatusText(r);
 return '<details id="blessingFilter" class="blessing-filter"'+(blessingFilterExpanded||r?' open':'')+'><summary>⌕ สุ่มหาพรอัตโนมัติ <small data-blessing-target-count>'+targets.length+' เป้าหมาย</small></summary><div class="blessing-filter-body"><p class="blessing-note">เลือกสล็อตและติ๊กได้หลายพร · พบพรใดพรหนึ่งที่เลือกจะหยุดทันที · Auto รีทับทุกพรที่ไม่ตรงเป้าหมาย รวม Legendary / Mythic · รีมือจะถามก่อนทับพรระดับสูง</p>'+
  '<div class="blessing-filter-tabs">'+[0,1].map(i=>'<button type="button" data-blessing-filter-slot="'+i+'" aria-pressed="'+(slot===i)+'" '+(r?'disabled':'')+'>สล็อต '+(i+1)+' · '+cfg.targets[i].length+' พร</button>').join('')+'</div>'+
  '<div class="blessing-targets">'+Object.keys(CORE.BLESSING_ODDS).map(t=>'<section class="blessing-target-group '+t+'"><h4>'+t.toUpperCase()+'</h4>'+Object.values(CORE.BLESSINGS).filter(b=>b.rarity===t).map(b=>'<label><input type="checkbox" data-blessing-target="'+b.id+'" '+(targets.includes(b.id)?'checked':'')+' '+(r?'disabled':'')+'><span><b>'+escapeText(b.name)+'</b><small>'+escapeText(b.description)+'</small></span></label>').join('')+'</section>').join('')+'</div>'+
  '<p class="blessing-run-status" role="status"'+(!status?' hidden':'')+'>'+escapeText(status)+'</p>'+
  '<div class="blessing-filter-tabs">'+'<button type="button" data-blessing-stop'+(!r?' hidden':'')+'>■ หยุดสุ่ม</button><button type="button" data-blessing-start="'+slot+'" '+(r?'hidden ':'')+(!targets.length||!can||r?'disabled':'')+'>▶ สุ่มจนเจอเป้าหมาย</button>'+'</div><p class="blessing-note">หยุดเมื่อปิดหน้าพร สลับตัวละคร สลับแท็บ หรือทรัพยากรหมด · ค่ารีเท่าเดิมทุกครั้ง</p></div></details>';
}
function blessingHtml(id){
 const p=state.owned[id];if(!p)return '';
 const cfg=CORE.blessingSlots(p),active=CORE.blessingFor(p),cost=CORE.BLESSING_COST,can=state.gold>=cost.gold&&state.heroExp>=cost.exp;
 const bonus=CORE.blessingFarmBonus(state);
 return '<details class="blessing-panel" id="blessingPanel"'+(blessingExpanded?' open':'')+'><summary><span>✦ พรประจำตัว</span><small data-blessing-summary>'+escapeText(active?active.name:'ยังไม่มีพร')+' · '+cfg.slots.filter(Boolean).length+'/2</small></summary><div class="blessing-content"><p class="blessing-note">เก็บ 2 พร · ใช้ 1 พร · ผลในการต่อสู้ถัดไป · รีทับเฉพาะสล็อตที่เลือก</p>'+
  '<div class="blessing-slots">'+cfg.slots.map((key,i)=>{const b=CORE.BLESSINGS[key],on=!!b&&cfg.active===i;return '<section class="blessing-slot '+(b?b.rarity:'empty')+(on?' equipped':'')+'"><small>สล็อต '+(i+1)+' · '+(b?b.rarity.toUpperCase():'ว่าง')+'</small><strong>'+escapeText(b?b.name:'ยังไม่มีพร')+'</strong><p>'+escapeText(b?b.description:'รีเพื่อรับพร')+'</p><div class="blessing-actions"><button type="button" data-blessing-equip="'+i+'" '+(!b||on||blessingRun?'disabled':'')+'>'+(on?'✓ ใช้งาน':'เลือกใช้')+'</button><button type="button" data-blessing-roll="'+i+'" '+(!can||blessingRun?'disabled':'')+'>↻ รีพร</button></div></section>'}).join('')+'</div>'+
  '<p class="blessing-note">ต่อครั้ง 🪙 '+fmt(cost.gold)+' · EXP '+fmt(cost.exp)+'</p><p class="blessing-note" data-blessing-bonus>ทีมฟาร์ม: Gold +'+Math.round(bonus.gold*100)+'% · EXP +'+Math.round(bonus.exp*100)+'%</p>'+
  blessingSearchHtml(id,cfg,can)+
  '<details class="blessing-guide" id="blessingGuide"'+(blessingGuideExpanded?' open':'')+'><summary>ⓘ คู่มือพรทั้งหมด · '+Object.keys(CORE.BLESSINGS).length+' พร</summary>'+
  '<p class="blessing-note">สุ่มระดับก่อน แล้วสุ่มพรในระดับนั้นเท่า ๆ กัน · ไม่มีการันตี · หลบหลีกสูงสุด 75% · ลดการโจมตีสะสมช่วยให้ใช้สกิลเร็วขึ้นตามจังหวะโจมตีจริง · ไม่มีคูลดาวน์ขั้นต่ำร่วม · พร Gold/EXP นับสมาชิกลงสนาม ณ เริ่มเวฟฟาร์ม แม้ตายระหว่างเวฟ · ไม่รวมบอส ดันเจี้ยน หรือออฟไลน์</p>'+
  Object.entries(CORE.BLESSING_ODDS).map(([rarity,odds])=>'<section class="blessing-guide-group '+rarity+'"><h4>'+rarity.toUpperCase()+' · '+odds+'% <small>('+odds/10+'% ต่อพร)</small></h4>'+Object.values(CORE.BLESSINGS).filter(b=>b.rarity===rarity).map(b=>'<div><b>'+escapeText(b.name)+'</b><span>'+escapeText(b.description)+'</span></div>').join('')+'</section>').join('')+'</details></div></details>';
}
function studioSkillLines(id,hero,p,stats,tags=CORE.teamSynergies(state,HEROES)){
 const effective=CORE.blessedHero(hero,p);
 const lines=[...skillDescription(effective),...HeroStats.skillNotes(effective,stats)];
 if(p){
  const active=tags.filter(t=>t.active&&t.recipients.includes(id)),blocked=tags.filter(t=>t.active&&t.members.includes(id)&&!t.eligible.includes(id));
  if(active.length)lines.push('โบนัสแท็ก: '+active.map(t=>t.name+' ('+synergyEffect(t.active)+')').join(' · '));
  if(blocked.length)lines.push('ไม่ได้รับโบนัส: '+blocked.map(t=>t.name+' ('+synergyRowLabel(t)+')').join(' · '));
  const blessing=CORE.blessingFor(p);if(blessing)lines.push('พร '+blessing.name+' · '+blessing.description);
 }
 return lines;
}
const HERO_GEAR_PAGE=24;
let heroGearPicker={hero:'',slot:'',main:'all',availability:'all',tier:'all',page:0,item:''};
const heroGearSlotName=slot=>slot==='weapon'?'อาวุธ':'เกราะ';
const heroGearAsset=x=>'./assets/raid/'+escapeText(x.set)+'/'+x.slot+'.webp';
function heroGearValue(k,n){return Number(n.toFixed(2))+(k==='range'?' ช่อง':'%');}
function heroGearSubHtml(x){
 return x.subs.map(([k,n])=>{
  const base=EQ.value(1,false,k),total=EQ.value(n,false,k),up=n-1;
  return '<div class="hero-gear-subrow'+(up?' boosted':'')+'"><div><strong>'+escapeText(EQ.STATS[k][0])+'</strong><small>'+heroGearValue(k,base)+(up?' + '+heroGearValue(k,total-base):' · ค่าพื้นฐาน')+'</small></div><div class="hero-gear-subvalue"><b>+'+heroGearValue(k,total)+'</b><span class="hero-gear-upcount'+(up?' boosted':'')+'">อัป '+up+' ครั้ง</span></div></div>';
 }).join('');
}
function heroGearIcon(x,owner,current){
 const label=heroGearSlotName(x.slot)+' · '+EQ.SETS[x.set].name+' T'+EQ.gearTier(x)+' +'+x.plus+' · '+EQ.STATS[x.main][0];
 return '<button type="button" class="hero-gear-icon" data-tier="'+EQ.gearTier(x)+'" aria-label="'+escapeText(label)+(owner?' · '+escapeText(HEROES[owner]?.name||owner):'')+'" aria-pressed="'+current+'" data-hero-gear-act="inspect" data-item="'+x.id+'"><img loading="lazy" alt="" src="'+heroGearAsset(x)+'"><span class="hero-gear-icon-level">+'+x.plus+'</span><span class="gear-tier-badge">T'+EQ.gearTier(x)+'</span>'+(x.favorite?'<span class="hero-gear-icon-favorite" title="ติดดาว">★</span>':'')+(x.locked?'<span class="hero-gear-icon-lock" title="ล็อก">🔒</span>':'')+(owner?'<span class="hero-gear-icon-owner" title="'+escapeText(HEROES[owner]?.name||owner)+'">ใส่อยู่</span>':'')+'<span class="hero-gear-icon-stat">'+escapeText(EQ.STATS[x.main][0])+'</span></button>';
}
function heroGearDetail(x,id,busy){
 const e=state.equipment,owner=EQ.owner(e,x.id),current=owner===id,dis=busy?' disabled':'';
 const used=x.subs.reduce((sum,s)=>sum+s[1]-1,0);
 return '<article class="hero-gear-detail" data-tier="'+EQ.gearTier(x)+'"><div class="hero-gear-detail-title"><img alt="" src="'+heroGearAsset(x)+'"><div><strong>'+heroGearSlotName(x.slot)+' · '+escapeText(EQ.SETS[x.set].name)+' · T'+EQ.gearTier(x)+' <em>+'+x.plus+'</em></strong><small>'+(owner?'สวมใส่: '+escapeText(HEROES[owner]?.name||owner):'อยู่ในคลังส่วนกลาง')+'</small></div><button type="button" aria-label="'+(x.locked?'ปลดล็อก':'ล็อก')+'" data-hero-gear-act="lock" data-item="'+x.id+'">'+(x.locked?'🔒':'🔓')+'</button><button type="button" aria-label="'+(x.favorite?'ยกเลิกดาว':'ติดดาว')+'" data-hero-gear-act="favorite" data-item="'+x.id+'">'+(x.favorite?'★':'☆')+'</button></div>'+
 '<div class="hero-gear-main"><small>ออฟหลัก</small><strong>'+escapeText(raidStatText(x.main,EQ.mainValue(x)))+'</strong></div><div class="hero-gear-subheading"><strong>ออฟรอง</strong><small>อัปแล้ว '+used+' / 5 ครั้ง</small></div><div class="hero-gear-subrows">'+heroGearSubHtml(x)+'</div>'+
 '<div class="hero-gear-actions"><button type="button" class="hero-gear-primary" data-hero-gear-act="'+(current?'unequip':'equip')+'" data-slot="'+x.slot+'" data-item="'+x.id+'"'+dis+'>'+(current?'ถอดอุปกรณ์':owner?'ย้ายมาใส่':'สวมใส่')+'</button><button type="button" data-hero-gear-act="enhance" data-item="'+x.id+'"'+(busy||x.plus>=15||state.gold<EQ.upgradeCost(x)?' disabled':'')+'>'+(x.plus>=15?'MAX +15':'ตีบวก · '+fmt(EQ.upgradeCost(x))+' G')+'</button><button type="button" data-hero-gear-act="sell" data-item="'+x.id+'"'+(!EQ.canSell(e,x)?' disabled':'')+'>ขาย · '+fmt(EQ.saleValue(x))+' G</button></div></article>';
}
function heroEquipmentHtml(id){
 if(!EQ||!state.equipment||!state.owned[id]||studioMode)return '';
 const e=state.equipment,slots=e.equipped[id]||{},busy=dungeon?.kind==='raid';
 if(heroGearPicker.hero!==id)heroGearPicker={hero:id,slot:'',main:'all',availability:'all',tier:'all',page:0,item:''};
 const p=heroGearPicker,gear=EQ.bonuses(e,id);
 const setBonus=[gear.damage?'ความเสียหาย +'+Math.round(gear.damage*100)+'%':'',gear.penetration?'เจาะเกราะ '+Math.round(gear.penetration*100)+'%':'',gear.blockBonus?'ลดความเสียหายเพิ่มเมื่อบล็อก '+Math.round(gear.blockBonus*100)+'%':''].filter(Boolean).join(' · ');
 let list='';
 if(p.slot){
  const owners=new Map();for(const [hero,loadout] of Object.entries(e.equipped))for(const item of Object.values(loadout))if(item)owners.set(item,hero);
  const filtered=e.items.filter(x=>x.slot===p.slot&&(p.main==='all'||x.main===p.main)&&(p.tier==='all'||EQ.gearTier(x)===Number(p.tier))&&(p.availability==='all'||(p.availability==='free'?!owners.has(x.id):owners.has(x.id))));
  const max=Math.max(0,Math.ceil(filtered.length/HERO_GEAR_PAGE)-1);p.page=Math.max(0,Math.min(p.page,max));
  const page=filtered.slice(p.page*HERO_GEAR_PAGE,(p.page+1)*HERO_GEAR_PAGE);
  const active=page.find(x=>x.id===p.item)||page[0];p.item=active?.id||'';
  list='<div class="hero-gear-picker"><div class="hero-gear-head"><strong>คลัง'+heroGearSlotName(p.slot)+'</strong><button type="button" data-hero-gear-act="close">ปิด</button></div>'+
   '<div class="hero-gear-filters"><label>ออฟหลัก <select data-hero-gear-filter><option value="all">ทั้งหมด</option>'+EQ.MAIN[p.slot].map(k=>'<option value="'+k+'"'+(p.main===k?' selected':'')+'>'+escapeText(EQ.STATS[k][0])+'</option>').join('')+'</select></label><label>สถานะ <select data-hero-gear-availability>'+[['all','ทั้งหมด'],['free','ยังไม่ได้ใส่'],['equipped','สวมใส่อยู่']].map(([v,t])=>'<option value="'+v+'"'+(p.availability===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label><label>ระดับของ <select data-hero-gear-tier><option value="all">ทุกระดับ</option>'+EQ.DIFFICULTIES.map(d=>'<option value="'+d.tier+'"'+(String(d.tier)===p.tier?' selected':'')+'>T'+d.tier+'</option>').join('')+'</select></label></div>'+
   '<div class="hero-gear-workspace"><div class="hero-gear-inventory"><div class="hero-gear-grid">'+(page.map(x=>heroGearIcon(x,owners.get(x.id),x.id===p.item)).join('')||'<p>ไม่มีอุปกรณ์ตามตัวกรอง</p>')+'</div>'+
   '<div class="hero-gear-pages"><button type="button" data-hero-gear-act="prev"'+(p.page===0?' disabled':'')+'>ก่อนหน้า</button><span>'+(p.page+1)+' / '+(max+1)+' · '+fmt(filtered.length)+' ชิ้น</span><button type="button" data-hero-gear-act="next"'+(p.page>=max?' disabled':'')+'>ถัดไป</button></div></div>'+
   (active?heroGearDetail(active,id,busy):'<div class="hero-gear-detail hero-gear-empty">เลือกอุปกรณ์จากคลัง</div>')+'</div></div>';
 }
 return '<section class="hero-gear-panel" data-hero-gear-panel><div class="hero-gear-head"><h4>อุปกรณ์สวมใส่</h4><small>คลังส่วนกลาง '+fmt(e.items.length)+' / '+fmt(EQ.CAP)+'</small></div>'+
  '<div class="hero-gear-slots">'+['weapon','armor'].map(slot=>{
   const x=EQ.item(e,slots[slot]);
   return '<button type="button" class="hero-gear-slot" aria-pressed="'+(p.slot===slot)+'" data-hero-gear-act="choose" data-slot="'+slot+'"><span class="hero-gear-slot-picture"'+(x?' data-tier="'+EQ.gearTier(x)+'"':'')+'>'+ (x?'<img alt="" src="'+heroGearAsset(x)+'"><b>+'+x.plus+'</b>':'<span aria-hidden="true">'+(slot==='weapon'?'⚔':'🛡')+'</span>')+'</span><span class="hero-gear-slot-label"><strong>'+heroGearSlotName(slot)+'</strong><small>'+(x?escapeText(EQ.SETS[x.set].name)+' · T'+EQ.gearTier(x)+' · '+escapeText(raidStatText(x.main,EQ.mainValue(x))):'ช่องว่าง · เลือกใส่')+'</small></span></button>';
  }).join('')+'</div><p class="hero-gear-bonus">'+(setBonus?'✓ โบนัสเซ็ต: '+escapeText(setBonus):'โบนัสเซ็ต: ต้องใส่อาวุธและเกราะเซ็ตเดียวกัน')+'</p>'+
  (busy?'<small>หยุดเรดก่อนเปลี่ยนอุปกรณ์หรือตีบวก</small>':'')+list+'</section>';
}
function performHeroGearAction(id,act,itemId,slot){
 if(!EQ||!state.equipment||!state.owned[id]||studioMode)return false;
 const e=state.equipment,x=EQ.item(e,itemId),p=heroGearPicker,busy=dungeon?.kind==='raid';
 if(busy&&['equip','unequip','enhance'].includes(act))return false;
 if(act==='unequip')return EQ.unequip(e,id,slot);
 if(!x||p.hero!==id||x.slot!==p.slot)return false;
 if(act==='equip'){
  const owner=EQ.owner(e,itemId);if(owner===id)return false;
  if(owner&&!window.confirm('ย้ายอุปกรณ์จาก '+(HEROES[owner]?.name||owner)+' มาให้ '+(HEROES[id]?.name||id)+'?'))return false;
  return EQ.equip(e,state.owned,id,itemId);
 }
 if(act==='enhance')return EQ.enhance(state,itemId);
 if(act==='lock'){x.locked=!x.locked;return true;}
 if(act==='favorite'){x.favorite=!x.favorite;return true;}
 if(act==='sell'&&EQ.canSell(e,x)&&window.confirm('ขายอุปกรณ์นี้?'))return EQ.sell(state,itemId);
 return false;
}
function refreshHeroGear(){
 const n=$('heroDetails').querySelector('[data-hero-gear-panel]');
 if(n)n.outerHTML=heroEquipmentHtml(selected);
 document.querySelector('.hero-studio-grid')?.classList.toggle('gear-expanded',!!heroGearPicker.slot&&heroGearPicker.hero===selected);
}
function handleHeroGearClick(ev){
 const b=ev.target.closest('[data-hero-gear-act]');if(!b||b.disabled)return;
 const act=b.dataset.heroGearAct,p=heroGearPicker;if(p.hero!==selected)return;
 if(act==='choose'&&Object.hasOwn(EQ.MAIN,b.dataset.slot)){
  p.slot=b.dataset.slot;p.main='all';p.availability='all';p.tier='all';p.page=0;p.item=state.equipment.equipped[selected]?.[p.slot]||'';
  if(p.item){const index=state.equipment.items.filter(x=>x.slot===p.slot).findIndex(x=>x.id===p.item);p.page=Math.max(0,Math.floor(index/HERO_GEAR_PAGE));}
  refreshHeroGear();return;
 }
 if(act==='inspect'){p.item=b.dataset.item;refreshHeroGear();return;}
 if(act==='close'||act==='prev'||act==='next'){
  if(act==='close')p.slot='';else p.page+=act==='prev'?-1:1;
  refreshHeroGear();return;
 }
 if(!performHeroGearAction(selected,act,b.dataset.item,b.dataset.slot)){toast('ไม่สามารถเปลี่ยนอุปกรณ์ได้');return;}
 if(act==='sell')p.item='';
 if(blessingRun)stopBlessingRun('',false);
 for(const f of fighters)if(f.alive)applyLiveHeroStats(f.id);
 save();renderPanels();
}
function renderSelected(){
 const blessingScroll=$('blessingFilter')?.querySelector('.blessing-targets')?.scrollTop||0;
 if($('blessingPanel'))blessingExpanded=$('blessingPanel').open;if($('blessingGuide'))blessingGuideExpanded=$('blessingGuide').open;if($('blessingFilter'))blessingFilterExpanded=$('blessingFilter').open;
 const id=selected,hero=partyHero(id),p=state.owned[id],box=$('heroDetails');
 document.querySelector('.hero-studio-grid')?.classList.toggle('gear-expanded',!!p&&!!heroGearPicker.slot&&heroGearPicker.hero===id);
 if(blessingRun?.id===id&&box.querySelector('#blessingPanel')){syncBlessingView();return;}
 if(!hero){box.textContent='แตะฮีโร่ในทีมเพื่อดูข้อมูล';return}
 if(!p){
  const baseProgress={level:1,stars:1},baseStats=CORE.teamHeroStats(state,HEROES,id,baseProgress),baseHero=CORE.blessedHero(hero,baseProgress);
  box.innerHTML='<div class="upgrade-hero-header"><img src="'+heroImages(id)[studioPortrait]+'" alt=""><div>'+
   '<h4>'+escapeText(hero.name)+' '+rarityBadge(hero)+'</h4><span class="upgrade-lock">🔒 ยังไม่ได้อัญเชิญ</span>'+
   '<p>'+escapeText(hero.subtitle||'')+'</p>'+studioHeroTools(id)+'</div></div>'+
   '<div class="upgrade-empty">ค่าสถานะพื้นฐาน · เลเวล 1 / ดาว 1</div>'+
   HeroStats.render(HeroStats.rows(baseHero,baseStats),'upgrade-stat-row')+
   '<button type="button" id="openSkillBtn" class="inspect-skill-btn">ⓘ ดูสกิลทั้งหมด</button>'+starUpgradeHtml(hero,1);
  return;
 }
 const tags=CORE.teamSynergies(state,HEROES),stats=CORE.teamHeroStats(state,HEROES,id,p,tags),nextLv=p.level<CORE.levelCap(p)?
  CORE.teamHeroStats(state,HEROES,id,{...p,level:p.level+1},tags):stats;
 const nextStar=p.stars<CORE.MAX_STARS?
  CORE.teamHeroStats(state,HEROES,id,{...p,stars:p.stars+1},tags):stats;
 const atMax=p.level>=CORE.levelCap(p),atStarMax=p.stars>=CORE.MAX_STARS;
 const cost=CORE.levelCost(p.level),starNeed=CORE.shardsNeeded(p.stars),starGold=CORE.ascendCost(p.stars);
 const lvGood=canLevel(id),starGood=canStar(id),batch=levelBatch(id,5);
 const inTeam=state.squad.includes(id),full=state.squad.length>=CORE.maxSquad(state.stage);
 const lvPct=Math.round((p.level-1)/(CORE.levelCap(p)-1)*100);
 const starPct=atStarMax?100:Math.min(100,Math.round(p.shards/starNeed*100));
 const shardMissing=Math.max(0,starNeed-p.shards);
 box.innerHTML='<div class="upgrade-hero-header"><img src="'+heroImages(id)[studioPortrait]+'" alt=""><div class="upgrade-identity">'+
  '<h4>'+escapeText(hero.name)+' '+rarityBadge(hero)+'</h4>'+
  '<p>'+escapeText(id==='rin'?'ซัพพอร์ต':hero.team)+' · '+attackTypeName(hero)+' · '+escapeText(hero.skill)+'</p>'+
  '<div class="upgrade-badges"><span>Lv.'+p.level+' / '+CORE.levelCap(p)+'</span>'+
  '<span class="gold-stars">'+progressStars(p,true)+'</span>'+
  (inTeam?'<span class="equipped-tag">⚔️ ในทีม</span>':'<span class="reserve-tag">สำรอง</span>')+'</div>'+
  studioHeroTools(id)+'</div></div>'+
  HeroStats.render(HeroStats.rows(CORE.blessedHero(hero,p),stats),'upgrade-stat-row')+heroEquipmentHtml(id)+
  (atMax?'<div class="upgrade-max-notice">✓ LEVEL MAX · Lv.'+CORE.levelCap(p)+'</div>':'<section class="upgrade-step">'+
   '<div class="upgrade-step-heading"><div><span class="step-num">1</span><strong>เพิ่มเลเวล</strong></div>'+
   '<span class="upgrade-current">Lv.'+p.level+' / '+CORE.levelCap(p)+'</span></div>'+
   '<div class="upgrade-progress"><i style="width:'+lvPct+'%"></i></div>'+
   '<p class="upgrade-benefit" data-blessing-stat-preview="level">'+(atMax?'🏅 เลเวลสูงสุดแล้ว':
     'เลเวลถัดไป: HP <b>+'+fmt(nextLv.hp-stats.hp)+'</b> · '+attackTypeLabel(hero)+' <b>+'+fmt(nextLv.atk-stats.atk)+'</b>')+'</p>'+
   (atMax?'<div class="upgrade-max-notice">✅ เลเวลสูงสุดแล้ว</div>':
   '<div class="upgrade-materials"><span id="levelGoldStatus" class="'+(state.gold>=cost.gold?'enough':'missing')+'">🪙 Gold '+fmt(state.gold)+' / '+fmt(cost.gold)+'</span>'+
   '<span id="levelExpStatus" class="'+(state.heroExp>=cost.exp?'enough':'missing')+'">🔹 EXP '+fmt(state.heroExp)+' / '+fmt(cost.exp)+'</span></div>'+
   '<p id="levelResourceHint" class="upgrade-hint">'+(lvGood?'✅ วัตถุดิบครบ เพิ่มเลเวลได้เลย':
     'ต้องการ '+neededMaterials(cost.gold,state.gold,'Gold')+' และ '+neededMaterials(cost.exp,state.heroExp,'EXP'))+'</p>')+
   '<div class="upgrade-action-row"><button type="button" id="levelHeroBtn" class="upgrade-primary"'+(!lvGood?' disabled':'')+'>'+
   (atMax?'LEVEL MAX':'⬆ อัปเลเวล +1')+'</button>'+
   '<button type="button" id="levelFiveBtn" class="upgrade-secondary"'+(!batch.count?' disabled':'')+'>'+
   (atMax?'MAX':'อัปต่อเนื่อง ×'+batch.count+'/5')+'</button></div>'+
  '</section>')+
  (atStarMax?limitBreakHtml(id,p):'<section class="upgrade-step star-step">'+
   '<div class="upgrade-step-heading"><div><span class="step-num">2</span><strong>เพิ่มดาวฮีโร่</strong></div>'+
   '<span class="upgrade-current gold-stars">'+progressStars(p,true)+'</span></div>'+
   '<div class="upgrade-progress star-progress"><i style="width:'+starPct+'%"></i></div>'+
   '<p class="upgrade-benefit" data-blessing-stat-preview="star">'+(atStarMax?'🌟 ดาวสูงสุดแล้ว':
     'ดาวถัดไป: HP <b>+'+fmt(nextStar.hp-stats.hp)+'</b> · '+attackTypeLabel(hero)+' <b>+'+fmt(nextStar.atk-stats.atk)+'</b>')+'</p>'+
   starUpgradeHtml(hero,p.stars)+
   (atStarMax?'<div class="upgrade-max-notice">✅ ครบ 5 ดาวแล้ว</div>':
    '<div class="upgrade-materials"><span id="starShardStatus" class="'+(p.shards>=starNeed?'enough':'missing')+'">🧩 ชิ้นส่วน '+fmt(p.shards)+' / '+fmt(starNeed)+'</span>'+
    '<span id="starGoldStatus" class="'+(state.gold>=starGold?'enough':'missing')+'">🪙 Gold '+fmt(state.gold)+' / '+fmt(starGold)+'</span></div>'+
    '<p id="rankResourceHint" class="upgrade-hint">'+(starGood?'✅ ชิ้นส่วนครบ เพิ่มดาวได้เลย':
     shardMissing?'ยังขาดชิ้นส่วน '+shardMissing+' ชิ้น — อัญเชิญตัวซ้ำเพื่อสะสม':'ขาด Gold '+fmt(Math.max(0,starGold-state.gold)))+'</p>')+
   '<button type="button" id="rankHeroBtn" class="star-upgrade-button"'+(!starGood?' disabled':'')+'>'+
   (atStarMax?'★ ดาวสูงสุด':'⭐ เพิ่มเป็น '+(p.stars+1)+' ดาว')+'</button>'+
  '</section>')+
  '<div class="upgrade-footer-actions"><button type="button" id="deployHeroBtn" class="deploy-action"'+'>'+
   (inTeam?'↩ ถอนเข้าตัวสำรอง':full?'ทีมเต็ม · ถอนสมาชิกก่อน':'⚔️ เพิ่มเข้าทีม')+'</button>'+
   '<button type="button" id="openSkillBtn" class="inspect-skill-btn">ⓘ ดูสกิลทั้งหมด</button></div>'+blessingHtml(id)+costumeHtml(id);
 const actions=box.querySelector('.upgrade-footer-actions');const header=box.querySelector('.upgrade-hero-header');if(actions&&header)header.after(actions);
 const statRow=box.querySelector('.upgrade-stat-row');if(statRow)statRow.insertAdjacentHTML('afterend','<details class="studio-skill-summary"><summary>✦ '+escapeText(hero.skill)+'</summary><ul>'+studioSkillLines(id,hero,p,stats,tags).map(line=>'<li>'+escapeText(line)+'</li>').join('')+'</ul></details>');
 const targetList=$('blessingFilter')?.querySelector('.blessing-targets');if(targetList)targetList.scrollTop=blessingScroll;
}
function limitBreakHtml(id,p){
 const n=CORE.limitStars(p),cap=CORE.levelCap(p),max=n>=CORE.MAX_LIMIT_STARS;
 const bonus=CORE.limitBonusPct(p),nextBonus=CORE.limitBonusPct({...p,limitStars:n+1});
 const attack=CORE.damageType(partyHero(id))==='magic'?'พลังโจมตีเวท':'พลังโจมตีกายภาพ';
 const c=CORE.limitCost(p,HEROES[id]),ready=CORE.canLimitBreak(state,id,HEROES[id]),atCap=p.level>=cap;
 return '<section class="upgrade-step limit-step"><div class="upgrade-step-heading"><div><span class="step-num">2</span><strong>ปลดขีดจำกัด · ดาวม่วง</strong></div><span class="upgrade-current">'+progressStars(p,true)+'</span></div>'+
 '<div class="upgrade-progress limit-progress"><i style="width:'+(n/CORE.MAX_LIMIT_STARS*100)+'%"></i></div>'+
 '<p class="upgrade-benefit">ดาวม่วง '+n+' / '+CORE.MAX_LIMIT_STARS+' · เพดาน Lv.'+cap+(max?'':' → Lv.'+(cap+CORE.LIMIT_LEVEL_STEP))+' · สกิล 5 ดาวคงเดิม</p>'+
 '<p class="upgrade-benefit">โบนัสสะสม HP สูงสุดและ'+attack+' +'+bonus+'%'+(max?'':' → +'+nextBonus+'%')+'</p>'+
 (max?'<div class="upgrade-max-notice">✓ ปลดขีดจำกัดครบ 5 ขั้น · Lv.'+cap+'</div>':
 '<div class="upgrade-materials"><span id="limitLevelStatus" class="'+(atCap?'enough':'missing')+'">Lv.'+p.level+' / '+cap+'</span>'+
 '<span id="limitShardStatus" class="'+(state.universalShards>=c.shards?'enough':'missing')+'">🧩 เศษรวม '+fmt(state.universalShards)+' / '+fmt(c.shards)+'</span>'+
 '<span id="limitGoldStatus" class="'+(state.gold>=c.gold?'enough':'missing')+'">🪙 Gold '+fmt(state.gold)+' / '+fmt(c.gold)+'</span></div>'+
 '<p id="limitResourceHint" class="upgrade-hint">'+(ready?'พร้อมปลดเพดาน':!atCap?'เพิ่มเลเวลให้ถึง '+cap+' ก่อน':'ต้องมีเศษรวมและ Gold ครบ')+'</p>'+
 '<button type="button" id="rankHeroBtn" class="star-upgrade-button limit-upgrade-button"'+(!ready?' disabled':'')+'>✦ ดาวม่วง '+(n+1)+' · ปลด Lv.'+(cap+CORE.LIMIT_LEVEL_STEP)+'</button>')+
 '</section>';
}
function starPerkLabel(step){
 let label=step.label.replace(/\bSPD\b/g,'ความเร็วโจมตี').replace(/\bMOVE\b/g,'ความเร็วเคลื่อนที่');
 if(step.patch?.triggerEvery&&!step.patch?.passive?.warShield)label=label.replace(/ทุก\s*\d+\s*ครั้ง/g,'ทุก '+CORE.skillAttackCount(step.patch)+' ครั้ง');
 if(step.patch?.castSeconds)label=label.replace(/ร่าย(เวท)?\s*[\d.]+\s*วินาที/g,(_,v)=>'ร่าย'+(v||'')+' '+CORE.explosionCastSeconds(step.patch)+' วินาที');
 if(step.patch?.passive?.explosionRestSeconds)label=label.replace(/พัก\s*[\d.]+\s*วินาที/g,'พัก '+CORE.explosionRestSeconds(step.patch.passive.explosionRestSeconds)+' วินาที');
 return label;
}
function starUpgradeHtml(hero,stars=1){
 const upgrades=(hero.starUpgrades||[]).filter(step=>step.star>=2);
 if(!upgrades.length)return '';
 return '<div class="star-perks"><strong>✦ STAR AWAKENING · โบนัสสะสม</strong>'+upgrades.map(step=>'<div class="star-perk '+(stars>=step.star?'unlocked':'locked-perk')+'"><b>'+step.star+'★</b><span>'+escapeText(starPerkLabel(step))+'</span><small>'+(stars>=step.star?'✓':'🔒')+'</small></div>').join('')+'</div>';
}
function skillDescription(t,enemy=false){
 if(t.passive?.returnByDeath)return [
  'โจมตีปกติ: หมัด 100% PATK · ไม่มีสกิล Active',
  'Return by Death: เมื่อเสียชีวิตจริง คืนชีพเพื่อนร่วมทีมที่ล้มอยู่ทั้งหมด HP 100% ไม่รวมตัวเอง · 1 ครั้งต่อการต่อสู้ แม้สุบารุได้รับการชุบชีวิตอีกครั้ง',
  'ไม่ฮีลผู้ที่ยังมีชีวิต · ไม่ข้ามสถานะห้ามคืนชีพหรือการตายถาวร',
  ...(t.passive.returnByDeathImmortal?['5★: อมตะตั้งแต่เริ่มสู้ จนเพื่อนร่วมทีมล้มพร้อมกันอย่างน้อย 3 ตัว · เมื่อหมดแล้วไม่กลับมาในรอบนี้'+(enemy?' · ศัตรูที่มีเพื่อนไม่ถึง 3 ตัวจะไม่เปิดอมตะ':'')]:[])
 ];
 if(t.effect==='raidImu')return [
  'Shadow Impact: เวท 100% MATK รอบเป้าหมาย รัศมี 110 px',
  'Void Spear: เวท 180% MATK ทะลวงแนวตรง',
  'Shadow Prison: เวท 140% MATK รอบเป้าหมาย รัศมี 150 px · จองจำ 1.25 วิ (บอสครึ่งหนึ่ง)',
  'Royal Barrier: โล่ 10% HP สูงสุด · อัตราบล็อกเพิ่ม 35 จุดเปอร์เซ็นต์นาน 5 วิ',
  'Retaliation: บล็อกพื้นฐาน 25% ลดดาเมจ 50% · เมื่อบล็อกการโจมตีโดยตรงสำเร็จ สวนกลับเวท 125% MATK รอบต้นทาง · คูลดาวน์ 3 วิ',
  'Sovereign Aura: HP ≤30% โจมตีเวท 170% MATK ทั้งสนามครั้งเดียว · ATK +30% · บล็อกเพิ่ม 15 จุดเปอร์เซ็นต์จนจบเรด',
  'สกิลหมุนทุก 3 การโจมตี (ทุก 2 เมื่อคลั่ง) · ทุก 30 วิ ATK +10% สะสม · จำกัดเวลา 120 วิ'
 ];
 if(t.effect==='raidSaitama')return [
  'Normal Punch: AOE รอบเป้าหมาย 100% PATK · รัศมี 135 px',
  'Rapid Punch: AOE แนวหมัด 5 ฮิต × 40% PATK ต่อเป้าหมาย',
  'Shockwave: AOE แนวตรง 180% PATK · ทะลุหลายเป้าหมาย',
  'Ground Impact: AOE รอบตัว 200% PATK · ชะงักการโจมตี 0.65 วิ',
  'Serious Punch: ชาร์จ 2 วิ · AOE แนวตรงกว้าง 300% PATK',
  'Ultimate Aura: HP ≤30% ระเบิดรอบตัว 150% PATK ครั้งเดียว · ATK +35% · ความเร็วโจมตี +25%',
  'สกิลสลับทุก 3 การโจมตี (ทุก 2 เมื่อคลั่ง) · ทุก 30 วิ ATK +10% สะสม · จำกัดเวลา 120 วิ'
 ];
 if(t.effect==='raidMilim')return [
  'Energy Shot: ยิงกระสุนเวท 100% ATK',
  'ทุก 3 จังหวะ: Dragon Wave 180% MATK ทะลุแนวเส้นตรง หรือ Ground Burst 200% MATK รอบเป้าหมาย',
  'HP ไม่เกิน 70%: เพิ่ม Meteor 220% MATK โจมตีหลายเป้าหมาย และ Dragon Barrier โล่ 15% HP สูงสุด',
  'HP ไม่เกิน 30%: Ultimate Aura เพิ่ม ATK 35% และความเร็วโจมตี 25% จนจบเรด · สกิลทุก 2 จังหวะ',
  'ทุก 30 วิ เพิ่มพลังโจมตีอีก 10% แบบบวกสะสม · จำกัดเวลา 120 วิ'
 ];
 if(t.effect==='fuga'){const p=t.passive;return [
  'คอมโบกายภาพ 6 จังหวะ: ฟัน 1 → 1 → 2 → 2 → 3 → 4 · ทุกฮิตคริแยกกัน',
  'Dismantle 100% ATK · Double Slash 75% × 2 · Cleave 180% (เจาะ P.DEF '+Math.round(p.cleavePenetration*100)+'%) · Slaughter ฟันหมู่ตามพื้นที่ VFX 60% × '+p.slaughterHits+' ต่อเป้าหมาย',
  'ฟูกะ: ครบ 6 จังหวะ (1×2, 2×2, 3×1, 4×1) จึงใช้ได้ · เวท '+Math.round(t.skillPower*100)+'% ATK รอบเป้าหมาย '+p.fugaRadius+' ช่อง · ติดคริได้',
  ...(!enemy?['แท็กราชาคำสาป: เพิ่มอัตราคริติคอลทั้งทีม 20 จุดเปอร์เซ็นต์']:[])
 ];}

 if(t.effect==='dragonNova'){
  const p=t.passive,pct=n=>Math.round(100*n)+'%',form=enemy?'Harmony':t.form||'Harmony';
  const names={Solar:'สุริยัน',Lunar:'จันทรา',Harmony:'สมดุล'};
  const power=pct(t.skillPower),count=CORE.skillAttackCount(t);
  const solar='☀️ ร่างสุริยัน: เพื่อนร่วมทีมสายกายภาพมากกว่าสายเวท · แท็กกายภาพ · เพิ่ม PATK ให้รินและเพื่อนสายกายภาพ '+pct(p.aura)+' · โจมตีและระเบิดเป็นกายภาพ · Dragon Nova '+power+' PATK + '+pct(p.store)+' ของ HP ที่เป้าหมายเสียจากดาเมจกายภาพของเพื่อน';
  const lunar='🌙 ร่างจันทรา: เพื่อนร่วมทีมสายเวทมากกว่าสายกายภาพ · แท็กเวท · เพิ่ม MATK ให้รินและเพื่อนสายเวท '+pct(p.aura)+' · โจมตีและระเบิดเป็นเวท · Dragon Nova '+power+' MATK + '+pct(p.store)+' ของ HP ที่เป้าหมายเสียจากดาเมจเวทของเพื่อน';
  const harmony='☯ ร่างสมดุล: จำนวนเพื่อนสายกายภาพและเวทเท่ากัน (รวม 0 ต่อ 0) · ได้ทั้งสองแท็ก · เพิ่ม ATK ให้รินและเพื่อนทั้งสองสาย '+pct(p.balancedAura)+' · โจมตีและระเบิดเป็นเวท · Dragon Nova '+power+' MATK + '+pct(p.balancedStore)+' ของ HP ที่เพื่อนทำให้เป้าหมายนั้นเสียด้วยดาเมจทั้งสองสาย';
  return [
   (enemy?'ร่างศัตรู PvE: สมดุล · เวท · ไม่มีบัฟ/แท็กทีม':'ร่างตามทีมปัจจุบัน: '+names[form]+' · '+(form==='Solar'?'กายภาพ':'เวท')),
   ...(enemy?['☯ Dragon Nova '+power+' MATK + '+pct(p.balancedStore)+' ของ HP ที่เพื่อนฝ่ายเดียวกันทำให้เป้าหมายเสียด้วยดาเมจทั้งสองสาย']:['พาสซีฟ — มังกรสองขั้ว: เลือกร่างจากจำนวนเพื่อนร่วมทีมตอนจัดทีม ไม่นับริน · ทั้งสามร่างมีผลดังนี้',solar,lunar,harmony]),
   'โจมตีปกติ: ยิงมุกติดตามเป้าหมายเดี่ยว 100% ของพลังโจมตีตามร่าง · ระยะ '+t.range+' ช่อง · ติดคริติคอลได้',
   'Dragon Nova (ทุกร่าง): การโจมตีครั้งที่ '+count+' ใช้สกิลแทนการยิงปกติ · ติดตราศัตรูที่ยังมีชีวิตทุกตัวทั่วสนาม '+p.seconds+' วิ · สะสมความเสียหายแยกตามเป้าหมายและชนิดดาเมจจริงตามร่าง',
   'สะสมเฉพาะ HP ที่เสียจากเพื่อนฝ่ายเดียวกัน ไม่รวมความเสียหายที่โล่รับหรือดาเมจของรินเอง · ตราระเบิดเมื่อครบเวลาเฉพาะเป้าหมายที่ยังมีชีวิต · พลังพื้นฐานติดคริได้และผ่านการคำนวณเกราะตามชนิดดาเมจ ส่วนพลังสะสมไม่คำนวณเกราะหรือคริซ้ำ · ไม่ทะลุโล่หรืออมตะตามปกติ',
   ...(p.echo?['5★: ระเบิดซ้ำหลัง '+p.echoDelay+' วิ ถ้าเป้าหมายยังมีชีวิตและระเบิดแรกสร้างพลังได้ · '+pct(p.echo)+' ของพลังระเบิดครั้งแรกก่อนหักโล่ โดยไม่สุ่มคริซ้ำ']:['ปลด 5★: เพิ่มระเบิดซ้ำ (ดูโบนัสดาวด้านล่าง)'])
  ];
 }
 if(t.passive?.tigerFormSeconds){const p=t.passive,n=CORE.skillAttackCount(t);return [
 'ร่างมนุษย์: โจมตี DOT เวททะลุศัตรูทุกตัวในแนวเส้นตรงทุก '+p.humanTickSeconds+' วิ (ก่อนบัฟความเร็ว) ระยะสูงสุด '+t.range+' ช่องจากตัวผู้โจมตี · ฮิตแรก '+Math.round(p.humanDotBase*100)+'% MATK · เพิ่ม '+Math.round(p.humanDotPerStack*100)+' จุด% ต่อสแต็ก สูงสุด '+p.humanStackCap+' สแต็ก',
 'แต่ละจังหวะที่โดนศัตรูอย่างน้อยหนึ่งตัว นับสแต็กและชาร์จเพียง 1 ครั้ง (ไม่คูณตามจำนวนเป้า) · สร้างโล่ '+(p.humanShieldRate*100).toFixed(1)+'% HP สูงสุดต่อฮิต · โล่จากการตีเพิ่มได้จนถึง '+Math.round(p.humanShieldCap*100)+'% HP สูงสุด · สแต็กสะสมข้ามเป้าหมายจนตายหรือจบเวฟ/บอส',
 'ครบ '+p.humanGuardHits+' ฮิต: ยั่วยุและลดดาเมจกายภาพ '+Math.round(p.humanPhysicalReduction*100)+'% นาน '+p.humanGuardSeconds+' วิ · ไม่ลดเวท · เริ่มนับฮิตใหม่แต่เก็บสแต็กดาเมจ',
 ...(p.meiPermanentPhysicalReduction?['ลดดาเมจกายภาพ '+Math.round(p.meiPermanentPhysicalReduction*100)+'% ตลอดเวลาทั้งสองร่าง · เมื่อบัฟยั่วยุร่างมนุษย์ทำงาน ใช้ค่าลด '+Math.round(p.humanPhysicalReduction*100)+'% แทน ไม่ซ้อนกัน · ไม่ลดเวท']:[]),
 'สกิลยั่วยุร่างมนุษย์ครบ '+p.humanTransformSkills+' ครั้ง: แปลงร่างพยัคฆ์ทันที '+p.tigerFormSeconds+' วิ · ไม่ฟื้น HP ไม่เพิ่ม HP สูงสุด · เพิ่มโล่ '+Math.round(p.humanTransformShieldRate*100)+'% HP สูงสุด (ถูกลดได้ด้วยดีบัฟลดโล่) · กลับร่างแล้วเริ่มสะสมใหม่ได้',
 'ตายครั้งแรกในเวฟ/บอส: บังคับคืนชีพเป็นพยัคฆ์ ไม่สนผนึกหรือเงื่อนไขคืนชีพ · ฟื้นเต็ม HP สูงสุด +200% · โล่ 200% ของ HP เดิม · สิทธิ์แยกจากการแปลงร่างด้วยสกิล',
 'ร่างพยัคฆ์ '+p.tigerFormSeconds+' วิ: MOVE '+p.tigerMove+' พิกเซล/วิ · ยั่วยุตลอดเวลา',
 'โจมตีปกติรอบตัวในระยะ '+t.range+' ช่อง '+Math.round(p.tigerNormalPower*100)+'% MATK ต่อศัตรู',
 'สกิลขย้ำทุก '+n+' ครั้ง: ปรับ HP เป้าหมายลงเหลือ 50% ถ้าสูงกว่า (ไม่ผ่านโล่และไม่ปรับขึ้น) แล้วโจมตี 120% MATK ×2 · ห้ามฟื้นฟู 100% 5 วิ · เคารพอมตะ',
 'ครบเวลา: กลับร่างมนุษย์โดยคงเปอร์เซ็นต์ HP และลบโล่ชั่วคราวที่เหลือ · ไม่เป็นอมตะระหว่างแปลงร่าง'];}

 const n=CORE.skillAttackCount(t),lines=['โจมตีปกติ 100% ATK เมื่อเป้าหมายอยู่ในระยะ TFT จริง • มีโอกาสคริติคอล'];
 if(t.passive?.lowestHpTarget)lines[0]='ยิงทั่วสนาม · เลือกศัตรูที่ %HP ต่ำสุดแล้วล็อกจนตาย ไม่สนยั่วยุ · หากเป้าหมายพรางตัวให้รอ ไม่เปลี่ยนเป้า';
 if(t.normalSpread&&t.effect!=='madara')lines[0]='โจมตีปกติหมู่รูป V ด้านหน้า ระยะ '+t.normalSpread.rangeCells+' ช่อง · '+Math.round(t.normalSpread.power*100)+'% PATK ต่อศัตรูทุกตัวในพื้นที่ · คริติคอลแยกต่อตัว · ระยะเข้าประชิดเดิม';
 switch(t.effect){
  case 'madara': {const p=t.passive;lines[0]='โจมตีปกติคาถาไฟรูป V ระยะ 2.5 ช่อง · 100% MATK ต่อเป้าหมาย';lines.push('พลังสงคราม: โจมตีปกติโดนอย่างน้อยหนึ่งเป้าหมาย +1 ชั้น สูงสุด '+p.warMax+' · ต่อชั้น MATK +'+Math.round(p.warAtk*100)+'% และลดดาเมจที่ได้รับ '+Math.round(p.warReduction*100)+'% · จนจบเวฟ/บอส','โจมตีปกติ '+n+' ครั้งแล้วใช้ซูซาโนะโอะในจังหวะถัดไป · ร่าย 1.5 วิ · รูป V 6 ช่อง '+Math.round(t.skillPower*100)+'% MATK · สตัน 1.5 วิ (บอสครึ่งเวลา) · โล่ '+Math.round(p.warShield*100)+'% HP สูงสุด 5 วิ ไม่ซ้อนโล่สกิลเดิม');if(p.meteorPower)lines.push('5★: ครบ 20 ชั้น เรียกอุกกาบาตทั่วสนาม 350% MATK ×2 ห่าง 1.5 วิ · สตัน 2 วิหลังลูกที่สอง (บอส 1 วิ) · ครั้งเดียวต่อการต่อสู้ · ยกเลิกลูกที่เหลือหากผู้ร่ายตาย');break;}
  case 'explosion':
   lines[0]='เริ่มร่ายเวทเมื่อเข้าสู่การต่อสู้โดยอัตโนมัติ';
   lines.push('ร่าย '+CORE.explosionCastSeconds(t)+' วินาที · ระเบิดศัตรูทั้งหมด '+Math.round(t.skillPower*100)+'% ATK · ร่ายไม่สำเร็จหากตายก่อนครบเวลา');
   lines.push('พาสซีฟ — '+t.passive.name+': หลังระเบิดหมดแรง ไม่โจมตีหรือเดินอีกจนจบเวฟ/บอส แต่ยังถูกโจมตีได้');
   if(!enemy)lines.push('แท็กพิเศษ KonoSuba: เมื่อคาซึมะและอควาฝั่งเดียวกันยังมีชีวิต จะพัก 4 วินาที (3.5 วินาทีเมื่อคาซึมะ 5★) แล้วร่าย Explosion ซ้ำได้ไม่จำกัดครั้ง · หากสมาชิกตายระหว่างร่ายซ้ำจะหยุดร่าย');
   break;
  case 'dot':
   lines.push('ทุก '+n+' การโจมตี: โจมตีศัตรูสูงสุด '+t.passive.dotTargets+' ตัว ตัวละ '+Math.round(t.skillPower*100)+'% ATK และติดคำสาป '+Math.round(t.passive.dotPower*100)+'% ATK ทุก 1 วินาที นาน '+t.passive.dotTicks+' วินาที · DOT ไม่คริติคอล · '+(t.passive.dotStack?'คำสาปซ้อนทับได้ แต่ละชั้นนับเวลาและแช่แข็งเมื่อครบแยกกัน':'คำสาปจากผู้ร่ายเดิมอัปเดตพลังโดยไม่ซ้อนหรือรีเซ็ตจำนวนครั้ง')+' · ทำงานจนครบแม้ผู้ร่ายตาย (ภายในเวฟเดิม)');
   if(t.passive.dotPierceShield)lines.push('DOT ทะลุโล่โดยตรง แต่ไม่ทะลุอมตะ');
   if(t.passive.dotFreezeSeconds)lines.push('เมื่อ DOT ครั้งสุดท้ายโดนเป้าหมายที่ยังมีชีวิต: แช่แข็ง '+t.passive.dotFreezeSeconds+' วินาที หยุดเดิน โจมตี และพักเวลาร่ายสกิล · ไม่ทะลุอมตะ');
   break;
  case 'totsuka':
   lines.push('ทุก '+n+' การโจมตี: เรียกซูซาโนะโอะ ฟันศัตรูรอบเป้าหมายรัศมี 180 px (ประมาณ 2 ช่อง) สูงสุด '+t.passive.totsukaTargets+' ตัว · ร่าย 0.5 วิ ฟันที่วินาที 1.25 และ 1.75 · ฮิตละ '+Math.round(t.skillPower*50)+'% PATK (รวม '+Math.round(t.skillPower*100)+'%) · ยึดพื้นที่เป้าหมายตอนเริ่มร่าย · ไม่ทะลุโล่ตามปกติ');
   lines.push(t.passive.totsukaSeal?'★ 5 ดาว: ศัตรูที่ HP เหลือ 0 จากดาบโทสึกะถูกผนึกวิญญาณ ห้ามคืนชีพด้วยตนเอง เพื่อน หรือพรตลอดเวฟ/บอสนี้ · ไม่ทะลุอมตะหรือขัดพรอมตะที่ป้องกันความตาย':'ปลด 5 ดาว: ดาบโทสึกะสังหารแล้วผนึกการคืนชีพ');
   break;
  case 'slash':
   lines.push('ทุก '+n+' การโจมตี: โจมตีเป้าหมายเดียว '+Math.round((t.skillPower||2)*100)+'% ATK'+(t.skillGuaranteedCrit?' · ติดคริติคอลแน่นอน':' พร้อมเอฟเฟกต์วงพลัง'));
   break;
  case 'forwardDash':
   lines.push('เมื่อโจมตีปกติครบ '+n+' ครั้ง: แดชตามทิศเป้าหมายสูงสุด '+t.forwardDash.distanceCells+' ช่อง · ทำความเสียหายกายภาพ '+Math.round(t.skillPower*100)+'% PATK ต่อศัตรูทุกตัวตลอดแนว ครั้งเดียวต่อตัว · ไม่ล็อกแนวหลัง · โล่และอมตะป้องกันได้ตามปกติ');
   break;
  case 'dash':
   lines.push('กระสุนวงจักร (Rasengan): เมื่อสะสมครบ '+n+' การโจมตี จะวาร์ปไปด้านหลังเหยื่อที่ล็อกไว้แล้วโจมตี '+Math.round(t.skillPower*100)+'% PATK · ใช้ได้จากทุกระยะ · ไม่ทะลุโล่ตามปกติ');
   if(t.passive?.openingDash)lines.push('★ 3 ดาวขึ้นไป: เริ่มทุกเวฟ/บอสด้วยสแต็กกระสุนวงจักรเต็ม จึงพุ่งล็อกและใช้กระสุนวงจักรทันทีในการโจมตีเปิดฉาก · ครั้งต่อไปใช้จำนวนสะสมตามปกติ');
   break;
  case 'blink':
   lines.push('ทุก '+n+' การโจมตี: เคลื่อนฉับไวเข้าหาเป้าหมาย ฟัน 200% ATK และตามด้วยโจมตีอีก 50% ATK');
   break;
  case 'firetrail':
    lines.push('ทุก '+n+' การโจมตี: ปล่อยนกเพลิงบินตรงจนสุดขอบสนาม ทำดาเมจ '+Math.round(t.skillPower*100)+'% MATK ครั้งเดียวต่อศัตรูที่บินผ่าน · โล่ป้องกันได้');
    lines.push('ทิ้งทางไฟกว้าง '+t.fireTrail.widthCells+' ช่อง: เผาศัตรูที่ยืนบนไฟทุก 1 วินาที '+(t.fireTrail.hpRate*100).toFixed(1)+'% ของ HP สูงสุดต่อทางไฟ · ไม่คริติคอล · โล่และอมตะป้องกันได้ · มีผลกับบอส');
    lines.push('ไฟแต่ละช่วงอยู่ '+t.fireTrail.duration+' วินาทีหลังนกบินผ่าน แล้วค่อยจางจากต้นทางไปปลายทาง · ทางไฟต่างครั้งซ้อนดาเมจได้ · นกและทางไฟอยู่ต่อแม้ผู้ร่ายตายจนจบอายุหรือจบเวฟ');
    break;
   case 'pierce':
 if(t.pierceFreezeSeconds){lines.push('ทุก '+n+' การโจมตี: ทุบขวานสร้างภูเขาน้ำแข็ง 2 แนวรูป V ระยะสูงสุด 5.5 ช่อง · '+Math.round(t.skillPower*100)+'% PATK ต่อศัตรูทั้งแนวและพื้นที่ด้านใน V ครั้งเดียวต่อตัว · โล่ป้องกันดาเมจได้ · แช่แข็ง '+t.pierceFreezeSeconds+' วิ (บอสครึ่งเวลา) · ไม่ทะลุอมตะ');break;}
    lines.push('ทุก '+n+' การโจมตี: '+(t.range<1.8?'ฟันปล่อยลำแสงศักดิ์สิทธิ์':'ยิงทะลวง')+'เป็นเส้นตรงจนถึงขอบสนาม ทำดาเมจ '+Math.round((t.skillPower||2.4)*100)+'% ATK ต่อศัตรูทุกตัวในแนว (โดนครั้งเดียวต่อตัว) · '+(t.pierceShield===false?'โล่ป้องกันได้':'ไม่สนโล่ป้องกัน')+' · ไม่ทะลุอมตะ');
   break;
  case 'triple':
   lines.push('ทุก '+n+' การโจมตี: ยิงกระสุนหลักแรง 200% ATK และกระสุนรองอีก 2 นัด นัดละ 85% ATK (เลือกเป้าหมายอื่นได้)');
   break;
  case 'heal':
   if(t.support.healTargets&&t.support.healHp)lines.push('ทุก '+n+' การโจมตี: ฟื้น HP ให้สมาชิกที่มีเปอร์เซ็นต์ HP ต่ำสุด '+t.support.healTargets+' คน คนละ '+Math.round(t.support.healHp*100)+'% ของ HP สูงสุด'+(t.support.reviveHp?'':' · ไม่ชุบชีวิต'));
   if(t.support.critUp||t.support.critDamageUp)lines.push('ทุก '+n+' การโจมตี: บัฟทั้งทีม CRIT +'+Math.round((t.support.critUp||0)*100)+' จุดเปอร์เซ็นต์ และ CRIT DMG +'+Math.round((t.support.critDamageUp||0)*100)+' จุดเปอร์เซ็นต์ นาน '+t.support.duration+' วิ · รีเฟรช ไม่ซ้อนความแรง');
   if(t.support.damageAll)lines.push('เวทหมู่ทั่วสนาม '+Math.round(t.skillPower*100)+'% MATK · ศัตรูที่โดนและรอด สร้างดาเมจลดลง '+Math.round(t.support.damageDown*100)+'% นาน '+t.support.damageDownSeconds+' วิ');
   if(t.support.reviveHp)lines.push('ชุบชีวิตเพื่อนที่ตาย 1 คน (HP สูงสุดมากที่สุดก่อน) ด้วย HP '+Math.round(t.support.reviveHp*100)+'% และอมตะ '+t.support.reviveImmortalSeconds+' วินาที · '+t.support.reviveLimit+' ครั้งต่อเวฟหรือบอสต่อผู้ร่าย · เป้าหมายถูกเพื่อนชุบได้ครั้งเดียว');
   if(t.support.damageTargets)lines.push('โจมตีเวทศัตรูสูงสุด '+t.support.damageTargets+' ตัว ตัวละ '+Math.round(t.skillPower*100)+'% ATK');
   if(t.support.attackUp||t.support.physicalAttackUp||t.support.magicAttackUp||t.support.speedUp)lines.push('บัฟทีม: '+[['attackUp','พลังโจมตีทุกประเภท'],['physicalAttackUp','PATK'],['magicAttackUp','MATK'],['speedUp','ความเร็วโจมตี']].filter(([k])=>t.support[k]).map(([k,label])=>label+' +'+Math.round(t.support[k]*100)+'%').join(' · ')+' นาน '+t.support.duration+' วินาที · รีเฟรชเวลา ไม่สะสมความแรง');
   break;
  case 'chain':
   lines.push('ทุก '+n+' การโจมตี: ปล่อยกระแสพลังใส่ศัตรูสูงสุด '+(t.chainTargets||3)+' ตัว แรงนัดละ '+Math.round((t.chainPower||1.12)*100)+'% ATK');
   break;
  case 'slam':
   lines.push('ทุก '+n+' การโจมตี: โจมตีหมู่รัศมี '+(t.slamRadius||140)+' พิกเซลของสนาม'+(t.slamTargets?' สูงสุด '+t.slamTargets+' ตัว':'')+' แรง '+Math.round((t.skillPower||1.8)*100)+'% ATK ต่อเป้าหมาย');
   if(t.debuff)lines.push('ศัตรูที่รอดจากการโจมตี: '+[['attackDown','พลังโจมตีลด'],['vulnerability','ได้รับดาเมจเพิ่ม'],['healDown','ลดฟื้นฟู HP']].filter(([k])=>t.debuff[k]).map(([k,label])=>label+' '+Math.round(t.debuff[k]*100)+'%').join(' · ')+' นาน '+t.debuff.duration+' วินาที · รีเฟรชเวลา ไม่สะสมความแรง'+(t.debuff.healDown?' · มีผลต่อฮีลและดูดเลือด ไม่ลด HP ตอนคืนชีพ · เมื่อไม่มีโบนัสฮีล เป้าหมายได้รับฮีลเหลือ '+Math.round((1-t.debuff.healDown)*100)+'% ของปกติ · หากซ้อนกับลดฮีลจากแหล่งอื่น ใช้ค่าที่สูงที่สุด ไม่บวกกัน (เพดาน 95%)':''));
   break;
  case 'shield':
   if(t.guard)lines.push('ทุก '+n+' การโจมตี: สร้างโล่ตนเอง '+Math.round(t.guard.selfShield*100)+'% ของ HP สูงสุด และให้พันธมิตรที่ยังมีชีวิตทุกคนโล่ '+Math.round(t.guard.allyShield*100)+'% ของ HP สูงสุดของแต่ละคน · ยั่วยุศัตรูทั่วสนาม '+t.guard.tauntSeconds+' วินาที · ไม่สร้างดาเมจ · โล่รีเฟรช ไม่สะสมทับ');
   else lines.push('ทุก '+n+' การโจมตี: เพิ่มโล่ป้องกัน 30% ของ HP สูงสุด และโจมตีปกติแบบหนัก 200% ATK');
   break;
  case 'cloakshot':
   lines.push('ทุก '+n+' การโจมตี: พรางตัว '+(t.cloakDuration||2).toFixed(1)+' วินาที ศัตรูจะไม่เลือกเป็นเป้าหมายใหม่');
   lines.push('การโจมตีแรกหลังหมดพราง '+Math.round((t.cloakShotMultiplier||1.7)*100)+'% ATK และโอกาสคริเพิ่ม +'+Math.round((t.cloakCritBonus||.5)*100)+' จุดเปอร์เซ็นต์');
   lines.push('เป้าหมาย HP ต่ำกว่า '+Math.round((t.executeThreshold||.35)*100)+'%: เพิ่มดาเมจอีก '+Math.round(((t.executeMultiplier||1.2)-1)*100)+'%');
   break;
  default:lines.push('ทุก '+n+' การโจมตี: ใช้สกิลตามข้อมูลฮีโร่');
 }
 if(t.passive?.judgmentThreshold)lines.push('เนตรพิพากษา: การโจมตีปกติและสกิลทะลุอมตะ แต่โล่รับดาเมจปกติได้ · หลังคำนวณดาเมจ หาก HP เหลือไม่เกิน '+Math.round(t.passive.judgmentThreshold*100)+'% (บอส '+Math.round(t.passive.judgmentBossThreshold*100)+'%) สังหารทันทีไม่สนโล่/อมตะ · ไม่ผนึกการคืนชีพ');
 if(t.passive?.openingCloakSeconds)lines.push('เงาปีกสวรรค์: เริ่มเวฟ/บอสพรางตัว '+t.passive.openingCloakSeconds+' วิ ครั้งเดียว · ศัตรูเลือกเป็นเป้าใหม่ไม่ได้ · ลดดาเมจ '+Math.round(t.passive.cloakReduction*100)+'% ขณะพรางตัว · หากไม่มีเพื่อนที่ยังเลือกเป็นเป้าได้ พรางตัวและลดดาเมจสิ้นสุดทันที ไม่พรางซ้ำ · ยิงและเดินได้');
 if(t.passive?.killSkillCharge)lines.push('เมื่อสังหารจนตายจริง สะสมสกิล +'+t.passive.killSkillCharge+' (ไม่เกินจำนวนที่ต้องใช้)');
 if(t.cleave)lines.push('โจมตีปกติ: ฟันศัตรูอื่นรอบเป้าหมายในรัศมี '+t.cleave.radius+' px คนละ '+Math.round(t.cleave.power*100)+'% ATK');
 if(t.passive?.bonusVsHealDown)lines.push('พาสซีฟ — '+t.passive.name+': ดาเมจต่อศัตรูที่ติดลดฟื้นฟู +'+Math.round(t.passive.bonusVsHealDown*100)+'% · คิดจากสถานะที่มีอยู่ก่อนฮิตนั้น');
 if(t.passive?.skillSpeedUp)lines.push('หลังใช้สกิล: ความเร็วโจมตี +'+Math.round(t.passive.skillSpeedUp*100)+'% นาน '+t.passive.skillSpeedSeconds+' วินาที');
 if(t.passive?.lifesteal)lines.push('ดูดเลือด '+Math.round(t.passive.lifesteal*100)+'% จาก HP ที่ทำให้ศัตรูเสียจริง รวม DOT ไม่รวมโล่');
 if(t.passive?.magicGuard)lines.push('พาสซีฟ — '+t.passive.name+': รับแทน '+Math.round(t.passive.magicGuard*100)+'% ของดาเมจที่เพื่อนสายเวทได้รับ ไม่ว่าดาเมจมาจากสายใด · ไม่รับแทนตนเอง · โล่ของผู้ปกป้องรับได้ · เลือกผู้ปกป้องที่มีอัตราสูงสุดหนึ่งคน · ไม่ส่งต่อซ้ำ');
 if(!enemy&&t.tagWildcard)lines.push('พาสซีฟ — พันธสัญญาแห่งราชัน: เมื่อลงทีม เติมจำนวนสมาชิกเสมือน +1 ให้ทุกแท็กที่ขาดอีก 1 ตัวพอดีจนถึงขั้นถัดไป พร้อมกันทุกแท็ก · ไม่เปลี่ยนสายโจมตีหรือตระกูล · โบนัสเฉพาะสมาชิกจริงยังใช้กฎเดิม');
 if(t.passive?.bossMultiplier)lines.push('พาสซีฟ — '+t.passive.name+': ดาเมจทุกชนิดต่อบอส ×'+t.passive.bossMultiplier+' ก่อนคริติคอลและการป้องกัน');
 if(t.passive?.enemyDeathHeal)lines.push('พาสซีฟ — '+t.passive.name+': เมื่อศัตรูตาย ไม่ว่าใครสังหาร รวมถึงการตายก่อนคืนชีพ ฟื้น HP ให้สมาชิกที่ยังมีชีวิตทั้งหมด คนละ '+Math.round(t.passive.enemyDeathHeal*100)+'% ของ HP สูงสุด · รับผลโบนัสฮีลและลดฟื้นฟูตามปกติ');
 if(t.passive?.deathOverhealShield)lines.push('2★: ฮีลจากศัตรูตายส่วนเกิน '+Math.round(t.passive.deathOverhealShield*100)+'% กลายเป็นโล่ · เพิ่มได้จนโล่รวมถึง '+Math.round(t.passive.deathShieldCap*100)+'% HP สูงสุด · ไม่ลดโล่เดิม');
 if(t.passive?.openingCritBuff)lines.push('3★: เมื่อเริ่มเวฟหรือบอส มอบบัฟคริทั้งทีมทันที');
 if(t.passive?.deathSkillCharge)lines.push('4★: เมื่อศัตรูตาย สะสมโจมตีก่อนใช้สกิล +1 ให้สมาชิกที่ยังมีชีวิต · ไม่ข้ามเวลาร่ายหรือเงื่อนไขเฉพาะสกิล · ไม่เร่ง Explosion');
 if(t.passive?.healOnAttack)lines.push('พาสซีฟ — '+t.passive.name+': เมื่อโจมตีปกติ ฟื้น HP ให้สมาชิกที่บาดเจ็บหนักที่สุด (ตามเปอร์เซ็นต์ HP) เท่ากับ '+Math.round(t.passive.healOnAttack*100)+'% ของ ATK พื้นฐานในการต่อสู้ของตนเอง');
 if(t.passive?.approachDash){
  lines.push('พาสซีฟ — ประกายแสงสีเหลือง (ปลดตั้งแต่ 1★): เมื่อเริ่มต่อสู้ พุ่งไปหลังศัตรูสายยิงไกลที่อยู่ไกลที่สุด (หากไม่มี เลือกศัตรูที่ไกลที่สุด) แล้วล็อกโจมตีเหยื่อเดิมจนตายจริง · การพุ่งจากพาสซีฟไม่สร้างดาเมจ ไม่ใช้สแต็กหรือคูลดาวน์ · ไม่เปลี่ยนตามระยะหรือยั่วยุ · รอเหยื่อที่พรางตัวจนปรากฏตัว');
  lines.push(t.passive.chainDash?'★ 5 ดาว: เมื่อเป้าหมายตายจริงหรือออกจากสนาม จะพุ่งล็อกเหยื่อใหม่ทันที ไม่ใช้สแต็กหรือคูลดาวน์ ทำซ้ำได้ตลอดการต่อสู้':'หลังเหยื่อตาย จะเลือกเป้าหมายใหม่และเดินเข้าหา หรือวาร์ปด้วยกระสุนวงจักรเมื่อสกิลพร้อม · พุ่งต่อเนื่องฟรีหลังเหยื่อตายปลดที่ 5 ดาว');
 }
 else if(t.passive?.lockTarget)lines.push('พาสซีฟ — ล็อกเป้าหมายเมื่อโจมตีครั้งแรก: โจมตีและวาร์ปใส่เป้าหมายเดิมจนกว่าจะตายจริงหรือออกจากสนาม · ไม่เปลี่ยนตามระยะหรือยั่วยุ · หากเหยื่อพรางตัวจะรอจนปรากฏตัว');
 if(t.passive?.dodgeChance)lines.push('พาสซีฟ — '+t.passive.name+': มีโอกาส '+Math.round(t.passive.dodgeChance*100)+'% หลบการโจมตีโดยตรงทั้งหมด (รวมสกิล) ไม่เสีย HP หรือโล่ · สุ่มแยกแต่ละฮิต · ไม่หลบ DOT หรือดาเมจรับแทน');
 if(t.passive?.magicResistance)lines.push('พาสซีฟ — Sacred Frost: ลดความเสียหายเวทที่ได้รับ '+Math.round(t.passive.magicResistance*100)+'% ตลอดเวลา (รวมเวท DOT) ก่อนคำนวณโล่ · ไม่ลดดาเมจกายภาพ');
 if(t.passive?.damageReduction)lines.push('พาสซีฟ — '+t.passive.name+': ลดความเสียหายที่ได้รับ '+Math.round(t.passive.damageReduction*100)+'% ตลอดการต่อสู้ ก่อนคำนวณโล่');
 if(t.passive?.sharinganMax)lines.push('พาสซีฟ — เนตรวงแหวน: โจมตีปกติสะสม 1 ชั้น (สูงสุด '+t.passive.sharinganMax+') แต่ละชั้น PATK +'+Math.round(t.passive.sharinganAtk*100)+'% และ CRIT +'+Math.round(t.passive.sharinganCrit*100)+' จุด% · สะสมจนจบเวฟ/บอส ไม่รีเซ็ตเมื่อเปลี่ยนเหยื่อ','อ่านจันทรา: เมื่อครบสแต็ก การโจมตีที่โดนศัตรูแต่ละตัวครั้งแรกจะหยุดการเดิน โจมตี และพักเวลาร่าย '+t.passive.tsukuyomiSeconds+' วิ · หนึ่งครั้งต่อเป้าหมาย · ไม่ใช้กับบอสหรืออมตะ');
 if(t.passive?.focusCritStep)lines.push('พาสซีฟ — '+t.passive.name+': โจมตีเป้าหมายเดิมต่อเนื่องเพิ่มโอกาสคริติคอล '+Math.round(t.passive.focusCritStep*100)+' จุดเปอร์เซ็นต์ต่อครั้ง (สูงสุด +'+Math.round(t.passive.focusCritMax*100)+' จุดเปอร์เซ็นต์) · รีเซ็ตเมื่อเปลี่ยนเป้าหมาย');
 if(t.passive?.explosionImmune)lines.push('พาสซีฟ — '+t.passive.name+': ไม่ได้รับความเสียหายจาก EXPLOSION ทุกครั้ง');
 if(t.passive?.skillImmortalSeconds)lines.push('เมื่อใช้สกิล: เป็นอมตะ '+t.passive.skillImmortalSeconds+' วินาที');
 if(!enemy&&t.passive?.aquaReviveHp)lines.push('เมื่อ HP เหลือ 0 และอควาฝั่งเดียวกันยังมีชีวิต: คืนชีพ HP '+Math.round(t.passive.aquaReviveHp*100)+'% พร้อมอมตะ '+t.passive.aquaImmortalSeconds+' วินาที · ไม่จำกัดครั้ง · ไม่ใช้โควตาชุบชีวิตของอควา');
 if(!enemy&&t.passive?.explosionRestSeconds)lines.push('แท็กพิเศษ: เมื่อคาซึมะ อควา และเมกุมินยังมีชีวิตครบ (หรืออาเธอเรียเติมสมาชิกที่ไม่ได้ลงทีม 1 ตัว โดยเมกุมินต้องอยู่) เมกุมินพัก '+CORE.explosionRestSeconds(t.passive.explosionRestSeconds)+' วินาทีแล้วร่าย EXPLOSION ซ้ำได้ไม่จำกัดครั้ง');
 if(t.passive?.berserkThreshold)lines.push('Berserk: เมื่อ HP เหลือไม่เกิน '+Math.round(t.passive.berserkThreshold*100)+'% · PATK +'+Math.round(t.passive.berserkAtk*100)+'% · ความเร็วโจมตี +'+Math.round(t.passive.berserkSpeed*100)+'% · ความเร็วเคลื่อนที่ +'+Math.round((t.passive.berserkMove||0)*100)+'% จนกว่า HP จะสูงกว่าเกณฑ์');
 if(t.passive?.finalFlameSeconds&&t.passive.reviveLimit===1)lines.push('Last Stand: เมื่อได้รับดาเมจถึงตายครั้งแรก HP คงที่ 1 และอมตะ '+t.passive.finalFlameSeconds+' วินาที · โจมตีและใช้สกิลได้ · ไม่รับฮีล · ครบเวลาแล้วตายถาวรในเวฟ/บอส');
 else if(t.passive?.finalFlameSeconds)lines.push('พาสซีฟ — '+t.passive.name+': ตายครั้งแรก คืนชีพ HP '+Math.round(t.passive.reviveHp*100)+'% · ตายครั้งที่สอง คืนชีพ HP 1 และอมตะ '+t.passive.finalFlameSeconds+' วินาที (โจมตี/ใช้สกิลได้ตามปกติ แต่ไม่รับฮีล) จากนั้นตายถาวรในเวฟ/บอสนี้ ไม่สามารถชุบซ้ำได้');
 else if(t.passive?.reviveHp)lines.push('พาสซีฟ — '+t.passive.name+': เมื่อ HP เหลือ 0 คืนชีพด้วย HP '+Math.round(t.passive.reviveHp*100)+'% และเป็นอมตะ '+t.passive.immortalSeconds+' วินาที (ไม่รับดาเมจ) · '+(t.passive.reviveLimit||1)+' ครั้งต่อเวฟหรือบอส');
 if(t.globalRange)lines.push('🎯 ระยะยิงทั่วสนาม: ยิงได้จากทุกมุมโดยไม่ต้องเดินเข้าหาเป้าหมาย · ถอยเมื่อศัตรูประชิด');
 else if(Number(t.range)>=1.8)lines.push('🎯 ยิงไกล: กระสุนเดินทางตามเป้าหมายและคำนวณดาเมจเมื่อกระสุนถึง; พยายามรักษาระยะเมื่อศัตรูประชิด');
 else lines.push('⚔️ ประชิด: วิ่งเข้าโจมตีตามระยะของสนาม TFT');
 return lines.map(line=>line.replace(/\bATK\b/g,attackTypeLabel(t)));
}
function openSkill(id,source='hero',unit=null){
 const base=source==='enemy'?HEROES[id]:partyHero(id),modal=$('skillModal');if(!base||!modal)return;
 skillView={id,source,unit};
 const enemy=source==='enemy',progress=enemy?null:state.owned[id];
 const active=enemy?(unit||enemies.find(x=>x.id===id)):null;
 const stars=enemy?(active?.stars||1):(progress?.stars||1),h=enemy?CORE.enemyHero(base,stars,!!active?.boss):CORE.blessedHero(base,progress||{stars}),stat=enemy?CORE.stats(h,{level:1,stars}):CORE.teamHeroStats(state,HEROES,id,progress||{level:1,stars});
 const defense=enemy?(active?combatHero(active):CORE.defenseStats(h,{level:1,stars},{side:'enemy',boss:!!active?.boss})):stat;
 const stats=HeroStats.rows(h,stat,{active,defense,enemy});
 const skillLines=[...skillDescription(h,enemy),...HeroStats.skillNotes(h,stat,enemy)];
 const label=enemy?(active?.boss?'👑 บอสประจำชั้น · '+'★'.repeat(stars):'👹 ฮีโร่เงาศัตรู · '+'★'.repeat(stars))+' · Lv.'+(active?.level||1)+' · ด่าน '+(dungeon?.stage||battleStage()):progress?
  '⭐ Lv.'+progress.level+' / '+CORE.levelCap(progress)+' · '+progress.stars+' ดาว'+(CORE.limitStars(progress)?' · ดาวม่วง '+CORE.limitStars(progress):''):'🔒 ยังไม่อัญเชิญ · ค่าสถานะพื้นฐาน';
 $('skillModalTitle').textContent=h.name;
 $('skillModalContent').innerHTML=
  '<div class="skill-modal-layout"><div class="skill-portrait"><img loading="lazy" src="'+escapeText(enemy?h.images.idle:heroImages(id).idle)+'" alt="'+escapeText(h.name)+'"></div>'+
  '<div class="skill-modal-main"><div class="skill-status">'+escapeText(label)+'</div><div class="skill-tags">'+rarityBadge(h)+'<span>'+escapeText(h.role||h.team)+'</span>'+
  (h.traits||[]).map(x=>'<span>'+escapeText(x)+'</span>').join('')+(h.faction==='celestial_beast'&&!CORE.teamSynergies(state,HEROES).some(t=>t.id==='celestial_beast')?'<span>🦊 สัตว์สวรรค์</span>':'')+CORE.teamSynergies(state,HEROES).filter(t=>t.available.includes(id)).map(t=>'<span>'+escapeText(t.icon+' '+t.name)+(!enemy&&t.active&&t.recipients.includes(id)?' ✓':!enemy&&t.active&&t.members.includes(id)&&!t.eligible.includes(id)?' · ผิดแถว':'')+(t.rows?' · '+synergyRowLabel(t):'')+'</span>').join('')+'</div>'+
  HeroStats.render(stats,'skill-stat-sheet')+
  '</div></div><section class="skill-ability">'+
  '<h3>✨ '+escapeText(h.skill)+'</h3><ul>'+
  (enemy?['ศัตรู PvE ไม่ได้รับโบนัสแท็กและคอมโบทีม',...skillLines]:skillLines).map(x=>'<li>'+escapeText(x)+'</li>').join('')+'</ul>'+
  '</section>'+starUpgradeHtml(enemy?h:base,stars)+(enemy?'':(progress&&CORE.blessingFor(progress)?'<p class="blessing-inspect">✦ '+escapeText(CORE.blessingFor(progress).name)+' · '+escapeText(CORE.blessingFor(progress).description)+'</p>':'')+costumeHtml(id));
 $('skillModalContent').insertAdjacentHTML('beforeend','<div class="studio-inspect-actions">'+(!enemy?'<button type="button" class="control-btn" data-studio-open="'+id+'">จัดการฮีโร่</button>':'')+'<button type="button" class="trial-entry" data-trial-hero="'+id+'">▶ ทดลองฮีโร่ฟรี</button></div>');
 skillReturnFocus=modal.hidden?document.activeElement:skillReturnFocus;
 modal.hidden=false;$('closeSkillBtn').focus();syncMusicScene();
}
function closeSkill(){
 const modal=$('skillModal');if(modal.hidden)return;
 modal.hidden=true;skillView=null;
 if(skillReturnFocus?.isConnected&&skillReturnFocus.focus)skillReturnFocus.focus();
 skillReturnFocus=null;syncMusicScene();
}
function renderQuest(){
 if(backgroundSession)return;
 let task;
 if(dungeon)task=dungeon.kind==='raid'?'✦ เรด'+raidBossFor(dungeon).name+' · ชนะเพื่อรับอุปกรณ์ · ไม่กระทบด่านหลัก':'✦ '+dungeonName(dungeon.kind)+' · ชนะผู้พิทักษ์เพื่อรับทรัพยากร · ไม่กระทบด่านหลัก';
 else if(farming())task='🪙 ฟาร์มด่าน '+battleStage()+' · ความคืบหน้าด่านหลัก '+run().stage+' ไม่เปลี่ยน';
 else if(night())task='☾ NIGHTMARE · รางวัลฟาร์ม ×2 · บอส '+CORE.nightmareBossCount(run().stage)+' ตัว · ความคืบหน้าแยกจาก Normal';
 else if(state.stage<5)task='ผ่านด่าน <b>5</b> เพื่อปลดล็อกช่องทีมที่ 5';
 else if(state.stage<12)task='ผ่านด่าน <b>12</b> เพื่อปลดล็อกช่องทีมที่ 6';
 else if(state.stage<20)task='ผ่านด่าน <b>20</b> เพื่อปลดล็อกช่องทีมที่ 7';
 else if(!CORE.canChallengeStage(state,HEROES))task='🏆 ถึงขอบเขตชั้นปัจจุบันแล้ว · ฟาร์มและสะสมดาวระหว่างรอชั้นใหม่';
 else task='พิชิตด่าน <b>'+Math.min(state.stage+5,CORE.maxStage(HEROES))+'</b> และสะสมดาวฮีโร่';
 const extra=!farming()&&run().bossRetryWaves?' · ฟาร์มอีก '+run().bossRetryWaves+' เวฟก่อนลองบอสใหม่':'';
 $('guideQuest').innerHTML='✧ '+task+'<br><small>เวฟเป็นชุด • Auto ฟาร์ม • แพ้บอสไม่ตกด่าน'+extra+'</small>';
}
function renderPanels(){
 if(backgroundSession)return;
 renderGrid();updateResources();renderTeam();renderHeroes();renderSelected();renderStudio();renderQuest();
 refreshUpgradePicker();
}
function choose(id){
 if(!HEROES[id])return;
 if(id!==selected){if(blessingRun)stopBlessingRun('',false);blessingMessage='';}
 selected=id;renderGrid();renderTeam();renderHeroes();renderSelected();renderStudio();refreshFormationControls();
}
function refreshUpgradeAvailability(){
 const ready=Object.keys(state.owned).filter(id=>readyUpgrade(id));
 const starReady=ready.filter(id=>canStar(id)),starCount=starReady.length;
 const summary=$('upgradeReadyCount');
 if(summary){summary.textContent=starCount?'★ ดาว '+starCount+' · อัปได้ '+ready.length:ready.length?'พร้อมอัป '+ready.length+' ตัว':'ยังอัปไม่ได้';summary.classList.toggle('has-star-ready',!!starCount);}
 const mobileShortcut=$('upgradeShortcutReady');
 if(mobileShortcut){mobileShortcut.textContent=starCount?'★'+starCount:ready.length?String(ready.length):'';mobileShortcut.hidden=!ready.length;mobileShortcut.classList.toggle('has-star-ready',!!starCount);mobileShortcut.title=starCount?'พร้อมอัปดาว '+starCount+' ตัว':'พร้อมอัปเลเวล '+ready.length+' ตัว';}
 for(const n of $('teamSlots').querySelectorAll('[data-slot]')){
  const id=n.dataset.slot;
  if(id!=='empty')syncReadyMark(n,id,true);
 }
 for(const n of $('heroList').querySelectorAll('[data-hero]'))syncReadyMark(n,n.dataset.hero);
 for(const option of $('upgradePicker')?.options||[]){if(HEROES[option.value]){const label=upgradeOptionLabel(option.value);if(option.textContent!==label)option.textContent=label;}}
 const canBless=state.gold>=CORE.BLESSING_COST.gold&&state.heroExp>=CORE.BLESSING_COST.exp;
 for(const n of $('heroDetails').querySelectorAll('[data-blessing-roll]'))n.disabled=!canBless||!!blessingRun;
 for(const n of $('heroDetails').querySelectorAll('[data-blessing-start]'))n.disabled=!canBless||!!blessingRun||!CORE.blessingSlots(state.owned[selected]).targets[Number(n.dataset.blessingStart)].length;
 const p=state.owned[selected];
 if(!p)return;
 const c=CORE.levelCost(p.level),need=CORE.shardsNeeded(p.stars),starCost=CORE.ascendCost(p.stars);
 const lv=canLevel(selected),star=canStar(selected),batch=levelBatch(selected,5);
 const btn=$('levelHeroBtn'),five=$('levelFiveBtn'),rank=$('rankHeroBtn');
 if(btn)btn.disabled=!lv;
 if(five){five.disabled=!batch.count;five.textContent=p.level>=CORE.levelCap(p)?'MAX':'อัปต่อเนื่อง ×'+batch.count+'/5'}
 if(rank)rank.disabled=!star;
 const update=(id,good,message)=>{
  const node=$(id);if(!node)return;
  node.textContent=message;node.classList.toggle('enough',good);node.classList.toggle('missing',!good);
 };
 if(p.level<CORE.levelCap(p)){
  update('levelGoldStatus',state.gold>=c.gold,'🪙 Gold '+fmt(state.gold)+' / '+fmt(c.gold));
  update('levelExpStatus',state.heroExp>=c.exp,'🔹 EXP '+fmt(state.heroExp)+' / '+fmt(c.exp));
  if($('levelResourceHint'))$('levelResourceHint').textContent=lv?'✅ วัตถุดิบครบ กดเพิ่มเลเวลได้เลย':
   'ยังขาด '+[state.gold<c.gold?fmt(c.gold-state.gold)+' Gold':null,
               state.heroExp<c.exp?fmt(c.exp-state.heroExp)+' EXP':null].filter(Boolean).join(' และ ');
 }
 if(p.stars>=CORE.MAX_STARS&&CORE.limitStars(p)<CORE.MAX_LIMIT_STARS){
  const c=CORE.limitCost(p,HEROES[selected]),cap=CORE.levelCap(p),atCap=p.level>=cap;
  update('limitLevelStatus',atCap,'Lv.'+p.level+' / '+cap);
  update('limitShardStatus',state.universalShards>=c.shards,'🧩 เศษรวม '+fmt(state.universalShards)+' / '+fmt(c.shards));
  update('limitGoldStatus',state.gold>=c.gold,'🪙 Gold '+fmt(state.gold)+' / '+fmt(c.gold));
  if($('limitResourceHint'))$('limitResourceHint').textContent=star?'พร้อมปลดเพดาน':!atCap?'เพิ่มเลเวลให้ถึง '+cap+' ก่อน':'ต้องมีเศษรวมและ Gold ครบ';
 }
 if(p.stars<CORE.MAX_STARS){
  update('starShardStatus',p.shards>=need,'🧩 ชิ้นส่วน '+fmt(p.shards)+' / '+fmt(need));
  update('starGoldStatus',state.gold>=starCost,'🪙 Gold '+fmt(state.gold)+' / '+fmt(starCost));
  if($('rankResourceHint'))$('rankResourceHint').textContent=star?'✅ ชิ้นส่วนครบ กดเพิ่มดาวได้เลย':
   'ยังขาด '+[p.shards<need?fmt(need-p.shards)+' ชิ้นส่วน (อัญเชิญตัวซ้ำ)':null,
              state.gold<starCost?fmt(starCost-state.gold)+' Gold':null].filter(Boolean).join(' และ ');
 }
}
function applyLiveHeroStats(id){
 const actor=fighters.find(f=>f.id===id&&f.alive);
 if(!actor)return;
 const progress={...state.owned[id],blessings:CORE.blessingSlots(actor.progress)},tags=CORE.teamSynergies(state,HEROES),stat=CORE.teamHeroStats(state,HEROES,id,progress,tags),old=actor.maxHp;actor.vfxTags=tagVfxFor(id,tags);
 const liveMax=actor.tigerUntil&&!actor.tigerFromSkill?Math.round(stat.hp*(1+HEROES[id].passive.tigerHpBonus)):stat.hp;
 actor.hp=actor.finalFlameUntil?1:Math.max(1,Math.round(actor.hp/old*liveMax));
 if(actor.tigerUntil)actor.tigerBaseHp=stat.hp;
 actor.maxHp=liveMax;actor.atk=stat.atk;actor.supportHeal=stat.supportHeal||0;actor.dotRecoveryDown=stat.dotRecoveryDown||0;actor.phoenixRebirth=!!stat.phoenixRebirth;actor.dotDamage=stat.dotDamage||0;actor.cool=stat.cool;actor.progress=progress;
 actor.crit=stat.crit;actor.critDamage=stat.critDamage;actor.gear=EQ?.bonuses(state.equipment,id);
 const stars=actor.node?.querySelector('.mini-stars');
 if(stars)stars.innerHTML=progressStars(state.owned[id])+' · Lv.'+state.owned[id].level;
 if(actor.hpbar)actor.hpbar.style.width=actor.hp/actor.maxHp*100+'%';
 syncShieldBar(actor);
}
function movePastMax(){
 if($('studioRoster')||!CORE.isMaxHero(state.owned[selected])||managementPanel?.id!=='panel-upgrade')return;
 const next=filterHeroes(IDS.filter(id=>state.owned[id]&&!CORE.isMaxHero(state.owned[id])),'Upgrade')[0];
 if(next){choose(next);refreshUpgradePicker();}
}
function upgrade(count=1){
 if(!state.owned[selected])return;
 const before=CORE.power(state,HEROES);
 let n=0;for(let i=0;i<count;i++)if(CORE.spendLevel(state,selected))n++;else break;
 if(!n){toast('🪙 Gold หรือ Hero EXP ยังไม่พอ');return}
 applyLiveHeroStats(selected);
 window.AUTOCHEST_AUDIO?.play('upgrade');renderPanels();save('level');
 toast('⬆ '+HEROES[selected].name+' Lv.'+state.owned[selected].level+
  ' • พลังทีม +'+fmt(Math.max(0,CORE.power(state,HEROES)-before)));
 movePastMax();
}
function rankUp(){
 const p=state.owned[selected];if(!p)return;
 if(p.stars>=CORE.MAX_STARS){
  if(!CORE.limitBreak(state,selected,HEROES[selected])){toast('ต้องถึงเพดานเลเวลและมีเศษรวม / Gold ครบ');return;}
  applyLiveHeroStats(selected);window.AUTOCHEST_AUDIO?.play('upgrade');renderPanels();save();toast('✦ '+HEROES[selected].name+' ดาวม่วง '+CORE.limitStars(p)+' · HP และพลังโจมตีรวม +'+CORE.limitBonusPct(p)+'% · ปลด Lv.'+CORE.levelCap(p));movePastMax();return;
 }
 const before=CORE.power(state,HEROES);
 if(!CORE.ascend(state,selected)){toast('ยังขาดชิ้นส่วนหรือ Gold สำหรับเพิ่มดาว');return}
 if(selected==='rin'){for(const f of fighters)applyLiveHeroStats(f.id);}
 else applyLiveHeroStats(selected);
 window.AUTOCHEST_AUDIO?.play('upgrade');renderPanels();save();
 toast('⭐ '+HEROES[selected].name+' '+state.owned[selected].stars+' ดาว! พลังทีม +'+
  fmt(Math.max(0,CORE.power(state,HEROES)-before)));
 movePastMax();
}
function heroAtCell(cell){
 return cell&&state.squad.find(id=>state.placements[id]?.col===cell.col&&state.placements[id]?.row===cell.row);
}
function addToSquad(id,cell=null){
 if(!state.owned[id]||state.squad.includes(id))return false;
 if(state.squad.length>=CORE.maxSquad(state.stage)){
  toast('ทีมเต็ม · ลาก '+HEROES[id].name+' ทับตัวในทีมเพื่อสลับ');return false;
 }
 if(cell&&(!friendlyCell(cell.col,cell.row)||heroAtCell(cell)))return false;
 state.squad.push(id);selected=id;
 if(cell)state.placements[id]={...cell};
 CORE.fillPlacements(state,state.placements);
 syncFormationRoster('team');toast('⚔️ เพิ่ม '+HEROES[id].name+' ลงทีมแล้ว');return true;
}
function removeFromSquad(id){
 if(!state.squad.includes(id))return false;
 if(state.squad.length<=1){toast('ต้องมีฮีโร่ในทีมอย่างน้อย 1 คน');return false}
 state.squad=state.squad.filter(x=>x!==id);
 delete state.placements[id];selected=id;
 CORE.fillPlacements(state,state.placements);
 syncFormationRoster();toast('↩ '+HEROES[id].name+' กลับเป็นตัวสำรอง');return true;
}
function toggleHero(){
 return state.squad.includes(selected)?removeFromSquad(selected):addToSquad(selected);
}
function autoTeam(){
 const previous=new Set(state.squad);
 const owned=Object.keys(state.owned);
 const ranked=owned.sort((a,b)=>{
  const aTeam=HEROES[a].team==='ป้องกัน'?1:0,bTeam=HEROES[b].team==='ป้องกัน'?1:0;
  if(aTeam!==bTeam)return bTeam-aTeam;
  const x=CORE.stats(HEROES[a],state.owned[a]),y=CORE.stats(HEROES[b],state.owned[b]);
  return y.atk*10+y.hp/4-(x.atk*10+x.hp/4);
 });
 state.squad=ranked.slice(0,CORE.maxSquad(state.stage));
 const front=[[2,4],[3,4],[1,4],[4,4],[0,4],[5,4]];
 const mid=[[2,5],[3,5],[1,5],[4,5],[0,5],[5,5]];
 const back=[[2,6],[3,6],[1,6],[4,6],[0,6],[5,6]];
 const occupied=new Set();state.placements={};
 const order=[...state.squad].sort((a,b)=>{
  const priority=id=>HEROES[id].team==='ป้องกัน'?0:TFT.isRanged(HEROES[id])?2:1;
  return priority(a)-priority(b);
 });
 for(const id of order){
  const h=HEROES[id],options=h.team==='ป้องกัน'?[...front,...mid,...back]:
    TFT.isRanged(h)?[...back,...mid,...front]:[...mid,...front,...back];
  const c=options.find(([col,row])=>!occupied.has(col+':'+row));
  if(c){state.placements[id]={col:c[0],row:c[1]};occupied.add(c.join(':'))}
 }
 CORE.fillPlacements(state,state.placements);
 syncFormationRoster(state.squad.some(id=>!previous.has(id))?'team':'');toast('♟️ จัดทีม TFT · แทงก์หน้า / ตัวประชิดกลาง / สไนเปอร์หลัง!');
}
function summonCostLabel(cost){
 return [cost.tickets?'🎟 '+fmt(cost.tickets):'',cost.rubies?'💎 '+fmt(cost.rubies):''].filter(Boolean).join(' + ');
}
function updateSummonWallet(){
 setText($('summonTickets'),fmt(state.tickets));setText($('summonRubies'),fmt(state.rubies));
 if($('universalShardValue'))setText($('universalShardValue'),fmt(state.universalShards));
 if($('exchangeShardValue'))setText($('exchangeShardValue'),fmt(state.universalShards));
 for(const [count,button,costId] of [[1,'summonOneBtn','summonOneCost'],[10,'summonTenBtn','summonTenCost'],[100,'summonHundredBtn','summonHundredCost']]){
  const cost=CORE.summonCost(state,count);
  setText($(costId),summonCostLabel(cost));
  const disabled=summonBusy||state.rubies<cost.rubies;
  if($(button).disabled!==disabled)$(button).disabled=disabled;
 }
 if($('summonLastBtn').hidden!==!lastSummon)$('summonLastBtn').hidden=!lastSummon;
 if(!$('panel-summon').hidden&&!$('summonBanner').hidden&&$('exchangeDetails')?.open)renderExchange();
}
let exchangeRenderKey='';
function renderExchange(){
 const box=$('exchangeList');if(!box)return;
 $('exchangeShardValue').textContent=fmt(state.universalShards);
 const all=IDS.filter(id=>CORE.exchangeOffer(state,HEROES,id)),ids=filterHeroes(all,'Exchange');
 if($('filterCountExchange'))$('filterCountExchange').textContent='พบ '+ids.length+' / '+all.length+' ตัว';
 const key=JSON.stringify([state.universalShards,ids.map(id=>[id,CORE.exchangeOffer(state,HEROES,id)])]);
 if(exchangeRenderKey===key)return;exchangeRenderKey=key;
 box.innerHTML=ids.length?ids.map(id=>{
  const h=HEROES[id],offer=CORE.exchangeOffer(state,HEROES,id);
  return '<div class="exchange-row"><img loading="lazy" src="'+h.images.art+'" alt=""><div><strong>'+escapeText(h.name)+' '+rarityBadge(h)+'</strong><small>'+(offer.kind==='unlock'?'ปลดล็อกฮีโร่ใหม่':'แลกชิ้นส่วนฮีโร่ ×'+offer.amount)+'</small></div><button type="button" class="control-btn" data-exchange-hero="'+id+'"'+(state.universalShards<offer.cost?' disabled':'')+'>🧩 '+fmt(offer.cost)+'</button></div>';
 }).join(''):'<p class="hero-filter-empty">ไม่พบฮีโร่ที่แลกได้ตามตัวกรอง</p>';
}
const summonPageSize=12;
let summonPage=0;
function summonPageData(odds,filtered,page){
 const rates=new Map(odds.map(o=>[o.id,o.rate]));
 const ids=filtered.filter(id=>rates.has(id));
 const pages=Math.max(1,Math.ceil(ids.length/summonPageSize));
 const current=Math.max(0,Math.min(page,pages-1));
 return {ids,pages,current,visible:ids.slice(current*summonPageSize,(current+1)*summonPageSize),rates};
}
function renderSummonPool(){
 const odds=CORE.summonOdds(HEROES);
 const p=summonPageData(odds,filterHeroes(odds.map(o=>o.id),'Summon'),summonPage);
 summonPage=p.current;
 $('summonPoolCount').textContent=odds.length;
 $('filterCountSummon').textContent='พบ '+p.ids.length+' / '+odds.length+' ตัว · ตัวกรองไม่เปลี่ยนอัตราสุ่ม';
 $('summonPageNav').hidden=p.pages<=1;
 $('summonPageLabel').textContent=(p.current+1)+' / '+p.pages;
 $('summonPrevPage').disabled=p.current===0;
 $('summonNextPage').disabled=p.current>=p.pages-1;
 $('summonPool').innerHTML=p.visible.map(id=>{const h=HEROES[id];return '<button type="button" class="summon-pool-hero tier-'+h.cost+' '+rarityClass(h)+'" data-trial-hero="'+id+'" aria-label="ทดลอง '+escapeText(h.name)+'">'+rarityBadge(h)+'<img loading="lazy" src="'+h.images.art+'" alt=""><span>'+escapeText(h.name)+'</span><small>▶ ทดลอง</small></button>'}).join('')||'<p class="hero-filter-empty">ไม่พบฮีโร่ที่ตรงกับตัวกรอง</p>';
 const totals=Object.create(null);for(const {id,rate} of odds){const tier=HEROES[id].rarity;totals[tier]=(totals[tier]||0)+rate}
 $('summonTierRates').innerHTML=['LR','UR','SSR','SR','R'].filter(t=>totals[t]>0).map(t=>'<span class="rarity-badge rarity-'+t.toLowerCase()+'">'+t+' '+Number((totals[t]*100).toFixed(2))+'%</span>').join('');
 $('summonRates').innerHTML=p.visible.map(id=>'<div><span>'+rarityBadge(HEROES[id])+' '+escapeText(HEROES[id].name)+'</span><b>'+ (p.rates.get(id)*100).toFixed(2)+'%</b></div>').join('')||'<p class="hero-filter-empty">ไม่มีรายการที่ตรงกับตัวกรอง</p>';
}
function showSummonBanner(){
 if(summonBusy)return;
 $('summonBanner').hidden=false;$('summonReveal').hidden=true;$('summonOutcome').hidden=true;
 updateSummonWallet();
}
function showSummonOutcome(){
 if(!lastSummon)return;
 clearTimeout(summonTimer);summonBusy=false;
 window.AUTOCHEST_SUMMON_FILM?.clear($('summonCinematicHost'));
 const {count,cost,rewards}=lastSummon;
 const fresh=rewards.filter(x=>x.isNew).length,shards=rewards.reduce((sum,x)=>sum+x.shards,0),universal=rewards.reduce((sum,x)=>sum+(x.universal||0),0);
 $('summonBanner').hidden=true;$('summonReveal').hidden=true;$('summonOutcome').hidden=false;
 $('summonSummary').textContent='ฮีโร่ใหม่ '+fresh+' คน · ชิ้นส่วน '+shards+' · เศษรวม '+universal;
 $('summonResults').classList.toggle('single',count===1);
 $('summonResults').classList.toggle('bulk',count>=50);
 $('summonResults').innerHTML=rewards.map((reward,i)=>{
  const h=HEROES[reward.id];
  return '<article class="summon-result-card tier-'+h.cost+' '+rarityClass(h)+(reward.isNew?' new-hero':'')+'" style="--delay:'+Math.min(i*65,550)+'ms">'+
   '<div class="summon-result-art">'+rarityBadge(h)+'<img loading="lazy" decoding="async" src="'+h.images.art+'" alt="'+escapeText(h.name)+'"><span class="result-tag">'+(reward.isNew?'NEW':reward.universal?'ตัวซ้ำ 5★ · +'+fmt(reward.universal)+' เศษรวม':'+1 ชิ้นส่วน')+'</span></div>'+
   '<strong>'+escapeText(h.name)+'</strong><small>'+escapeText(h.role||h.team)+'</small></article>';
 }).join('');
 $('summonReceipt').textContent='ใช้ '+summonCostLabel(cost)+' · อัญเชิญ '+count+' ครั้ง';
 $('summonResults').scrollTop=0;
 updateSummonWallet();
}
function summon(count){
 // Both the banner and completed result screen may start a new draw. The reveal cannot.
 if(summonBusy||($('summonBanner').hidden&&$('summonOutcome').hidden))return;
 const receipt=CORE.drawDetailed(state,HEROES,count);
 if(!receipt){toast('ตั๋วหรือ Rubies ไม่พอ');return}
 summonBusy=true;lastSummon=receipt;window.AUTOCHEST_AUDIO?.play('summon');
 // Commit rewards before animation so closing or skipping cannot reroll the result.
 save();renderPanels();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('hud-reduced-motion');
 const film=window.AUTOCHEST_SUMMON_FILM,host=$('summonCinematicHost');
 const pick=film?.spotlight(receipt.rewards,HEROES);
 clearTimeout(summonTimer);
 if(reduced){showSummonOutcome();return;}
 if(film&&host&&pick){
  $('summonBanner').hidden=true;$('summonOutcome').hidden=true;$('summonReveal').hidden=false;
  try{
   const duration=film.play(host,pick,count,{heroes:HEROES});
   summonTimer=setTimeout(showSummonOutcome,duration);
  }catch(error){
   console.warn('Summon cinematic unavailable; preserving rewards:',error);showSummonOutcome();
  }
  return;
 }
 // Older game pages or unavailable visual module still reveal saved rewards safely.
 const lr=receipt.rewards.some(x=>HEROES[x.id].rarity==='LR'),ur=lr||receipt.rewards.some(x=>HEROES[x.id].rarity==='UR');
 const title=$('summonRevealTitle');
 if(!title){showSummonOutcome();return;}
 $('summonReveal').classList.toggle('lr-reveal',lr);
 $('summonReveal').classList.toggle('ur-reveal',ur);
 title.textContent=lr?'✦ LEGENDARY RARE · LR ✦':ur?'✦ ULTRA RARE · UR ✦':'กำลังอัญเชิญ...';
 $('summonBanner').hidden=true;$('summonOutcome').hidden=true;$('summonReveal').hidden=false;
 summonTimer=setTimeout(showSummonOutcome,ur?2100:850);
}
function openOffline(){
 $('rewardModal').hidden=false;
 $('offlineTime').textContent=pending.minutes>0?
  'ออกผจญภัยระหว่างออฟไลน์ '+Math.floor(pending.minutes/60)+' ชม. '+pending.minutes%60+' นาที (สูงสุด 8 ชั่วโมง)':
  'ยังไม่มีรางวัลออฟไลน์สะสม กลับมาเล่นใหม่หลังจากผ่านไปสักพักนะ';
 $('offlineResources').innerHTML='<div>🪙 GOLD<strong>+'+fmt(pending.gold)+'</strong></div>'+
   '<div>🔹 HERO EXP<strong>+'+fmt(pending.exp)+'</strong></div>'+
   '<div>💎 RUBIES<strong>+'+fmt(pending.rubies)+'</strong></div>'+
   '<div>🎟️ TICKETS<strong>+'+fmt(pending.tickets)+'</strong></div>';
 $('claimOfflineBtn').disabled=pending.minutes===0;
}
function closeOffline(){$('rewardModal').hidden=true}
function claimOffline(){
 if(pending.minutes<=0)return;
 state.gold+=pending.gold;state.heroExp+=pending.exp;state.rubies+=pending.rubies;state.tickets+=pending.tickets;
 const earned={...pending};
 state.offlineBank={minutes:0,gold:0,exp:0,rubies:0,tickets:0};pending=state.offlineBank;
 closeOffline();renderPanels();save();
 toast('📦 ออฟไลน์ +'+fmt(earned.gold)+' G / +'+fmt(earned.exp)+' EXP / +'+fmt(earned.rubies)+' 💎 / +'+fmt(earned.tickets)+' 🎟');
}
// Keep the effect layer bounded during long idle farming sessions.
const MAX_VISUAL_EFFECTS=70,MAX_ACTIVE_SHOTS=36;
const fxLanes=new WeakMap();
// Explicitly release transient resources, including infinite sprite-sheet animations.
// A single timer per visual is cancelled if its owner is removed early.
const fxTimers=new Map();
function stopVisualAnimations(node){
 if(!node)return;
 for(const animation of node.getAnimations?.({subtree:true})||[]){
  // CSS animations are managed by the element's class/attachment lifecycle.
  if((typeof CSSAnimation!=='undefined'&&animation instanceof CSSAnimation)||(typeof CSSTransition!=='undefined'&&animation instanceof CSSTransition))continue;
  animation.cancel();
 }
}
function disposeVisual(node){
 if(!node)return;
 const timer=fxTimers.get(node);if(timer!==undefined){clearTimeout(timer);fxTimers.delete(node);}
 if(node.childElementCount)for(const [visual,childTimer] of fxTimers)if(node.contains(visual)){clearTimeout(childTimer);fxTimers.delete(visual);}
 stopVisualAnimations(node);node.remove();
}
function clearVisualChildren(layer){
 if(!layer)return;
 for(const node of Array.from(layer.children))disposeVisual(node);
}
function expireVisual(node,duration){
 const timer=setTimeout(()=>{fxTimers.delete(node);disposeVisual(node);},Math.max(0,duration));
 fxTimers.set(node,timer);
}
function retireEnemyVisual(actor){unmountCombatActor(actor);}
function effectLayer(){return $(trialContext?'trialFx':'fxLayer')}
function addTransientFx(node,duration){
 if(backgroundSession)return;
 const layer=effectLayer();
 if(layer.childElementCount>=MAX_VISUAL_EFFECTS){
  // Prioritize actual combat numbers; remove the oldest decorative effect first.
  const old=layer.querySelector('.image-vfx,.fx-ring,.fx-cloak,.fx-bolt');
  if(old)disposeVisual(old);
  else if(node.classList.contains('fx-number')){const first=layer.querySelector('.fx-number');if(first)disposeVisual(first);else{disposeVisual(node);return;}}
  else{disposeVisual(node);return;}
 }
 layer.appendChild(node);expireVisual(node,duration);
}
function spawnFx(label,x,y,critical=false,kind='status',lane=0){
 const fx=el('span',{class:'fx-number fx-'+kind+(critical?' critical':'')},escapeText(label));
 fx.style.left=Math.max(7,Math.min(93,x))+'%';
 fx.style.top=Math.max(arenaSize.height?Math.min(24,6600/arenaSize.height):12,Math.min(92,y))+'%';
 fx.style.setProperty('--fx-x',[-18,18,0,-32,32][lane%5]+'px');
 fx.style.setProperty('--fx-y',(-22-Math.floor(lane%5/2)*13)+'px');
 addTransientFx(fx,1050);
}
function unitFx(actor,label,kind='status',critical=false){
 if(backgroundSession)return;
 if(trialContext){const name=HEROES[actor.id]?.name||actor.label||'หุ่นฝึก';trialContext.events.unshift({name,label,kind});trialContext.events.length=Math.min(6,trialContext.events.length)}
 const now=performance.now(),prev=fxLanes.get(actor);
 const lane=prev&&now-prev.at<360?(prev.lane+1)%5:0;
 fxLanes.set(actor,{at:now,lane});
 spawnFx(label,actor.x,actor.y,critical,kind,lane);
}
function statusFx(actor,key,label){
 if(backgroundSession)return;
 const now=performance.now(),map=actor.fxStatusTimes||(actor.fxStatusTimes={});
 if(map[key]!==undefined&&now-map[key]<420)return;
 map[key]=now;unitFx(actor,label,'status');
}
function projectile(x1,y1,x2,y2,color='#c6f7ff'){
 if(backgroundSession)return;
 const node=el('span',{class:'fx-bolt'});
 node.style.left=x1+'%';node.style.top=y1+'%';node.style.color=color;
 node.style.setProperty('--dx',(x2-x1)*arenaSize.width/100+'px');
 node.style.setProperty('--dy',(y2-y1)*arenaSize.height/100+'px');
 addTransientFx(node,360);
}
function renderVfxRegion(spec,from,to=null,scale=1,regionOverride=null,travelFrom=null){
 if(backgroundSession||!spec)return;
 const node=el('span',{class:'image-vfx'+(spec.mode==='beam'?' beam-vfx':'')});
 const region=regionOverride||VFX.geometry(spec,arenaSize,from,to,scale);
 const time=VFX.lifetime(spec);node.style.setProperty('--vfx-duration',time.visible+'ms');node.style.setProperty('--vfx-delay',time.delayMs+'ms');
 VFX.placeRegion(node,spec,region);VFX.animateLifetime(node,spec);addTransientFx(node,time.total);
 if(travelFrom&&typeof node.animate==='function'){
  node.animate([{left:travelFrom.x*arenaSize.width/100+'px',top:travelFrom.y*arenaSize.height/100+'px'},{left:region.left+'px',top:region.top+'px'}],{duration:Math.max(80,Math.min(time.visible,spec.ms)),delay:time.delayMs,easing:'ease-out',fill:'both'});
 }
}
// Susanoo is an actor-local effect: it follows the fighter and mirrors with facing,
 // while its own authored Flip X, dimensions, offsets, tint and airtime remain intact.
function renderAttachedSusanoo(actor,spec,scale=1){
 if(backgroundSession||!actor.node||actor.hp<=0)return;
 disposeVisual(actor.node.querySelector('.attached-susanoo'));
 const host=el('span',{class:'attached-susanoo'}),node=el('span',{class:'image-vfx'});
 const region=VFX.geometry(spec,arenaSize,{x:0,y:0},null,scale),time=VFX.lifetime(spec);
 host.style.setProperty('--actor-facing',String(actor.facing||(actor.side==='enemy'?-1:1)));
 node.style.setProperty('--vfx-duration',time.visible+'ms');node.style.setProperty('--vfx-delay',time.delayMs+'ms');
 VFX.placeRegion(node,spec,region);
 node.style.left='calc(50% + '+region.left+'px)';node.style.top='calc(50% + '+region.top+'px)';
 host.appendChild(node);actor.node.prepend(host);
 // Inherit the live direction rather than copying it at the instant of casting.
 host.style.removeProperty('--actor-facing');
 actor.node.style.setProperty('--actor-facing',String(actor.facing||(actor.side==='enemy'?-1:1)));
 VFX.animateLifetime(node,spec);expireVisual(host,time.total);
}
function visualEffect(event,actor,x=actor.x,y=actor.y,scale=1){
 if(actor.id==='rin'&&event==='hit')event=rinEvent(actor,'Hit');
 if(backgroundSession)return;
 let spec=VFX?.getSpec(HEROES[actor.id],event,costumeFxFor(actor),actorCostume(actor)?.id||'');if(!spec)return;
 if(event==='sukunaFuga')spec={...spec,delayMs:0};
 if(event==='sukunaDomainSlash'){spec={...spec,mode:'point',delayMs:0};renderVfxRegion(spec,{x,y},null,scale);return;}
 if(event==='susanoo'&&actor.node){renderAttachedSusanoo(actor,spec,scale);return;}
 // Artoria cleave aims at the primary target, keeping its original impact position.
 if(actor.id==='artoria'&&event==='cleave'&&spec.mode==='point'){
  const target={x,y},region=VFX.geometry(spec,arenaSize,target,null,scale);
  const {angle}=VFX.aimedPointGeometry(spec,arenaSize,actor,target,scale);
  renderVfxRegion(spec,target,null,scale,{...region,angle});return;
 }
 if(actor.id==='sukuna'&&event==='sukunaSlaughter'&&spec.mode==='point'){
  const r=TFT.sukunaSlaughterRegion(actor,{x,y},spec),sx=arenaSize.width/TFT.W,sy=arenaSize.height/TFT.H;
  renderVfxRegion(spec,{x,y},null,scale,{left:r.left*sx,top:r.top*sy,width:r.width*sx,height:r.height*sy,angle:r.angle});return;
 }
 if(actor.id==='sukuna'&&spec.mode==='point'&&['sukunaDismantle','sukunaDouble','sukunaCleave','sukunaSlaughter','sukunaArrow'].includes(event)){
  const target={x,y};renderVfxRegion(spec,target,null,scale,VFX.aimedPointGeometry(spec,arenaSize,actor,target,scale),['sukunaDismantle','sukunaArrow'].includes(event)?actor:null);return;
 }
 if(actor.id==='madara'&&spec.mode==='point'&&(event==='madaraSlash'||event==='madaraFire')){
  const target={x,y};
  renderVfxRegion(spec,target,null,scale,VFX.aimedPointGeometry(spec,arenaSize,actor,target,scale));return;
 }
 renderVfxRegion(VFX.forSide(spec,event,actor.side),spec.mode==='beam'?actor:{x,y},spec.mode==='beam'?{x,y}:null,scale);
}
function meleeHitGeometry(spec,area,actor,target,scale=1){
 const w=Math.max(1,area.width),h=Math.max(1,area.height);
 const dx=(target.x-actor.x)*w/100,dy=(target.y-actor.y)*h/100;
 const angle=Math.hypot(dx,dy)>.001?Math.atan2(dx,-dy):(actor.side==='enemy'?Math.PI:0);
 const c=Math.cos(angle),s=Math.sin(angle);
 const region=VFX.geometry(spec,area,actor,null,scale),offset=VFX.visualOffset(spec,area);
 const head=h*(actor.boss ? .11 : .085),ox=offset.x,oy=offset.y-head;
 return {...region,left:actor.x*w/100+ox*c-oy*s,top:actor.y*h/100+ox*s+oy*c,angle:region.angle+angle*180/Math.PI};
}
function meleeHitEffect(actor,target,scale=1){
 if(backgroundSession)return;
 const spec=VFX?.getSpec(HEROES[actor.id],'hit',costumeFxFor(actor),actorCostume(actor)?.id||'');if(!spec)return;
 if(spec.mode!=='point'){visualEffect('hit',actor,target.x,target.y,scale);return;}
 renderVfxRegion(spec,actor,null,scale,meleeHitGeometry(spec,arenaSize,actor,target,scale));
}
// Use the shield creator's artwork at the protected unit, even if the creator has left combat.
 function shieldEffect(target,source=target.shieldSource){
  syncShieldBar(target);
  visualEffect('shield',{id:source||target.id,side:target.side,x:target.x,y:target.y});
 }
 function beamEffect(actor,target,special=false){
 const spec=VFX?.getSpec(HEROES[actor.id],special?'skillProjectile':'projectile',costumeFxFor(actor),actorCostume(actor)?.id||'');
 if(spec?.mode!=='beam')return false;
 // Mirror the ice art with its actual ray direction rather than the team side.
 const sided=VFX.forSide(spec,special?'skillProjectile':'projectile',actor.side);
 const left=target.x<actor.x;
 const art=special&&actor.id==='sarah'&&left?{...sided,flipY:!sided.flipY,offsetX:-sided.offsetX}:sided;
 renderVfxRegion(art,actor,target);return true;
}
function imageProjectile(node,actor,special=false,overrideEvent=null){
 if(backgroundSession)return false;
 stopVisualAnimations(node);
 const event=overrideEvent||(actor.id==='rin'?rinEvent(actor,'Pearl'):special?'skillProjectile':'projectile'),spec=VFX?.forSide(VFX.getSpec(HEROES[actor.id],event,costumeFxFor(actor),actorCostume(actor)?.id||''),event,actor.side,true);if(!spec)return false;
 node.classList.add('image-projectile');
 const size=(spec.src.endsWith('/combat-atlas.svg')?(special?58:36):spec.size)*Math.min(1,arenaSize.width/540);
 node.style.width=size*spec.scaleX+'px';node.style.height=size*spec.scaleY+'px';node.dataset.fxRotation=String(spec.rotation);node.dataset.fxFlipX=String(!!spec.flipX);node.dataset.fxFlipY=String(!!spec.flipY);node.dataset.fxOffsetX=String(spec.offsetX);node.dataset.fxOffsetY=String(spec.offsetY);VFX.paint(node,spec,spec.frames>1&&!spec.src.endsWith('/combat-atlas.svg'));VFX.animateLifetime(node,overrideEvent?{...spec,delayMs:0,airtimeMs:0}:spec,true);return true;
}
function clearFx(){for(const node of Array.from($('fxLayer').children))if(!node.classList.contains('fx-number')&&!node.classList.contains('image-vfx'))disposeVisual(node);}
function buildFighters(preserve=false){
 const previous=new Map(preserve?fighters.map(f=>[f.id,f]):[]),tags=CORE.teamSynergies(state,HEROES);
 if(backgroundSession)for(const actor of fighters)if(actor.node)unmountCombatActor(actor);
 fighters=state.squad.filter(id=>state.owned[id]).map((id,i)=>{
  const old=previous.get(id),progress={...state.owned[id],blessings:CORE.blessingSlots(old?.progress||state.owned[id])};
  const stat=CORE.teamHeroStats(state,HEROES,id,progress,tags),openingStacks=CORE.openingSkillStacks(CORE.blessedHero(HEROES[id],progress));
  const place=state.placements?.[id]||CORE.defaultCells[i],point=boardPoint(place.col,place.row);
  const revive=allyRevives.get(id);
  const finalFlameUntil=old?.finalFlameUntil||revive?.finalFlameUntil||0,finalFlameSpent=!!(old?.finalFlameSpent||revive?.finalFlameSpent);
   const tigerUntil=old?.tigerUntil||0,tigerFromSkill=!!(tigerUntil&&old?.tigerFromSkill),liveMax=tigerUntil&&!tigerFromSkill?Math.round(stat.hp*(1+HEROES[id].passive.tigerHpBonus)):stat.hp;
 const hp=finalFlameSpent?0:finalFlameUntil?1:old?Math.max(0,Math.min(liveMax,Math.round(old.hp/Math.max(1,old.maxHp)*liveMax))):liveMax;
  return {id,side:'ally',gear:EQ?.bonuses(state.equipment,id),rinForm:id==='rin'?CORE.rinForm(state,HEROES):undefined,rinMarks:old?.rinMarks,sukunaCombo:old?.sukunaCombo||0,sukunaStep:old?.sukunaStep||0,sukunaCasts:old?.sukunaCasts||0,sukunaDomainUntil:old?.sukunaDomainUntil||revive?.domainUntil||0,sukunaRevived:!!(old?.sukunaRevived||revive?.sukunaRevived),vfxTags:tagVfxFor(id,tags),facing:old?.facing||1,damageType:CORE.damageType(partyHero(id)),x:point.x,y:point.y,startX:point.x,move:HEROES[id].move,
   hp,maxHp:liveMax,tigerUntil,tigerFromSkill,tigerUsed:!!(old?.tigerUsed||revive?.tigerUsed),tigerBaseHp:tigerUntil?stat.hp:0,tigerTempShield:old?.tigerTempShield||0,meiStacks:old?.meiStacks||0,meiCharge:old?.meiCharge||0,meiSkillStacks:old?.meiSkillStacks||0,meiGuardUntil:old?.meiGuardUntil||0,atk:stat.atk,supportHeal:stat.supportHeal||0,dotRecoveryDown:stat.dotRecoveryDown||0,phoenixRebirth:!!stat.phoenixRebirth,dotDamage:stat.dotDamage||0,cool:stat.cool,remaining:old?.remaining??(openingStacks?0:i*.12),
   warStacks:old?.warStacks||0,madaraCast:old?.madaraCast?{...old.madaraCast}:null,madaraShield:old?.madaraShield||0,madaraShieldUntil:old?.madaraShieldUntil||0,meteorUsed:!!old?.meteorUsed,meteorAt:old?.meteorAt||0,castUntil:old?.castUntil||0,totsukaCast:old?.totsukaCast?{...old.totsukaCast}:null,exhausted:!!old?.exhausted,explosionCount:old?.explosionCount||0,explosionReadyAt:old?.explosionReadyAt||0,attacks:old?.attacks??(preserve&&combat?0:openingStacks),nextSkillAt:old?.nextSkillAt||0,shield:preserve&&combat?(old?.shield||0):Math.max(old?.shield||0,Math.round(stat.hp*(stat.openingShield||0))),shieldSource:old?.shield>0?old.shieldSource||null:null,tauntUntil:old?.tauntUntil||0,
   attackDown:old?.attackDown||null,vulnerability:old?.vulnerability||null,healDown:old?.healDown||null,healLockUntil:old?.healLockUntil||0,shieldDown:old?.shieldDown||null,
   dots:old?.dots||[],freezeUntil:old?.freezeUntil||0,attackUp:old?.attackUp||null,physicalAttackUp:old?.physicalAttackUp||null,magicAttackUp:old?.magicAttackUp||null,speedUp:old?.speedUp||null,critUp:old?.critUp||null,critDamageUp:old?.critDamageUp||null,
   focusTarget:old?.focusTarget||null,focusHits:old?.focusHits||0,sharinganStacks:old?.sharinganStacks||0,sharinganSeen:old?.sharinganSeen||new Set(),sealed:!!old?.sealed,tsukuyomiUntil:old?.tsukuyomiUntil||0,lockedTarget:old?.lockedTarget||null,assassinAcquired:!!(old?.assassinAcquired||old?.lockedTarget),
   crit:stat.crit,critDamage:stat.critDamage,
   cloakUntil:old?.cloakUntil||0,openingCloakUsed:!!old?.openingCloakUsed,ambush:old?.ambush||false,
   subaruStarted:!!(old?.subaruStarted||revive?.subaruStarted),subaruReturnUsed:!!(old?.subaruReturnUsed||revive?.subaruReturnUsed),subaruImmortal:!!(old?.subaruImmortal??revive?.subaruImmortal),subaruImmortalNeed:old?.subaruImmortalNeed||revive?.subaruImmortalNeed||0,
   reviveUsed:!!(old?.reviveUsed||revive?.count),reviveCount:Math.max(old?.reviveCount||0,revive?.count||0),finalFlameUntil,finalFlameSpent,supportRevives:old?.supportRevives||0,revivedByAlly:!!old?.revivedByAlly,immortalUntil:Math.max(old?.immortalUntil||0,revive?.until||0),
   attackUntil:0,alive:hp>0&&(!old||old.alive),walking:false,progress,blessingSaved:!!old?.blessingSaved,blessingKills:old?.blessingKills||0,nextBlessingRegen:old?.nextBlessingRegen??stageClock+1};
 });
 if(preserve)for(const shot of shots)if(shot.sukunaFuga){if(shot.owner.side==='ally')shot.owner=fighters.find(a=>a.id===shot.owner.id)||{...shot.owner,alive:false};if(shot.target.side==='ally')shot.target=fighters.find(a=>a.id===shot.target.id)||{...shot.target,alive:false};}
 if(preserve)for(const foe of enemies)if(foe.rinMarks){
  const rin=fighters.find(f=>f.id==='rin');
  if(rin)for(const mark of foe.rinMarks)mark.source=rin;
  else{foe.rinMarks=null;refreshSeal(foe);}
 }
 if(preserve)for(const foe of enemies){const old=foe.lockedTarget;if(old?.side==='ally')foe.lockedTarget=fighters.find(f=>f.id===old.id&&f.alive&&f.hp>0)||null;}
 if(!backgroundSession){
  clearVisualChildren($('heroLayer'));
  for(const hero of fighters)mountCombatActor(hero);
 }
}
function mountCombatActor(actor){
 if(backgroundSession||actor.node)return;
 const ally=actor.side==='ally',base=HEROES[actor.id],node=el('div',{class:'fighter '+(ally?'party-fighter':'enemy-unit'+(actor.boss?' boss-unit':''))});
 node.dataset.inspectId=actor.id;node.dataset.inspectSide=actor.side;
 node.tabIndex=0;node.setAttribute('role','button');node.setAttribute('aria-label',(ally?'ดูสกิล ':'ดูสกิลศัตรู ')+base.name);
 node.style.left=actor.x+'%';node.style.top=actor.y+'%';
 const stars=ally?progressStars(actor.progress):actor.boss?'👑 '+'★'.repeat(actor.stars):night()?'⚔ '+'★'.repeat(actor.stars):'⚔';
 const level=ally?actor.progress.level:actor.level;
 node.innerHTML='<span class="mini-stars">'+stars+' · Lv.'+level+'</span><img alt=""><div class="mini-hp'+(ally?'':' enemy-hp')+'"><i></i></div><span class="fighter-name">'+(ally?'':actor.boss?'👑 ':'⚔ เงา')+escapeText(base.name)+'</span>';
 $(ally?'heroLayer':'monsterLayer').appendChild(node);actor.node=node;actor.img=node.querySelector('img');
 const bar=node.querySelector('.mini-hp i');if(ally)actor.hpbar=bar;else actor.bar=bar;
 actor.sprite='';actor.shieldBarRatio=undefined;actor.renderedFacing=undefined;actor.modelScale=undefined;actor.strikeLocalX=undefined;
 bar.style.width=Math.max(0,actor.hp/actor.maxHp*100)+'%';node.style.opacity=actor.alive!==false&&actor.hp>0?'1':'.2';
 pose(actor,actor.attackUntil>stageClock);position(actor);warmActor(actor);
 if(actor.id==='rin')attachRin(actor,actor,'Aura');
 if(actor.rinMarks)refreshSeal(actor);
}
function unmountCombatActor(actor){
 if(actor.node)disposeVisual(actor.node);
 if(actor.img)actor.img.removeAttribute('src');
 actor.systemVfx?.clear();actor.subaruAuraNode=null;actor.node=null;actor.img=null;actor.hpbar=null;actor.bar=null;actor.sprite='';
}

function beginTravel(seconds=1.6){
 clearDomainScene();
 bossTime=0;combat=null;enemies=[];fallenEnemies=[];respawn=seconds;travel=0;allyRevives.clear();farmWave=null;farmElapsed=0;
 clearTftShots();
 clearVisualChildren($('monsterLayer'));clearFx();blessingFightersDirty=false;buildFighters();travelScene();
 $('battleMessage').textContent=!farming()&&run().bossRetryWaves?
  '🪙 ฟาร์มด่าน '+run().stage+' • อีก '+run().bossRetryWaves+' เวฟจะท้าบอสใหม่':
  '♟️ เตรียมรับเวฟ '+(waveCount+1)+'...';
 renderQuest();updateResources();
}
function spawnMonster(boss=false,cell=null,quiet=false,forcedId=null){
 if(boss&&!dungeon&&!CORE.canChallengeStage(run(),HEROES))return;
 if(!boss&&enemies.length>=enemyLimit())return;
 // Prevent multiple one-shot Explosion casters in the same normal wave.
 const excluded=!boss&&enemies.some(e=>HEROES[e.id]?.effect==='explosion')?IDS.filter(id=>HEROES[id].effect==='explosion'):[];
 const stage=dungeon?.stage||battleStage(),id=forcedId||(boss?CORE.floorBossId(stage,HEROES):CORE.pickEnemyId(stage,HEROES,Math.random,excluded));
 if(!id)return;
 if(!boss)encounters++;
 const stat=CORE.enemyStats(HEROES[id],stage,boss,dungeon?'normal':state.mode,night()&&!boss?CORE.nightmareStars(stage):1);
 if(dungeon?.kind==='raid'){
  // Scale from the existing boss curve; fixed per selected difficulty, not from player power.
  Object.assign(stat,EQ.raidStats(stat,dungeon.tier));
 }else if(dungeon){stat.hp=Math.max(1,Math.round(stat.hp*.45));stat.atk=Math.max(1,Math.round(stat.atk*.5));stat.stars=1;}
 const hero=CORE.enemyHero(HEROES[id],stat.stars,boss),hp=stat.hp,openingStacks=CORE.openingSkillStacks(hero);
 const entry=cell?boardPoint(cell[0],cell[1]):
  boardPoint(boss?2:(encounters+2)%GRID_COLS,boss?1:encounters%3);
 const foe={id,side:'enemy',facing:-1,damageType:CORE.damageType(hero),boss,stars:stat.stars,level:stat.level,hp,maxHp:hp,atk:stat.atk,
  remaining:openingStacks?0:.65+Math.random()*.35,delay:stat.delay,move:hero.move,
  shield:0,attacks:openingStacks,crit:stat.crit,critDamage:stat.critDamage,
  cloakUntil:0,ambush:false,attackUntil:0,walking:false,alive:true,
  timeout:boss?35:0,raidStart:stageClock,raidBaseAtk:stat.atk,raidBaseDelay:stat.delay,raidSkill:0,x:entry.x,y:entry.y,strideSeed:encounters};
 enemies.push(foe);combat=enemies[0];
 if(!backgroundSession){mountCombatActor(foe);systemEffect(boss?'bossArrival':'spawn',foe);travelScene();}
 if(!quiet){
  $('battleMessage').textContent=boss?'👑 บอส '+hero.name+' '+ '★'.repeat(stat.stars)+' ปรากฏตัว!':
   '⚔️ เวฟ '+waveCount+' · ศัตรู '+enemies.length+' ตัว';
  updateResources();
 }
}
function revealUnsupportedCloaks(units){
 for(const u of TFT.releaseUnsupportedCloaks(units,stageClock,combatHero)){
  position(u);unitFx(u,'เปิดเผยตัว · สิ้นสุดลดดาเมจ','status');
 }
}
function storeSubaruState(actor){
 if(actor.id!=='subaru'||actor.side!=='ally')return;
 allyRevives.set(actor.id,{...allyRevives.get(actor.id),subaruStarted:!!actor.subaruStarted,subaruReturnUsed:!!actor.subaruReturnUsed,subaruImmortal:!!actor.subaruImmortal,subaruImmortalNeed:actor.subaruImmortalNeed||0});
}
function applyOpeningCritBuff(units){
 for(const source of units){
  const hero=combatHero(source);if(source.hp<=0||source.alive===false)continue;
  if(hero?.passive?.returnByDeath&&!source.subaruStarted){
   TFT.subaruStart(source,hero,units);storeSubaruState(source);position(source);
   if(source.subaruImmortal)statusFx(source,'immune','อมตะ · จนเพื่อนล้ม 3 ตัว');
  }
   if(hero?.passive?.openingCloakSeconds&&!source.openingCloakUsed){source.openingCloakUsed=true;source.cloakUntil=stageClock+hero.passive.openingCloakSeconds;position(source);visualEffect('cloak',source);unitFx(source,'พรางตัว · ลดดาเมจ 80%','buff');}
   if(!hero?.passive?.openingCritBuff)continue;
  const result=TFT.applySupport(units,hero.support,stageClock,0);
  for(const u of result.units){position(u);visualEffect('buff',source,u.x,u.y,.85);unitFx(u,'พรคริเริ่มเวฟ','buff');}
 }
 revealUnsupportedCloaks(units);
}
function spawnBossEncounter(){
 if(farming()||!CORE.canChallengeStage(run(),HEROES))return;
  enemies=[];fallenEnemies=[];clearVisualChildren($('monsterLayer'));clearTftShots();
 const stage=run().stage,ids=night()?CORE.nightmareBossIds(stage,HEROES):[CORE.floorBossId(stage,HEROES)];
 const cells=ids.length===1?[[2,1]]:ids.length===2?[[1,1],[4,1]]:[[1,1],[3,0],[4,2]];
 bossTime=night()?55:35;
 ids.forEach((id,i)=>spawnMonster(true,cells[i],true,id));
 for(const u of fighters)if(u.hp>0&&u.shield>0&&!u.shieldSource)systemEffect('synergy',u);
 openingScopeVfx();applyOpeningCritBuff(fighters);applyOpeningCritBuff(enemies);
 $('battleMessage').textContent='👑 '+(night()?'NIGHTMARE · บอส '+ids.length+' ตัว':HEROES[ids[0]].name)+' · '+'★'.repeat(CORE.bossStars(stage));
 updateResources();
}
function spawnWave(){
 if(combat||enemies.length)return;
 waveCount++;
  syncFarmRecords();farmWave={key:farmRecordKey,stage:battleStage(),kills:0,bonus:CORE.blessingFarmBonus(state)};
  const count=enemyLimit(),shift=waveCount%2;
 for(let i=0;i<count;i++)spawnMonster(false,waveSlots[(i+shift)%waveSlots.length],true);
 for(const u of fighters)if(u.hp>0&&u.shield>0&&!u.shieldSource)systemEffect('synergy',u);
 openingScopeVfx();applyOpeningCritBuff(fighters);applyOpeningCritBuff(enemies);
 $('battleMessage').textContent='⚔️ เวฟ '+waveCount+' • ศัตรู '+count+' ตัวพร้อมกัน';
 log('⚔️ เวฟ '+waveCount+' · ศัตรู '+count+' ตัว');
 updateResources();
}
function resetCombat(){beginTravel(.8)}
function victoryBoss(){
 if(dungeon){finishDungeon(true);return;}
 const p=run();if(farming()||!CORE.canChallengeStage(p,HEROES)){beginTravel(1.5);return;}
 const reward=CORE.bossReward(p.stage,state.mode);
 state.gold+=reward.gold;state.heroExp+=reward.exp;window.AUTOCHEST_AUDIO?.play('coin');
 state.rubies+=reward.rubies;state.tickets+=reward.tickets;p.bossWins++;
 log('🏆 ผ่าน '+(night()?'Nightmare ':'')+'ด่าน '+p.stage+'! +'+fmt(reward.gold)+' G / +'+fmt(reward.rubies)+' 💎 / +'+fmt(reward.tickets)+' 🎟');
 CORE.clearStage(p,HEROES);waveCount=0;save();
 const complete=!CORE.canChallengeStage(p,HEROES);
 beginTravel(1.5);
 renderPanels();toast(complete?'🏆 พิชิตครบทุกชั้น! ฟาร์มต่อได้จนกว่าจะมีชั้นใหม่':'🏆 ผ่านบอส! ด่าน '+p.stage+' • ได้ Rubies และตั๋ว!');
}
function failBoss(){
 if(dungeon){finishDungeon(false);return;}
 const stage=run().stage;
 CORE.bossDefeated(run());
 log('💥 ยังไม่ชนะบอสด่าน '+stage+' · ฟาร์มอีก 3 เวฟแล้ว AUTO จะลองใหม่');
 beginTravel(1.1);save();
 toast('💪 แพ้บอสแต่ยังอยู่ด่าน '+stage+' · Auto ฟาร์ม Gold/EXP ต่อ!');
}
function defeatMonster(foe){
 if(!foe||!enemies.includes(foe))return;
 if(foe.boss){
  if(!fallenEnemies.includes(foe))fallenEnemies.push(foe);
  enemies=enemies.filter(x=>x!==foe);retireEnemyVisual(foe);combat=enemies[0]||null;
  if(!combat){victoryBoss();return;}
  $('battleMessage').textContent='👑 บอสเหลือ '+enemies.length+' ตัว';updateResources();return;
 }
 // A revived enemy never pays out its loot twice.
 if(!foe.rewarded){
  foe.rewarded=true;
  const reward=CORE.awardFarmKill(state,farmWave?.stage||battleStage(),farmWave?.bonus||CORE.blessingFarmBonus(state));window.AUTOCHEST_AUDIO?.play('coin');
   if(farmWave)farmWave.kills++;
   const p=run();if(!farming())p.kills=Math.min(CORE.killsNeeded(p.stage),p.kills+1);
  if(reward.tickets){log('🎟️ ฟาร์มครบ '+CORE.ECONOMY.killsPerTicket+' ตัว! ได้ตั๋วสุ่ม +'+reward.tickets);save();}
 }
 if(!fallenEnemies.includes(foe))fallenEnemies.push(foe);
 enemies=enemies.filter(x=>x!==foe);retireEnemyVisual(foe);
 combat=enemies[0]||null;
 if(!combat){
  // Only spawn a fresh group AFTER the entire wave is defeated.
  if(!farming())CORE.waveCleared(run());
   finishFarmWave();beginTravel(.95);save();
 }else{
  $('battleMessage').textContent='⚔️ เวฟ '+waveCount+' · เหลือ '+enemies.length+' ตัว';
  updateResources();
 }
}
// Free positioning dash acquires a victim; only the charged skill deals Rasengan damage.
function warpToVictim(actor,victim){
 const from={x:actor.x,y:actor.y},back=actor.side==='ally'?-1:1;
 faceTarget(actor,victim);
 actor.x=Math.max(5.5,Math.min(94.5,victim.x));
 actor.y=Math.max(8,Math.min(92,victim.y+back*7));
 actor.walking=false;
 const dashFx=VFX?.getSpec(HEROES[actor.id],'dash',costumeFxFor(actor),actorCostume(actor)?.id||'');
 if(dashFx)renderVfxRegion(VFX.forSide(dashFx,'dash',actor.side),from,actor);else projectile(from.x,from.y,actor.x,actor.y,'#ffe05d');
 systemEffect('warpDeparture',from);position(actor);systemEffect('warpArrival',actor);
}
function selectAssassinTarget(actor,others,hero,skillOpening=false){
 if(!hero?.passive?.approachDash)return TFT.selectCombatTarget(actor,others,stageClock,hero);
 const locked=TFT.lockedTarget(actor,others);
 if(locked)return (locked.cloakUntil||0)>stageClock?null:locked;
 const victim=TFT.dashVictim(actor,others,stageClock,combatHero);
 if(!victim)return null;
 const canWarp=!actor.assassinAcquired||hero.passive.chainDash;
 actor.lockedTarget=victim;actor.assassinAcquired=true;
 if(canWarp&&!skillOpening){warpToVictim(actor,victim);unitFx(actor,'⚡ ล็อกเป้าหมาย','buff');}
 return victim;
}
function pickEnemy(f){const h=combatHero(f);return selectAssassinTarget(f,enemies,h,dashCharged(f,h)&&f.remaining<=0)}
function targetHero(enemy){const h=combatHero(enemy);return selectAssassinTarget(enemy,fighters,h,dashCharged(enemy,h)&&enemy.remaining<=0)}
// TFT-style shared damage pipeline. No damage is applied to ranged targets until the bullet lands.
// Current encounters are PvE; future PvP will explicitly supply its own battle mode.
const teamTagsEnabled=actor=>CORE.teamTagsAllowed(actor?.side,'pve');
function healingBonus(actor,includeSupport=false){
 return (blessingFx(actor).heal||0)+(includeSupport&&teamTagsEnabled(actor)&&!trialContext?(actor.supportHeal||0):0);
}
 function tftDamage(attacker,target,power,bonusCrit=0,forcedCrit=false,pierceShield=false,visual='hit',dot=false,skill=false,meleeSwing=null,nova=null,damageOverride=null){
 if(!target||target.hp<=0||target.alive===false)return false;
 const hero=combatHero(attacker)||{};
 if(TFT.isImmortal(target,stageClock)&&!hero.passive?.pierceImmortal){
  // A blocked direct hit still plays its authored impact; never run damage/on-hit logic.
  if(!backgroundSession&&!dot&&visual){
   const meleeHit=visual==='hit'&&!skill&&!!HEROES[attacker.id]&&!TFT.isRanged(hero);
   if(meleeHit){
    if(!meleeSwing||!meleeSwing.shown){meleeHitEffect(attacker,meleeSwing?.target||target);if(meleeSwing)meleeSwing.shown=true;}
   }else visualEffect(visual,attacker,target.x,target.y);
  }
  statusFx(target,'immune','อมตะ · 0');return false;
 }
 if(TFT.blocksExplosion(hero,combatHero(target))){statusFx(target,'immune','กัน EXPLOSION · 0');return false}
 const dodge=Number(combatHero(target)?.passive?.dodgeChance)||0;
 if(!dot&&dodge>0&&Math.random()<Math.min(.75,dodge)){
  unitFx(target,'DODGE · หลบหลีก','status');visualEffect('dodge',target);systemEffect('systemDodge',target);if(blessingFx(target).dodge)blessingVfx(target,'dodge');return false;
 }
 const sharingan=TFT.sharinganBonus(attacker,hero);
 const chance=Math.min(1,Math.max(0,(attacker.crit||0)+bonusCrit+sharingan.crit+TFT.debuffValue(attacker,'critUp',stageClock)));
 power*=(1+(attacker.warStacks||0)*(hero.passive?.warAtk||0))*(1+sharingan.atk)*(bearRage(attacker,hero)?1+(hero.passive.berserkAtk||0):1);
 const b=blessingFx(attacker),tb=blessingFx(target);
 const critical=!nova?.echo&&(!dot||b.dotCrit)&&(forcedCrit||(chance>0&&Math.random()<chance));
 power*= (1+(target.boss?b.boss||0:b.mob||0))*(1+(dot?b.dot||0:0))*(1+(!dot&&(skill||visual==='skillHit')?b.skill||0:0))*(1+(target.hp/target.maxHp<.3?b.lowTarget||0:0))*(1+(attacker.hp/attacker.maxHp<.5?b.lowSelf||0:0))*(1+Math.min(1,(attacker.blessingKills||0)*(b.killStack||0)));
 if(!dot&&!pierceShield&&b.pierce)pierceShield=b.pierce;
 const hitType=damageOverride?.type||attacker.damageType||hero.damageType||'physical';
 const raw=nova?.echo?nova.power:(nova?nova.stored*nova.ratio:0)+TFT.incomingDamage(power*TFT.healDownDamageMultiplier(hero,target,stageClock)*TFT.bossDamageMultiplier(hero,target)*TFT.outgoingMultiplier(attacker,stageClock)*TFT.vulnerabilityMultiplier(target,stageClock)*(critical?((attacker.critDamage||hero.critDamage||1.5)+TFT.debuffValue(attacker,'critDamageUp',stageClock)):1),combatHero(target),hitType,TFT.armorPenetration(hero,hitType,damageOverride?.penetration||0))*TFT.cloakDamageMultiplier(target,combatHero(target),stageClock)*TFT.meiPhysicalMultiplier(target,combatHero(target),hitType,stageClock);
 if(nova)nova.resolved=raw*(1+(nova.echo?0:attacker.gear?.damage||0));
 const split=TFT.splitMagicDamage(target,target.side==='ally'?fighters:enemies,combatHero,stageClock,raw*(1+(nova?.echo?0:attacker.gear?.damage||0))*(1-Math.min(.95,(target.warStacks||0)*(combatHero(target)?.passive?.warReduction||0))));
 if(dot&&teamTagsEnabled(attacker)&&attacker.dotRecoveryDown>0&&raw>0){TFT.applyDebuff(target,{healDown:attacker.dotRecoveryDown,shieldDown:attacker.dotRecoveryDown,duration:1.1},stageClock);tagVfx(attacker,'dotRecovery',target);}
 const shieldSource=target.shieldSource;
  const block=EQ?.mitigate(split.target,raidImuDefense(target))||{raw:split.target};
  if(block.blocked)unitFx(target,'BLOCK','status');
  const hit=TFT.resolveDamage(target,block.raw,pierceShield);
  if(block.blocked&&!dot)raidImuQueueCounter(target,attacker);
 let transferred=null;
 if(split.guard&&split.redirected){
  const guardShieldSource=split.guard.shieldSource;
   const guardBlock=EQ?.mitigate(split.redirected,split.guard.gear)||{raw:split.redirected};
   if(guardBlock.blocked)unitFx(split.guard,'BLOCK','status');
   transferred=TFT.resolveDamage(split.guard,guardBlock.raw,pierceShield);
  position(split.guard);statusFx(split.guard,'magicGuard','ปกป้องเวท');
  if(transferred.damage)unitFx(split.guard,'รับแทน −'+fmt(transferred.damage),'damage');
  if(transferred.absorbed){unitFx(split.guard,'โล่ −'+fmt(transferred.absorbed),'shield');shieldEffect(split.guard,guardShieldSource)}
   else visualEffect('shield',split.guard);
 }
 let {damage,absorbed}=hit;
 chargeNova(attacker,target,damage,hitType);
 if(transferred)chargeNova(attacker,split.guard,transferred.damage,hitType);
 if(!dot&&(damage||absorbed)&&TFT.judgmentReady(hero,target)){
  target.hp=0;target.shield=0;target.shieldSource=null;visualEffect('execute',attacker,target.x,target.y);unitFx(target,'พิพากษา · EXECUTION','status');
 }
 // A terminal immortal form is already the final life, not another resurrection opportunity.
 if(target.hp===0&&hero.passive?.pierceImmortal&&target.finalFlameUntil){target.finalFlameUntil=0;target.immortalUntil=0;target.finalFlameSpent=true;}
 else if(target.hp===0&&hero.passive?.pierceImmortal)target.immortalUntil=0;
 if(!dot&&b.execute&&!target.boss&&target.hp>0&&(damage||absorbed)&&target.hp/target.maxHp<b.execute){damage+=target.hp;target.hp=0;unitFx(target,'มัจจุราช','status');blessingVfx(attacker,'execute',target);}
 if(hero.passive?.lifesteal&&attacker.alive!==false&&attacker.hp>0){
  const drain=(damage+(transferred?.damage||0))*hero.passive.lifesteal;
  if(drain>0)showHealing(TFT.healWeakest([attacker],1,()=>drain,stageClock,healingBonus(attacker)),attacker,'lifesteal');
 }
 position(target);
 const meleeHit=visual==='hit'&&!dot&&!skill&&!!HEROES[attacker.id]&&!TFT.isRanged(hero);
 if(meleeHit&&(damage>0||absorbed>0)&&(!meleeSwing||!meleeSwing.shown)){
  meleeHitEffect(attacker,meleeSwing?.target||target,critical?1.18:1);if(meleeSwing)meleeSwing.shown=true;
 }
 if(!dot&&(damage>0||absorbed>0))window.AUTOCHEST_AUDIO?.play('hit');
 if(damage>0){unitFx(target,(dot?'DOT ':critical?'CRIT ':'')+'−'+fmt(damage),'damage',critical);if(visual&&!meleeHit)visualEffect(visual,attacker,target.x,target.y,critical?1.18:1)}
 if(absorbed>0){unitFx(target,'โล่ −'+fmt(absorbed),'shield',false);shieldEffect(target,shieldSource);if(!damage&&(['rasengan','totsuka'].includes(visual)||(hero.effect==='forwardDash'&&visual==='skillHit')))visualEffect(visual,attacker,target.x,target.y,critical?1.18:1)}
 if(!damage&&!absorbed)statusFx(target,'zero','0');
 if(critical&&(damage||absorbed)){systemEffect('critical',target);if(dot&&b.dotCrit)blessingVfx(attacker,'dotCrit',target);}
 if(transferred)finishDamage(split.guard);
 let reflect=null;
 if(!dot&&tb.reflect&&damage>0&&attacker.hp>0&&attacker.alive!==false&&!TFT.isImmortal(attacker,stageClock)){
  const reflectRaw=damage*tb.reflect*TFT.cloakDamageMultiplier(attacker,hero,stageClock);
  const reflectedBlock=EQ?.mitigate(reflectRaw,attacker.gear)||{raw:reflectRaw};
  if(reflectedBlock.blocked)unitFx(attacker,'BLOCK','status');
  reflect=TFT.resolveDamage(attacker,reflectedBlock.raw);
 }
 if(reflect){if(reflect.damage||reflect.absorbed)blessingVfx(target,'reflect',attacker);position(attacker);if(reflect.damage)unitFx(attacker,'สะท้อน −'+fmt(reflect.damage),'damage');if(reflect.absorbed)unitFx(attacker,'โล่ −'+fmt(reflect.absorbed),'shield');}
 if(TFT.markTotsukaSeal(target,hero,visual)){visualEffect('totsukaSeal',attacker,target.x,target.y);unitFx(target,'ผนึกวิญญาณ','status');}
 if(!dot&&(damage||absorbed)&&TFT.applyTsukuyomi(attacker,target,hero,stageClock)){position(target);visualEffect('tsukuyomi',attacker,target.x,target.y);unitFx(target,'อ่านจันทรา','status');}
 finishDamage(target);
 if(target.alive===false&&hero.passive?.killSkillCharge&&attacker.hp>0&&attacker.alive!==false){attacker.attacks=Math.min(CORE.skillAttackCount(hero),(attacker.attacks||0)+hero.passive.killSkillCharge);visualEffect('buff',attacker);unitFx(attacker,'สะสมสกิล +'+hero.passive.killSkillCharge,'buff');}
 if(target.alive===false&&b.killStack){attacker.blessingKills=Math.min(10,(attacker.blessingKills||0)+1);unitFx(attacker,'พร ATK +'+attacker.blessingKills*10+'%','buff');blessingVfx(attacker,'killStack');}
 if(reflect)finishDamage(attacker);
 return true;
}
function healOnEnemyDeath(target){
 const allies=target.side==='enemy'?fighters:enemies;
 for(const source of allies){
  if(source.hp<=0||source.alive===false)continue;
  const p=combatHero(source)?.passive,rate=p?.enemyDeathHeal||0;
  if(rate>0){
   const bonus=healingBonus(source,true),shieldRate=p.deathOverhealShield||0;
   const eligible=allies.filter(u=>u.hp>0&&u.alive!==false&&!u.finalFlameUntil);
   const overflow=shieldRate?eligible.map(u=>[u,Math.max(0,Math.round(u.maxHp*rate*(1+Math.max(0,bonus))*(1-TFT.debuffValue(u,'healDown',stageClock)))-(u.maxHp-u.hp))]):[];
   showHealing(TFT.healWeakest(allies,allies.length,u=>u.maxHp*rate,stageClock,bonus),source);
   for(const [u,extra] of overflow){
    const gain=Math.min(Math.max(0,Math.round(u.maxHp*p.deathShieldCap)-(u.shield||0)),Math.round(extra*shieldRate*(1-TFT.debuffValue(u,'shieldDown',stageClock))));
    if(gain>0){u.shield=(u.shield||0)+gain;u.shieldSource=source.id;position(u);shieldEffect(u,source.id);unitFx(u,'โล่ +'+fmt(gain),'shield');}
   }
   if(p.deathSkillCharge)for(const u of eligible){
    const h=combatHero(u);if(!h||h.effect==='explosion'||h.effect==='passive'||u.exhausted)continue;
    u.attacks=Math.min(CORE.skillAttackCount(h),(u.attacks||0)+p.deathSkillCharge);
    unitFx(u,'สะสมสกิล +'+p.deathSkillCharge,'buff');
   }
  }
 }
}
// Called only after self-revival/other death protection has failed and death is committed.
function subaruOnDeath(target,baseHero){
 const team=target.side==='ally'?fighters:trialContext?enemies:[...enemies,...fallenEnemies];
 for(const u of TFT.subaruRelease(team)){
  storeSubaruState(u);position(u);visualEffect('subaruImmortalBreak',u);unitFx(u,'สิ้นสุดอมตะ · เพื่อนล้ม 3 ตัว','status');
 }
 if(!baseHero?.passive?.returnByDeath)return;
 position(target);visualEffect('subaruDeath',target);storeSubaruState(target);
 const revived=TFT.subaruReturn(target,baseHero,team);
 if(revived===null)return;
 storeSubaruState(target);
 visualEffect('subaruReturn',target,50,50);
 for(const u of revived){
  if(u.side==='enemy'&&!trialContext){
   fallenEnemies=fallenEnemies.filter(v=>v!==u);
   if(!enemies.includes(u))enemies.push(u);
   if(!backgroundSession&&!u.node)mountCombatActor(u);
  }
  if(u.node)u.node.style.opacity='1';
  setWidth(u.hpbar||u.bar,'100%');pose(u,false);position(u);
  visualEffect('revive',target,u.x,u.y);systemEffect('systemRevive',u);unitFx(u,'คืนชีพ HP 100%','heal');
 }
 unitFx(target,'RETURN BY DEATH · '+revived.length+' ตัว','buff');
 if(!trialContext)log('⏳ '+HEROES[target.id].name+' คืนชีพเพื่อน '+revived.length+' ตัว!');
}
function finishDamage(target){
 const bar=target.side==='enemy'?target.bar:target.hpbar;
 if(bar)bar.style.width=Math.max(0,target.hp/target.maxHp*100)+'%';
 if(target.hp>0&&bearRage(target)&&!target.bearRageShown){target.bearRageShown=true;visualEffect('buff',target);unitFx(target,'BERSERK','buff');}
 else if(target.hp>0&&!bearRage(target))target.bearRageShown=false;
 if(target.hp===0&&target.alive!==false){
  if(target.rinMarks){target.rinMarks=null;refreshSeal(target);}
  // Every lethal event counts once, even if a resurrection immediately follows.
  healOnEnemyDeath(target);
  disposeVisual(target.node?.querySelector('.attached-susanoo'));
  if(target.totsukaCast||target.madaraCast){target.totsukaCast=null;target.madaraCast=null;target.castUntil=0;target.attackUntil=0;}
 if(target.id==='madara'){target.meteorAt=0;clearMadaraShield(target);}
  target.dots=[];target.freezeUntil=0;target.tsukuyomiUntil=0;target.healDown=null;target.healLockUntil=0;target.shieldDown=null;
 if(target.tigerUntil)TFT.endTigerForm(target);
 if(HEROES[target.id]?.passive?.humanTickSeconds){TFT.resetMeiHuman(target);target.tauntUntil=0;}
  const baseHero=combatHero(target);
  if(TFT.sukunaTryRevive(target,baseHero,stageClock,target.side==='ally'&&allyRevives.get(target.id)?.sukunaRevived)){
   if(target.side==='ally')allyRevives.set(target.id,{...allyRevives.get(target.id),sukunaRevived:true,domainUntil:target.sukunaDomainUntil,until:target.immortalUntil});
   setWidth(bar,(target.hp/target.maxHp*100)+'%');position(target);visualEffect('revive',target);systemEffect('systemRevive',target);unitFx(target,'คืนชีพ · อาณาเขต + อมตะ 15 วิ','buff');startDomainPresentation(target,true);return true;
  }
 if(TFT.beginTigerForm(target,baseHero,stageClock)){
  if(target.side==='ally')allyRevives.set(target.id,{...allyRevives.get(target.id),tigerUsed:true});
  setWidth(bar,'100%');pose(target,false);position(target);visualEffect('revive',target);systemEffect('systemRevive',target);shieldEffect(target,target.id);unitFx(target,'🐯 พยัคฆ์ขาว · 10 วิ','buff');return true;
 }
  const reviveHero=target.id!=='sarah'&&teamTagsEnabled(target)&&target.phoenixRebirth?{...baseHero,passive:{...baseHero.passive,reviveHp:.60,reviveLimit:2,immortalSeconds:0,finalFlameSeconds:10}}:baseHero;
  const linked=teamTagsEnabled(target)&&!target.phoenixRebirth&&TFT.linkedRevive(target,baseHero,target.side==='ally'?fighters:enemies,stageClock);
  if(linked||TFT.tryRevive(target,reviveHero,stageClock,target.side==='ally'?(allyRevives.get(target.id)?.count||0):0)){
   if(target.side==='ally'&&!linked)allyRevives.set(target.id,{...allyRevives.get(target.id),until:target.immortalUntil,count:target.reviveCount,finalFlameUntil:target.finalFlameUntil||0});
   if(bar)bar.style.width=target.hp/target.maxHp*100+'%';
   position(target);visualEffect('revive',target);systemEffect('systemRevive',target);if(reviveHero!==baseHero)tagVfx(target,'revive');unitFx(target,target.finalFlameUntil?(target.id==='sarah'?'❄ ยืนหยัดครั้งสุดท้าย':'🔥 เพลิงสุดท้าย')+' · อมตะ '+reviveHero.passive.finalFlameSeconds+' วิ':'คืนชีพ +'+fmt(target.hp),'heal');if(TFT.isImmortal(target,stageClock))statusFx(target,'revive','อมตะ');
   if(!trialContext)log('✦ '+HEROES[target.id].name+' คืนชีพ!');return true;
  }
  const b=blessingFx(target);
  if(!target.finalFlameSpent&&!target.blessingSaved&&(!target.sealed&&b.revive||b.immortal)){
   target.blessingSaved=true;target.hp=b.revive?Math.max(1,Math.round(target.maxHp*b.revive)):1;target.alive=true;
   if(b.immortal){target.immortalUntil=stageClock+b.immortal;target.sealed=false;}
   if(bar)bar.style.width=target.hp/target.maxHp*100+'%';position(target);visualEffect(b.revive?'revive':'buff',target);if(b.revive){systemEffect('systemRevive',target);blessingVfx(target,'revive');}if(b.immortal)blessingVfx(target,'immortal');unitFx(target,b.revive?'พรคืนชีพ':'พรอมตะ 5 วิ','status');return true;
  }
  target.alive=false;target.node?.classList.remove('cloaked');subaruOnDeath(target,baseHero);if(target.id==='sukuna'){target.sukunaDomainUntil=0;position(target);syncDomainScene();}syncSystemStatuses(target);systemEffect('death',target);
  revealUnsupportedCloaks(target.side==='ally'?fighters:enemies);
  if(trialContext){if(target.node)target.node.style.opacity='.22'}
  else if(target.side==='enemy')defeatMonster(target);
  else if(target.node)target.node.style.opacity='.2';
 }
 return true;
}
function advanceTigerForms(){
 for(const u of [...fighters,...enemies]){
  if(!u.tigerUntil||u.tigerUntil>stageClock)continue;
  TFT.endTigerForm(u);pose(u,false);position(u);setWidth(u.hpbar||u.bar,u.hp/u.maxHp*100+'%');unitFx(u,'คืนร่างมนุษย์','status');
 }
}
function advanceFinalFlames(){
 for(const u of [...fighters,...enemies]){
  if(!TFT.expireFinalFlame(u,stageClock))continue;
  if(u.side==='ally')allyRevives.set(u.id,{...allyRevives.get(u.id),until:0,count:u.reviveCount,finalFlameUntil:0,finalFlameSpent:true});
  position(u);unitFx(u,u.id==='sarah'?'❄ สิ้นสุดการยืนหยัด':'🔥 เพลิงสุดท้ายดับ','status');finishDamage(u);
  if(!trialContext&&!combat)return;
 }
}
function advanceBlessingRegen(){for(const u of fighters){const b=blessingFx(u);if(!b.regen||u.hp<=0||u.alive===false)continue;if(stageClock>=(u.nextBlessingRegen??0)){u.nextBlessingRegen=stageClock+1;showHealing(TFT.healWeakest([u],1,()=>u.maxHp*b.regen,stageClock),u,'regeneration')}}}
function advanceDots(){
 const units=[...fighters,...enemies];
 for(const target of units){
  if(target.hp<=0||target.alive===false)continue;
  for(const hit of TFT.dueDots(target,stageClock)){
   if(target.hp<=0||target.alive===false)break;
   // A curse retains its original caster even after death or removal from the enemy list.
   const source=hit.source;
   if(!source)continue;
   const landed=tftDamage(source,target,hit.power,0,false,hit.pierceShield===true,'dot',true);
   if(landed&&TFT.applyFreeze(target,hit.freezeSeconds,stageClock)){position(target);visualEffect('freeze',source,target.x,target.y);statusFx(target,'freeze','❄ แช่แข็ง');if(trialContext)trialContext.note='ทดสอบสำเร็จ · คำสาปครบและแช่แข็งแล้ว';}
   if(!trialContext&&!combat)return;
  }
 }
}
function tftShot(attacker,target,mult=1,bonusCrit=0,execute=false,heavy=false,color){
 if(!target||target.hp<=0)return;
 if(shots.length>=MAX_ACTIVE_SHOTS){
  const h=combatHero(attacker);
  const executeMult=execute&&target.hp/target.maxHp<(h.executeThreshold||.35)?h.executeMultiplier||1.2:1;
  const landed=tftDamage(attacker,target,attacker.atk*mult*executeMult,bonusCrit,false,false,heavy?'skillHit':'hit');
  if(landed&&target.hp>0)systemEffect('projectileImpact',target);
  return;
 }
 const palette=color||HEROES[attacker.id].col||'#c3f7ff';
 let node=null;
 if(!backgroundSession&&!beamEffect(attacker,target,heavy)){
  node=el('span',{class:'tft-bullet'+(heavy?' heavy':'')});
  node.style.setProperty('--bullet-color',palette);imageProjectile(node,attacker,heavy);
  const angle=Math.atan2((target.y-attacker.y)*arenaSize.height,(target.x-attacker.x)*arenaSize.width);
  setShotVisualPosition(node,attacker.x,attacker.y,angle);
  effectLayer().appendChild(node);
 }
 shots.push({
  owner:attacker,side:attacker.side,x:attacker.x,y:attacker.y,target,
  life:HEROES[attacker.id].globalRange?3.5:1.8,speed:HEROES[attacker.id].projectileSpeed||(HEROES[attacker.id].effect==='triple'?450:340),
  power:attacker.atk*mult,bonusCrit,execute,color:palette,node,visual:heavy?'skillHit':'hit'
 });
}
function fireLayer(){
  const arena=$(trialContext?'trialArena':'stageViewport');
  let node=arena.querySelector('.fire-ground-layer');
  if(!node){node=el('div',{class:'fire-ground-layer'});arena.appendChild(node)}
  return node;
 }
 // Ground sprite sheets use one cropped frame per trail, rather than scaling
 // the entire multi-frame atlas to the size of each overlapping fire strip.
 const fireSpriteImages=new Map(),fireStripVisuals=new WeakMap();
 function fireSpriteImage(src){
  if(fireSpriteImages.has(src))return fireSpriteImages.get(src);
  const image=new Image();image.decoding='async';image.src=src;
  fireSpriteImages.set(src,image);
  if(fireSpriteImages.size>4)fireSpriteImages.delete(fireSpriteImages.keys().next().value);
  return image;
 }
 function drawFireSprite(v,f){
  const s=v.sprite;if(!s||!s.image.complete||!s.image.naturalWidth||!s.image.naturalHeight)return;
  const spec=s.spec,age=Math.max(0,(stageClock-f.started)*1000);
  const frame=s.reduced?0:Math.min(spec.frames-1,Math.floor((age%spec.ms)*spec.frames/spec.ms));
  if(frame===s.frame)return;
  const cellW=s.image.naturalWidth/spec.cols,cellH=s.image.naturalHeight/spec.rows;
  const w=Math.ceil(cellW),h=Math.ceil(cellH),j=frame+(spec.col||0);
  if(s.canvas.width!==w)s.canvas.width=w;
  if(s.canvas.height!==h)s.canvas.height=h;
  s.ctx.clearRect(0,0,w,h);
  s.ctx.drawImage(s.image,(j%spec.cols)*cellW,(spec.row+Math.floor(j/spec.cols))*cellH,cellW,cellH,0,0,w,h);
  s.frame=frame;
 }
 function positionFireTrail(f){
  if(backgroundSession)return;
  const b=TFT.fireBounds(f,stageClock),node=f.node;
  if(!node)return;
  const v=fireStripVisuals.get(node);
  if(!v)return;
  if(!b.active){if(v.active){node.style.display='none';v.active=false;}return}
  if(!v.active){node.style.display='';v.active=true;}
  const sx=arenaSize.width/TFT.W,sy=arenaSize.height/TFT.H,dx=f.dx*sx,dy=f.dy*sy;
  const axis=Math.hypot(dx,dy),mid=(b.head+b.tail)/2,len=(b.head-b.tail)*axis;
  if(v.head!==b.head||v.tail!==b.tail||v.sx!==sx||v.sy!==sy){
   const width=f.width*sx*sy/Math.max(1e-6,axis);
   node.style.left=(f.x+f.dx*mid)*sx+'px';node.style.top=(f.y+f.dy*mid)*sy+'px';
   node.style.width=len+'px';node.style.height=width+'px';
   node.style.transform='translate(-50%,-50%) rotate('+Math.atan2(dy,dx)+'rad)';
   v.head=b.head;v.tail=b.tail;v.sx=sx;v.sy=sy;
  }
  // The mask is entirely opaque until the directional fade begins.
  const fadeAge=Math.max(0,stageClock-f.started-(f.duration-1.25));
  let mask='none';
  if(fadeAge>0||b.tail>0){
   const fade=Math.min(len,Math.max(0,fadeAge*f.speed-b.tail)*axis);
   const startAlpha=b.tail>0?0:Math.max(0,1-fadeAge/1.25);
   const endAlpha=Math.max(0,Math.min(1,startAlpha+(len/Math.max(1e-6,1.25*f.speed*axis))));
   const stopAlpha=fade>=len?endAlpha:1;
   mask='linear-gradient(to right,rgba(0,0,0,'+startAlpha+') 0px,rgba(0,0,0,'+stopAlpha+') '+fade.toFixed(1)+'px,rgba(0,0,0,'+stopAlpha+') 100%)';
  }
  if(v.mask!==mask){node.style.maskImage=mask;node.style.webkitMaskImage=mask;v.mask=mask;}
  drawFireSprite(v,f);
 }
 function addFireTrail(attacker,ray,hero,speed){
  const f=TFT.makeFireTrail(ray,hero.fireTrail,speed,stageClock,attacker.dotDamage||0);
  f.owner=attacker;f.side=attacker.side;f.node=null;
  if(!backgroundSession)mountFireTrail(f);
  fireTrails.push(f);return f;
 }
 function mountFireTrail(f){
  const attacker=f.owner,node=el('div',{class:'fire-ground-strip '+(f.side==='enemy'?'hostile-fire':'ally-fire')});
  const spec=VFX?.getSpec(HEROES[attacker.id],'groundFire',costumeFxFor(attacker),actorCostume(attacker)?.id||'');
  const v={active:false,mask:null,sprite:null};
  let art;
  // Keep single-frame and native GIF artwork on the existing Studio path.
  const src=spec?.src.toLowerCase()||'';
  const gif=src.split('?')[0].split('#')[0].endsWith('.gif')||src.startsWith('data:image/gif;');
  if(spec&&spec.frames>1&&!gif){
   const canvas=el('canvas',{class:'fire-ground-art'}),ctx=canvas.getContext('2d');
   if(ctx){
    canvas.style.width='100%';canvas.style.height='100%';canvas.style.display='block';
    canvas.style.filter=VFX.colorFilter(spec);
    canvas.style.transform=VFX.flipTransform(spec).trim();
    v.sprite={canvas,ctx,spec,image:fireSpriteImage(spec.src),frame:-1,reduced:!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches};
    art=canvas;
   }
  }
  if(!art){art=el('span',{class:'fire-ground-art'});if(spec)VFX.paint(art,{...spec,delayMs:0,loopFrames:true},true);}
  node.appendChild(art);f.node=node;fireStripVisuals.set(node,v);node.style.display='none';fireLayer().appendChild(node);
 }
 function restoreShotVisual(shot){
  if(shot.node||shot.pierce?.sectorCos!==undefined)return;
  if(shot.sukunaFuga){const node=el('span',{class:'tft-bullet heavy'});node.style.setProperty('--bullet-color','#ff5631');shot.node=node;imageProjectile(node,shot.owner,true,'sukunaArrow');effectLayer().appendChild(node);positionShot(shot);return;}
  const heavy=!!shot.pierce||shot.visual==='skillHit',owner=shot.owner;
  const spec=VFX?.getSpec(HEROES[owner.id],heavy?'skillProjectile':'projectile',costumeFxFor(owner),actorCostume(owner)?.id||'');
  // Beams are transient launch effects; do not replay expired launch art on return.
  if(!shot.fire&&spec?.mode==='beam')return;
  const node=el('span',{class:'tft-bullet'+(heavy?' heavy':'')+(shot.pierce?' piercing-bullet':'')});
  node.style.setProperty('--bullet-color',shot.color||HEROES[owner.id].col||'#c3f7ff');
  shot.node=node;imageProjectile(node,owner,heavy);effectLayer().appendChild(node);positionShot(shot);
 }
 function clearFireTrails(){for(const f of fireTrails)disposeVisual(f.node);fireTrails=[]}
 function advanceFireTrails(){
  for(const f of fireTrails.slice()){
   if(!fireTrails.includes(f))return;
   for(const hit of TFT.fireTicks(f,stageClock,f.side==='ally'?enemies:fighters)){
    if(!fireTrails.includes(f))return;
    if(hit.target.hp>0&&hit.target.alive!==false)tftDamage(f.owner,hit.target,hit.power,0,false,false,null,true);
    if(!trialContext&&!combat)return;
   }
   if(TFT.fireBounds(f,stageClock).expired){disposeVisual(f.node);fireTrails=fireTrails.filter(x=>x!==f)}
   else positionFireTrail(f);
  }
 }
 function tftPiercingShot(attacker,target){
 const hero=combatHero(attacker),rays=hero.pierceSpread?TFT.makePierceSpread(attacker,target,hero.pierceSpread):[TFT.makePierce(attacker,target)];
 if(hero.pierceSpread)rays.push(TFT.makePierceSpreadFill(attacker,target,hero.pierceSpread,rays[0].hitSet));
 for(const p of rays){
 // The beam endpoints come from the same logical ray as the collision system.
 const end={x:(p.x+p.dx*p.limit)*100/TFT.W,y:(p.y+p.dy*p.limit)*100/TFT.H};
 let node=null;
 if(!backgroundSession&&p.sectorCos===undefined&&(hero.fireTrail||!beamEffect(attacker,end,true))){
  node=el('span',{class:'tft-bullet heavy piercing-bullet'});
  node.style.setProperty('--bullet-color',hero.col||'#82d0c7');
  node.style.setProperty('--shot-angle',Math.atan2(p.dy,p.dx)+'rad');
  imageProjectile(node,attacker,true);
  const angle=Math.atan2((end.y-attacker.y)*arenaSize.height,(end.x-attacker.x)*arenaSize.width);
  setShotVisualPosition(node,attacker.x,attacker.y,angle);
  effectLayer().appendChild(node);
 }
 const speed=hero.projectileSpeed||950,fire=hero.fireTrail&&p.sectorCos===undefined?addFireTrail(attacker,p,hero,speed):null;
 shots.push({owner:attacker,side:attacker.side,x:attacker.x,y:attacker.y,pierce:p,fire,
  speed,radius:hero.pierceRadius||36,power:attacker.atk*(hero.skillPower||2.4),pierceShield:hero.pierceShield!==false,freezeSeconds:hero.pierceFreezeSeconds||0,node});
 }
}
function clearTftShots(){
 for(const b of shots)disposeVisual(b.node);
 shots=[];clearFireTrails();
}
function advanceTftShots(t){
 if(!shots.length)return;
 const batch=shots.slice(),finished=new Set();
 for(const bullet of batch){
  if(domainPaused()||!shots.includes(bullet))break; // a cut-in or encounter reset stops the remaining shots
  if(bullet.sukunaFuga){
   if(bullet.owner.hp<=0||bullet.owner.alive===false){finished.add(bullet);disposeVisual(bullet.node);continue;}
   const before={x:bullet.x,y:bullet.y},r=TFT.advanceFugaShot(bullet,t);
   if(r.expired){finished.add(bullet);disposeVisual(bullet.node);if(r.hit)impactSukunaFuga(bullet);}
   else if(bullet.node)positionShot(bullet);
   continue;
  }
  if(bullet.pierce){
   const targets=bullet.side==='ally'?enemies:fighters;
   const result=TFT.advancePierce(bullet,t,targets);
   if(bullet.fire){if(!bullet.fire.head) {bullet.fire.started=stageClock-t;bullet.fire.nextTick=bullet.fire.started+1}bullet.fire.head=bullet.pierce.distance;}
   for(const target of result.hits){
    if(!shots.includes(bullet))break;
    const landed=tftDamage(bullet.owner,target,bullet.power,0,false,bullet.pierceShield!==false,'skillHit');
     if(landed&&bullet.freezeSeconds&&target.hp>0&&TFT.applyFreeze(target,bullet.freezeSeconds*(target.boss ? .5 : 1),stageClock)){position(target);visualEffect('freeze',bullet.owner,target.x,target.y);statusFx(target,'freeze','❄ แช่แข็ง');}
    if(landed&&target.hp>0)systemEffect('pierceImpact',target);
   }
   if(result.expired){finished.add(bullet);disposeVisual(bullet.node)}
   else if(bullet.node)positionShot(bullet);
   continue;
  }
  const r=TFT.advanceShot(bullet,t);
  if(r.expired){
   finished.add(bullet);disposeVisual(bullet.node);
   if(r.hit){
    let mul=1;
    const h=combatHero(bullet.owner);
    if(bullet.execute&&bullet.target.hp/bullet.target.maxHp<(h.executeThreshold||.35))
     mul=h.executeMultiplier||1.2;
    const landed=tftDamage(bullet.owner,bullet.target,bullet.power*mul,bullet.bonusCrit,false,false,bullet.visual||'hit');
     if(landed&&bullet.target.hp>0)systemEffect('projectileImpact',bullet.target);
   }
  }else if(bullet.node){
   positionShot(bullet);
  }
 }
 shots=shots.filter(x=>!finished.has(x));
}
function showHealing(results,source,systemEvent=null){
 for(const {unit:u,healed} of results){
  if(healed<=0)continue;
  const bar=u.side==='enemy'?u.bar:u.hpbar;
  if(bar)bar.style.width=u.hp/u.maxHp*100+'%';
  unitFx(u,'+'+fmt(healed)+' HP','heal');visualEffect('heal',source||u,u.x,u.y);if(systemEvent)systemEffect(systemEvent,u);if(systemEvent==='regeneration')blessingVfx(source,'regen',u);else if(systemEvent==='lifesteal'){if(blessingFx(source).lifesteal)blessingVfx(source,'lifesteal',u);}else if(source){if(blessingFx(source).heal)blessingVfx(source,'heal',u);if(source.supportHeal>0)tagVfx(source,'heal',u);}
  if(!backgroundSession&&u.node){u.node.classList.remove('healing-pulse');const node=u.node;requestAnimationFrame(()=>{if(node.isConnected)node.classList.add('healing-pulse')})}
 }
}
function startExplosion(actor){
 const hero=combatHero(actor);
 if(!actor.alive||actor.hp<=0||actor.castUntil||actor.exhausted)return false;
 actor.castUntil=stageClock+CORE.explosionCastSeconds(hero);actor.walking=false;pose(actor,true);position(actor);
 visualEffect('cast',actor);unitFx(actor,'ร่าย EXPLOSION!','status');
 if(trialContext)trialContext.note='กำลังร่าย EXPLOSION!';return true;
}
function advanceExplosion(actor,auto=false){
 const hero=combatHero(actor);
 if(hero?.effect!=='explosion')return false;
 if(!actor.alive||actor.hp<=0){actor.castUntil=0;return true}
 const party=()=>teamTagsEnabled(actor)?TFT.explosionParty(actor,actor.side==='ally'?fighters:enemies,combatHero,actor.vfxTags?.find(t=>t.key==='konosuba_trio-3')?.assistedBy,HEROES.kazuma?.passive?.explosionRestSeconds||2):null;
 if(actor.exhausted){
  if(auto&&party()&&stageClock>= (actor.explosionReadyAt||0)&&(actor.side==='ally'?enemies:fighters).some(e=>e.hp>0&&e.alive!==false)){actor.exhausted=false;if(startExplosion(actor))tagVfx(actor,'special');}
  return true;
 }
 if(actor.castUntil&&actor.explosionCount&&!party()){actor.castUntil=0;actor.exhausted=true;pose(actor,false);position(actor);return true}
 if(!actor.castUntil){const targets=actor.side==='ally'?enemies:fighters;if(auto&&targets.some(e=>e.hp>0&&e.alive!==false))startExplosion(actor);return !!auto}
 if(stageClock+1e-9<actor.castUntil){actor.walking=false;position(actor);return true}
 actor.castUntil=0;actor.exhausted=true;actor.explosionCount=(actor.explosionCount||0)+1;actor.explosionReadyAt=stageClock+CORE.explosionRestSeconds(party()?.rest||2);actor.walking=false;pose(actor,false);position(actor);
 visualEffect('aftermath',actor,50,50,2.4);visualEffect('area',actor,50,50,2.4);
 unitFx(actor,'EXPLOSION!','status');
 const foes=(actor.side==='ally'?enemies:fighters).filter(e=>e.hp>0&&e.alive!==false);
 for(const target of foes)tftDamage(actor,target,actor.atk*hero.skillPower,0,false,false,null,false,true);
 if(trialContext)trialContext.note='EXPLOSION! สำเร็จ · หมดแรงจนจบการต่อสู้';
 return true;
}
// Totsuka's two hits use the simulation clock, not browser timers.
function startTotsuka(actor,target){
 if(!actor.alive||actor.hp<=0||actor.castUntil)return false;
 faceTarget(actor,target);actor.totsukaCast={x:target.x,y:target.y,hits:0};
 actor.castUntil=stageClock+1.75;actor.walking=false;
 visualEffect('susanoo',actor);unitFx(actor,'เรียกซูซาโนะโอะ','status');position(actor);
 if(trialContext)trialContext.note='เรียกซูซาโนะโอะ · เตรียมฟันที่ 1.25 และ 1.75 วิ';
 return true;
}
function advanceTotsuka(actor){
 const cast=actor.totsukaCast;if(!cast)return false;
 if(!actor.alive||actor.hp<=0){actor.totsukaCast=null;actor.castUntil=0;return true;}
 const hero=combatHero(actor);actor.walking=false;
 // freeze pauses castUntil in the common combat loop, shifting both hit times.
 while(cast.hits<2&&stageClock+1e-9>=actor.castUntil-.5*(1-cast.hits)){
  cast.hits++;
  actor.attackUntil=stageClock+(hero.visual?.attackMs||440)/1000;
  faceTarget(actor,cast);pose(actor,true);playAttackAnimation(actor);
  unitFx(actor,'ดาบโทสึกะ '+cast.hits+'/2','status');
  const nearby=(actor.side==='ally'?enemies:fighters).filter(u=>u.hp>0&&u.alive!==false&&(u.cloakUntil||0)<=stageClock&&TFT.pxDist(u,cast)<=(hero.slamRadius||180)).sort((a,b)=>TFT.pxDist(a,cast)-TFT.pxDist(b,cast)).slice(0,hero.passive.totsukaTargets||3);
  for(const e of nearby){
   if((!trialContext&&!combat)||!actor.alive||actor.hp<=0||actor.totsukaCast!==cast)break;
   tftDamage(actor,e,actor.atk*hero.skillPower/2,0,false,false,'totsuka',false,true);
  }
  if((!trialContext&&!combat)||!actor.alive||actor.hp<=0||actor.totsukaCast!==cast)return true;
  if(trialContext)trialContext.note='ดาบโทสึกะ · ฮิต '+cast.hits+'/2';
 }
 if(cast.hits>=2){actor.totsukaCast=null;actor.castUntil=0;if(trialContext)trialContext.note='ดาบโทสึกะครบ 2 ฮิต';}
 else if(actor.attackUntil<=stageClock)pose(actor,false);
 position(actor);return true;
}
// Madara uses simulation time; no per-target timers or permanent visual nodes.
function clearMadaraShield(actor){
 if(actor.madaraShield){actor.shield=Math.max(0,(actor.shield||0)-actor.madaraShield);if(!actor.shield)actor.shieldSource=null;}
 actor.madaraShield=0;actor.madaraShieldUntil=0;syncShieldBar(actor);
}
function expireMadaraShield(actor){if(actor.madaraShieldUntil&&stageClock>=actor.madaraShieldUntil)clearMadaraShield(actor);}
function madaraStun(source,target,seconds){
 if(TFT.applyFreeze(target,seconds*(target.boss?.5:1),stageClock)){position(target);statusFx(target,'madaraStun','สตัน');visualEffect('debuff',source,target.x,target.y);}
}
function startMadara(actor,target){
 if(!actor.alive||actor.hp<=0||actor.castUntil)return false;
 const p=combatHero(actor).passive;faceTarget(actor,target);
 actor.madaraCast={x:target.x,y:target.y};actor.castUntil=stageClock+p.warCastSeconds;actor.walking=false;
 clearMadaraShield(actor);
 const gain=Math.round(actor.maxHp*p.warShield*(1+(blessingFx(actor).shield||0))*(1-TFT.debuffValue(actor,'shieldDown',stageClock)));
 actor.madaraShield=gain;actor.madaraShieldUntil=stageClock+p.warShieldSeconds;
 actor.shield=(actor.shield||0)+gain;if(gain){actor.shieldSource=actor.id;shieldEffect(actor,actor.id);}
 visualEffect('susanoo',actor);pose(actor,true);position(actor);return true;
}
function advanceMadara(actor){
 const cast=actor.madaraCast;if(!cast)return false;
 if(!actor.alive||actor.hp<=0){actor.madaraCast=null;actor.castUntil=0;return true;}
 if(stageClock+1e-9<actor.castUntil)return true;
 const h=combatHero(actor),p=h.passive;actor.madaraCast=null;actor.castUntil=0;
 faceTarget(actor,cast);actor.attackUntil=stageClock+(h.visual?.attackMs||450)/1000;
 pose(actor,true);playAttackAnimation(actor);
 visualEffect('madaraSlash',actor,cast.x,cast.y);
 const targets=TFT.normalSpreadTargets(actor,cast,actor.side==='ally'?enemies:fighters,{rangeCells:p.warRange,angleDeg:p.warAngle});
 for(const u of targets){if((!trialContext&&!combat)||actor.hp<=0||actor.alive===false)break;if(tftDamage(actor,u,actor.atk*h.skillPower,0,false,false,'skillHit',false,true))madaraStun(actor,u,p.warStun);}
 return true;
}
function madaraMeteor(actor,second){
 const h=combatHero(actor),p=h.passive;
 visualEffect('madaraMeteor',actor,50,50);visualEffect('madaraImpact',actor,50,50);
 const targets=(actor.side==='ally'?enemies:fighters).slice();
 for(const u of targets){if((!trialContext&&!combat)||actor.hp<=0||actor.alive===false)break;if(tftDamage(actor,u,actor.atk*p.meteorPower,0,false,false,null,false,true)&&second)madaraStun(actor,u,p.meteorStun);}
}
function advanceMadaraMeteor(actor){
 if(!actor.meteorAt||stageClock+1e-9<actor.meteorAt)return;
 actor.meteorAt=0;if(actor.alive!==false&&actor.hp>0)madaraMeteor(actor,true);
}
function gainWarStack(actor,h){
 const p=h.passive,old=actor.warStacks||0;actor.warStacks=Math.min(p.warMax,old+1);
 if(actor.warStacks>old)visualEffect('madaraWar',actor);
 if(p.meteorPower&&actor.warStacks===p.warMax&&!actor.meteorUsed){actor.meteorUsed=true;actor.meteorAt=stageClock+p.meteorGap;madaraMeteor(actor,false);}
}
const rinEvent=(actor,slot)=>'rin'+(actor.rinForm||'Harmony')+slot;
function attachRin(source,target,slot){
 if(backgroundSession||!target.node||!VFX)return;
 const spec=VFX.getSpec(HEROES.rin,rinEvent(source,slot));if(!spec)return;
 const node=el('span',{class:'image-vfx rin-'+slot});
 const region=VFX.geometry(spec,arenaSize,{x:0,y:0},null);
 VFX.placeRegion(node,spec,region);
 node.style.left='calc(50% + '+region.left+'px)';
 node.style.top='calc(50% + '+region.top+'px)';
 node.style.zIndex=slot==='Aura'?'-1':'5';
 node.style.animation='none';
 target.node.prepend(node);
}
function refreshSeal(target){
 if(!target.node||backgroundSession)return;
 const seal=target.node.querySelector('.rin-Seal');
 const mark=target.rinMarks?.find(m=>!m.echo);
 if(!mark){if(seal)disposeVisual(seal);}
 else if(!seal)attachRin(mark.source,target,'Seal');
}
function castNova(source,targets,hero){
 const p=hero.passive,form=source.rinForm||'Harmony';
 visualEffect(rinEvent(source,'Wings'),source);
 for(const target of targets){
  if(target.hp<=0||target.alive===false)continue;
  const marks=target.rinMarks??=[];
  marks.push({source,form,at:stageClock+p.seconds,stored:0,
   ratio:form==='Harmony'?p.balancedStore:p.store,power:source.atk*hero.skillPower,
   echoRate:p.echo,delay:p.echoDelay});
  refreshSeal(target);
 }
 return true;
}
function chargeNova(attacker,target,amount,type=attacker.damageType){
 if(!target.rinMarks||!amount||attacker.id==='rin')return;
 for(const m of target.rinMarks){
  if(!m.echo&&stageClock<m.at&&attacker.side===m.source.side&&
    (m.form==='Harmony'||type===m.source.damageType))m.stored+=amount;
 }
}
// Keep marks on the victim so combat, trial and subsequent waves never share timers.
function advanceNova(units){
 for(const target of units){
  const marks=target.rinMarks;if(!marks)continue;
  for(let i=marks.length-1;i>=0;i--){
   const m=marks[i],source=m.source;
   if(stageClock+1e-9<m.at)continue;
   marks.splice(i,1);
   refreshSeal(target);
   if(target.hp<=0||target.alive===false)break;
   visualEffect(rinEvent(source,m.echo?'Echo':'Nova'),source,target.x,target.y);
   // Stored HP loss has already been modified by the original attack.
   const power=m.power;
   tftDamage(source,target,power,0,false,false,null,false,true,null,m);
   if(!trialContext&&!combat)return;
   if(target.rinMarks!==marks||target.hp<=0)break;
   if(trialContext)trialContext.note=(m.echo?'ระเบิดซ้ำ':'ระเบิดตรา · สะสม '+fmt(m.stored))+' · พลัง '+fmt(m.resolved||0);
   if(!m.echo&&m.echoRate&&m.resolved>0)
    marks.push({source,echo:true,power:m.resolved*m.echoRate,at:m.at+m.delay});
  }
  if(!marks.length)target.rinMarks=null;
 }
}
// Klein's motion and beam use the identical finite segment; animation is purely visual.
function performForwardDash(attacker,target,hero,targets){
 const path=TFT.forwardDashPath(attacker,target,hero,targets);
 const {from,end,hits,distance}=path,oldTransform=attacker.node?.style.transform;
 faceDirection(attacker,end.x-from.x);
 attacker.x=end.x;attacker.y=end.y;attacker.walking=false;position(attacker);
 if(!backgroundSession&&distance>.01){
  const spec=VFX?.getSpec(HEROES[attacker.id],'dash',costumeFxFor(attacker),actorCostume(attacker)?.id||'');
  if(spec)renderVfxRegion(spec,from,end);
  if(oldTransform&&attacker.node?.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
   attacker.node.animate([{transform:oldTransform},{transform:attacker.node.style.transform}],{duration:155,easing:'ease-out'});
 }
 for(const u of hits){
  if((!trialContext&&!combat)||attacker.hp<=0||attacker.alive===false)break;
  tftDamage(attacker,u,attacker.atk*hero.skillPower,0,false,false,'skillHit',false,true);
 }
 return true;
}
function tftSkill(attacker,target){
 const hero=combatHero(attacker),effect=hero.effect;
 const foes=()=>attacker.side==='ally'?enemies.filter(x=>x.hp>0):fighters.filter(x=>x.alive);
 switch(effect){
  case 'dragonNova':return castNova(attacker,foes(),hero);
  case 'madara':return startMadara(attacker,target);
  case 'totsuka':return startTotsuka(attacker,target);
  case 'dot':{
   const targets=foes().sort((a,b)=>TFT.pxDist(a,target)-TFT.pxDist(b,target)).slice(0,hero.passive.dotTargets);
   for(const e of targets){
    if(!trialContext&&!combat)break;
    if(tftDamage(attacker,e,attacker.atk*hero.skillPower,0,false,false,'skillHit')&&TFT.applyDot(e,attacker,{...hero.passive,dotPower:hero.passive.dotPower*(1+(attacker.dotDamage||0))},stageClock)){
     visualEffect('debuff',attacker,e.x,e.y);statusFx(e,'dot','คำสาป');
    }
   }
   return true;
  }
  case 'explosion':return startExplosion(attacker);
  case 'heal':{
   const allies=attacker.side==='ally'?fighters:enemies;
   const result=TFT.applySupport(allies,hero.support,stageClock,healingBonus(attacker,true));
   showHealing(result.healed,attacker);
   if(hero.support.attackUp||hero.support.physicalAttackUp||hero.support.magicAttackUp||hero.support.speedUp)for(const u of result.units){const attack=TFT.attackBuff(u,stageClock),speed=TFT.debuffValue(u,'speedUp',stageClock);if(!attack&&!speed)continue;position(u);visualEffect('buff',attacker,u.x,u.y,.85);unitFx(u,[attack?attackTypeLabel(HEROES[u.id])+' +'+Math.round(attack*100)+'%':'',speed?'ความเร็วโจมตี +'+Math.round(speed*100)+'%':''].filter(Boolean).join(' · '),'buff')}
   if(hero.support.reviveHp){
    const candidates=attacker.side==='ally'||trialContext?allies:fallenEnemies;
    const revived=TFT.reviveAlly(attacker,candidates,hero.support,stageClock);
    if(revived){
     if(revived.side==='enemy'&&!trialContext){
      fallenEnemies=fallenEnemies.filter(u=>u!==revived);enemies.push(revived);if(!backgroundSession){if(revived.node)$('monsterLayer').appendChild(revived.node);else mountCombatActor(revived);}
     }
     if(revived.node)revived.node.style.opacity='1';
     const bar=revived.side==='enemy'?revived.bar:revived.hpbar;
     if(bar)bar.style.width=revived.hp/revived.maxHp*100+'%';
     pose(revived,false);position(revived);visualEffect('revive',attacker,revived.x,revived.y,1.3);unitFx(revived,'ชุบชีวิต +'+fmt(revived.hp),'heal');statusFx(revived,'revive','อมตะ');
    }
   }
   if(hero.support.critUp||hero.support.critDamageUp)for(const u of result.units){position(u);visualEffect('buff',attacker,u.x,u.y,.85);unitFx(u,'CRIT +'+Math.round((hero.support.critUp||0)*100)+'% · CRIT DMG +'+Math.round((hero.support.critDamageUp||0)*100)+'%','buff');}
   if(hero.support.damageAll){
    const targets=foes(),perTargetArea=hero.visual?.layout?.area==='point';if(!perTargetArea)visualEffect('area',attacker,50,50,1.6);
    for(const e of targets){if(!trialContext&&!combat)break;if(e.hp<=0||e.alive===false)continue;const x=e.x,y=e.y,landed=tftDamage(attacker,e,attacker.atk*hero.skillPower,0,false,false,'skillHit',false,true);if(landed&&perTargetArea)visualEffect('area',attacker,x,y);if(landed&&e.hp>0&&e.alive!==false&&hero.support.damageDown){TFT.applyDebuff(e,{attackDown:hero.support.damageDown,duration:hero.support.damageDownSeconds},stageClock);position(e);visualEffect('debuff',attacker,e.x,e.y);unitFx(e,'DMG −'+Math.round(hero.support.damageDown*100)+'%','status');}}
   }
   if(hero.support.damageTargets){
    const targets=foes().sort((a,b)=>TFT.pxDist(a,target)-TFT.pxDist(b,target)).slice(0,hero.support.damageTargets);
    for(const e of targets)tftDamage(attacker,e,attacker.atk*hero.skillPower,0,false,false,'skillHit');
   }
   systemEffect('supportCast',attacker);return true;
  }
  case 'firetrail':
   case 'pierce':
    tftPiercingShot(attacker,target);return true;
  case 'slam':{
   const nearby=foes().filter(x=>TFT.pxDist(x,target)<=(hero.slamRadius||140)).sort((a,b)=>TFT.pxDist(a,target)-TFT.pxDist(b,target)).slice(0,hero.slamTargets||Infinity);
   visualEffect('area',attacker,target.x,target.y,1.3);
   for(const e of nearby){
    const landed=tftDamage(attacker,e,attacker.atk*(hero.skillPower||1.8),0,false,false,null,false,true);
    if(landed&&hero.debuff&&TFT.applyDebuff(e,hero.debuff,stageClock)){
     const labels=[['attackDown','ATK −'],['vulnerability','DMG +'],['healDown','ฮีล −']].filter(([k])=>hero.debuff[k]).map(([k,label])=>label+Math.round(TFT.debuffValue(e,k,stageClock)*100)+'%');
     position(e);visualEffect('debuff',attacker,e.x,e.y,.75);unitFx(e,labels.join(' · '),'debuff');
    }
   }
   if(hero.passive?.skillSpeedUp&&attacker.hp>0&&attacker.alive!==false){
    attacker.speedUp={amount:Math.max(TFT.debuffValue(attacker,'speedUp',stageClock),hero.passive.skillSpeedUp),until:Math.max(attacker.speedUp?.until||0,stageClock+hero.passive.skillSpeedSeconds)};
    position(attacker);visualEffect('buff',attacker);unitFx(attacker,'ความเร็วโจมตี +'+Math.round(attacker.speedUp.amount*100)+'%','buff');
   }
   return true;
  }
  case 'chain':{
   const sorted=foes().sort((a,b)=>TFT.pxDist(a,target)-TFT.pxDist(b,target))
    .slice(0,hero.chainTargets||3);
   let prev=attacker;
   for(const e of sorted){
    projectile(prev.x,prev.y,e.x,e.y,hero.col||'#cfa9f8');
    tftDamage(attacker,e,attacker.atk*(hero.chainPower||1.12),0,false,false,'skillHit',false,true);
    prev=e;
   }
   return true;
  }
  case 'shield':
   if(hero.guard){
    const allies=attacker.side==='ally'?fighters:enemies;
    const before=new Map(allies.map(u=>[u,u.shield||0]));
    for(const u of TFT.applyGuard(attacker,allies,hero,stageClock)){
     position(u);const gained=Math.round(u.shield-(before.get(u)||0));
     if(u.shield>0&&u.shieldSource===attacker.id)shieldEffect(u);
      if(gained>0)unitFx(u,'โล่ +'+fmt(gained),'shield');
    }
    statusFx(attacker,'taunt','ยั่วยุ');
    return true;
   }
   const gain=Math.round(attacker.maxHp*.30*(1+(blessingFx(attacker).shield||0))*(1-TFT.debuffValue(attacker,'shieldDown',stageClock)));
   attacker.shield=(attacker.shield||0)+gain;attacker.shieldSource=attacker.id;
    shieldEffect(attacker);unitFx(attacker,'โล่ +'+fmt(gain),'shield');
   break;
  case 'forwardDash':return performForwardDash(attacker,target,hero,foes());
  case 'dash':{
   const victim=TFT.dashVictim(attacker,foes(),stageClock,combatHero);if(!victim)return true;
   if(hero.passive?.lockTarget)attacker.lockedTarget=victim;
   warpToVictim(attacker,victim);
   unitFx(attacker,'⚡ เทพอัสนีเหิน','buff');
   tftDamage(attacker,victim,attacker.atk*hero.skillPower,0,false,false,'rasengan',false,true);
   return true;
  }
  case 'blink':
   attacker.x=Math.max(5.5,Math.min(94.5,target.x+(Math.random()-.5)*5));
   attacker.y=Math.max(8,Math.min(92,target.y+(Math.random()-.5)*4));
   faceTarget(attacker,target);position(attacker);systemEffect('warpArrival',attacker);
   break;
  case 'slash':
   if(hero.passive?.skillImmortalSeconds){attacker.immortalUntil=Math.max(attacker.immortalUntil||0,stageClock+hero.passive.skillImmortalSeconds);position(attacker);visualEffect('buff',attacker);statusFx(attacker,'immune','อมตะ');}
   break;
  case 'cloakshot':
   attacker.cloakUntil=stageClock+(hero.cloakDuration||2);
   attacker.ambush=true;
   visualEffect('cloak',attacker);
   statusFx(attacker,'cloak','พรางตัว');
   break;
 }
 return false;
}
// Avoid synchronous offsetWidth reads on every hit: that forced a full layout reflow.
function playAttackAnimation(attacker){
 if(backgroundSession)return;
 const node=attacker.node;
 if(!node)return;
 const scene=trialContext;
 node.style.setProperty('--strike-duration',260+'ms');
 node.classList.remove('burst');
 requestAnimationFrame(()=>{
  if(node.isConnected&&attacker.attackUntil>(scene?scene.clock:stageClock))node.classList.add('burst');
 });
}
function dashCharged(actor,hero){
 return hero?.effect==='dash'&&(actor.attacks||0)>=CORE.skillAttackCount(hero)-1&&(CORE.SKILL_MIN_INTERVAL===0||stageClock+1e-9>=(actor.nextSkillAt||0));
}
function sarahSkillReady(actor,target,hero){
 // Use the existing next-attack skill charge and cooldown, but the actual glacier range.
 if(actor.id!=='sarah'||hero?.effect!=='pierce'||!hero.pierceSpread||!target||target.hp<=0||target.alive===false)return false;
 if(actor.remaining>0||actor.exhausted||actor.castUntil||(actor.cloakUntil||0)>stageClock||TFT.isFrozen(actor,stageClock))return false;
 if((actor.attacks||0)<CORE.skillAttackCount(hero)-1||(CORE.SKILL_MIN_INTERVAL>0&&stageClock+1e-9<(actor.nextSkillAt||0)))return false;
 return TFT.pxDist(actor,target)<=hero.pierceSpread.rangeCells*TFT.W/6;
}
function impactSukunaFuga(bullet){
 const attacker=bullet.owner,hero=combatHero(attacker);
 visualEffect('sukunaFuga',attacker,bullet.x,bullet.y);
 const foes=attacker.side==='ally'?enemies:fighters;
 const victims=foes.filter(u=>u.hp>0&&u.alive!==false&&TFT.pxDist(bullet,u)<=bullet.radius);
 for(const u of victims){
  if((!trialContext&&!combat)||attacker.hp<=0||attacker.alive===false)break;
  tftDamage(attacker,u,bullet.power,0,false,false,null,false,true,null,null,{type:'magic'});
 }
 if((trialContext||combat)&&TFT.sukunaRegisterFuga(attacker,hero,stageClock)){
  startDomainPresentation(attacker);unitFx(attacker,'กางอาณาเขต · 15 วิ','buff');if(trialContext)trialContext.note='กางอาณาเขต · 15 วิ';
 }
}
function sukunaAttack(attacker,target,hero,allowFuga=true){
 const foes=attacker.side==='ally'?enemies:fighters;
 attacker.attackUntil=stageClock+(hero.visual?.attackMs||340)/1000;
 pose(attacker,true);playAttackAnimation(attacker);
 if(TFT.sukunaDomainActive(attacker,stageClock)){
  const action=TFT.sukunaDomainAction(hero),victims=foes.filter(u=>u.hp>0&&u.alive!==false);
  const inRoster=()=>trialContext||(attacker.side==='ally'?fighters:enemies).includes(attacker);
  let landed=0;
  if(trialContext)attacker.lastDomainAttack=action.name;
  for(let i=0;i<action.hits;i++){
   for(const u of victims){
    if((!trialContext&&(!combat||!inRoster()))||attacker.hp<=0||attacker.alive===false)break;
    if(u.hp<=0||u.alive===false)continue;
    if(tftDamage(attacker,u,attacker.atk*action.power,0,false,false,null,false,false,null,null,{type:'physical',penetration:action.penetration}))landed++;
   }
  }
  if(inRoster()&&landed>0)showHealing(TFT.sukunaDomainHeal(attacker,hero,landed,stageClock,healingBonus(attacker)),attacker,'lifesteal');
  // Project each rolled move directly onto each victim; the domain ignores the normal slash range.
  // Render after the damage numbers so multihit bursts cannot evict the actual slash artwork.
  if(!backgroundSession&&(trialContext||combat&&inRoster())){
   const authored=VFX?.getSpec(HEROES[attacker.id],action.event,costumeFxFor(attacker),actorCostume(attacker)?.id||'');
   if(authored){
    const spec={...authored,mode:'point',delayMs:0};
    for(const u of victims)renderVfxRegion(spec,{x:u.x,y:u.y},null,.7);
   }else for(const u of victims)visualEffect('sukunaDomainSlash',attacker,u.x,u.y);
  }
  return;
 }
 const action=TFT.sukunaAction(attacker,hero,allowFuga&&!shots.some(q=>q.sukunaFuga&&q.owner===attacker));
 if(action.fuga){
  visualEffect('sukunaCharge',attacker);unitFx(attacker,'ฟูกะ!','buff');
  let node=null;
  if(!backgroundSession&&shots.length<MAX_ACTIVE_SHOTS){
   node=el('span',{class:'tft-bullet heavy'});node.style.setProperty('--bullet-color','#ff5631');
   imageProjectile(node,attacker,true,'sukunaArrow');setShotVisualPosition(node,attacker.x,attacker.y,Math.atan2((target.y-attacker.y)*arenaSize.height,(target.x-attacker.x)*arenaSize.width));effectLayer().appendChild(node);
  }
  shots.push({sukunaFuga:true,owner:attacker,side:attacker.side,x:attacker.x,y:attacker.y,target,destination:{x:target.x,y:target.y},life:3,speed:hero.passive.fugaSpeed||1050,power:attacker.atk*action.power,radius:hero.passive.fugaRadius*TFT.W/6,node});
  return;
 }
 visualEffect(action.event,attacker,target.x,target.y);
 if(action.area){
  const spec=VFX?.getSpec(HEROES[attacker.id],action.event,costumeFxFor(attacker),actorCostume(attacker)?.id||'')||HEROES[attacker.id].visual.fx[action.event];
  const region=TFT.sukunaSlaughterRegion(attacker,target,spec);
  const victims=TFT.sukunaSlaughterTargets(foes,region);
  for(let i=0;i<action.hits;i++){
   if((!trialContext&&!combat)||attacker.hp<=0||attacker.alive===false)break;
   for(const u of victims){
    if((!trialContext&&!combat)||attacker.hp<=0||attacker.alive===false)break;
    if(u.hp<=0||u.alive===false)continue;
    tftDamage(attacker,u,attacker.atk*action.power,0,false,false,i===0?'sukunaImpact':null,false,false,null,null,{type:'physical',penetration:action.penetration});
   }
  }
 }else for(let i=0;i<action.hits;i++){
  if((!trialContext&&!combat)||attacker.hp<=0||attacker.alive===false)break;
  if(target.hp<=0||target.alive===false){
   target=foes.filter(u=>u.hp>0&&u.alive!==false&&(u.cloakUntil||0)<=stageClock&&TFT.pxDist(attacker,u)<=TFT.attackRange(hero)+3).sort((a,b)=>TFT.pxDist(attacker,a)-TFT.pxDist(attacker,b))[0];
   if(!target)break;
  }
  tftDamage(attacker,target,attacker.atk*action.power,0,false,false,i===0?'sukunaImpact':null,false,false,null,null,{type:'physical',penetration:action.penetration});
 }
 if(action.ready&&attacker.alive!==false&&attacker.hp>0){visualEffect('sukunaUnlock',attacker);unitFx(attacker,'ฟูกะพร้อมใช้','buff');}
}
function tftAttack(attacker,target,forceSkill=false){
 if(!target||target.hp<=0||attacker.exhausted||attacker.castUntil||TFT.isFrozen(attacker,stageClock))return;
 const hero=combatHero(attacker),effect=hero.effect||'';
 if(hero.passive?.lockTarget){const locked=TFT.lockedTarget(attacker,attacker.side==='ally'?enemies:fighters);if(locked){if((locked.cloakUntil||0)>stageClock)return;target=locked;}}
 faceTarget(attacker,target);
 if(effect==='raidMilim')return raidMilimAttack(attacker,target);
 if(effect==='raidSaitama')return raidSaitamaAttack(attacker,target);
 if(effect==='raidImu')return raidImuAttack(attacker,target);
 if(effect==='fuga')return sukunaAttack(attacker,target,hero,true);
 const ambush=attacker.ambush&&attacker.cloakUntil<=stageClock;
 if(ambush)attacker.ambush=false;
 if(TFT.meiHumanActive(attacker,hero)){
  // A sustained stream of small DOT hits: no projectile or persistent timer allocation.
  const show=stageClock>=(attacker.meiVisualAt||0);
  attacker.attackUntil=stageClock+(hero.visual?.attackMs||460)/1000;pose(attacker,true);
  if(show){attacker.meiVisualAt=stageClock+.4;playAttackAnimation(attacker);}
  const line=TFT.meiPierceLine(attacker,target,hero,attacker.side==='ally'?enemies:fighters);
  const power=attacker.atk*TFT.meiDotPower(attacker,hero)*(1+(attacker.dotDamage||0));
  if(show&&line.hits.length)visualEffect('humanPierce',attacker,line.end.x,line.end.y);
  let landed=false;
  for(const victim of line.hits){
   if((!trialContext&&!combat)||attacker.tigerUntil||attacker.hp<=0||attacker.alive===false)break;
   if(tftDamage(attacker,victim,power,0,false,false,show?'dot':null,true))landed=true;
  }
  if(landed&&(trialContext||combat)&&!attacker.tigerUntil&&attacker.alive!==false&&attacker.hp>0){
   const r=TFT.meiHumanHit(attacker,hero,stageClock,forceSkill);
   if(r.gain){syncShieldBar(attacker);if(show)shieldEffect(attacker,attacker.id);}
   if(r.activated){
    if(r.transformReady&&TFT.beginTigerForm(attacker,hero,stageClock,true)){
     pose(attacker,false);position(attacker);shieldEffect(attacker,attacker.id);visualEffect('buff',attacker);unitFx(attacker,'🐯 แปลงร่าง · โล่ +'+fmt(attacker.tigerTempShield),'buff');
    }else{position(attacker);visualEffect('buff',attacker);statusFx(attacker,'taunt','ยั่วยุ · ลดกายภาพ 90%');}
   }
  }
  return;
 }
 const special=CORE.consumeSkillAttack(attacker,hero,stageClock,forceSkill);
 if(attacker.tigerUntil&&hero.passive?.tigerFormSeconds){
  const p=hero.passive;attacker.attackUntil=stageClock+(hero.visual?.attackMs||360)/1000;pose(attacker,true);playAttackAnimation(attacker);
  if(special){
   if(blessingFx(attacker).charge)blessingVfx(attacker,'skill');
   const reduced=TFT.prepareTigerBite(target,hero,stageClock);
   if(reduced>0){unitFx(target,'HP → 50%','damage');setWidth(target.hpbar||target.bar,target.hp/target.maxHp*100+'%');}
   if(target.healLockUntil>stageClock){position(target);visualEffect('debuff',attacker,target.x,target.y);statusFx(target,'antiHeal','ห้ามฟื้นฟู 5 วิ');}
   for(let hit=0;hit<2;hit++){if((!trialContext&&!combat)||target.hp<=0||target.alive===false||attacker.hp<=0||attacker.alive===false)break;tftDamage(attacker,target,attacker.atk*p.tigerBitePower,0,false,false,'skillHit',false,true);}
  }else{
   const targets=(attacker.side==='ally'?enemies:fighters).filter(u=>u.hp>0&&u.alive!==false&&TFT.pxDist(attacker,u)<=TFT.attackRange(hero)+3);
   visualEffect('cleave',attacker,attacker.x,attacker.y);
   for(const u of targets){if((!trialContext&&!combat)||attacker.hp<=0||attacker.alive===false)break;tftDamage(attacker,u,attacker.atk*p.tigerNormalPower,0,false,false,null);}
  }
  return;
 }
 let mul=ambush?(hero.cloakShotMultiplier||1.7):1;
 if(special){
  if(blessingFx(attacker).charge)blessingVfx(attacker,'skill');
  if(effect!=='cloakshot')mul*=hero.skillPower||2;
  if(tftSkill(attacker,target)){
   if(attacker.totsukaCast||attacker.madaraCast)return;
   attacker.attackUntil=stageClock+(hero.visual?.attackMs||360)/1000;
   pose(attacker,true);
   playAttackAnimation(attacker);
   return;
  }
 }
 if(hero.passive?.lockTarget)attacker.lockedTarget=target;
 if(!special&&hero.passive?.sharinganMax){const before=attacker.sharinganStacks||0,n=TFT.addSharingan(attacker,hero);if(n>before){position(attacker);visualEffect('sharingan',attacker);unitFx(attacker,'เนตรวงแหวน '+n+'/'+hero.passive.sharinganMax,'buff');}}
 if(!special&&hero.passive?.healOnAttack){
  const allies=attacker.side==='ally'?fighters:enemies;
  showHealing(TFT.healWeakest(allies,1,()=>attacker.atk*hero.passive.healOnAttack,stageClock,healingBonus(attacker,true)),attacker);
 }
 const bonusCrit=(ambush?(hero.cloakCritBonus||0):0)+TFT.focusCritBonus(attacker,target,hero);
 attacker.attackUntil=stageClock+(hero.visual?.attackMs||300)/1000;
 pose(attacker,true);
 playAttackAnimation(attacker);
 if(TFT.isRanged(hero)){
  tftShot(attacker,target,mul,bonusCrit,ambush,special||ambush);
  if(special&&effect==='triple'){
   const extra=(attacker.side==='ally'?enemies:fighters)
    .filter(x=>x.hp>0&&x.alive!==false&&x!==target)
    .sort((a,b)=>TFT.pxDist(a,attacker)-TFT.pxDist(b,attacker));
   for(let i=0;i<2;i++){
    const second=extra[i]||target;
    tftShot(attacker,second,.85,0,false,true,'#b4ffe5');
   }
  }
 }else{
  let actual=mul;
  if(ambush&&target.hp/target.maxHp<(hero.executeThreshold||.35))
   actual*=hero.executeMultiplier||1.2;
  if(!special&&hero.normalSpread){
   const targets=TFT.normalSpreadTargets(attacker,target,attacker.side==='ally'?enemies:fighters,hero.normalSpread);
   const meleeSwing={target,shown:false};let landed=false;
   if(hero.effect==='madara')visualEffect('madaraFire',attacker,target.x,target.y);
   for(const u of targets){
    if(!trialContext&&!combat||attacker.hp<=0||attacker.alive===false)break;
    if(tftDamage(attacker,u,attacker.atk*actual*hero.normalSpread.power,bonusCrit,false,false,hero.effect==='madara'?null:'hit',false,false,meleeSwing))landed=true;
   }
   if(landed&&hero.effect==='madara'&&(trialContext||combat)&&attacker.hp>0&&attacker.alive!==false)gainWarStack(attacker,hero);
   return;
  }
  const extra=!special&&hero.cleave?TFT.cleaveTargets(target,attacker.side==='ally'?enemies:fighters,hero.cleave.radius):[];
  if(!special&&hero.cleave)visualEffect('cleave',attacker,target.x,target.y);
  tftDamage(attacker,target,attacker.atk*actual,bonusCrit,!!(special&&hero.skillGuaranteedCrit),false,special?'skillHit':'hit');
  for(const u of extra)tftDamage(attacker,u,attacker.atk*hero.cleave.power,0,false,false,null);
  if(special&&effect==='blink'&&target.hp>0)tftDamage(attacker,target,attacker.atk*.5,0,false,false,'skillHit',false,true);
 }
}
function enemyAttack(enemy,target){tftAttack(enemy,target)}
function heroAttack(hero,target){tftAttack(hero,target)}
const combatRewardModal=$('rewardModal'),combatSkillModal=$('skillModal');
function combatCanAdvance(){
 return !studioMode&&!trial&&combatRewardModal.hidden&&combatSkillModal.hidden&&!formationMode&&!boardGesture?.active&&state.autoBattle&&!suppressSave;
}
function tick(dt){
 if(!combatCanAdvance())return;
 const elapsed=Math.max(0,Math.min(.08,dt)),t=elapsed;
 if(consumeDomainPause(t))return;
  if(!dungeon&&!combat?.boss)farmElapsed+=elapsed;
  stageClock+=t;syncDomainScene();
 if(!combat){
  respawn-=t;
  if(respawn<=0){
   if(blessingFightersDirty){blessingFightersDirty=false;buildFighters();}
   if(dungeon)spawnDungeonBoss();
   else if(!farming()&&CORE.nextEncounter({...run(),autoBoss:state.autoBoss},HEROES)==='boss')spawnBossEncounter();
   else spawnWave();
  }
  return;
 }
 if(combat.boss){
  bossTime-=t;
  if(bossTime<=0){failBoss();return}
 }
 if(state.farmMode==='smart'&&farmWave&&farmElapsed>=60){finishFarmWave();beginTravel(1.2);save();return;}
  advanceNova(enemies);if(!combat||domainPaused())return;
  advanceNova(fighters);if(!combat||domainPaused())return;
  advanceTigerForms();advanceFinalFlames();if(!combat||domainPaused())return;
  advanceDots();if(!combat||domainPaused())return;
  advanceBlessingRegen();if(domainPaused())return;
  revealUnsupportedCloaks(fighters);revealUnsupportedCloaks(enemies);
  for(const f of fighters){
  if(!f.alive)continue;
 if(f.id==='madara'){expireMadaraShield(f);advanceMadaraMeteor(f);if(!combat||domainPaused())return;}
 if(TFT.isFrozen(f,stageClock)){f.walking=false;if(f.castUntil)f.castUntil+=t;position(f);continue;}
  if(advanceMadara(f)||advanceTotsuka(f)||advanceExplosion(f,true)){if(!combat||domainPaused())return;continue}
  f.remaining-=t;
  if(!backgroundSession&&f.attackUntil<stageClock&&f.sprite!==actorImages(f).idle){
   pose(f,false);f.node.classList.remove('burst');
  }
  const target=pickEnemy(f);
  if(!target){f.walking=false;position(f);continue}
  const hero=combatHero(f),glacierReady=sarahSkillReady(f,target,hero);
  let close=false;
  if(glacierReady){f.walking=false;faceTarget(f,target);}else close=pursueFacing(f,target,hero,t,'ally').inRange;
  position(f);
  if((close||glacierReady||dashCharged(f,hero))&&f.remaining<=0&&(f.cloakUntil<=stageClock||hero.passive?.shootWhileCloaked)){
   heroAttack(f,target);
   f.remaining=Math.max(.06,f.remaining+TFT.attackInterval(f,TFT.meiAttackBase(f,combatHero(f),f.cool),stageClock)/bearSpeed(f));
   if(!combat||domainPaused())return;
  }
 }
 for(const foe of enemies.slice()){
  if(foe.hp<=0)continue;
 if(foe.id==='raid_milim')raidMilimPhase(foe);
 if(foe.id==='raid_saitama'){raidSaitamaPhase(foe);if(!combat||domainPaused())return;}
 if(foe.id==='raid_imu'){raidImuPhase(foe);if(!combat||domainPaused())return;}
 if(foe.id==='madara'){expireMadaraShield(foe);advanceMadaraMeteor(foe);if(!combat||domainPaused())return;}
 if(TFT.isFrozen(foe,stageClock)){foe.walking=false;if(foe.castUntil)foe.castUntil+=t;position(foe);continue;}
  if(advanceSaitamaCast(foe)||advanceMadara(foe)||advanceTotsuka(foe)||advanceExplosion(foe,true)){if(!combat||domainPaused())return;continue}
  if(!backgroundSession&&foe.attackUntil<stageClock&&foe.sprite!==actorImages(foe).idle){
   pose(foe,false);foe.node.classList.remove('burst');
  }
  foe.remaining-=t;
  const target=targetHero(foe);
  if(target){
   const hero=combatHero(foe),glacierReady=sarahSkillReady(foe,target,hero);
   let close=false;
   if(glacierReady){foe.walking=false;faceTarget(foe,target);}else close=pursueFacing(foe,target,hero,t,'enemy').inRange;
   position(foe);
   if((close||glacierReady||dashCharged(foe,hero))&&foe.remaining<=0&&(foe.cloakUntil<=stageClock||hero.passive?.shootWhileCloaked)){
    enemyAttack(foe,target);
    foe.remaining=Math.max(.06,foe.remaining+TFT.attackInterval(foe,TFT.meiAttackBase(foe,combatHero(foe),foe.delay),stageClock)/bearSpeed(foe));
   }
  }else{foe.walking=false;position(foe)}
  if(!backgroundSession)setWidth(foe.bar,foe.hp/foe.maxHp*100+'%');
 }
 advanceTftShots(t);
 if(!combat||domainPaused())return;
 advanceFireTrails();if(!combat||domainPaused())return;
 if(!fighters.some(f=>f.alive&&!f.exhausted)&&!shots.some(q=>q.side==='ally')&&!fireTrails.some(f=>f.side==='ally')&&!enemies.some(u=>u.hp>0&&u.alive!==false&&(u.rinMarks?.length||(u.dots||[]).some(d=>d.left>0&&d.source?.side==='ally')))){
  if(combat?.boss){failBoss();return}
  log('💔 ทีมฟื้นตัวก่อนต้านมอนระลอกใหม่');finishFarmWave();beginTravel(1.2);save();return;
 }
 if(backgroundSession)return;
 for(const f of fighters){
  setWidth(f.hpbar,Math.max(0,f.hp/f.maxHp*100)+'%');
  const opacity=f.alive?'1':'0.2';if(f.node.style.opacity!==opacity)f.node.style.opacity=opacity;
 }
 $('bossTimer').hidden=!combat?.boss;
 if(combat?.boss)setText($('bossCountdown'),Math.ceil(bossTime));
}
// Keep elapsed time as in-memory debt, never estimate loot or outcomes.
const BACKGROUND_STEP=1/30,BACKGROUND_MAX_STEPS=3600;
function accrueBackground(bg,now,active){
 const elapsed=Math.max(0,(now-bg.last)/1000);bg.last=Math.max(bg.last,now);
 if(active)bg.debt+=elapsed;else bg.debt=0;
}
function drainBackground(bg,step,active,clock,budget,maxSteps=BACKGROUND_MAX_STEPS){
 const deadline=clock()+budget;let steps=0;
 while(bg.debt>1e-7&&steps<maxSteps&&active()&&(steps===0||clock()<deadline)){
  const dt=Math.min(BACKGROUND_STEP,bg.debt);
  step(dt);bg.debt=Math.max(0,bg.debt-dt);steps++;
 }
 if(!active()||bg.debt<=1e-7)bg.debt=0;
 return steps;
}
function advanceBackground(now,budget){
 const bg=backgroundSession;if(!bg)return;
 accrueBackground(bg,now,combatCanAdvance());
 bg.batch=true;
 try{drainBackground(bg,tick,combatCanAdvance,()=>performance.now(),budget);}
 finally{bg.batch=false;if(bg.savePending||performance.now()-lastSave>6000){bg.savePending=false;save();}}
}
function backgroundTick(){
 try{if(backgroundSession&&document.hidden)advanceBackground(performance.now(),50);}
 catch(error){pauseCombatOnError(error);}
}
function scheduleFrame(){if(!document.hidden&&!frameRequest)frameRequest=requestAnimationFrame(frame)}
function startBackground(from=performance.now()){
 if(frameRequest)cancelAnimationFrame(frameRequest);frameRequest=0;lastFrame=0;
 if(backgroundSession){
  if(backgroundSession.resumeMessage!==undefined){$('battleMessage').textContent=backgroundSession.resumeMessage;delete backgroundSession.resumeMessage;}
  if(!studioMode&&document.hidden&&!backgroundTimer)backgroundTimer=setInterval(backgroundTick,250);
  return;
 }
 clearDomainScene($('stageViewport'));backgroundSession={last:from,debt:0,batch:false,savePending:false};
 document.body.classList.add('background-idle');
 VFX?.cancelPreload?.();
 // Retain logical projectiles/trails but release all decorative nodes while hidden.
 for(const n of $('fxLayer').querySelectorAll('.image-vfx,.fx-number,.fx-ring,.fx-cloak,.fx-bolt'))disposeVisual(n);
 for(const n of document.querySelectorAll('.attached-susanoo,.system-status-vfx'))disposeVisual(n);
 for(const u of [...fighters,...enemies,...fallenEnemies])unmountCombatActor(u);
 for(const b of shots){disposeVisual(b.node);b.node=null;}
 for(const f of fireTrails){disposeVisual(f.node);f.node=null;}
 fireSpriteImages.clear();
 save();
 if(!studioMode&&document.hidden)backgroundTimer=setInterval(backgroundTick,250);
}
function stopBackground(){
 if(backgroundTimer){clearInterval(backgroundTimer);backgroundTimer=0;}
 if(backgroundSession)accrueBackground(backgroundSession,performance.now(),combatCanAdvance());
 scheduleFrame();
}
function finishBackground(){
 if(backgroundSession){
  const bg=backgroundSession;
  if(bg.resumeMessage!==undefined)$('battleMessage').textContent=bg.resumeMessage;
  backgroundSession=null;clearInterval(backgroundTimer);backgroundTimer=0;
  document.body.classList.remove('background-idle');
  lastFrame=0;lastHUD=0;refreshArenaSize();
  for(const u of [...fighters,...enemies]){
   if(!u.node)mountCombatActor(u);
   if(u.img){u.sprite='';pose(u,u.attackUntil>stageClock);}
   const bar=u.hpbar||u.bar;if(bar)bar.style.width=Math.max(0,u.hp/u.maxHp*100)+'%';
   if(u.node)u.node.style.opacity=u.hp>0&&u.alive!==false?'1':'.2';
   position(u);
  }
  syncDomainScene();for(const shot of shots)restoreShotVisual(shot);
  for(const f of fireTrails){if(!f.node)mountFireTrail(f);positionFireTrail(f);}
  $('battleLog').textContent=logLines.join('   ·   ');
  save();renderPanels();refreshArenaSize();if(trial)withTrial(warmActiveActors);else warmActiveActors();
 }
 scheduleFrame();
}
function pauseCombatOnError(error){
 console.error('AUTOCHEST combat paused:',error);
 state.autoBattle=false;
 if(backgroundSession){backgroundSession.debt=0;backgroundSession.batch=false;}
 if(backgroundTimer){clearInterval(backgroundTimer);backgroundTimer=0;}
 // Preserve the last valid progression and allow a manual reload; do not award fabricated wins.
 safe(()=>save(),null);safe(()=>refreshFormationControls(),null);
 const message='⚠ ระบบต่อสู้หยุดเพื่อความปลอดภัย · กรุณารีเฟรชหน้าเกม';
 if(backgroundSession)backgroundSession.resumeMessage=message;
 safe(()=>setText($('battleMessage'),message),null);
}
function frame(now){
 frameRequest=0;
 try{runFrame(now)}catch(error){pauseCombatOnError(error);lastFrame=0;}
 finally{scheduleFrame();}
}
function runFrame(now){
 if(document.hidden){startBackground();return;}
 if(backgroundSession){
  const bg=backgroundSession;
  if(bg.resumeMessage!==undefined)$('battleMessage').textContent=bg.resumeMessage;
  delete bg.resumeMessage;
  advanceBackground(performance.now(),6);
  if(bg.debt>1e-7){
   bg.resumeMessage=$('battleMessage').textContent;
   $('battleMessage').textContent='⏩ กำลังประมวลผลการต่อสู้เบื้องหลัง · เหลือ '+Math.ceil(bg.debt)+' วิ';
   scheduleFrame();return;
  }
  finishBackground();lastFrame=now;return;
 }
 if(!lastFrame)lastFrame=now;
 const dt=Math.max(0,(now-lastFrame)/1000);
 if(dt>.25&&combatCanAdvance()){
  startBackground(lastFrame);advanceBackground(performance.now(),6);
  if(backgroundSession?.debt<=1e-7)finishBackground();
  return;
 }
 if(trial){try{if(!trial.error)tickTrial(dt)}catch(error){console.error('Hero Trial:',error);recoverTrial(error)}}else if(!studioMode){const steps=Math.max(1,Math.ceil(dt/.08));for(let i=0;i<steps&&combatCanAdvance();i++)tick(dt/steps);}lastFrame=now;
 if(now-lastHUD>340){updateResources();lastHUD=now}
 if(now-lastSave>6000){save()}
 scheduleFrame();
}
// Trial shares the real attack/skill/shot code, but every mutable battle variable
// used by it is scoped to a disposable scene and restored synchronously.
function withTrial(fn){
 const scene=trial;if(!scene)return;
 const live={fighters,enemies,shots,fireTrails,stageClock,arenaSize,allyRevives,domainPause};
 trialContext=scene;fighters=scene.fighters;enemies=scene.enemies;shots=scene.shots;fireTrails=scene.fireTrails;
 stageClock=scene.clock;arenaSize=scene.size;allyRevives=scene.revives;domainPause=scene.domainPause||0;
 try{return fn()}finally{
  scene.clock=stageClock;scene.shots=shots;scene.fireTrails=fireTrails;scene.domainPause=domainPause;
  ({fighters,enemies,shots,fireTrails,stageClock,arenaSize,allyRevives,domainPause}=live);trialContext=null;
 }
}
function trialUnit(id,side,x,y,hp,maxHp,label,stars=1){
 const progress={level:1,stars},h=HEROES[id],st=h?CORE.stats(h,progress):{atk:100,cool:1,crit:0,critDamage:1};
 const actor={id,side,facing:side==='enemy'?-1:1,damageType:CORE.damageType(h),x,y,hp,maxHp,progress,atk:st.atk,cool:st.cool,crit:st.crit,critDamage:st.critDamage,alive:true,shield:0,attacks:CORE.openingSkillStacks(CORE.heroAtStars(h,stars)),attackUntil:0,cloakUntil:0,ambush:false,walking:false,label};
 if(side==='ally'&&trial?.id===id)actor.trialCostume=trial.costume;
 const node=el('div',{class:'fighter '+(side==='enemy'?'enemy-unit trial-dummy':'party-fighter')});
 node.innerHTML='<span class="mini-stars">'+(side==='enemy'?'DUMMY':'Lv.1 '+'★'.repeat(stars))+'</span>'+
 (h?'<img src="'+actorImages(actor).idle+'" alt="">':'<div class="dummy-icon">◎</div>')+
 '<div class="mini-hp"><i></i></div><span class="fighter-name">'+escapeText(label||h.name)+'</span><span class="trial-values"></span>';
 $('trialUnits').appendChild(node);actor.node=node;actor.img=node.querySelector('img');actor.sprite=h?actorImages(actor).idle:undefined;
 actor.hpbar=actor.bar=node.querySelector('.mini-hp i');actor.values=node.querySelector('.trial-values');if(h)pose(actor,false);
 return actor;
}
function resetTrial(){
 if($('trialModal').hidden)return;
 const id=$('trialHero').value,stars=Number($('trialStars').value)||1,h=CORE.heroAtStars(HEROES[id],stars),bossTrial=$('trialCount').value==='boss',count=bossTrial?1:Number($('trialCount').value),st=CORE.stats(HEROES[id],{level:1,stars}),arena=$('trialArena');
 DOMAIN_VFX?.clear($('trialArena'));clearVisualChildren($('trialUnits'));clearVisualChildren($('trialFx'));clearVisualChildren($('trialArena').querySelector('.fire-ground-layer'));$('trialLog').replaceChildren();
 trial={id,costume:$('trialCostume').value,clock:0,size:{width:arena.clientWidth,height:arena.clientHeight},fighters:[],enemies:[],shots:[],fireTrails:[],revives:new Map(),events:[],queue:[],active:null,nextAt:0,lastLog:'',note:'พร้อมทดลอง'};
 trial.hero=trialUnit(id,'ally',50,h.passive?.humanTickSeconds?51:78,st.hp,st.hp,undefined,stars);
 $('rinTrialForm').style.display=id==='rin'?'grid':'none';
 $('rinTrialForm').hidden=id!=='rin';
 trial.fighters.push(trial.hero);
 if(['raid_milim','raid_saitama','raid_imu'].includes(id)){
  Object.assign(trial.hero,{raidStart:0,raidBaseAtk:st.atk,raidBaseDelay:1.65,raidSkill:0,delay:1.65});
  const draft=studioMode?safe(()=>JSON.parse(sessionStorage.getItem('AUTOCHEST_VFX_DRAFT')),null):null;
  trial.raidEvent=draft?.hero===id?draft.event:null;
 }
 if(id==='sukuna')trial.hero.crit=Math.min(1,trial.hero.crit+.20);
 if(id==='rin'){
  trial.hero.rinForm=$('rinForm').value;
  trial.hero.damageType=trial.hero.rinForm==='Solar'?'physical':'magic';
  trial.hero.atk=Math.round(st.atk*(1+(trial.hero.rinForm==='Harmony'?h.passive.balancedAura:h.passive.aura)));
  withTrial(()=>{
   attachRin(trial.hero,trial.hero,'Aura');
   visualEffect(rinEvent(trial.hero,'Blessing'),trial.hero);
  });
 }
 if(h.passive?.magicGuard){const max=CORE.stats(HEROES.aqua,{level:1,stars:1}).hp;trial.fighters.push(trialUnit('aqua','ally',25,82,max,max,HEROES.aqua.name));}
 if(h.passive?.aquaReviveHp){const max=CORE.stats(HEROES.aqua,{level:1,stars:1}).hp;trial.fighters.push(trialUnit('aqua','ally',25,82,max,max,HEROES.aqua.name));}
 if(h.passive?.returnByDeath){
  for(const [other,x,y] of [['kirito',18,72],['asuna',37,90],['sinon',65,90],['lisbeth',82,72]]){
   const max=CORE.stats(HEROES[other],{level:1,stars:1}).hp;
   trial.fighters.push(trialUnit(other,'ally',x,y,other==='lisbeth'?Math.round(max*.5):max,max,HEROES[other].name));
  }
 }
 // Support targets start wounded; tanks can demonstrate ally shields.
 if(h.support||h.guard){
  for(const [other,x,ratio] of (h.support?.healTargets>=3?[['kirito',20,.33],['asuna',80,.55],['heathcliff',30,.65]]:[['kirito',22,.33],['asuna',78,.55]])){
   const max=CORE.stats(HEROES[other],{level:1,stars:1}).hp;
   trial.fighters.push(trialUnit(other,'ally',x,82,Math.round(max*(h.support?ratio:1)),max,HEROES[other].name));
  }
 }
 const cells=['raidSaitama','raidImu'].includes(h.effect)?[[50,42],[44,40],[56,40],[32,31],[70,31]]:h.passive?.tigerFormSeconds?[[50,42],[50,38],[56,42],[44,42],[50,25]]:h.effect==='totsuka'?[[50,42],[50,34],[59,42],[41,42],[50,25]]:h.debuff?.healDown?[[50,42],[50,34],[59,42],[41,42],[50,25]]:h.effect==='forwardDash'?[[50,42],[50,36],[55,34],[32,31],[70,31]]:h.normalSpread?[[50,42],[50,35],[55,39],[45,39],[80,20]]:h.cleave?[[50,42],[50,27],[66,37],[25,25],[80,20]]:(h.effect==='pierce'||h.effect==='firetrail')?[[50,42],[50,25],[50,10],[24,30],[76,30]]:[[50,38],[33,32],[67,32],[18,15],[82,15]];
 for(let i=0;i<count;i++){const [x,y]=cells[i];const dummy=trialUnit('__dummy','enemy',x,y,['madara','dragonNova','fuga','raidMilim','raidSaitama','raidImu'].includes(h.effect)?100000:bossTrial?12000:3000,['madara','dragonNova','fuga','raidMilim','raidSaitama','raidImu'].includes(h.effect)?100000:bossTrial?12000:3000,bossTrial?'👑 หุ่นบอส':'หุ่น '+(i+1));dummy.boss=bossTrial;dummy.trialArmor=bossTrial?{physicalDefense:40,magicDefense:36}:{physicalDefense:25,magicDefense:25};trial.enemies.push(dummy)}
 $('trialSkillName').innerHTML=rarityBadge(h)+' '+escapeText(h.skill)+(trial.costume?' <span class="costume-rarity '+(CORE.costumeDefs(HEROES,id).find(c=>c.id===trial.costume)?.rarity==='LEGENDARY'?'legendary':'epic')+'">'+escapeText(CORE.costumeDefs(HEROES,id).find(c=>c.id===trial.costume)?.name||trial.costume)+'</span>':'');
 $('trialStats').textContent='HP '+fmt(st.hp)+' · '+attackTypeLabel(trial.hero)+' '+fmt(trial.hero.atk)+' · '+(h.globalRange?'ทั่วสนาม':h.range+' ช่อง');
 $('trialPassive').disabled=!(h.passive||h.guard||h.fireTrail||h.effect==='cloakshot');
 $('trialNormal').textContent='⚔ โจมตีปกติ';$('trialSkill').textContent=h.effect==='passive'?'ไม่มีสกิล Active':['raid_milim','raid_saitama','raid_imu'].includes(id)?'✦ ทดลอง VFX ที่เลือก':'✦ ใช้สกิล';
 $('trialPassive').textContent=id==='subaru'?'ทดลอง Return by Death · เพื่อนล้ม 3 ตัว':['raid_milim','raid_saitama','raid_imu'].includes(id)?'ทดลอง Ultimate Aura':id==='sukuna'?(h.passive.domainCasts?'ทดลองฟูกะ '+h.passive.domainCasts+' ครั้ง → อาณาเขต':h.passive.domainRevive?'ทดลองคืนชีพ → อาณาเขต':'ทดลองคอมโบครบเงื่อนไข → ฟูกะ'):id==='rin'?'ทดลองตรา + เพื่อนโจมตี':h.effect==='madara'?'ทดสอบพลังสงคราม ×20':h.passive?.tigerFormSeconds?'ทดสอบสะสม 2 สกิล / แปลงร่าง':h.passive?.sharinganMax?'ทดสอบเนตรวงแหวน ×5':h.passive?.dodgeChance?'ทดสอบหลบหลีก ×5':h.fireTrail?'ทดสอบทางไฟซ้อน':h.debuff?.healDown?'ทดสอบตัดฮีล':h.passive?.magicGuard?'ทดสอบรับดาเมจแทน':h.effect==='explosion'?'ทดลองหมดแรง':h.passive?.berserkThreshold?'ทดสอบต้านเวท / Berserk / อมตะ':h.passive?.reviveHp?'ทดสอบคืนชีพตัวเอง':h.support?.reviveHp?'ทดสอบชุบเพื่อน':h.passive?.aquaReviveHp?'ทดสอบคืนชีพ':h.passive?.focusCritStep?'ทดสอบคริต่อเนื่อง':h.passive?.enemyDeathHeal?'ทดสอบฮีลเมื่อศัตรูตาย':h.passive?.healOnAttack?'ทดสอบฮีลปกติ':h.guard?'ทดสอบยั่วยุ':h.effect==='cloakshot'?'ทดสอบซุ่มยิง':h.passive?.damageReduction?'ทดสอบลดดาเมจ':'ทดลองพาสซีฟ';
 withTrial(()=>{applyOpeningCritBuff(fighters);renderTrial();warmActiveActors();});
}
// Keep the whole delayed skill sequence visible in Hero Trial.
function trialDotProgress(scene,clock){
 const living=scene.enemies.filter(u=>u.hp>0&&u.alive!==false);
 const pending=living.flatMap(u=>(u.dots||[]).filter(d=>d.source.side==='ally'&&d.source.id===scene.hero.id));
 const frozen=living.filter(u=>TFT.isFrozen(u,clock)&&!(u.tsukuyomiUntil>clock));
 const left=Math.max(0,...pending.map(d=>d.left));
 const seconds=Math.max(0,...frozen.map(u=>u.freezeUntil-clock));
 return {pending:pending.length,frozen:frozen.length,left,seconds,busy:pending.length>0||frozen.length>0||living.some(u=>u.rinMarks?.length)};
}
function renderTrial(){
 for(const u of [...fighters,...enemies]){
  position(u);setWidth(u.hpbar,u.hp/u.maxHp*100+'%');
  const dotLeft=u.hp>0?Math.max(0,...(u.dots||[]).map(d=>d.left)):0;
  const frozen=u.hp>0&&TFT.isFrozen(u,stageClock);
  const critBuff=TFT.debuffValue(u,'critUp',stageClock),critDmgBuff=TFT.debuffValue(u,'critDamageUp',stageClock),damageDown=TFT.debuffValue(u,'attackDown',stageClock),antiHeal=TFT.debuffValue(u,'healDown',stageClock),burn=fireTrails.filter(f=>f.side!==u.side&&TFT.fireContains(f,u,stageClock)).length;
  const defense=combatHero(u)||{};
  const value=fmt(u.hp)+' / '+fmt(u.maxHp)+' · DEF '+(defense.physicalDefense||0)+' / MDEF '+(defense.magicDefense||0)+(bearRage(u)?' · Berserk · ตีเร็ว +'+Math.round((combatHero(u).passive.berserkSpeed||0)*100)+'% · วิ่งเร็ว +'+Math.round((combatHero(u).passive.berserkMove||0)*100)+'%':'')+(critBuff?' · CRIT +'+Math.round(critBuff*100)+'%':'')+(critDmgBuff?' · CDMG +'+Math.round(critDmgBuff*100)+'%':'')+(damageDown?' · DMG −'+Math.round(damageDown*100)+'%':'')+(u.sealed?' · ผนึกคืนชีพ':'')+(u.sharinganStacks?' · เนตร '+u.sharinganStacks+'/5':'')+(HEROES[u.id]?.passive?.humanTickSeconds&&!u.tigerUntil?' · STACK '+(u.meiStacks||0)+'/'+HEROES[u.id].passive.humanStackCap+' · ชาร์จ '+(u.meiCharge||0)+'/'+combatHero(u).passive.humanGuardHits+' · สกิล '+(u.meiSkillStacks||0)+'/'+combatHero(u).passive.humanTransformSkills :'')+(HEROES[u.id]?.passive?.humanTickSeconds&&TFT.meiPhysicalMultiplier(u,combatHero(u),'physical',stageClock)<1?' · ลดกายภาพ '+Math.round((1-TFT.meiPhysicalMultiplier(u,combatHero(u),'physical',stageClock))*100)+'%':'')+(TFT.sukunaDomainActive(u,stageClock)?' · อาณาเขต '+Math.max(0,u.sukunaDomainUntil-stageClock).toFixed(1)+'s':'')+(u.finalFlameUntil?' · 🔥 อมตะ '+Math.max(0,u.finalFlameUntil-stageClock).toFixed(1)+'s':'')+(burn?' · 🔥 ×'+burn:'')+(antiHeal?' · ฮีล −'+Math.round(antiHeal*100)+'%':'')+(u.shield?' · โล่ '+fmt(u.shield):'')+(frozen?' · '+(u.tsukuyomiUntil>stageClock?'อ่านจันทรา ':'❄ ')+(Math.ceil((u.freezeUntil-stageClock)*10)/10).toFixed(1)+'s':dotLeft?' · DOT '+dotLeft+' ครั้ง':'');
  if(u.values.textContent!==value)u.values.textContent=value;
 }
 const scene=trialContext;
 const armor=combatHero(scene.hero)||{};
 $('trialStats').textContent='HP '+fmt(scene.hero.maxHp)+' · '+attackTypeLabel(scene.hero)+' '+fmt(scene.hero.atk)+' · DEF '+(armor.physicalDefense||0)+' / MDEF '+(armor.magicDefense||0)+(scene.hero.id==='raid_imu'?' · BLOCK '+Math.round(raidImuDefense(scene.hero).block*100)+'%':'');
 const progress=trialDotProgress(scene,stageClock);
 const busy=domainPaused()||!!scene.error||!!scene.hero.castUntil||!!scene.active||scene.queue.length>0||shots.length>0||stageClock<scene.nextAt||progress.busy;
 $('trialNormal').disabled=busy||!scene.hero.alive||!!scene.hero.exhausted;
 $('trialSkill').disabled=HEROES[scene.hero.id]?.effect==='passive'||busy||!scene.hero.alive||!!scene.hero.exhausted||TFT.sukunaDomainActive(scene.hero,stageClock);
 $('trialHit').disabled=busy||!scene.hero.alive||!!scene.hero.exhausted;
 const h=combatHero(scene.hero);
 $('trialPassive').disabled=busy||!scene.hero.alive||!!scene.hero.exhausted||!(h.passive||h.guard||h.fireTrail||h.effect==='cloakshot');
 if($('trialRevive')){$('trialRevive').hidden=!(h.passive?.finalFlameSeconds||h.passive?.tigerFormSeconds||h.passive?.domainRevive);$('trialRevive').disabled=busy||!scene.hero.alive||!!scene.hero.finalFlameUntil||!!scene.hero.tigerUsed||!!scene.hero.sukunaRevived;$('trialRevive').textContent=h.passive?.domainRevive?'ทดสอบคืนชีพ '+(scene.hero.sukunaRevived?1:0)+'/1':h.passive?.tigerFormSeconds?'🐯 ทดสอบคืนชีพ '+(scene.hero.tigerUsed?1:0)+'/1':(h.id==='sarah'?'❄ ทดสอบอมตะ ':'🔥 ทดสอบคืนชีพ ')+(scene.hero.reviveCount||0)+'/'+(h.passive.reviveLimit||1);}
 $('trialNote').textContent=scene.hero.id==='subaru'?scene.note+(scene.hero.subaruImmortal?' · อมตะ':scene.hero.subaruReturnUsed?' · ใช้ Return by Death แล้ว':'') :domainPaused()?'กางอาณาเขต · หยุดการต่อสู้ชั่วคราว':TFT.sukunaDomainActive(scene.hero,stageClock)?'อาณาเขต '+Math.max(0,scene.hero.sukunaDomainUntil-stageClock).toFixed(1)+' วิ'+(scene.hero.lastDomainAttack?' · '+scene.hero.lastDomainAttack:'')+(TFT.isImmortal(scene.hero,stageClock)?' · อมตะ':''):scene.hero.tigerUntil?'🐯 ร่างพยัคฆ์ ('+(scene.hero.tigerFromSkill?'จากสกิล':'จากคืนชีพ')+') · ยั่วยุ · เหลือ '+Math.max(0,scene.hero.tigerUntil-stageClock).toFixed(1)+' วิ':scene.hero.totsukaCast?'ซูซาโนะโอะ · ฮิต '+scene.hero.totsukaCast.hits+'/2 · เหลือ '+Math.max(0,scene.hero.castUntil-stageClock).toFixed(1)+' วิ':scene.hero.finalFlameSpent?'🔥 เพลิงสุดท้ายดับ · ตายถาวร':scene.hero.finalFlameUntil?'🔥 อมตะ '+Math.max(0,scene.hero.finalFlameUntil-stageClock).toFixed(1)+' วินาที · โจมตีและใช้สกิลได้':fireTrails.length?'🔥 ทางไฟ '+fireTrails.length+' เส้น · ซ้อนทับได้ · จางตามแนวบิน':progress.frozen?'❄ แช่แข็ง '+progress.frozen+' เป้าหมาย · เหลือ '+(Math.ceil(progress.seconds*10)/10).toFixed(1)+' วินาที':progress.pending?'คำสาปกำลังทำงาน · เหลือ '+progress.left+' ครั้งก่อนจบ'+(h.passive?.dotFreezeSeconds?'และแช่แข็ง':''):scene.note;
 const key=JSON.stringify(scene.events);
 if(scene.lastLog!==key){
  scene.lastLog=key;$('trialLog').innerHTML=scene.events.map(e=>'<div class="trial-event '+e.kind+'"><span>'+escapeText(e.name)+'</span><b>'+escapeText(e.label)+'</b></div>').join('');
 }
}
function queueTrial(mode){
 if(!trial||trial.domainPause>1e-8||trial.hero.exhausted||trial.hero.castUntil||trial.error||trial.active||trial.queue.length||trial.shots.length||trial.clock<trial.nextAt||trialDotProgress(trial,trial.clock).busy)return;
 const h=combatHero(trial.hero);
 if(mode==='skill'&&h.effect==='passive')return;
 if(mode==='reviveTest'&&h.passive?.domainRevive){if(trial.hero.sukunaRevived)return;trial.queue=['lethal','normal'];}
 else if(mode==='reviveTest'&&h.passive?.tigerFormSeconds){if(trial.hero.tigerUsed)return;trial.queue=['lethal'];}
 else if(mode==='reviveTest'&&h.passive?.finalFlameSeconds){trial.queue=Array(Math.max(1,(h.passive.reviveLimit||1)-(trial.hero.reviveCount||0))).fill('lethal');}
 else if(mode==='passive'){
  if(h.passive?.returnByDeath){if(trial.hero.subaruReturnUsed||!trial.hero.alive)return;trial.queue=['subaruFriend','subaruFriend','subaruFriend','lethal'];}
  else if(h.passive?.tigerFormSeconds){trial.queue=trial.hero.tigerUntil?['normal','skill','healTest']:Array(Math.max(1,h.passive.humanGuardHits*(h.passive.humanTransformSkills-(trial.hero.meiSkillStacks||0))-(trial.hero.meiCharge||0))).fill('normal');}
 else if(h.effect==='fuga'){const g=TFT.sukunaGauge(trial.hero,h);trial.queue=TFT.sukunaDomainActive(trial.hero,trial.clock)?['normal']:h.passive.domainRevive&&!h.passive.domainCasts&&!trial.hero.sukunaRevived?['lethal','normal']:Array(g.need-g.count).fill('normal').concat('skill',...Array.from({length:Math.max(0,(h.passive.domainCasts||1)-(trial.hero.sukunaCasts||0)-1)},()=>Array(g.need).fill('normal').concat('skill')).flat(),...(h.passive.domainCasts?['normal']:[]));}
 else if(h.effect==='dragonNova')trial.queue=['skill','rinTest'];
 else if(['raidMilim','raidSaitama','raidImu'].includes(h.effect))trial.queue=['raidAuraTest'];
 else if(h.effect==='madara')trial.queue=Array(Math.max(1,h.passive.warMax-(trial.hero.warStacks||0))).fill('normal');
 else if(h.effect==='explosion')trial.queue=['skill'];
  else if(h.passive?.reviveHp&&h.support?.reviveHp)trial.queue=['lethal','hit'];
  else if(h.support?.reviveHp){
   const fallen=trial.fighters.find(u=>u!==trial.hero&&u.alive&&!u.revivedByAlly);
   if(!fallen||(trial.hero.supportRevives||0)>=h.support.reviveLimit){trial.note='ใช้สิทธิ์ชุบชีวิตครบแล้ว · รีเซ็ตสนามเพื่อทดลองอีกครั้ง';withTrial(renderTrial);return;}
   fallen.hp=0;fallen.alive=false;fallen.node.classList.remove('cloaked');fallen.node.style.opacity='.2';trial.queue=['skill'];
  }
  else if(h.passive?.sharinganMax)trial.queue=Array(5).fill('normal');
  else if(h.passive?.dodgeChance)trial.queue=Array(5).fill('hit');
  else if(h.fireTrail)trial.queue=['skill','skill'];
  else if(h.debuff?.healDown)trial.queue=['skill','healTest'];
  else if(h.passive?.magicGuard)trial.queue=['protect'];
  else if(h.passive?.aquaReviveHp)trial.queue=['lethal'];
  else if(h.passive?.berserkThreshold)trial.queue=h.passive.magicResistance?['hit','magicHit','lethal','skill']:['lethal','skill'];
 else if(h.passive?.reviveHp)trial.queue=['lethal','hit'];
  else if(h.passive?.focusCritStep)trial.queue=Array(5).fill('normal');
  else if(h.guard)trial.queue=['skill','taunt'];
  else if(h.effect==='cloakshot')trial.queue=['skill','ambush'];
  else if(h.passive?.enemyDeathHeal)trial.queue=['killTest'];
  else if(h.passive?.healOnAttack)trial.queue=['normal'];
  else trial.queue=['hit'];
 }else if(h.effect==='fuga'&&mode==='skill')trial.queue=Array(Math.max(0,TFT.sukunaGauge(trial.hero,h).need-TFT.sukunaGauge(trial.hero,h).count)).fill('normal').concat('skill');
 else trial.queue=[mode];
 trial.note='กำลังทดลอง...';trial.deadline=trial.clock+(h.effect==='madara'||h.effect==='fuga'?60:h.passive?.humanTickSeconds?25:12);
 withTrial(renderTrial);
}
function tickTrial(dt){
 withTrial(()=>{
  const scene=trialContext,actor=scene.hero,h=combatHero(actor),t=Math.max(0,Math.min(.08,dt));
  if(consumeDomainPause(t)){renderTrial();return;}
  stageClock+=t;syncDomainScene();
  if(scene.deadline&&stageClock>scene.deadline&&(scene.active||scene.queue.length||shots.length)){
   scene.active=null;scene.queue=[];clearTftShots();scene.nextAt=stageClock;scene.deadline=0;
   scene.note='การทดลองใช้เวลานานเกินไป · กดลองใหม่หรือรีเซ็ตสนาม';actor.walking=false;renderTrial();return;
  }
  if(actor.attackUntil<=stageClock){pose(actor,false);actor.node.classList.remove('burst')}
  advanceNova(enemies);advanceTigerForms();advanceFinalFlames();advanceTftShots(t);if(domainPaused()){renderTrial();return;}advanceDots();advanceFireTrails();if(domainPaused()){renderTrial();return;}
  revealUnsupportedCloaks(fighters);revealUnsupportedCloaks(enemies);
 if(actor.id==='madara'){expireMadaraShield(actor);advanceMadaraMeteor(actor);}
 if(actor.id==='raid_imu')raidImuPhase(actor);
 if(TFT.isFrozen(actor,stageClock)){actor.walking=false;if(actor.castUntil)actor.castUntil+=t;renderTrial();return;}
  if(actor.castUntil){if(!advanceSaitamaCast(actor)&&!advanceMadara(actor)&&!advanceTotsuka(actor))advanceExplosion(actor,false);renderTrial();return}
  if(!scene.active&&scene.queue.length&&stageClock>=scene.nextAt&&!shots.length)scene.active=scene.queue.shift();
  if(scene.active){
   const cmd=scene.active,target=h.passive?.approachDash&&!['hit','lethal','taunt','protect','healTest'].includes(cmd)?selectAssassinTarget(actor,enemies,h,cmd==='skill'):(h.passive?.lockTarget||h.passive?.lowestHpTarget)?TFT.selectCombatTarget(actor,enemies,stageClock,h):enemies.find(u=>u.hp>0);
   if(cmd==='subaruFriend'){
    const victim=fighters.find(u=>u!==actor&&u.hp>0&&u.alive!==false&&u.id!=='lisbeth');
    if(victim){tftDamage(target||enemies[0],victim,100*(victim.maxHp+(victim.shield||0)),0,false,true,null);scene.note='เพื่อนล้ม '+fighters.filter(u=>u!==actor&&u.alive===false).length+' ตัว';}
    scene.active=null;scene.nextAt=stageClock+.55;
   }else if(cmd==='rinTest'){
    for(const type of ['physical','magic']){
     const helper={id:'__helper',side:'ally',damageType:type,crit:0,hp:100,maxHp:100,alive:true};
     for(const u of enemies)if(u.hp>0)tftDamage(helper,u,1000,0,false,false,null);
    }
    scene.note='เพื่อนโจมตีกายภาพและเวทอย่างละ 1,000 · รอตราระเบิด';
    scene.active=null;scene.nextAt=stageClock+.3;
   }else if(cmd==='raidAuraTest'&&['raid_milim','raid_saitama','raid_imu'].includes(actor.id)){
    actor.hp=Math.max(1,Math.floor(actor.maxHp*.30));actor.raidFury=false;if(actor.id==='raid_saitama'){actor.y=60;position(actor);raidSaitamaPhase(actor);}else if(actor.id==='raid_imu')raidImuPhase(actor);else raidMilimPhase(actor);scene.note='Ultimate Aura · HP 30%';scene.active=null;scene.nextAt=stageClock+.8;
   }else if(cmd==='killTest'){
    if(target){const source=fighters.find(u=>u!==actor&&u.hp>0&&u.alive!==false)||actor;tftDamage(source,target,target.hp+(target.shield||0)+1,0,false,true,'hit');scene.note='ศัตรูตายจากการโจมตีของเพื่อน · ตรวจ HP สมาชิกทีม';}
    scene.active=null;scene.nextAt=stageClock+.3;
   }else if(cmd==='healTest'){
     if(target){const blocked=TFT.debuffValue(target,'healDown',stageClock);const result=TFT.healWeakest([target],1,()=>Math.min(400,target.maxHp-target.hp),stageClock);
      showHealing(result,target);scene.note='ทดลองฟื้นฟู · ลดฮีล '+Math.round(blocked*100)+'%';}
     scene.active=null;scene.nextAt=stageClock+.3;
    }else if(['hit','magicHit','lethal','taunt','protect'].includes(cmd)){
    const dummy=target||enemies[0],victim=cmd==='protect'?fighters.find(u=>u!==actor&&u.damageType==='magic'&&u.hp>0):cmd==='taunt'?TFT.findTarget(dummy,fighters,stageClock):actor;
    if(victim&&victim.alive){
     if(cmd==='taunt')scene.note='AI เลือกเป้าหมาย: '+HEROES[victim.id].name;
     const power=cmd==='lethal'?Math.ceil((victim.hp+(victim.shield||0)+1)/Math.max(.01,TFT.defenseMultiplier(combatHero(victim),'physical')*(1-(combatHero(victim)?.passive?.damageReduction||0))*TFT.meiPhysicalMultiplier(victim,combatHero(victim),'physical',stageClock))):100;
     const before=victim.hp+(victim.shield||0);
      const source=cmd==='magicHit'?{...dummy,damageType:'magic',crit:0}:cmd==='hit'&&(h.passive?.magicResistance||h.passive?.humanTickSeconds)?{...dummy,damageType:'physical',crit:0}:dummy;
      const landed=tftDamage(source,victim,power);
      if(cmd==='magicHit')unitFx(victim,'เวท 100 → '+fmt(before-victim.hp-(victim.shield||0)),'status');
     if(cmd==='protect')scene.note='ทดลองให้เพื่อนเวทรับดาเมจ 100 หน่วย';
     else if(cmd!=='taunt')scene.note=!landed&&h.passive?.dodgeChance?'หลบหลีกสำเร็จ · ไม่เสีย HP หรือโล่':cmd==='lethal'?'ทดลองรับดาเมจจน HP เหลือ 0':cmd==='magicHit'?'ทดลองเวท 100 หน่วย · รับจริง '+fmt(before-victim.hp-(victim.shield||0)):'รับการโจมตีกายภาพพื้นฐาน 100 หน่วย';
    }
    scene.active=null;scene.nextAt=stageClock+.55;
   }else if(!target||!actor.alive){
    scene.active=null;scene.queue=[];scene.note='รีเซ็ตสนามเพื่อทดลองใหม่';
   }else if(actor.cloakUntil<=stageClock||h.passive?.shootWhileCloaked){
    const close=pursueFacing(actor,target,h,t,'ally').inRange;
    if(close||(h.effect==='dash'&&cmd==='skill')){
     actor.walking=false;
     actor.attacks=0;
     if(h.effect==='raidMilim')trialRaidMilimAction(actor,target,cmd,scene);
     else if(h.effect==='raidSaitama')trialRaidSaitamaAction(actor,target,cmd,scene);
     else if(h.effect==='raidImu')trialRaidImuAction(actor,target,cmd,scene);
     else tftAttack(actor,target,cmd==='skill');
     if(actor.madaraCast)scene.note='ซูซาโนะโอะ · ร่าย 1.5 วิ';
     else if(h.effect==='madara')scene.note='พลังสงคราม '+(actor.warStacks||0)+'/'+h.passive.warMax;
     else if(actor.totsukaCast)scene.note='เรียกซูซาโนะโอะ · เตรียมฟันที่ 1.25 และ 1.75 วิ';
     else if(h.passive?.sharinganMax)scene.note='เนตรวงแหวน '+(actor.sharinganStacks||0)+'/'+h.passive.sharinganMax+' · PATK +'+Math.round(TFT.sharinganBonus(actor,h).atk*100)+'% · CRIT +'+Math.round(TFT.sharinganBonus(actor,h).crit*100)+' จุด%';
     else if(h.passive?.focusCritStep)scene.note='โอกาสคริติคอลปกติ '+Math.round((actor.crit+Math.min(h.passive.focusCritMax,(actor.focusHits||0)*h.passive.focusCritStep))*100)+'%';
     else if(h.effect==='fuga'){const gauge=TFT.sukunaGauge(actor,h);scene.note=TFT.sukunaDomainActive(actor,stageClock)?'อาณาเขต · '+Math.ceil(actor.sukunaDomainUntil-stageClock)+' วิ':cmd==='skill'&&gauge.count===0?'ใช้ '+h.skill:'คอมโบ '+gauge.count+'/'+gauge.need+(gauge.count===gauge.need?' · ฟูกะพร้อมใช้':'');}
     else if(!['raidMilim','raidSaitama','raidImu'].includes(h.effect))scene.note=cmd==='skill'?'ใช้ '+h.skill:cmd==='ambush'?'โจมตีหลังหมดพรางตัว':'โจมตีปกติ';
     scene.active=null;scene.nextAt=stageClock+(TFT.meiHumanActive(actor,h)?TFT.meiAttackBase(actor,h,actor.cool):Math.max(.3,h.cool));
     if(h.effect==='cloakshot'&&cmd==='skill'&&scene.queue[0]==='ambush')scene.nextAt=Math.max(scene.nextAt,actor.cloakUntil);
    }
   }
  }
  renderTrial();
 });
}
function recoverTrial(error){
 if(!trial)return;DOMAIN_VFX?.clear($('trialArena'));trial.domainPause=0;
 trial.error=true;trial.active=null;trial.queue=[];trial.shots=[];trial.fireTrails=[];trial.nextAt=trial.clock;trial.deadline=0;
 clearVisualChildren($('trialFx'));clearVisualChildren($('trialArena').querySelector('.fire-ground-layer'));
 trial.note='เกิดข้อผิดพลาดในการทดลอง · กดรีเซ็ตสนามเพื่อเริ่มใหม่';
 $('trialNote').textContent=trial.note;
 for(const id of ['trialNormal','trialSkill','trialPassive','trialHit','trialRevive'])if($(id))$(id).disabled=true;
}
function refreshTrialCostumes(id,preferred){
 const picker=$('trialCostume'),defs=CORE.costumeDefs(HEROES,id).filter(c=>studioMode||costumeImages(id,c.id));
 const options=[{id:'',name:'ชุดดั้งเดิม'},...defs];
 picker.innerHTML=options.map(c=>'<option value="'+escapeText(c.id)+'">'+escapeText((c.rarity?c.rarity+' · ':'')+c.name)+'</option>').join('');
 const equipped=state.costumes?.[id]?.equipped||'';
 const choice=preferred===undefined?equipped:preferred;
 picker.value=options.some(c=>c.id===choice)?choice:'';
 picker.disabled=options.length===1;
}
function openTrial(id,costume){
 if(!HEROES[id]||trial)return;
 if(id==='rin'){
  const draft=studioMode?safe(()=>JSON.parse(sessionStorage.getItem('AUTOCHEST_VFX_DRAFT')),null):null;
  $('rinForm').value=draft?.event?.match(/^rin(Solar|Lunar|Harmony)/)?.[1]||CORE.rinForm(state,HEROES);
 }
 trialReturnFocus=document.activeElement;
 $('trialHero').innerHTML=[...IDS,...(studioMode&&Object.values(RAID).some(b=>b.available&&b.id===studioTrialId)?[studioTrialId]:[])].map(id=>'<option value="'+id+'">'+HEROES[id].rarity+' · '+escapeText(HEROES[id].name)+'</option>').join('');
 $('trialHero').value=id;refreshTrialCostumes(id,costume);$('trialStars').value='1';$('trialModal').hidden=false;resetTrial();$('trialClose').focus();
}
function closeTrial(){
 if($('trialModal').hidden)return;
 if(studioMode){resetTrial();return}
 trial=null;$('trialModal').hidden=true;DOMAIN_VFX?.clear($('trialArena'));clearVisualChildren($('trialUnits'));clearVisualChildren($('trialFx'));clearVisualChildren($('trialArena').querySelector('.fire-ground-layer'));
 if(trialReturnFocus?.isConnected)trialReturnFocus.focus();trialReturnFocus=null;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-trial-hero]');if(b&&!b.disabled){e.preventDefault();openTrial(b.dataset.trialHero,b.dataset.trialCostume)}});
$('rinForm').addEventListener('change',resetTrial);
$('trialHero').addEventListener('change',()=>{refreshTrialCostumes($('trialHero').value);resetTrial()});$('trialCostume').addEventListener('change',resetTrial);$('trialCount').addEventListener('change',resetTrial);$('trialStars').addEventListener('change',resetTrial);
$('trialReset').addEventListener('click',resetTrial);$('trialClose').addEventListener('click',closeTrial);$('trialOverlay').addEventListener('click',closeTrial);
for(const [id,mode] of [['trialNormal','normal'],['trialSkill','skill'],['trialPassive','passive'],['trialHit','hit'],['trialRevive','reviveTest']])$(id)?.addEventListener('click',()=>queueTrial(mode));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('trialModal').hidden){e.preventDefault();e.stopImmediatePropagation();closeTrial()}});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(trial){trial.size={width:$('trialArena').clientWidth,height:$('trialArena').clientHeight};withTrial(()=>{renderTrial();for(const shot of shots)positionShot(shot);for(const f of fireTrails)positionFireTrail(f)})}}).observe($('trialArena'));
function refreshUpgradePicker(){
 const picker=$('upgradePicker');if(!picker)return;
 const all=IDS.filter(id=>state.owned[id]),eligible=filterHeroes(all,'Upgrade');
 if($('filterCountUpgrade'))$('filterCountUpgrade').textContent='พบ '+eligible.length+' / '+all.length+' ตัวที่มีแล้ว';
 const ids=eligible.includes(selected)?eligible:[selected,...eligible].filter(id=>HEROES[id]);
 picker.innerHTML=ids.map(id=>'<option value="'+id+'"'+(id===selected?' selected':'')+'>'+escapeText(upgradeOptionLabel(id))+'</option>').join('');
 picker.disabled=!eligible.length;
}
function searchUpgrade(){
 const eligible=filterHeroes(IDS.filter(id=>state.owned[id]),'Upgrade');
 if(eligible.length&&!eligible.includes(selected))choose(eligible[0]);
 refreshUpgradePicker();
 $('heroDetails').hidden=!eligible.length;
}
function closeManagement(){
 if(blessingRun)stopBlessingRun('หยุดสุ่มแล้ว',false);
 if(!managementPanel)return;
 if(managementPanel.id==='panel-summon'&&summonBusy)showSummonOutcome();
 managementPanel.hidden=true;managementPanel=null;$('collectionShortcut')?.setAttribute('aria-expanded','false');
 document.body.classList.remove('management-open');
 const restore=managementFocus?.isConnected&&!managementFocus.closest('[hidden]')?managementFocus:$('battleShortcut');
 restore?.focus({preventScroll:true});managementFocus=null;syncMusicScene();
}
function openManagement(name,button){
 if(name!=='upgrade'&&blessingRun)stopBlessingRun('หยุดสุ่มแล้ว',false);
 const next=$('panel-'+name);if(!next)return;
 if(!managementPanel||button&&!button.closest('.management-modal'))managementFocus=button||$('battleShortcut');
 if(managementPanel)managementPanel.hidden=true;
 managementPanel=next;
 if(name==='tutorial')renderTutorial();
 if(name==='upgrade'){$('heroDetails').hidden=false;studioView(button===$('collectionShortcut')||button===$('tutorialAction')?'roster':'detail');renderSelected();renderStudio();refreshUpgradePicker();}
 if(name==='raid'){renderRaidPanel();}
 if(name==='inventory'){if(button===$('inventoryShortcut')){inventoryReset();invTab='items';}renderInventory();}
 if(name==='summon'){renderSummonPool();if(!summonBusy)showSummonBanner();updateSummonWallet();window.AUTOCHEST_SUMMON_FILM?.prewarm(HEROES)}
 next.hidden=false;document.body.classList.add('management-open');$('collectionShortcut')?.setAttribute('aria-expanded',String(name==='upgrade'));
 next.querySelector('.panel-close').focus();syncMusicScene();
}
function renderTutorial(){window.AUTOCHEST_TUTORIAL_UI?.welcome();}
function initNavigationUI(){
 if(!NAV)return;
 window.AUTOCHEST_TUTORIAL_UI?.init({
  state:()=>state,core:CORE,roster:HEROES,save,close:closeManagement,
  formation:()=>formationMode,activity:()=>dungeon,studio:()=>studioMode,
  selected:()=>selected,update:updateResources
 });
 document.querySelector('.team-synergy-panel')?.addEventListener('toggle',e=>{
  if(e.target.open)save('synergy');
 });
 for(const button of document.querySelectorAll('[data-mode-switch]'))button.addEventListener('click',()=>{if(switchMode(button.dataset.modeSwitch,true))closeManagement();});
 for(const link of document.querySelectorAll('[data-exit-combat-page]'))link.addEventListener('click',e=>{if(!leaveCurrentActivity())e.preventDefault();});
 $('farmLeaveActivity')?.addEventListener('click',()=>{if(leaveCurrentActivity())renderFarmControls();});
 $('dungeonStopBtn')?.addEventListener('click',()=>{if(dungeon&&dungeon.kind!=='raid')leaveCurrentActivity();});
}
const picker=el('select',{id:'upgradePicker','aria-label':'เลือกฮีโร่ที่จะเสริมแกร่ง'});
$('heroDetails').before(picker);
createHeroFilters('Collection',$('heroList'),'collection',()=>{heroPage=0;renderHeroes()});
$('heroFavoritesToggle').addEventListener('click',()=>{favoritesOnly=!favoritesOnly;heroPage=0;renderHeroes()});
createHeroFilters('Upgrade',picker,'upgrade',searchUpgrade);
picker.hidden=true;picker.previousElementSibling.hidden=true;
createHeroFilters('Exchange',$('exchangeList'),'exchange',renderExchange);
createHeroFilters('Summon',$('summonPool'),'summon',()=>{summonPage=0;renderSummonPool()});
$('summonPrevPage').addEventListener('click',()=>{summonPage--;renderSummonPool()});
$('summonNextPage').addEventListener('click',()=>{summonPage++;renderSummonPool()});
$('heroPrevPage').addEventListener('click',()=>{heroPage=Math.max(0,heroPage-1);renderHeroes()});
$('heroNextPage').addEventListener('click',()=>{heroPage++;renderHeroes()});
picker.addEventListener('change',()=>{choose(picker.value);refreshUpgradePicker()});
document.querySelectorAll('[data-open-panel]').forEach(button=>button.addEventListener('click',()=>openManagement(button.dataset.openPanel,button)));
const collectionDisclosure=$('collectionDisclosure'),collectionShortcut=$('collectionShortcut');
if(collectionDisclosure&&collectionShortcut){
 collectionShortcut.addEventListener('click',()=>openManagement('upgrade',collectionShortcut));
}
$('studioTeam')?.addEventListener('click',e=>{const b=e.target.closest('[data-studio-hero]');if(b){choose(b.dataset.studioHero);studioView('detail');}});
$('studioRoster')?.addEventListener('click',e=>{const b=e.target.closest('[data-studio-hero]');if(b){choose(b.dataset.studioHero);studioView('detail');}});
$('studioRosterTab')?.addEventListener('click',()=>studioView('roster'));
$('studioDetailTab')?.addEventListener('click',()=>studioView('detail'));
$('studioAutoTeam')?.addEventListener('click',()=>autoTeam());
$('studioFavorite')?.addEventListener('click',()=>{studioFavorites=!studioFavorites;studioPage=0;renderStudio()});
$('studioPrev')?.addEventListener('click',()=>{studioPage--;renderStudio()});
$('studioNext')?.addEventListener('click',()=>{studioPage++;renderStudio()});
document.querySelector('.studio-filters')?.addEventListener('input',()=>{studioPage=0;renderStudio()});
$('heroDetails').addEventListener('click',handleHeroGearClick);
$('heroDetails').addEventListener('change',e=>{
 if(heroGearPicker.hero!==selected)return;
 if(e.target.matches('[data-hero-gear-filter]'))heroGearPicker.main=e.target.value;
 else if(e.target.matches('[data-hero-gear-availability]'))heroGearPicker.availability=e.target.value;else if(e.target.matches('[data-hero-gear-tier]'))heroGearPicker.tier=e.target.value;else return;
 heroGearPicker.page=0;heroGearPicker.item='';refreshHeroGear();
});
$('heroDetails').addEventListener('click',e=>{
 if(e.target.closest('[data-studio-portrait]')){studioPortrait=studioPortrait==='idle'?'art':'idle';renderSelected();}
 if(e.target.closest('[data-studio-favorite]')){state.favorites=state.favorites.includes(selected)?state.favorites.filter(id=>id!==selected):[...state.favorites,selected];save();renderHeroes();renderStudio();renderSelected();}
});
document.querySelectorAll('[data-close-panel]').forEach(button=>button.addEventListener('click',closeManagement));
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!trial&&managementPanel&&$('skillModal').hidden&&$('rewardModal').hidden){e.preventDefault();closeManagement()}
});
$('heroList').addEventListener('click',e=>{
 const favorite=e.target.closest('[data-favorite-hero]');
 if(favorite){const id=favorite.dataset.favoriteHero;if(!HEROES[id])return;const was=state.favorites.includes(id);state.favorites=was?state.favorites.filter(x=>x!==id):[...state.favorites,id];save();renderHeroes();refreshUpgradePicker();toast(was?'☆ นำออกจากตัวโปรดแล้ว':'★ ตั้ง '+HEROES[id].name+' เป็นตัวโปรดแล้ว');return;}
 const info=e.target.closest('[data-skill-hero]');
 if(info){choose(info.dataset.skillHero);openSkill(info.dataset.skillHero);return}
 const hero=e.target.closest('[data-hero]');
 if(hero){const id=hero.dataset.hero;choose(id);if(state.owned[id]&&!state.squad.includes(id))addToSquad(id);}
});
$('teamSlots').addEventListener('click',e=>{
 const n=e.target.closest('[data-slot]');if(!n)return;
 if(n.dataset.slot==='empty'){
  if(state.owned[selected]&&!state.squad.includes(selected))toggleHero();
  else toast('แตะฮีโร่ในคลังเพื่อลงทีมอัตโนมัติ หรือใช้การลาก');
  return;
 }
 const target=n.dataset.slot;
 choose(target);
});
$('heroDetails').addEventListener('change',e=>{
 const n=e.target.closest('[data-blessing-target]');if(!n||blessingRun)return;
 CORE.setBlessingTarget(state,selected,blessingFilterSlot,n.dataset.blessingTarget,n.checked);blessingMessage='';save();syncBlessingView();
});
$('heroDetails').addEventListener('toggle',e=>{if(blessingRun&&e.target.id==='blessingPanel'&&e.target.isConnected&&!e.target.open)stopBlessingRun('หยุดสุ่มแล้ว',false);},true);
$('heroDetails').addEventListener('click',e=>{
 const filter=e.target.closest('[data-blessing-filter-slot]'),start=e.target.closest('[data-blessing-start]');
 if(filter&&!blessingRun){blessingFilterSlot=Number(filter.dataset.blessingFilterSlot);blessingMessage='';syncBlessingView();return;}
 if(start){startBlessingRun(Number(start.dataset.blessingStart));return;}
 if(e.target.closest('[data-blessing-stop]')){stopBlessingRun('หยุดสุ่ม · เก็บพรล่าสุดไว้');return;}
 const roll=e.target.closest('[data-blessing-roll]'),equip=e.target.closest('[data-blessing-equip]');
 if(roll||equip){if(blessingRun)return;const slot=Number(roll?roll.dataset.blessingRoll:equip.dataset.blessingEquip);const key=CORE.blessingSlots(state.owned[selected]).slots[slot];if(roll&&CORE.protectedBlessing(key)&&!window.confirm('สล็อต '+(slot+1)+' มีพร '+CORE.BLESSINGS[key].rarity.toUpperCase()+' · '+CORE.BLESSINGS[key].name+' อยู่ จะรีทับและเสียพรเดิมหรือไม่?'))return;const b=roll?CORE.rollBlessing(state,selected,slot,Math.random,key):CORE.equipBlessing(state,selected,slot);if(!b){toast('ทรัพยากรไม่พอหรือสล็อตไม่พร้อม');return;}blessingAfterRoll(selected);toast(roll?'✦ ได้พร '+b.name+' · '+b.rarity.toUpperCase():'✦ เลือกพรแล้ว · มีผลการต่อสู้ถัดไป');return;}
 if(e.target.closest('#openSkillBtn'))openSkill(selected);
 else if(e.target.closest('#levelHeroBtn'))upgrade();
 else if(e.target.closest('#levelFiveBtn'))upgrade(5);
 else if(e.target.closest('#rankHeroBtn'))rankUp();
 else if(e.target.closest('#deployHeroBtn'))toggleHero();
});
for(const layerId of ['heroLayer','monsterLayer']){
 const layer=$(layerId);
 layer.addEventListener('click',e=>{
  const n=e.target.closest('[data-inspect-id]');if(!n||performance.now()<ignoreInspectUntil)return;
  if(formationMode&&n.dataset.inspectSide==='ally'){choose(n.dataset.inspectId);return}
  selected=n.dataset.inspectSide==='ally'?n.dataset.inspectId:selected;
  openSkill(n.dataset.inspectId,n.dataset.inspectSide==='enemy'?'enemy':'hero',enemies.find(u=>u.node===n));
 });
 layer.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const n=e.target.closest('[data-inspect-id]');if(!n)return;
  e.preventDefault();openSkill(n.dataset.inspectId,n.dataset.inspectSide==='enemy'?'enemy':'hero',enemies.find(u=>u.node===n));
 });
}
for(const host of [$('heroDetails'),$('skillModalContent')])host.addEventListener('click',e=>{
 const b=e.target.closest('[data-costume-hero]');if(b&&!b.disabled)(b.dataset.costumeBuy?purchaseCostume:selectCostume)(b.dataset.costumeHero,b.dataset.costumeId);
});
$('skillModalContent').addEventListener('click',e=>{const b=e.target.closest('[data-studio-open]');if(b){closeSkill();choose(b.dataset.studioOpen);openManagement('upgrade',$('collectionShortcut'));studioView('detail');}});
$('closeSkillBtn').addEventListener('click',closeSkill);
$('skillModal').querySelector('.modal-overlay').addEventListener('click',closeSkill);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!trial&&!$('skillModal').hidden){e.preventDefault();closeSkill()}
});
$('autoTeamBtn').addEventListener('click',autoTeam);
$('exchangeDetails').addEventListener('toggle',()=>{if($('exchangeDetails').open)renderExchange()});
$('exchangeList').addEventListener('click',e=>{
 const btn=e.target.closest('[data-exchange-hero]');if(!btn||summonBusy)return;
 const id=btn.dataset.exchangeHero,offer=CORE.exchangeOffer(state,HEROES,id);
 if(!offer||state.universalShards<offer.cost)return;
 if(!window.confirm('ใช้เศษรวม '+offer.cost+' ชิ้น เพื่อ '+(offer.kind==='unlock'?'ปลดล็อก ':'แลกชิ้นส่วน ×'+offer.amount+' ของ ')+HEROES[id].name+'?'))return;
 const result=CORE.exchangeHero(state,HEROES,id);if(!result)return;
 save();renderPanels();renderExchange();toast('🧩 แลก '+HEROES[id].name+' สำเร็จ');
});
$('summonOneBtn').addEventListener('click',()=>summon(1));
$('summonTenBtn').addEventListener('click',()=>summon(10));
$('summonHundredBtn').addEventListener('click',()=>summon(100));
$('summonSkipBtn').addEventListener('click',showSummonOutcome);
$('summonBackBtn').addEventListener('click',showSummonBanner);
$('summonLastBtn').addEventListener('click',showSummonOutcome);
function toggleAutoBattle(){
 state.autoBattle=!state.autoBattle;save();refreshFormationControls();syncMusicScene();
 toast(state.autoBattle?'⚔️ TFT Auto ON · สู้ต่อเนื่อง':'⏸ AUTO OFF · หยุดต่อสู้');
}
$('formationBtn').addEventListener('click',()=>setFormationMode(!formationMode));
$('formationQuickBtn').addEventListener('click',()=>setFormationMode(!formationMode));
$('autoBattleBtn').addEventListener('click',toggleAutoBattle);
$('autoQuickBtn').addEventListener('click',toggleAutoBattle);
$('farmMode').addEventListener('change',()=>{
 if(dungeon||studioMode)return;
 state.farmMode=$('farmMode').value;
 if(farming())state.farmStages[state.mode]=CORE.farmMaxStage(state);
 syncFarmRecords();if(state.farmMode==='smart')state.farmStages[state.mode]=CORE.smartFarmStage(state,farmRecords);
 waveCount=0;beginTravel(.8);renderPanels();save('farm');
});
$('farmStage').addEventListener('change',()=>{
 if(dungeon||state.farmMode!=='manual')return;
 state.farmStages[state.mode]=CORE.clampFarmStage(state,Number($('farmStage').value));
 waveCount=0;beginTravel(.8);renderPanels();save();
});
$('farmGoal').addEventListener('change',()=>{
 if(dungeon||state.farmMode!=='smart')return;
 state.farmGoal=$('farmGoal').value;state.farmStages[state.mode]=CORE.smartFarmStage(state,farmRecords);
 waveCount=0;beginTravel(.8);renderPanels();save();
});
$('autoBossBtn').addEventListener('click',()=>{
 if(farming()||dungeon)return;
 state.autoBoss=!state.autoBoss;updateResources();save();
 toast(state.autoBoss?'🔄 เรียกบอสอัตโนมัติ ON':'⏸ เรียกบอสอัตโนมัติ OFF');
});
function trialRaidMilimAction(actor,target,cmd,scene){
 const selected=scene.raidEvent;
 faceTarget(actor,target);
 if(cmd==='skill'&&selected==='raidAura'){
  actor.hp=Math.max(1,Math.floor(actor.maxHp*.30));actor.raidFury=false;raidMilimPhase(actor);scene.note='Ultimate Aura · HP 30%';return;
 }
 if(cmd==='skill'&&selected==='shield'){
  raidMilimAttack(actor,target,'barrier');shieldEffect(actor,actor.id);scene.note='Dragon Barrier · ทดลองโล่รับการโจมตี';return;
 }
 const attacks={raidWave:'wave',raidBurst:'burst',raidBarrier:'barrier',raidMeteor:'meteor',projectile:'normal',hit:'normal'};
 const skill=cmd==='normal'?'normal':attacks[selected]||['wave','burst','barrier','meteor'][actor.raidSkill++%4];
 raidMilimAttack(actor,target,skill);scene.note='ทดลอง '+(selected&&cmd==='skill'?HEROES[actor.id].visual.fxLabels[selected]:'Raid · '+skill);
}
function raidMilimPhase(foe){
 const elapsed=Math.max(0,stageClock-foe.raidStart);
 const furious=foe.hp/foe.maxHp<=.30;
 if(furious&&!foe.raidFury){foe.raidFury=true;visualEffect('raidAura',foe);unitFx(foe,'ULTIMATE AURA','buff');}
 foe.atk=Math.round(foe.raidBaseAtk*(1+.10*Math.floor(elapsed/30)+(foe.raidFury?.35:0)));
 foe.delay=foe.raidBaseDelay/(foe.raidFury?1.25:1);
}
function raidMilimAttack(foe,target,forcedSkill=null){
 raidMilimPhase(foe);
 foe.attackUntil=stageClock+.65;pose(foe,true);playAttackAnimation(foe);
 foe.attacks=(foe.attacks||0)+1;
 const cadence=foe.raidFury?2:3;
 if(forcedSkill==='normal'||(!forcedSkill&&foe.attacks<cadence)){tftShot(foe,target,1);return;}
 foe.attacks=0;
 const pool=foe.hp/foe.maxHp<=.70||foe.raidFury?['wave','burst','barrier','meteor']:['wave','burst'];
 const skill=forcedSkill||pool[foe.raidSkill++%pool.length],alive=(foe.side==='ally'?enemies:fighters).filter(x=>x.alive&&x.hp>0);
 if(skill==='barrier'){
  foe.shield=Math.max(foe.shield||0,Math.round(foe.maxHp*.15*(1-TFT.debuffValue(foe,'shieldDown',stageClock))));
  syncShieldBar(foe);visualEffect('raidBarrier',foe);unitFx(foe,'DRAGON BARRIER','buff');return;
 }
 let victims,power,event;
 if(skill==='wave'){
  const dx=(target.x-foe.x)*TFT.W/100,dy=(target.y-foe.y)*TFT.H/100,len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len;
  const end={x:foe.x+ux*760/TFT.W*100,y:foe.y+uy*760/TFT.H*100};
  victims=alive.filter(u=>{const x=(u.x-foe.x)*TFT.W/100,y=(u.y-foe.y)*TFT.H/100;return x*ux+y*uy>=0&&Math.abs(x*uy-y*ux)<=92;});
  visualEffect('raidWave',foe,end.x,end.y);power=1.8;
 }else if(skill==='burst'){
  victims=alive.filter(u=>TFT.pxDist(target,u)<=150);power=2;visualEffect('raidBurst',foe,target.x,target.y);
 }else {
  victims=alive.slice().sort((a,b)=>TFT.pxDist(target,a)-TFT.pxDist(target,b)).slice(0,foe.raidFury?5:3);
  power=2.2;event='raidMeteor';
 }
 for(const u of victims){if((!combat&&!trialContext)||!foe.alive||foe.hp<=0)break;if(event)visualEffect(event,foe,u.x,u.y);tftDamage(foe,u,foe.atk*power,0,false,false,null,false,true);}
}
function raidSaitamaTargets(foe,skill,target){
 const alive=(foe.side==='ally'?enemies:fighters).filter(u=>u.alive!==false&&u.hp>0);
 const circle={normal:135,ground:185,aura:230};
 if(circle[skill]){
  const center=skill==='normal'?target:foe;
  return {victims:alive.filter(u=>TFT.pxDist(center,u)<=circle[skill]),end:center};
 }
 const [length,width]=skill==='rapid'?[320,100]:skill==='shockwave'?[760,92]:[900,180];
 const dx=(target.x-foe.x)*TFT.W/100,dy=(target.y-foe.y)*TFT.H/100,len=Math.hypot(dx,dy),ux=len>0?dx/len:(foe.facing||1),uy=len>0?dy/len:0;
 return {victims:alive.filter(u=>{const x=(u.x-foe.x)*TFT.W/100,y=(u.y-foe.y)*TFT.H/100,p=x*ux+y*uy;return p>=-10&&p<=length&&Math.abs(x*uy-y*ux)<=width;}),end:{x:foe.x+ux*length/TFT.W*100,y:foe.y+uy*length/TFT.H*100}};
}
function raidSaitamaHit(foe,skill,target){
 const {victims,end}=raidSaitamaTargets(foe,skill,target);
 const [event,power,count]={normal:['hit',1,1],rapid:['saitamaRapid',.4,5],shockwave:['saitamaShockwave',1.8,1],ground:['saitamaGround',2,1],serious:['saitamaSerious',3,1],aura:['saitamaAura',1.5,1]}[skill];
 visualEffect(event,foe,end.x,end.y);
 for(let i=0;i<count;i++)for(const u of victims){
  if((!combat&&!trialContext)||foe.alive===false||foe.hp<=0)return;
  if(u.alive===false||u.hp<=0)continue;
  const landed=tftDamage(foe,u,foe.atk*power,0,false,false,null,false,skill!=='normal');
  if(landed&&skill==='ground'&&u.hp>0&&Number.isFinite(u.remaining))u.remaining=Math.max(0,u.remaining)+.65;
 }
}
function raidSaitamaPhase(foe){
 const enterFury=foe.hp/foe.maxHp<=.30&&!foe.raidFury;
 if(enterFury)foe.raidFury=true;
 foe.atk=Math.round(foe.raidBaseAtk*(1+.10*Math.floor(Math.max(0,stageClock-foe.raidStart)/30)+(foe.raidFury?.35:0)));
 foe.delay=foe.raidBaseDelay/(foe.raidFury?1.25:1);
 if(enterFury){unitFx(foe,'ULTIMATE AURA','buff');raidSaitamaHit(foe,'aura',foe);}
}
function raidSaitamaAttack(foe,target,forcedSkill=null){
 if(foe.castUntil)return;
 raidSaitamaPhase(foe);
 if((!combat&&!trialContext)||foe.hp<=0)return;
 foe.attackUntil=stageClock+.55;pose(foe,true);playAttackAnimation(foe);
 foe.attacks=(foe.attacks||0)+1;
 const cadence=foe.raidFury?2:3,pool=['rapid','shockwave','ground','serious'];
 const skill=forcedSkill||(foe.attacks>=cadence?pool[(foe.raidSkill||0)%pool.length]:'normal');
 if(skill!=='normal'){foe.attacks=0;if(!forcedSkill)foe.raidSkill=(foe.raidSkill||0)+1;}
 if(skill==='serious'){
  foe.saitamaCast={x:target.x,y:target.y};foe.castUntil=stageClock+2;
  foe.walking=false;unitFx(foe,'เตรียมหมัดเอาจริง · 2 วิ','status');return;
 }
 raidSaitamaHit(foe,skill,target);
}
function advanceSaitamaCast(foe){
 if(!foe.saitamaCast)return false;
 foe.walking=false;
 if(stageClock<foe.castUntil)return true;
 const target=foe.saitamaCast;foe.saitamaCast=null;foe.castUntil=0;
 foe.attackUntil=stageClock+.9;pose(foe,true);playAttackAnimation(foe);
 raidSaitamaHit(foe,'serious',target);return true;
}
function trialRaidSaitamaAction(actor,target,cmd,scene){
 const selected=scene.raidEvent,map={hit:'normal',saitamaRapid:'rapid',saitamaShockwave:'shockwave',saitamaGround:'ground',saitamaSerious:'serious'};
 faceTarget(actor,target);
 if(cmd==='skill'&&selected==='saitamaAura'){
  actor.hp=Math.max(1,Math.floor(actor.maxHp*.30));actor.raidFury=false;raidSaitamaPhase(actor);scene.note='Ultimate Aura · HP 30%';return;
 }
 const skill=cmd==='normal'?'normal':map[selected]||['rapid','shockwave','ground','serious'][actor.raidSkill++%4];
 raidSaitamaAttack(actor,target,skill);scene.note='ทดลอง AOE · '+skill;
}
// Imu's defence is actor-local, so the same mitigation and equipment rules still govern every other unit.
function raidImuDefense(actor){
 if(actor?.id!=='raid_imu')return actor?.gear;
 return {...actor.gear,block:trialContext&&actor.imuTrialBlock?1:.25+(actor.raidFury?.15:0)+(stageClock<(actor.imuBarrierUntil||0)?.35:0),blockBonus:0,reduction:0};
}
function raidImuQueueCounter(actor,source){
 if(actor?.id!=='raid_imu'||actor.hp<=0||actor.alive===false||!source||source.side===actor.side||actor.imuCounterPending||stageClock<(actor.imuCounterReady||0))return false;
 actor.imuCounterPending={x:source.x,y:source.y};
 return true;
}
function raidImuTargets(foe,skill,target){
 const alive=(foe.side==='ally'?enemies:fighters).filter(u=>u.alive!==false&&u.hp>0);
 if(skill==='aura')return {victims:alive,end:foe};
 if(skill==='spear'){
  const dx=(target.x-foe.x)*TFT.W/100,dy=(target.y-foe.y)*TFT.H/100,len=Math.hypot(dx,dy),ux=len?dx/len:(foe.facing||1),uy=len?dy/len:0;
  return {victims:alive.filter(u=>{const x=(u.x-foe.x)*TFT.W/100,y=(u.y-foe.y)*TFT.H/100,p=x*ux+y*uy;return p>=-10&&p<=760&&Math.abs(x*uy-y*ux)<=75;}),end:{x:foe.x+ux*760/TFT.W*100,y:foe.y+uy*760/TFT.H*100}};
 }
 const radius=skill==='normal'?110:150;
 return {victims:alive.filter(u=>TFT.pxDist(target,u)<=radius),end:target};
}
function raidImuHit(foe,skill,target){
 const {victims,end}=raidImuTargets(foe,skill,target);
 const [event,power]={normal:['hit',1],spear:['imuSpear',1.8],prison:['imuPrison',1.4],counter:['imuCounter',1.25],aura:['imuAura',1.7]}[skill];
 visualEffect(event,foe,end.x,end.y);
 for(const u of victims){
  if((!combat&&!trialContext)||foe.alive===false||foe.hp<=0)return;
  if(u.alive===false||u.hp<=0)continue;
  const landed=tftDamage(foe,u,foe.atk*power,0,false,false,null,false,skill!=='normal');
  if(landed&&skill==='prison'&&TFT.applyFreeze(u,u.boss?.625:1.25,stageClock))statusFx(u,'imuPrison','จองจำเงา');
 }
}
function raidImuPhase(foe){
 if(foe.hp<=0||foe.alive===false)return;
 const enter=foe.hp/foe.maxHp<=.30&&!foe.raidFury;
 if(enter)foe.raidFury=true;
 foe.atk=Math.round(foe.raidBaseAtk*(1+.10*Math.floor(Math.max(0,stageClock-foe.raidStart)/30)+(foe.raidFury?.30:0)));
 foe.delay=foe.raidBaseDelay;
 if(enter){unitFx(foe,'SOVEREIGN AURA','buff');raidImuHit(foe,'aura',foe);}
 if((combat||trialContext)&&foe.imuCounterPending&&!TFT.isFrozen(foe,stageClock)){
  const target=foe.imuCounterPending;foe.imuCounterPending=null;foe.imuCounterReady=stageClock+3;
  unitFx(foe,'RETALIATION','status');raidImuHit(foe,'counter',target);
 }
}
function raidImuAttack(foe,target,forcedSkill=null){
 raidImuPhase(foe);
 if((!combat&&!trialContext)||foe.hp<=0||foe.alive===false)return;
 foe.attackUntil=stageClock+.65;pose(foe,true);playAttackAnimation(foe);
 foe.attacks=(foe.attacks||0)+1;
 const cadence=foe.raidFury?2:3,pool=['spear','prison','barrier'];
 const skill=forcedSkill||(foe.attacks>=cadence?pool[(foe.raidSkill||0)%pool.length]:'normal');
 if(skill!=='normal'){foe.attacks=0;if(!forcedSkill)foe.raidSkill=(foe.raidSkill||0)+1;}
 if(skill==='barrier'){
  foe.imuBarrierUntil=stageClock+5;
  const gain=Math.round(foe.maxHp*.10*(1-TFT.debuffValue(foe,'shieldDown',stageClock)));
  foe.shield=Math.max(foe.shield||0,gain);
  syncShieldBar(foe);visualEffect('imuBarrier',foe);unitFx(foe,'ROYAL BARRIER · BLOCK +35%','buff');return;
 }
 raidImuHit(foe,skill,target);
}
function trialRaidImuAction(actor,target,cmd,scene){
 faceTarget(actor,target);
 const selected=scene.raidEvent,map={hit:'normal',imuSpear:'spear',imuPrison:'prison',imuBarrier:'barrier'};
 if(cmd==='skill'&&selected==='imuAura'){
  actor.hp=Math.max(1,Math.floor(actor.maxHp*.30));actor.raidFury=false;raidImuPhase(actor);scene.note='Sovereign Aura · HP 30%';return;
 }
 if(cmd==='skill'&&selected==='imuCounter'){
  // Force a successful block only inside this isolated demonstration; real raid uses probabilistic block.
  actor.imuCounterPending=null;actor.imuCounterReady=0;actor.imuTrialBlock=true;
  try{tftDamage(target,actor,100,0,false,false,null);}finally{actor.imuTrialBlock=false;}
  raidImuPhase(actor);scene.note='ทดลองบล็อกสำเร็จ → สวนกลับ';return;
 }
 const skill=cmd==='normal'?'normal':map[selected]||['spear','prison','barrier'][actor.raidSkill++%3];
 raidImuAttack(actor,target,skill);scene.note='ทดลอง '+skill;
}
function raidBossFor(d){return RAID[d?.bossKey]?.available?RAID[d.bossKey]:RAID.milim;}

function renderRaidStatus(){
 if(!$('raidCapacity')||!state.equipment)return;
 const e=state.equipment,s=e.summary,active=dungeon?.kind==='raid',full=!EQ.canEnter(e);
 setText($('raidCapacity'),fmt(e.items.length)+' / '+fmt(EQ.CAP));
 setText($('raidSummary'),'รอบ '+s.rounds+' · ชนะ '+s.wins+' · แพ้ '+s.losses+' · อาวุธ '+s.weapon+' · เกราะ '+s.armor+' · เก็บ '+s.kept+' · ขาย '+s.sold+' · Gold +'+fmt(s.gold)+(s.skipped?' · พลาดเพราะคลังเต็ม '+s.skipped+' ชิ้น':''));
 setText($('raidState'),full?'กระเป๋าเต็ม · ไม่สามารถเริ่มเรด':active?(e.auto?'กำลัง Auto Raid':'กำลังต่อสู้รอบเดียว'):dungeon&&NAV?'กำลังเล่นดันเจี้ยน · เลือกเรดแล้วกดเปลี่ยนโหมดได้':'พร้อมเข้าเรด');
 const blocked=active||(!NAV&&!!dungeon);
 const start=$('raidStart'),stop=$('raidStop');start.disabled=blocked||full||studioMode||!state.squad.length;stop.disabled=!active;
 setText(start,active?'กำลังเล่นเรด':dungeon&&NAV?'เปลี่ยนเป็นเรด':'เริ่มเรด');
 $('raidAuto').checked=e.auto; $('raidTier').disabled=blocked;
 const selector=$('raidBoss');selector.disabled=blocked;
 if(active)selector.value=dungeon.bossKey||'milim';
 const boss=raidBossFor({bossKey:selector.value});
 const img=$('raidBossImage'),src=HEROES[boss.id].images.idle;
 if(img.getAttribute('src')!==src)img.src=src;
 img.alt=boss.name;setText($('raidBossName'),'RAID BOSS · '+boss.name);
 const skills=$('raidBossSkills');if(skills.dataset.boss!==boss.id){skills.dataset.boss=boss.id;setText(skills,skillDescription(HEROES[boss.id],true).join('\n'));}
 setText($('raidBossSet'),'เซ็ต'+EQ.SETS[boss.set].name+' · ครบ 2 ชิ้น '+(boss.set==='saitama'?'เจาะเกราะกายภาพ/เวท 30%':boss.set==='imu'?'ลดความเสียหายเมื่อบล็อกเพิ่ม 20 จุดเปอร์เซ็นต์ (รวม 70%)':'เพิ่มความเสียหาย 20%'));
 const d=EQ.difficulty(active?dungeon.tier:Number($('raidTier').value)/20);
 setText($('raidDropPreview'),EQ.dropTable(d.tier).map(r=>'T'+r.tier+' '+r.rate+'%').join(' / ')+' · '+d.drops+' ชิ้นต่อชัยชนะ');
}
function raidStatText(k,n){return EQ.STATS[k][0]+' +'+Number(n.toFixed(2))+(k==='range'?' ช่อง':'%');}
function renderRaidPanel(){
 if(!EQ||!$('raidCapacity'))return;
 renderRaidStatus();
 const filter=state.equipment.filter;
 $('raidSellEnabled').checked=filter.enabled; $('raidMinSub').value=String(filter.minSub);$('raidMinTier').value=String(filter.minTier||1);
 for(const n of $('raidMainFilter').options)n.selected=filter.main.includes(n.value);
 for(const n of $('raidSubFilter').options)n.selected=filter.sub.includes(n.value);
}
const INV_PAGE=40;
let invPage=0,invSelection=new Set(),invTab='items',invFiltered=[],invActive='';
function inventoryFilters(){
 return {slot:$('invSlot').value,set:$('invSet').value,tier:$('invTier').value,main:$('invMain').value,status:$('invStatus').value,plus:$('invPlus').value,sort:$('invSort').value,last:$('invLast').checked,sub:[...$('invSubs').querySelectorAll('input:checked')].map(n=>n.value),minSub:Number($('invMinSub').value),subUp:Number($('invSubUp').value)};
}
function inventoryReset(last=false){
 for(const id of ['invSlot','invSet','invTier','invMain','invStatus','invPlus'])$(id).value='all';
 $('invSort').value='new';$('invLast').checked=last;$('invMinSub').value='1';$('invSubUp').value='0';
 for(const n of $('invSubs').querySelectorAll('input'))n.checked=false;
 invPage=0;invSelection.clear();invActive='';
}
function inventorySelection(){
 const e=state.equipment,q=EQ.saleQuote(e,invSelection),n=invSelection.size;
 $('invAll').checked=invFiltered.length>0&&n===invFiltered.length;
 $('invAll').indeterminate=n>0&&n<invFiltered.length;$('invAll').disabled=!invFiltered.length;
 setText($('invSelected'),'เลือก '+fmt(n)+' / '+fmt(invFiltered.length)+' ชิ้น');
 $('invStar').disabled=$('invUnstar').disabled=!n;$('invSell').disabled=!q.items.length;
 setText($('invQuote'),'ขายได้ '+fmt(q.items.length)+' ชิ้น · '+fmt(q.gold)+' G'+(q.skipped?' · ป้องกันขาย '+fmt(q.skipped)+' ชิ้น':''));
}
function inventoryCard(x,who,reserved){
 const selected=invSelection.has(x.id),active=invActive===x.id,hero=who?HEROES[who]:null;
 const label=heroGearSlotName(x.slot)+' '+EQ.SETS[x.set].name+' T'+EQ.gearTier(x)+' +'+x.plus+' · '+EQ.STATS[x.main][0];
 return '<article class="inventory-card'+(selected?' is-selected':'')+(active?' is-inspected':'')+'" data-tier="'+EQ.gearTier(x)+'"><button class="inv-tile" type="button" data-inv-inspect="'+x.id+'" aria-pressed="'+active+'" aria-label="'+escapeText(label)+'"><img loading="lazy" alt="" src="'+heroGearAsset(x)+'"><span class="inv-tile-tier">T'+EQ.gearTier(x)+'</span><span class="inv-tile-plus">+'+x.plus+'</span><span class="inv-tile-stat">'+escapeText(EQ.STATS[x.main][0])+'</span>'+(who?'<span class="inv-tile-owner" title="'+escapeText(hero?.name||who)+'">'+(hero?.portrait?'<img loading="lazy" alt="" src="'+escapeText(hero.portrait)+'">':'E')+'</span>':'')+'<span class="inv-tile-flags">'+(x.favorite?'★ ':'')+(x.locked?'🔒 ':'')+(reserved?'◆':'')+'</span></button><label class="inv-item-check"><input type="checkbox" data-inv-select="'+x.id+'"'+(selected?' checked':'')+' aria-label="เลือก '+escapeText(label)+'"></label></article>';
}
function inventoryDetail(x,who,reserved){
 if(!x)return '<div class="inv-detail-empty"><strong>เลือกอุปกรณ์</strong><small>แตะช่องไอเท็มเพื่อดูออฟและจัดการ</small></div>';
 const safe=!!(who||x.locked||x.favorite||reserved),busy=dungeon?.kind==='raid',set=EQ.SETS[x.set];
 const bonus=set.damage?'ความเสียหาย +'+Math.round(set.damage*100)+'%':set.penetration?'เจาะเกราะกายภาพ/เวท +'+Math.round(set.penetration*100)+'%':'ลดความเสียหายเมื่อบล็อกเพิ่ม '+Math.round(set.blockBonus*100)+' จุดเปอร์เซ็นต์';
 return '<article class="inv-detail" data-tier="'+EQ.gearTier(x)+'"><header class="inv-detail-title"><img alt="" src="'+heroGearAsset(x)+'"><div><small>'+heroGearSlotName(x.slot)+' · T'+EQ.gearTier(x)+' · +'+x.plus+'</small><strong>เซ็ต'+escapeText(set.name)+'</strong><span>'+ (who?'สวมใส่: '+escapeText(HEROES[who]?.name||who):'ยังไม่สวมใส่')+(reserved?' · อยู่ในพรีเซ็ต':'')+'</span></div></header><div class="inv-main"><small>ออฟหลัก</small><strong>'+escapeText(raidStatText(x.main,EQ.mainValue(x)))+'</strong></div><div class="hero-gear-subheading"><strong>ออฟรอง</strong><small>อัป '+x.subs.reduce((n,s)=>n+s[1]-1,0)+' / 5</small></div><div class="hero-gear-subrows">'+heroGearSubHtml(x)+'</div><div class="inv-set-bonus"><strong>โบนัสเซ็ต 2 ชิ้น</strong><span>'+escapeText(bonus)+'</span></div><div class="inventory-card-actions"><button type="button" data-inv-act="favorite" data-id="'+x.id+'">'+(x.favorite?'★ ยกเลิกดาว':'☆ ติดดาว')+'</button><button type="button" data-inv-act="lock" data-id="'+x.id+'">'+(x.locked?'ปลดล็อก':'ล็อก')+'</button><button type="button" data-inv-act="enhance" data-id="'+x.id+'"'+(busy||x.plus>=15||state.gold<EQ.upgradeCost(x)?' disabled':'')+'>'+(x.plus===15?'MAX +15':'ตีบวก · '+fmt(EQ.upgradeCost(x))+' G')+'</button><button type="button" data-inv-act="sell" data-id="'+x.id+'"'+(safe?' disabled':'')+'>ขาย · '+fmt(EQ.saleValue(x))+' G</button></div></article>';
}
function renderInventoryPresets(){
 const e=state.equipment,presets=e.presets||[],busy=dungeon?.kind==='raid';
 setText($('invPresetCount'),presets.length+' / 20 พรีเซ็ต · ของในพรีเซ็ตจะไม่ถูกขาย');$('invSavePreset').disabled=studioMode||busy;
 $('invPresetList').innerHTML=presets.map((p,i)=>{
  const rows=Object.entries(p.loadout).filter(([,slots])=>Object.values(slots).some(Boolean));
  return '<article class="inventory-preset"><div class="inventory-toolbar"><strong>'+escapeText(p.name)+'</strong><span>'+rows.length+' ฮีโร่</span><button type="button" data-inv-preset="apply" data-index="'+i+'"'+(busy?' disabled':'')+'>ใช้พรีเซ็ต</button><button type="button" data-inv-preset="delete" data-index="'+i+'">ลบ</button></div><div class="inv-preset-rows">'+(rows.map(([hero,slots])=>'<div><strong>'+escapeText(HEROES[hero]?.name||hero)+'</strong>'+['weapon','armor'].map(slot=>{const x=EQ.item(e,slots[slot]);return x?'<span data-tier="'+EQ.gearTier(x)+'"><img alt="" src="'+heroGearAsset(x)+'">'+escapeText(EQ.SETS[x.set].name)+' T'+EQ.gearTier(x)+' +'+x.plus+'</span>':'<span>—</span>';}).join('')+'</div>').join('')||'<small>ไม่มีอุปกรณ์สวมใส่ในชุดนี้</small>')+'</div></article>';
 }).join('')||'<p class="inv-empty">ยังไม่มีพรีเซ็ต</p>';
}
function renderInventory(){
 if(!EQ||!state.equipment||!$('invGrid'))return;
 const e=state.equipment;
 setText($('invCapacity'),fmt(e.items.length)+' / '+fmt(EQ.CAP));$('invItemsView').hidden=invTab!=='items';$('invPresetsView').hidden=invTab!=='presets';
 for(const [id,slot] of [['invItemsTab','all'],['invWeaponsTab','weapon'],['invArmorTab','armor']])$(id).setAttribute('aria-pressed',String(invTab==='items'&&$('invSlot').value===slot));$('invPresetsTab').setAttribute('aria-pressed',String(invTab==='presets'));
 if(invTab==='presets'){renderInventoryPresets();return;}
 const f=inventoryFilters();setText($('invSubCount'),f.sub.length?'('+f.sub.length+')':'');
 invFiltered=EQ.filterItems(e,f);const matching=new Set(invFiltered.map(x=>x.id));
 for(const id of invSelection)if(!matching.has(id))invSelection.delete(id);
 const max=Math.max(0,Math.ceil(invFiltered.length/INV_PAGE)-1);invPage=Math.max(0,Math.min(invPage,max));
 setText($('invPage'),(invPage+1)+' / '+(max+1)+' · '+fmt(invFiltered.length)+' ชิ้น');$('invPrev').disabled=invPage===0;$('invNext').disabled=invPage===max;
 const owners=EQ.ownerMap(e),reserved=EQ.presetItems(e);
 const page=invFiltered.slice(invPage*INV_PAGE,(invPage+1)*INV_PAGE);if(!page.some(x=>x.id===invActive))invActive=page[0]?.id||'';
 $('invGrid').innerHTML=page.map(x=>inventoryCard(x,owners.get(x.id),reserved.has(x.id))).join('')||'<p class="inv-empty">ไม่มีอุปกรณ์ตรงฟิลเตอร์</p>';
 const inspected=page.find(x=>x.id===invActive);$('invInspector').innerHTML=inventoryDetail(inspected,owners.get(invActive),reserved.has(invActive));
 inventorySelection();
}
function inventoryChanged(combatStats=false){
 if(combatStats)for(const f of fighters)if(f.alive)applyLiveHeroStats(f.id);
 save();updateResources();if(combatStats)renderPanels();renderInventory();
}
function inventorySell(ids){
 const q=EQ.saleQuote(state.equipment,ids);if(!q.items.length)return;
 if(!window.confirm('ขาย '+q.items.length+' ชิ้น รับ '+fmt(q.gold)+' G?'+(q.skipped?' (ข้ามของป้องกัน '+q.skipped+' ชิ้น)':'')))return;
 const result=EQ.sellMany(state,ids);invSelection.clear();inventoryChanged();toast('ขาย '+result.count+' ชิ้น · Gold +'+fmt(result.gold));
}
function initInventoryUI(){
 if(!EQ||!$('invGrid'))return;
 for(const [id,options] of [['invSet',Object.entries(EQ.SETS).map(([k,v])=>[k,v.name])],['invTier',EQ.DIFFICULTIES.map(d=>[String(d.tier),'T'+d.tier])],['invMain',EQ.KEYS.map(k=>[k,EQ.STATS[k][0]])]])for(const [v,t] of options)$(id).add(new Option(t,v));
 $('invSubs').innerHTML=EQ.KEYS.map(k=>'<label><input type="checkbox" value="'+k+'"> '+escapeText(EQ.STATS[k][0])+'</label>').join('');
 for(const id of ['invSlot','invSet','invTier','invMain','invStatus','invPlus','invSort','invLast','invMinSub','invSubUp','invSubs'])$(id).addEventListener('change',()=>{invSelection.clear();invPage=0;renderInventory();});
 $('invReset').addEventListener('click',()=>{inventoryReset();renderInventory();});
 $('invPrev').addEventListener('click',()=>{invPage--;renderInventory();});$('invNext').addEventListener('click',()=>{invPage++;renderInventory();});
 $('invAll').addEventListener('change',()=>{invSelection=new Set($('invAll').checked?invFiltered.map(x=>x.id):[]);renderInventory();});
 $('invGrid').addEventListener('change',ev=>{const n=ev.target.closest('[data-inv-select]');if(!n)return;if(n.checked)invSelection.add(n.dataset.invSelect);else invSelection.delete(n.dataset.invSelect);n.closest('.inventory-card').classList.toggle('is-selected',n.checked);inventorySelection();});
 for(const [id,favorite] of [['invStar',true],['invUnstar',false]])$(id).addEventListener('click',()=>{for(const id of invSelection){const x=EQ.item(state.equipment,id);if(x)x.favorite=favorite;}inventoryChanged();});
 $('invSell').addEventListener('click',()=>inventorySell([...invSelection]));
 $('invGrid').addEventListener('click',ev=>{const tile=ev.target.closest('[data-inv-inspect]');if(!tile)return;invActive=tile.dataset.invInspect;renderInventory();$('invGrid').querySelector('[data-inv-inspect="'+invActive+'"]')?.focus({preventScroll:true});if(window.matchMedia?.('(max-width:700px)').matches)$('invInspector').scrollIntoView({block:'nearest',behavior:'instant'});});
 $('invInspector').addEventListener('click',ev=>{const b=ev.target.closest('[data-inv-act]');if(!b||b.disabled)return;const x=EQ.item(state.equipment,b.dataset.id);if(!x)return;const act=b.dataset.invAct;
  if(act==='sell'){inventorySell([x.id]);return;}
  if(act==='favorite')x.favorite=!x.favorite;else if(act==='lock')x.locked=!x.locked;else if(act==='enhance'){if(dungeon?.kind==='raid'||!EQ.enhance(state,x.id))return;}else return;
  inventoryChanged(act==='enhance'&&!!EQ.owner(state.equipment,x.id));
 });
 for(const [id,slot] of [['invItemsTab','all'],['invWeaponsTab','weapon'],['invArmorTab','armor']])$(id).addEventListener('click',()=>{invTab='items';$('invSlot').value=slot;invSelection.clear();invPage=0;invActive='';renderInventory();});$('invPresetsTab').addEventListener('click',()=>{invTab='presets';renderInventory();});
 $('invSavePreset').addEventListener('click',()=>{if(studioMode||dungeon?.kind==='raid')return;const e=state.equipment,name=$('invPresetName').value.trim().slice(0,40);if(!name){toast('ตั้งชื่อพรีเซ็ตก่อน');return;}
  if(e.presets?.some(p=>p.name===name)&&!window.confirm('บันทึกทับพรีเซ็ต '+name+'?'))return;
  if(!EQ.savePreset(e,state.owned,name)){toast('พรีเซ็ตเต็ม 20 ชุด');return;}$('invPresetName').value='';inventoryChanged();toast('บันทึกพรีเซ็ตแล้ว');
 });
 $('invPresetList').addEventListener('click',ev=>{const b=ev.target.closest('[data-inv-preset]');if(!b||b.disabled)return;const e=state.equipment,p=e.presets?.[Number(b.dataset.index)];if(!p)return;
  if(b.dataset.invPreset==='apply'){if(studioMode||dungeon?.kind==='raid'||!window.confirm('ใช้พรีเซ็ต '+p.name+'? จะเปลี่ยนอุปกรณ์ของฮีโร่ตามชุดที่บันทึก'))return;if(!EQ.applyPreset(e,state.owned,p.name)){toast('ไม่สามารถใช้พรีเซ็ตได้');return;}inventoryChanged(true);toast('ใช้พรีเซ็ตแล้ว');}
  else if(b.dataset.invPreset==='delete'&&window.confirm('ลบพรีเซ็ต '+p.name+'? ไม่ลบตัวอุปกรณ์')){EQ.deletePreset(e,p.name);inventoryChanged();}
 });
 $('openRaidInventory').addEventListener('click',()=>{inventoryReset(true);invTab='items';openManagement('inventory',$('openRaidInventory'));});
}
function enterRaid(){
 if(!EQ||studioMode||dungeon?.kind==='raid'||(!NAV&&dungeon)||!state.squad.length||!EQ.canEnter(state.equipment))return;
 const stage=Number($('raidTier').value),bossKey=$('raidBoss').value;
 if(!RAID[bossKey]?.available)return;
 if(![20,40,60,80,100,120,140].includes(stage))return;
 if(!leaveCurrentActivity())return;
 EQ.start(state.equipment);dungeon={kind:'raid',bossKey,stage,tier:stage/20,wins:0,earned:0,spent:0,paid:false};
 formationMode=false;state.autoBattle=true;beginTravel(.2);spawnRaidBoss();save();closeManagement();
}
function spawnRaidBoss(){
 if(!dungeon||dungeon.kind!=='raid'||combat||enemies.length)return;
 if(!EQ.canEnter(state.equipment)){finishRaid(false,true);return;}
 const boss=raidBossFor(dungeon);dungeon.paid=true;bossTime=boss.time;spawnMonster(true,[2,1],true,boss.id);
 for(const u of fighters)if(u.hp>0&&u.shield>0&&!u.shieldSource)systemEffect('synergy',u);
 openingScopeVfx();applyOpeningCritBuff(fighters);
 setText($('battleMessage'),'👑 RAID · '+boss.name+' · รอบ '+(state.equipment.summary.rounds+1));updateResources();
}
function finishRaid(success,cancel=false){
 const d=dungeon;if(!d||d.kind!=='raid')return;
 const e=state.equipment,boss=raidBossFor(d);dungeon=null;
 let reward=null;
 if(d.paid&&!cancel){if(success)reward=EQ.rewardBatch(state,boss.set,d.tier);else EQ.loss(e);}
 d.paid=false;
 if(reward){d.wins++;log('🏆 เรด'+boss.name+' · '+reward.items.map(r=>'T'+r.item.tier).join(', ')+' · ได้ '+reward.items.length+' ชิ้น · เก็บ '+reward.kept+' · ขาย '+reward.sold+(reward.skipped?' · คลังเต็ม พลาด '+reward.skipped+' ชิ้น':''));}
 if(reward&&e.auto&&EQ.canEnter(e)){
  dungeon=d;save();beginTravel(.8);if(!backgroundSession&&!$('panel-raid').hidden)renderRaidPanel();if(!backgroundSession&&$('panel-inventory')?.hidden===false)renderInventory();return;
 }
 const msg=!EQ.canEnter(e)?'กระเป๋าเต็ม 5,000 ชิ้น · หยุดเรด':cancel?'หยุดเรด':reward?'เรดสำเร็จ · ดูสรุปของที่ได้รับ':'เรดไม่สำเร็จ · หยุด Auto Raid';
 log(msg);save();beginTravel(.8);renderPanels();if(!backgroundSession&&!$('panel-raid').hidden)renderRaidPanel();if(!backgroundSession&&$('panel-inventory')?.hidden===false)renderInventory();toast(msg);
}
function initRaidUI(){
 if(!EQ||!$('raidStart'))return;
 for(const id of ['raidMainFilter','raidSubFilter'])$(id).replaceChildren(...EQ.KEYS.map(k=>new Option(EQ.STATS[k][0],k)));
 $('raidStart').addEventListener('click',enterRaid);
 $('raidStop').addEventListener('click',()=>{if(dungeon?.kind==='raid')finishRaid(false,true);});
 $('raidAuto').addEventListener('change',()=>{state.equipment.auto=$('raidAuto').checked;save();renderRaidStatus();});
 for(const id of ['raidSellEnabled','raidMainFilter','raidSubFilter','raidMinSub','raidMinTier'])$(id).addEventListener('change',()=>{
  const f=state.equipment.filter;f.enabled=$('raidSellEnabled').checked;
  f.main=[...$('raidMainFilter').selectedOptions].map(o=>o.value);f.sub=[...$('raidSubFilter').selectedOptions].map(o=>o.value);f.minSub=Number($('raidMinSub').value);f.minTier=Number($('raidMinTier').value);save();
 });
 $('raidTier').addEventListener('change',renderRaidStatus);
 $('raidBoss').addEventListener('change',renderRaidStatus);

}
function enterDungeon(){
 if(studioMode||dungeon&&(dungeon.kind!=='raid'||!NAV))return;
 const kind=$('dungeonType').value,stage=Number($('dungeonTier').value);
 if(!CORE.canEnterDungeon(state,kind,stage,HEROES))return;
 const tier=CORE.dungeonTiers(state,HEROES).find(t=>t.stage===stage).tier;
 if(!leaveCurrentActivity())return;
 dungeon={kind,stage,tier,wins:0,earned:0,spent:0,paid:false};formationMode=false;state.autoBattle=true;
 beginTravel(.2);spawnDungeonBoss();save();if(managementPanel?.id==='panel-dungeon')closeManagement();
}
function spawnDungeonBoss(){
 if(!dungeon||combat||enemies.length)return;
 if(dungeon.kind==='raid'){spawnRaidBoss();return;}
 if(!CORE.payDungeonEntry(state,dungeon.kind,dungeon.stage,HEROES)){
  dungeon=null;beginTravel(.8);renderPanels();save();toast('💎 รูบี้ไม่พอ · หยุดฟาร์มดันเจี้ยน');return;
 }
 dungeon.paid=true;dungeon.spent+=CORE.DUNGEON_ENTRY_COST;save();
 bossTime=45;spawnMonster(true,[2,1],true,dungeon.kind==='gold'?'asuna':'sinon');
 for(const u of fighters)if(u.hp>0&&u.shield>0&&!u.shieldSource)systemEffect('synergy',u);
 openingScopeVfx();applyOpeningCritBuff(fighters);applyOpeningCritBuff(enemies);
 $('battleMessage').textContent='✦ '+dungeonName(dungeon.kind)+' · ระดับ '+dungeon.tier+' · รอบ '+(dungeon.wins+1);updateResources();
}
function finishDungeon(success,cancel=false){
 const d=dungeon;if(!d)return;
 if(d.kind==='raid'){finishRaid(success,cancel);return;}
 dungeon=null;
 const amount=success&&d.paid?CORE.claimDungeon(state,d.kind,d.stage,HEROES):0;d.paid=false;
 if(amount&&!studioMode)window.AUTOCHEST_RANK?.record(d.kind,d.tier,state);
 if(amount&&state.dungeonRepeat&&CORE.canEnterDungeon(state,d.kind,d.stage,HEROES)){d.wins++;d.earned+=amount;dungeon=d;log('🏆 '+dungeonName(d.kind)+' รอบ '+d.wins+' · +'+fmt(amount));save();beginTravel(.8);$('battleMessage').textContent='✦ ชนะรอบ '+d.wins+' · เตรียมฟาร์มรอบต่อไป';return;}
 const message=amount?'🏆 '+dungeonName(d.kind)+' สำเร็จ! +'+fmt(amount)+' '+(d.kind==='gold'?'Gold':'EXP')+(state.dungeonRepeat&&state.rubies<CORE.DUNGEON_ENTRY_COST?' · รูบี้ไม่พอรอบถัดไป':''):cancel?'ออกจากดันเจี้ยน · ไม่คืนค่าเข้ารอบที่เริ่มแล้ว':success?'รางวัลไม่พร้อมใช้งาน · กลับด่านหลัก':'ดันเจี้ยนยังไม่ผ่าน · หยุดฟาร์ม ลองระดับที่ง่ายลงได้';
 log(message);save();beginTravel(.8);renderPanels();toast(message);
}
$('dungeonRepeat').addEventListener('change',()=>{state.dungeonRepeat=$('dungeonRepeat').checked;renderDungeonControls();save();});
$('dungeonType').addEventListener('change',renderDungeonControls);
$('dungeonTier').addEventListener('change',renderDungeonControls);
$('enterDungeonBtn').addEventListener('click',enterDungeon);
initRaidUI();initInventoryUI();
function leaveCurrentActivity(){
 if(!dungeon)return true;
 const warning=NAV?.switchWarning(dungeon)||(dungeon.kind==='raid'?'ออกจากเรด?':'ออกจากดันเจี้ยน? ไม่คืนค่าเข้ารอบที่เริ่มแล้ว');
 if(!window.confirm(warning))return false;
 finishDungeon(false,true);return true;
}
function switchMode(mode,push=!!NAV){
 if(studioMode||!['normal','nightmare'].includes(mode)||mode==='nightmare'&&!CORE.nightmareUnlocked(state))return false;
 if(!leaveCurrentActivity())return false;
 if(state.mode===mode&&(!push||!farming()))return true;
 if(push)state.farmMode='push';
 state.mode=mode;syncFarmRecords();if(state.farmMode==='smart')state.farmStages[state.mode]=CORE.farmMaxStage(state);waveCount=0;beginTravel(.8);renderPanels();save();
 toast(mode==='nightmare'?'☾ Nightmare · ดันด่าน':'Normal · ดันด่าน');return true;
}
$('normalModeBtn').addEventListener('click',()=>switchMode('normal'));
$('nightmareModeBtn').addEventListener('click',()=>switchMode('nightmare'));
initNavigationUI();
$('challengeBtn').addEventListener('click',()=>{
 if(dungeon){if(confirm(dungeon.kind==='raid'?'ออกจากเรด? อุปกรณ์ที่ได้รับแล้วจะคงอยู่':'ออกจากดันเจี้ยน? รางวัลที่รับแล้วไม่หาย แต่ไม่คืนค่าเข้ารอบที่เริ่มแล้ว'))finishDungeon(false,true);return;}
 const p=run();if(farming()||!CORE.canChallengeStage(p,HEROES)||p.kills<CORE.killsNeeded(p.stage)||combat?.boss)return;
 p.bossRetryWaves=0;
 beginTravel(.2);spawnBossEncounter();updateResources();save();
});
// Direct mouse/touch drag from collection, team card or arena; pause only during drag.
$('boardGrid').addEventListener('click',e=>{
 const tile=e.target.closest('[data-col][data-row]');
 if(tile&&state.squad.includes(selected))moveHeroToCell(selected,Number(tile.dataset.col),Number(tile.dataset.row));
});
function dragSource(node){
 const ally=node.closest('#heroLayer [data-inspect-id]');
 if(ally)return {id:ally.dataset.inspectId,origin:'board'};
 const team=node.closest('#teamSlots [data-slot]');
 if(team&&team.dataset.slot!=='empty')return {id:team.dataset.slot,origin:'team'};
 const card=node.closest('#heroList [data-hero]');
 if(card)return {id:card.dataset.hero,origin:'collection'};
 return null;
}
function dropTarget(x,y){
 const node=document.elementFromPoint(x,y);
 if(!node)return null;
 if(node.closest('#benchDrop'))return {kind:'bench',node:$('benchDrop')};
 const team=node.closest('#teamSlots [data-slot]');
 if(team)return {kind:'team',id:team.dataset.slot,node:team};
 const ally=node.closest('#heroLayer [data-inspect-id]');
 if(ally){const id=ally.dataset.inspectId;return {kind:'cell',cell:state.placements[id],id,node:ally}}
 const grid=$('boardGrid').getBoundingClientRect();
 if(x>=grid.left&&x<grid.right&&y>=grid.top&&y<grid.bottom){
  const cell=cellAtClient(x,y);
  if(cell)return {kind:'cell',cell,id:heroAtCell(cell),node:$('boardGrid').querySelector('[data-col="'+cell.col+'"][data-row="'+cell.row+'"]')};
 }
 const card=node.closest('#heroList [data-hero]');
 if(card&&state.owned[card.dataset.hero])return {kind:'collection',id:card.dataset.hero,node:card};
 return null;
}
function applyDrop(drag,target){
 if(!target)return false;
 const id=drag.id,inTeam=state.squad.includes(id),other=target.id;
 if(other===id)return false;
 if(target.kind==='bench')return inTeam&&removeFromSquad(id);
 if(target.kind==='collection'){
  return inTeam&&drag.origin!=='collection'&&!state.squad.includes(other)&&swapSquadMember(id,other);
 }
 if(target.kind==='team'&&other==='empty')return !inTeam&&addToSquad(id);
 if(other&&state.squad.includes(other)){
  if(!inTeam)return swapSquadMember(other,id);
  const cell=state.placements[other];return !!cell&&moveHeroToCell(id,cell.col,cell.row);
 }
 if(target.kind==='cell'&&target.cell){
  return inTeam?moveHeroToCell(id,target.cell.col,target.cell.row):addToSquad(id,target.cell);
 }
 return false;
}
function highlightDrop(target){
 if(dropHighlight!==target?.node){
  dropHighlight?.classList.remove('drag-target');dropHighlight=target?.node||null;
  dropHighlight?.classList.add('drag-target');
 }
}
function finishDrag(e,cancel=false){
 const drag=boardGesture;
 if(!drag||e.pointerId!==drag.pointerId)return;
 if(drag.active){
  const target=cancel?null:dropTarget(e.clientX,e.clientY);
  ignoreInspectUntil=performance.now()+350;
  highlightDrop(null);dragGhost?.remove();dragGhost=null;
  document.body.classList.remove('hero-dragging');
  boardGesture=null;
  if(target)applyDrop(drag,target);
  refreshFormationControls();
 }else boardGesture=null;
}
document.addEventListener('pointerdown',e=>{
 if(boardGesture||!e.isPrimary||e.button!==0||e.target.closest('[data-skill-hero]'))return;
 const source=dragSource(e.target);
 if(source&&state.owned[source.id])boardGesture={...source,x:e.clientX,y:e.clientY,pointerId:e.pointerId,active:false};
});
window.addEventListener('pointermove',e=>{
 const drag=boardGesture;
 if(!drag||e.pointerId!==drag.pointerId)return;
 if(!drag.active){
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
  drag.active=true;document.body.classList.add('hero-dragging');
  dragGhost=el('div',{class:'hero-drag-ghost','aria-hidden':'true'});
  dragGhost.innerHTML='<img src="'+heroImages(drag.id).idle+'" alt=""><span>'+escapeText(HEROES[drag.id].name)+'</span>';
  document.body.appendChild(dragGhost);refreshFormationControls();
 }
 e.preventDefault();dragGhost.style.left=e.clientX+'px';dragGhost.style.top=e.clientY+'px';
 highlightDrop(dropTarget(e.clientX,e.clientY));
},{passive:false});
window.addEventListener('pointerup',e=>finishDrag(e));
window.addEventListener('pointercancel',e=>finishDrag(e,true));
window.addEventListener('blur',()=>{if(boardGesture)finishDrag({pointerId:boardGesture.pointerId},true)});
document.addEventListener('dragstart',e=>{if(dragSource(e.target))e.preventDefault()});
document.addEventListener('click',e=>{
 if(performance.now()<ignoreInspectUntil&&(dragSource(e.target)||e.target.closest('#boardGrid,#teamSlots,#benchDrop'))){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
$('resetAccountBtn')?.addEventListener('click',()=>{
 if(studioMode)return;
 if(!window.confirm('รีไอดีและเริ่มใหม่ทั้งหมด? ตัวละคร เลเวล ดาว ทรัพยากร และความคืบหน้าเดิมจะถูกลบถาวร ไอดีใหม่จะได้รับตั๋วสุ่ม 100 ใบ'))return;
 if(!window.confirm('ยืนยันลบเซฟในเบราว์เซอร์นี้ถาวร และเริ่มไอดีใหม่?'))return;
 const fresh=CORE.initial();
 fresh.accountEpoch=String(Date.now())+'-'+Math.random().toString(36).slice(2);
 try{
  localStorage.setItem(CORE.KEY,JSON.stringify(fresh));
 }catch(error){toast('ไม่สามารถบันทึกไอดีใหม่ได้ · เซฟเดิมยังไม่ถูกลบ');return;}
 suppressSave=true;location.reload();
});
window.addEventListener('storage',e=>{
 if(studioMode||e.key!==CORE.KEY||!e.newValue)return;
 const other=safe(()=>JSON.parse(e.newValue),null);
 if(other?.version===1&&(other.accountEpoch||'')!==state.accountEpoch){suppressSave=true;location.reload();}
});
$('offlineBtn').addEventListener('click',()=>{if(managementPanel?.id==='panel-guide')closeManagement();openOffline()});
$('claimOfflineBtn').addEventListener('click',claimOffline);
$('closeOfflineBtn').addEventListener('click',closeOffline);
$('rewardModal').querySelector('.modal-overlay').addEventListener('click',closeOffline);
window.addEventListener('beforeunload',save);
window.addEventListener('pagehide',()=>{if(blessingRun)stopBlessingRun('',false);save()});
window.addEventListener('pageshow',()=>{if(!document.hidden)stopBackground()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(blessingRun)stopBlessingRun('หยุดสุ่มเมื่อสลับแท็บ',false);startBackground();}else stopBackground()});
renderPanels();log('✨ สนาม ANIME CHEST 6×7 พร้อมสู้แบบ Idle แล้ว');
beginTravel(1.8);save();
if(floorResetGift&&!studioMode){log('🎁 อัปเดตชั้นใหม่: กลับด่าน 1 · ตั๋วสุ่ม +100 ใบ');toast('🎁 ตั๋วสุ่ม +100 ใบ! ตัวละครและทรัพยากรเดิมยังอยู่ครบ');}
window.__AUTOCHEST_IDLE_READY__=true;
if(pending.minutes>0)openOffline();
else if(!studioMode&&state.tutorial?.status==='new'&&$('panel-tutorial'))openManagement('tutorial',$('tutorialShortcut'));
refreshArenaSize();
if(typeof ResizeObserver==='function')new ResizeObserver(refreshArenaSize).observe($('stageViewport'));
else window.addEventListener('resize',refreshArenaSize);
if(VFX){VFX.loadPublished().then(()=>{assetWarmReady=true;VFX.warmAssets([...Object.keys(VFX.systemEvents),...Object.keys(VFX.systemStatuses)].map(k=>VFX.systemSpec(k)?.src).filter(Boolean));for(const actor of [...fighters,...enemies])pose(actor,actor.attackUntil>stageClock);if(trial)withTrial(warmActiveActors);else if(!studioMode)warmActiveActors();})}
if(studioMode)document.body.classList.add('studio-trial-mode');
// Active actors warm their own sprites and effects; the collection stays lazy-loaded.
loadCostumeAssets().catch(error=>console.warn('Costume asset check:',error)).then(()=>{if(studioMode)openTrial(studioTrialId,new URLSearchParams(location.search).get('studioCostume')||'')});
if(document.hidden)startBackground();else scheduleFrame();
})();
