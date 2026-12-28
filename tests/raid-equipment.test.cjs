const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({window:{},console});
for(const f of ['characters.js',...fs.readdirSync('src/characters/heroes').filter(f=>f.endsWith('.js')).map(f=>'characters/heroes/'+f),'raid-equipment.js','raid-bosses.js','idle-core.js','idle-tft-combat.js'])vm.runInContext(fs.readFileSync('src/'+f,'utf8'),ctx);
const E=ctx.window.AUTOCHEST_EQUIPMENT,C=ctx.window.AUTOCHEST_IDLE_CORE,H=ctx.window.AUTOCHEST_CHARACTERS.HEROES;
assert.ok(H.raid_milim);assert.ok(!Object.keys(H).includes('raid_milim'));assert.ok(!C.summonOdds(1,H).some(x=>x.id==='raid_milim'));
const state=C.initial();state.equipment=E.fresh();state.gold=1e9;
for(let i=0;i<1000;i++){
 const x=E.roll(state.equipment);
 assert.ok(E.MAIN[x.slot].includes(x.main));assert.equal(new Set(x.subs.map(s=>s[0])).size,4);
}
let a=E.reward(state,'milim',()=>0).item,b=E.reward(state,'milim',()=>.99).item;
assert.equal(a.slot,'weapon');assert.equal(b.slot,'armor');assert.ok(E.equip(state.equipment,state.owned,'asuna',a.id));assert.ok(E.equip(state.equipment,state.owned,'asuna',b.id));assert.equal(E.bonuses(state.equipment,'asuna').damage,.2);
assert.equal(E.sell(state,a.id),false);E.unequip(state.equipment,'asuna','weapon');a.locked=true;assert.equal(E.sell(state,a.id),false);assert.ok(E.equip(state.equipment,state.owned,'asuna',a.id));
for(let i=0;i<15;i++)assert.ok(E.enhance(state,a.id,()=>0));assert.equal(a.plus,15);assert.equal(a.subs[0][1],5);assert.equal(E.value(a.subs[0][1],false,a.subs[0][0]),20);assert.equal(E.enhance(state,a.id),false);
const unarmed=C.teamHeroStats({...state,equipment:E.fresh()},H,'asuna'),armed=C.teamHeroStats(state,H,'asuna');assert.ok(armed.atk>unarmed.atk);
assert.equal(E.mitigate(10000,{block:1,reduction:.3,blockBonus:0},()=>0).raw,3500);
assert.equal(E.mitigate(10000,{block:1,reduction:0,blockBonus:.2},()=>0).raw,3000.0000000000005);
E.start(state.equipment);state.equipment.filter={enabled:true,main:['block'],sub:[],minSub:1};const sold=E.reward(state,'milim',()=>0);assert.ok(sold.sold);assert.equal(state.equipment.summary.sold,1);
state.equipment.filter.enabled=false;
while(state.equipment.items.length<E.CAP)assert.ok(E.reward(state,'milim',()=>.4));
assert.ok(!E.canEnter(state.equipment));assert.equal(E.reward(state),null);assert.equal(state.equipment.items.length,5000);
const save=JSON.stringify(state),restored=C.normalized(JSON.parse(save),H);
assert.equal(restored.equipment.items.length,5000);assert.equal(restored.equipment.equipped.asuna.weapon,a.id);assert.ok(restored.equipment.items.find(x=>x.id===a.id).locked);assert.ok(save.length<2e6);
const legacy=C.initial();const migrated=C.normalized(JSON.parse(JSON.stringify(legacy)),H);assert.equal(migrated.equipment.items.length,0);assert.equal(migrated.gold,legacy.gold);
console.log('PASS raid isolation, roll uniqueness, equipment ownership, set bonuses, upgrade cap, block, auto-sale, cap & save migration; full save bytes',Buffer.byteLength(save));
// Run the actual raid state transitions and attack routines from idle-game.js
// with the existing combat geometry and instrumented rendering/damage sinks.
const source=fs.readFileSync('src/idle-game.js','utf8');
const slice=(a,b)=>source.slice(source.indexOf('function '+a+'('),source.indexOf('function '+b+'('));
const events=[],hits=[],foe={id:'raid_milim',hp:10000,maxHp:10000,raidStart:0,raidBaseAtk:100,raidBaseDelay:1.65,raidSkill:0,attacks:0,alive:true,x:40,y:20};
const fighter={id:'asuna',alive:true,hp:1000,x:40,y:60};
Object.assign(ctx,{TFT:ctx.window.AUTOCHEST_TFT_COMBAT,stageClock:0,fighters:[fighter],combat:foe,visualEffect:e=>events.push(e),unitFx:()=>{},pose:()=>{},playAttackAnimation:()=>{},tftShot:()=>events.push('energy'),syncShieldBar:()=>{},tftDamage:(a,b,p)=>hits.push(p)});
vm.runInContext(slice('raidMilimPhase','renderRaidStatus').split('let raidPage=')[0]+'\nthis.phase=raidMilimPhase;this.attack=raidMilimAttack;',ctx);
for(let i=0;i<6;i++)ctx.attack(foe,fighter);
assert.ok(events.includes('energy')&&events.includes('raidWave')&&events.includes('raidBurst'));
foe.hp=6500;for(let i=0;i<12;i++)ctx.attack(foe,fighter);assert.ok(events.includes('raidBarrier')&&events.includes('raidMeteor'));assert.equal(foe.shield,1500);
foe.hp=2900;ctx.stageClock=60;ctx.attack(foe,fighter);assert.ok(events.includes('raidAura'));assert.equal(foe.atk,155);assert.ok(foe.delay<1.65);
assert.ok(hits.includes(180)&&hits.includes(200)&&hits.includes(220.00000000000003));
const testState=C.initial();testState.equipment=E.fresh();testState.equipment.auto=true;
Object.assign(ctx,{RAID:ctx.window.AUTOCHEST_RAID,EQ:E,state:testState,dungeon:{kind:'raid',paid:true,wins:0,tier:7},backgroundSession:null,$:()=>({hidden:true}),log:()=>{},save:()=>{},beginTravel:()=>{},renderPanels:()=>{},renderRaidPanel:()=>{},toast:()=>{}});
vm.runInContext(slice('finishRaid','initRaidUI')+'\nthis.finish=finishRaid;',ctx);
ctx.finish(true);assert.equal(testState.equipment.items.length,1);assert.equal(testState.equipment.summary.wins,1);assert.ok(testState.equipment.items.every(x=>x.tier===6||x.tier===7));assert.ok(ctx.dungeon);assert.equal(ctx.dungeon.paid,false);
ctx.dungeon.paid=true;ctx.finish(false);assert.equal(ctx.dungeon,null);assert.equal(testState.equipment.summary.losses,1);
while(testState.equipment.items.length<4999)E.reward(testState);
ctx.dungeon={kind:'raid',paid:true,wins:0,tier:6};ctx.finish(true);assert.equal(testState.equipment.items.length,5000);assert.equal(ctx.dungeon,null);assert.equal(testState.equipment.summary.skipped,0);
console.log('PASS actual raid skill cycle, fury, timed scaling, repeat, loss and full-bag stop');
const timer=performance.now();for(let i=0;i<100000;i++)E.bonuses(restored.equipment,'asuna');console.log('100k equipped bonus lookups with full inventory (ms):',Math.round(performance.now()-timer));
const html=fs.readFileSync('index.html','utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size,'duplicate HTML IDs');
for(const match of source.matchAll(/\$\('(raid[A-Za-z]+)'\)/g))assert.ok(ids.includes(match[1]),'missing UI element '+match[1]);
console.log('PASS raid panel HTML IDs');
// Exercise the actual hero-detail loadout renderer and mutation logic.
const gearState=C.initial();gearState.owned.kirito={level:1,stars:1,shards:0};gearState.equipment=E.fresh();gearState.gold=1e9;
const weapon=E.reward(gearState,'milim',()=>0).item,armor=E.reward(gearState,'milim',()=>.99).item;
for(let i=0;i<25;i++)E.reward(gearState,'milim',()=>0);
let allowTransfer=true;
Object.assign(ctx,{state:gearState,dungeon:null,studioMode:false,EQ:E,HEROES:H,fmt:String,escapeText:String});
ctx.window.confirm=()=>allowTransfer;
vm.runInContext(source.slice(source.indexOf('const HERO_GEAR_PAGE='),source.indexOf('function refreshHeroGear('))+slice('raidStatText','renderRaidPanel')+'\nthis.heroGear=heroEquipmentHtml;this.gearAction=performHeroGearAction;this.picker=()=>heroGearPicker;',ctx);
assert.equal((ctx.heroGear('asuna').match(/ช่องว่าง/g)||[]).length,2);
let picker=ctx.picker();picker.slot='weapon';
let markup=ctx.heroGear('asuna');
assert.equal((markup.match(/class="hero-gear-icon"/g)||[]).length,24);
assert.ok(markup.includes('1 / 2'));
picker.page=100;assert.ok(ctx.heroGear('asuna').includes('2 / 2'));
picker.page=0;picker.main='crit';assert.ok(ctx.heroGear('asuna').includes('ไม่มีอุปกรณ์ตามตัวกรอง'));
picker.main='all';
assert.equal(ctx.gearAction('asuna','equip',armor.id),false);
assert.ok(ctx.gearAction('asuna','equip',weapon.id));
picker.slot='armor';assert.ok(ctx.gearAction('asuna','equip',armor.id));
assert.ok(ctx.heroGear('asuna').includes('ความเสียหาย +20%'));
picker.slot='weapon';assert.ok(ctx.gearAction('asuna','enhance',weapon.id));assert.equal(weapon.plus,1);
E.enhance(gearState,weapon.id,()=>0);E.enhance(gearState,weapon.id,()=>0);
picker.slot='weapon';picker.page=0;picker.item=weapon.id;markup=ctx.heroGear('asuna');
assert.ok(markup.includes('อัป 1 ครั้ง'));assert.ok(markup.includes('อัปแล้ว 1 / 5 ครั้ง'));assert.ok(markup.includes('4% + 4%'));assert.ok(markup.includes('+8%'));
assert.ok(markup.includes('aria-pressed="true" data-hero-gear-act="inspect"'));
assert.ok(ctx.gearAction('asuna','lock',weapon.id));assert.ok(weapon.locked);assert.equal(ctx.gearAction('asuna','sell',weapon.id),false);assert.ok(ctx.gearAction('asuna','lock',weapon.id));
picker.availability='free';assert.ok(!ctx.heroGear('asuna').includes('data-item="'+weapon.id+'"'));picker.availability='all';
ctx.heroGear('kirito');ctx.picker().slot='weapon';
allowTransfer=false;assert.equal(ctx.gearAction('kirito','equip',weapon.id),false);assert.equal(E.owner(gearState.equipment,weapon.id),'asuna');
allowTransfer=true;assert.ok(ctx.gearAction('kirito','equip',weapon.id));assert.equal(E.owner(gearState.equipment,weapon.id),'kirito');
assert.equal(E.bonuses(gearState.equipment,'asuna').damage,0);
assert.ok(ctx.gearAction('kirito','unequip',null,'weapon'));assert.equal(E.owner(gearState.equipment,weapon.id),null);
assert.ok(E.item(gearState.equipment,weapon.id));assert.equal(gearState.equipment.items.length,27);
ctx.dungeon={kind:'raid'};assert.equal(ctx.gearAction('kirito','equip',weapon.id),false);assert.ok(ctx.heroGear('kirito').includes('หยุดเรดก่อน'));
ctx.dungeon=null;assert.ok(ctx.gearAction('kirito','equip',weapon.id));
assert.equal(E.owner(C.normalized(JSON.parse(JSON.stringify(gearState)),H).equipment,weapon.id),'kirito');
assert.ok(!html.includes('id="raidHero"'));assert.ok(!source.includes('data-raid-act="equip"'));
assert.ok(source.includes("heroEquipmentHtml(id)+"));
console.log('PASS hero gear slots, shared drops, pagination, main filter, equip, transfer confirmation, unequip, enhancement, raid guard and save persistence');

// Raid quality, quantity, auto-sale, caps and migration.
for(const set of Object.keys(E.SETS))for(let t=1;t<=7;t++){
 const d=E.difficulty(t), freshState={equipment:E.fresh(),gold:0};
 const table=E.dropTable(t);assert.equal(table.reduce((n,r)=>n+r.rate,0),100);
 for(const q of [0,.3999,.4,.4999,.5,.9999]){
  const batch=E.rewardBatch(freshState,set,t,()=>q);
  const expected=t===1?1:q*100<d.topRate?t:t-1;
  assert.equal(d.drops,1);assert.equal(batch.items.length,1);assert.ok(batch.items.every(r=>r.item.tier===expected&&r.item.set===set));
 }
}
const tierState=C.initial();tierState.equipment=E.fresh();tierState.gold=1e9;
for(let t=1;t<=7;t++){
 const batch=E.rewardBatch(tierState,'milim',t,()=>0);
 assert.equal(batch.items.length,1);
 assert.ok(batch.items.every(r=>r.item.tier===t&&r.item.subs.length===4&&r.item.plus===0));
 assert.equal(E.mainValue(batch.items[0].item),Math.round(16*(1+(t-1)*.1)*100)/100);
}
assert.equal(tierState.equipment.summary.wins,7);assert.equal(tierState.equipment.summary.weapon,7);
const top=tierState.equipment.items.at(-1);assert.ok(E.equip(tierState.equipment,tierState.owned,'asuna',top.id));
assert.ok(Math.abs(E.bonuses(tierState.equipment,'asuna').atk-.296)<1e-9);
for(let i=0;i<15;i++)assert.ok(E.enhance(tierState,top.id,()=>0));
assert.equal(E.value(top.subs[0][1],false,top.subs[0][0]),20);
tierState.equipment.filter={enabled:true,main:[],sub:[],minSub:1,minTier:7};
const filteredBatch=E.rewardBatch(tierState,'milim',6,()=>0);assert.equal(filteredBatch.sold,1);assert.equal(filteredBatch.kept,0);
assert.equal(E.rewardBatch(tierState,'milim',7,()=>0).kept,1);
const persisted=C.normalized(JSON.parse(JSON.stringify(tierState)),H);
assert.equal(E.item(persisted.equipment,top.id).tier,7);assert.equal(persisted.equipment.filter.minTier,7);
const legacyGear=JSON.parse(JSON.stringify(tierState));delete legacyGear.equipment.items[0].tier;delete legacyGear.equipment.filter.minTier;
const migratedGear=C.normalized(legacyGear,H);assert.equal(migratedGear.equipment.items[0].tier,1);assert.equal(migratedGear.equipment.filter.minTier,1);
assert.equal(E.mainValue(migratedGear.equipment.items[0]),16);
const base6=C.enemyStats(H.raid_milim,120,true,'normal',1),base7=C.enemyStats(H.raid_milim,140,true,'normal',1);
assert.ok(E.raidStats(base7,7).hp>E.raidStats(base6,6).hp);assert.ok(E.raidStats(base7,7).atk>E.raidStats(base6,6).atk);
for(let t=1;t<=7;t++){const base=C.enemyStats(H.raid_milim,t*20,true,'normal',1),factor=[1.15,1.25,1.4,1.55,1.7,1.85,2][t-1];const r=E.raidStats(base,t);assert.equal(r.hp,Math.round(base.hp*3*((t===7?1.25:1)*factor)));assert.equal(r.atk,Math.round(base.atk*.85*((t===7?1.15:1)*factor)));}
ctx.state=tierState;ctx.heroGear('asuna');ctx.picker().slot='weapon';ctx.picker().tier='7';ctx.picker().item=top.id;ctx.picker().page=0;
const topHtml=ctx.heroGear('asuna');assert.ok(topHtml.includes('T7'));assert.ok(topHtml.includes('โจมตี +25.6%'));assert.ok(topHtml.includes('อัป 4 ครั้ง'));
console.log('PASS seven gear tiers, 1 drop per victory, real bonus scaling, same substat ceiling, tier filters, save migration, stronger final difficulty');
// Studio has a separate raid roster; trial uses actual attack routines and draft specs.
const boss=H.raid_milim,studioSource=fs.readFileSync('src/vfx-studio.js','utf8'),studioHtml=fs.readFileSync('studio.html','utf8');
assert.ok(studioHtml.includes('src/raid-bosses.js'));assert.ok(studioHtml.indexOf('src/raid-bosses.js')<studioHtml.indexOf('src/vfx-studio.js'));
const studioContext=vm.createContext({window:ctx.window,document:{getElementById:()=>null},URLSearchParams});
vm.runInContext(fs.readFileSync('src/idle-vfx.js','utf8'),studioContext);
vm.runInContext(studioSource.slice(studioSource.indexOf('const $='),studioSource.indexOf('const repo='))+'\nthis.studioRoster=studioRoster;this.boss=H.raid_milim;',studioContext);
assert.ok(studioContext.studioRoster.some(h=>h.id==='raid_milim'));assert.equal(studioContext.boss,boss);
vm.runInContext(studioSource.slice(studioSource.indexOf('function eventsFor('),studioSource.indexOf('const selectedCostume='))+'\nthis.eventsFor=eventsFor;',studioContext);
const V=ctx.window.AUTOCHEST_VFX,expected=['projectile','hit','raidWave','raidBurst','raidBarrier','shield','raidMeteor','raidAura'];
assert.deepEqual(Array.from(studioContext.eventsFor(boss)),expected);
for(const event of expected){const spec=V.getSpec(boss,event);assert.ok(spec);assert.ok(fs.existsSync(spec.src));assert.ok(spec.frames>=4);assert.equal(spec.mode,event==='raidWave'?'beam':'point');}
assert.equal(V.modelScale(boss,'attack'),1.4);
const draftContext=vm.createContext({window:{location:{search:'?studioTrial=raid_milim'}},URLSearchParams,sessionStorage:{getItem:()=>JSON.stringify({hero:'raid_milim',event:'raidWave',model:{attack:1.8},spec:{...V.getSpec(boss,'raidWave'),opacity:45,thickness:120,offsetX:22}})}});
vm.runInContext(fs.readFileSync('src/idle-vfx.js','utf8'),draftContext);
const draftV=draftContext.window.AUTOCHEST_VFX,draftSpec=draftV.getSpec(boss,'raidWave');
assert.equal(draftV.modelScale(boss,'attack'),1.8);assert.equal(draftSpec.opacity,45);assert.equal(draftSpec.thickness,120);assert.equal(draftSpec.offsetX,22);assert.equal(draftSpec.mode,'beam');
assert.equal(draftV.getSpec(boss,'raidBurst').opacity,100);
const trialBoss={...foe,side:'ally',hp:10000,maxHp:10000,raidFury:false,raidSkill:0,raidBaseAtk:100,raidBaseDelay:1.65,raidStart:0,attacks:0};
const dummy={id:'__dummy',side:'enemy',alive:true,hp:10000,x:40,y:60};
Object.assign(ctx,{combat:null,trialContext:{},enemies:[dummy],fighters:[trialBoss],stageClock:0,faceTarget:()=>{},shieldEffect:()=>events.push('shield')});
vm.runInContext(slice('trialRaidMilimAction','raidMilimPhase')+'\nthis.raidTrial=trialRaidMilimAction;',ctx);
for(const event of expected){
 events.length=0;hits.length=0;ctx.raidTrial(trialBoss,dummy,'skill',{raidEvent:event});
 const name=event==='projectile'||event==='hit'?'energy':event;
 assert.ok(events.includes(name),'trial did not invoke '+event);
 if(['raidWave','raidBurst','raidMeteor'].includes(event))assert.equal(hits.length,1,'trial skill did not damage dummy');
}
assert.ok(!Object.keys(H).includes('raid_milim'));
console.log('PASS raid-only Studio roster, all eight VFX slots, model defaults, private draft overrides and isolated real skill trial');
const saitama=H.raid_saitama,raidCatalog=ctx.window.AUTOCHEST_RAID;
assert.ok(saitama&&!Object.keys(H).includes('raid_saitama'));
assert.equal(raidCatalog.saitama.available,true);assert.equal(raidCatalog.saitama.studioAvailable,true);
assert.ok(studioContext.studioRoster.some(h=>h.id==='raid_saitama'));
const saiEvents=Array.from(studioContext.eventsFor(saitama));assert.equal(saiEvents.length,6);
for(const event of saiEvents){const spec=V.getSpec(saitama,event);assert.equal(spec.cols,5);assert.equal(spec.rows,1);assert.equal(spec.frames,5);assert.ok(fs.existsSync(spec.src));}
for(const path of [saitama.images.idle,saitama.images.attack,raidCatalog.saitama.arena,'assets/raid/saitama/weapon.webp','assets/raid/saitama/armor.webp'])assert.ok(fs.existsSync(path));
assert.equal(V.modelScale(saitama,'attack'),1);assert.ok(studioSource.includes('if(isSystem()||previewOnly())return'));
console.log('PASS Saitama live registration, six Studio effect slots, all eleven assets');

// Every Saitama attack uses the shared combat damage sink on all eligible victims.
vm.runInContext('this.saiAttack=raidSaitamaAttack;this.saiPhase=raidSaitamaPhase;this.saiAdvance=advanceSaitamaCast;this.saiTrial=trialRaidSaitamaAction;',ctx);
const sa={id:'raid_saitama',side:'enemy',alive:true,hp:10000,maxHp:10000,raidStart:0,raidBaseAtk:100,raidBaseDelay:1.65,raidSkill:0,x:50,y:50};
const targets=[{id:'front',x:50,y:60},{id:'neighbor',x:55,y:57},{id:'far',x:99,y:5},{id:'back',x:50,y:97}].map(u=>({...u,alive:true,hp:10000,remaining:1}));
const saiHits=[];Object.assign(ctx,{combat:sa,trialContext:null,stageClock:0,fighters:targets,tftDamage:(a,b,p)=>{saiHits.push([b.id,p]);return true;}});
for(const [skill,event,expected] of [['normal','hit',100],['rapid','saitamaRapid',40],['shockwave','saitamaShockwave',180],['ground','saitamaGround',200],['serious','saitamaSerious',300]]){
 events.length=0;saiHits.length=0;
 ctx.saiAttack(sa,targets[0],skill);
 if(skill==='serious'){assert.equal(saiHits.length,0);ctx.stageClock=1.99;assert.ok(ctx.saiAdvance(sa));assert.equal(saiHits.length,0);ctx.stageClock=2;assert.ok(ctx.saiAdvance(sa));assert.equal(ctx.saiAdvance(sa),false);}
 assert.ok(events.includes(event));assert.equal(saiHits.filter(h=>h[0]==='front').length,skill==='rapid'?5:1);assert.equal(saiHits.filter(h=>h[0]==='neighbor').length,skill==='rapid'?5:1);
 assert.ok(saiHits.every(h=>h[0]!=='far'&&h[1]===expected));assert.equal(saiHits.some(h=>h[0]==='back'),['shockwave','serious'].includes(skill));
}
assert.equal(targets[0].remaining,1.65);assert.equal(targets[1].remaining,1.65);
sa.hp=3000;ctx.stageClock=30;saiHits.length=0;events.length=0;ctx.saiPhase(sa);assert.equal(sa.atk,145);assert.ok(Math.abs(sa.delay-1.32)<1e-9);assert.ok(events.includes('saitamaAura'));assert.equal(saiHits.length,2);ctx.saiPhase(sa);assert.equal(saiHits.length,2);
const saiState=C.initial();saiState.equipment=E.fresh();saiState.equipment.auto=true;
Object.assign(ctx,{state:saiState,dungeon:{kind:'raid',bossKey:'saitama',paid:true,wins:0,tier:7}});
ctx.finish(true);assert.ok(saiState.equipment.items.every(x=>x.set==='saitama'&&(x.tier===6||x.tier===7)));assert.equal(saiState.equipment.items.length,1);assert.equal(ctx.dungeon.bossKey,'saitama');
const sw=E.reward(saiState,'saitama',()=>0).item,ss=E.reward(saiState,'saitama',()=>.99).item;
assert.ok(E.equip(saiState.equipment,saiState.owned,'asuna',sw.id));assert.ok(E.equip(saiState.equipment,saiState.owned,'asuna',ss.id));assert.equal(E.bonuses(saiState.equipment,'asuna').penetration,.30);
assert.ok(C.normalized(JSON.parse(JSON.stringify(saiState)),H).equipment.items.every(x=>x.set==='saitama'));
console.log('PASS Saitama all six AOE patterns, 5-hit rapid, timed serious cast, aura once, stagger, loot routing, shared save and penetration set');

// Imu uses the same shared equipment, actual damage pipeline, and six studio slots.
const imu=H.raid_imu;
assert.ok(imu&&!Object.keys(H).includes('raid_imu'));
assert.ok(!C.summonOdds(1,H).some(x=>x.id==='raid_imu'));
assert.equal(raidCatalog.imu.available,true);
assert.ok(studioContext.studioRoster.some(h=>h.id==='raid_imu'));
const imuEvents=Array.from(studioContext.eventsFor(imu));
assert.deepEqual(imuEvents,['hit','imuSpear','imuPrison','imuBarrier','imuCounter','imuAura']);
for(const event of imuEvents){const spec=V.getSpec(imu,event);assert.equal(spec.cols,5);assert.equal(spec.rows,1);assert.equal(spec.frames,5);assert.ok(fs.existsSync(spec.src));assert.equal(spec.mode,event==='imuSpear'?'beam':event==='imuAura'?'field':'point');}
for(const path of [imu.images.idle,imu.images.attack,raidCatalog.imu.arena,'assets/raid/imu/weapon.webp','assets/raid/imu/armor.webp'])assert.ok(fs.existsSync(path));
vm.runInContext('this.imuAttack=raidImuAttack;this.imuPhase=raidImuPhase;this.imuDefense=raidImuDefense;this.imuQueue=raidImuQueueCounter;this.imuTrial=trialRaidImuAction;',ctx);
const im={id:'raid_imu',side:'enemy',damageType:'magic',alive:true,hp:10000,maxHp:10000,raidStart:0,raidBaseAtk:100,raidBaseDelay:1.65,raidSkill:0,x:50,y:50,crit:0};
const itargets=[{id:'front',x:50,y:60},{id:'neighbor',x:55,y:57},{id:'far',x:99,y:5},{id:'back',x:50,y:97}].map(u=>({...u,side:'ally',alive:true,hp:10000,maxHp:10000}));
const ihits=[];
Object.assign(ctx,{combat:im,trialContext:null,stageClock:0,fighters:itargets,enemies:[im],statusFx:()=>{},tftDamage:(a,b,p)=>{ihits.push([b.id,p]);return true;}});
assert.equal(ctx.imuDefense(im).block,.25);
const ordinary={id:'asuna',gear:{block:.1}};assert.equal(ctx.imuDefense(ordinary),ordinary.gear);
for(const [skill,event,power] of [['normal','hit',100],['spear','imuSpear',180],['prison','imuPrison',140]]){
 events.length=0;ihits.length=0;ctx.imuAttack(im,itargets[0],skill);
 assert.ok(events.includes(event));assert.ok(ihits.some(([id])=>id==='front')&&ihits.some(([id])=>id==='neighbor'));
 assert.ok(ihits.every(([id,p])=>id!=='far'&&Math.abs(p-power)<1e-8));
 assert.equal(ihits.some(([id])=>id==='back'),skill==='spear');
}
assert.equal(itargets[0].freezeUntil,1.25);
ctx.imuAttack(im,itargets[0],'barrier');assert.equal(im.shield,1000);assert.equal(im.imuBarrierUntil,5);assert.equal(ctx.imuDefense(im).block,.60);
assert.equal(E.mitigate(1000,ctx.imuDefense(im),()=>.5).raw,500);
assert.equal(E.mitigate(1000,ctx.imuDefense(im),()=>.7).raw,1000);
ctx.stageClock=5;assert.equal(ctx.imuDefense(im).block,.25);
assert.ok(ctx.imuQueue(im,itargets[0]));assert.equal(ctx.imuQueue(im,itargets[1]),false);
ihits.length=0;ctx.imuPhase(im);assert.equal(ihits.length,2);assert.ok(ihits.every(h=>h[1]===125));assert.equal(ctx.imuQueue(im,itargets[0]),false);
ctx.stageClock=8;assert.ok(ctx.imuQueue(im,itargets[0]));im.freezeUntil=10;ctx.imuPhase(im);assert.ok(im.imuCounterPending);ctx.stageClock=10;ctx.imuPhase(im);assert.equal(im.imuCounterPending,null);assert.equal(im.imuCounterReady,13);
im.hp=3000;ctx.stageClock=30;ihits.length=0;ctx.imuPhase(im);assert.equal(im.atk,140);assert.equal(ctx.imuDefense(im).block,.40);assert.equal(ihits.length,4);assert.ok(ihits.every(h=>Math.abs(h[1]-238)<1e-8));ctx.imuPhase(im);assert.equal(ihits.length,4);
ctx.imuAttack(im,itargets[0],'barrier');assert.equal(ctx.imuDefense(im).block,.75);

// Run actual shared tftDamage; a block queues a retaliation, a miss and damage-over-time do not.
const realDamageCtx=ctx;
Object.assign(realDamageCtx,{combatHero:a=>a.id==='raid_imu'?imu:{physicalDefense:0,magicDefense:0,passive:{}},blessingFx:()=>({}),bearRage:()=>false,teamTagsEnabled:()=>false,chargeNova:()=>{},position:()=>{},systemEffect:()=>{},blessingVfx:()=>{},finishDamage:()=>{},shieldEffect:()=>{},statusFx:()=>{},unitFx:()=>{},backgroundSession:null});
vm.runInContext(slice('tftDamage','healOnEnemyDeath')+'\nthis.realDamage=tftDamage;',ctx);
const incoming={...itargets[0],id:'attacker',damageType:'physical',crit:0};
const freshIm=()=>({...im,hp:10000,shield:0,raidFury:false,imuBarrierUntil:0,imuCounterReady:0,imuCounterPending:null});
const blocked=freshIm(),unblocked=freshIm(),dotted=freshIm();ctx.stageClock=0;
vm.runInContext('this.originalRng=Math.random;Math.random=()=>0;',ctx);
ctx.realDamage(incoming,blocked,1000,0,false,false,null);
assert.ok(blocked.imuCounterPending);
ctx.realDamage(incoming,dotted,1000,0,false,false,null,true);
assert.equal(dotted.imuCounterPending,null);
vm.runInContext('Math.random=()=>.99;',ctx);
ctx.realDamage(incoming,unblocked,1000,0,false,false,null);
assert.equal(unblocked.imuCounterPending,null);
assert.ok(Math.abs((10000-blocked.hp)*2-(10000-unblocked.hp))<=2);
vm.runInContext('Math.random=this.originalRng;',ctx);
const imState=C.initial();imState.equipment=E.fresh();imState.equipment.auto=true;
Object.assign(ctx,{state:imState,dungeon:{kind:'raid',bossKey:'imu',paid:true,wins:0,tier:7}});
ctx.finish(true);assert.equal(imState.equipment.items.length,1);assert.ok(imState.equipment.items.every(x=>x.set==='imu'&&(x.tier===6||x.tier===7)));assert.equal(ctx.dungeon.bossKey,'imu');
const iw=E.reward(imState,'imu',()=>0).item,ia=E.reward(imState,'imu',()=>.99).item;
assert.ok(E.equip(imState.equipment,imState.owned,'asuna',iw.id));assert.ok(E.equip(imState.equipment,imState.owned,'asuna',ia.id));
assert.equal(E.bonuses(imState.equipment,'asuna').blockBonus,.20);
assert.ok(Math.abs(E.mitigate(1000,{block:1,reduction:0,blockBonus:E.bonuses(imState.equipment,'asuna').blockBonus},()=>0).raw-300)<1e-8);
assert.equal(C.normalized(JSON.parse(JSON.stringify(imState)),H).equipment.equipped.asuna.weapon,iw.id);
assert.ok(html.includes('<option value="imu">อิม</option>'));
console.log('PASS Imu six Studio effects, AOE, prison, barrier expiry, counter cooldown, actual block damage pipeline, aura, auto raid loot, 70% block and save persistence');

// Inventory filters, cross-page bulk sale, protected gear and global presets.
const vault=C.initial();vault.equipment=E.fresh();vault.gold=0;
vault.owned.kirito={level:1,stars:1,shards:0};
const eq=vault.equipment;
for(let n=0;n<250;n++)E.rewardBatch(vault,n%2?'imu':'milim',7,()=>n%2?.99:0);
assert.equal(eq.items.length,250);
const candidates=E.filterItems(eq,{slot:'weapon',set:'milim',tier:'7',main:'atk',sub:['atk','hp'],minSub:2});
assert.equal(candidates.length,125);
const [star,locked,worn,reserved]=candidates;
star.favorite=true;locked.locked=true;E.equip(eq,vault.owned,'asuna',reserved.id);
assert.ok(E.savePreset(eq,vault.owned,'Raid'));
E.equip(eq,vault.owned,'asuna',worn.id);
assert.equal(E.saleQuote(eq,candidates.map(x=>x.id)).items.length,121);
assert.equal(E.sell(vault,star.id),false);assert.equal(E.sell(vault,locked.id),false);assert.equal(E.sell(vault,worn.id),false);assert.equal(E.sell(vault,reserved.id),false);
const before=vault.gold,bulk=E.sellMany(vault,candidates.map(x=>x.id));
assert.equal(bulk.count,121);assert.equal(bulk.skipped,4);assert.equal(vault.gold-before,121*10000);assert.equal(eq.items.length,129);
assert.equal(E.item(eq,candidates[4].id),undefined);
assert.equal(E.filterItems(eq,{status:'favorite'}).length,1);
assert.equal(E.filterItems(eq,{status:'preset'}).length,1);
assert.equal(E.filterItems(eq,{sub:['atk','hp'],minSub:3}).length,0);
assert.equal(E.filterItems(eq,{sub:['atk'],subUp:1}).length,0);
E.equip(eq,vault.owned,'kirito',reserved.id);assert.equal(E.owner(eq,reserved.id),'kirito');
assert.ok(E.applyPreset(eq,vault.owned,'Raid'));
assert.equal(E.owner(eq,reserved.id),'asuna');assert.equal(E.owner(eq,worn.id),null);
assert.equal(E.owner(eq,reserved.id),'asuna');assert.equal(eq.equipped.kirito.weapon,undefined);
const restoredVault=C.normalized(JSON.parse(JSON.stringify(vault)),H);
assert.ok(E.item(restoredVault.equipment,star.id).favorite);
assert.equal(restoredVault.equipment.presets[0].loadout.asuna.weapon,reserved.id);
assert.equal(E.saleQuote(restoredVault.equipment,[reserved.id]).items.length,0);
assert.ok(E.deletePreset(eq,'Raid'));E.unequip(eq,'asuna','weapon');assert.ok(E.sell(vault,reserved.id));
for(let i=0;i<20;i++)assert.ok(E.savePreset(eq,vault.owned,'Preset '+i));
assert.equal(E.savePreset(eq,vault.owned,'Extra'),false);assert.ok(E.savePreset(eq,vault.owned,'Preset 0'));
assert.ok(E.filterItems(restored.equipment,{sort:'new'}).length===5000);
const filterStart=performance.now(),allIds=E.filterItems(restored.equipment,{sort:'new'}).map(x=>x.id);
const quote=E.saleQuote(restored.equipment,allIds);assert.equal(quote.items.length,4998);
console.log('PASS inventory filters, cross-page selection, bulk protection, favorite/preset migration, atomic preset swaps and 20-slot limit; 5,000-item filter + quote (ms):',Math.round(performance.now()-filterStart));
assert.ok(html.includes('id="panel-inventory"')&&html.includes('data-open-panel="inventory"'));
for(const match of source.matchAll(/\$\('(inv[A-Za-z]+)'\)/g))assert.ok(ids.includes(match[1]),'missing vault UI '+match[1]);

// Drive real inventory UI handlers against a minimal DOM fixture.
const uiState=C.initial();uiState.equipment=E.fresh();uiState.gold=0;
for(let i=0;i<60;i++)E.rewardBatch(uiState,'milim',7,()=>0);
for(let i=0;i<10;i++)E.rewardBatch(uiState,'imu',7,()=>.99);
const nodes=new Map();
function uiNode(id){
 if(!nodes.has(id))nodes.set(id,{id,value:['invMinSub','invSubUp'].includes(id)?(id==='invMinSub'?'1':'0'):id==='invSort'?'new':'all',checked:false,hidden:false,innerHTML:'',textContent:'',events:{},add(){},setAttribute(){},querySelectorAll(){return [];},querySelector(){return null;},addEventListener(type,fn){this.events[type]=fn;}});
 return nodes.get(id);
}
Object.assign(ctx,{state:uiState,dungeon:null,studioMode:false,$:uiNode,Option:function(){},setText:(n,t)=>n.textContent=t,save:()=>{},updateResources:()=>{},toast:()=>{},fighters:[],renderPanels:()=>{},openManagement:()=>{}});
ctx.window.confirm=()=>true;
vm.runInContext(source.slice(source.indexOf('const INV_PAGE='),source.indexOf('function enterRaid('))+'\ninitInventoryUI();renderInventory();',ctx);
const fire=(id,event='click')=>uiNode(id).events[event]();
assert.equal((uiNode('invGrid').innerHTML.match(/data-inv-inspect=/g)||[]).length,40);assert.ok(uiNode('invInspector').innerHTML.includes("ออฟรอง"));assert.ok(html.includes('id="inventoryShortcut"'));
const inspectedId=uiState.equipment.items.at(-2).id;uiNode('invGrid').events.click({target:{closest:()=>({dataset:{invInspect:inspectedId}})}});assert.ok(uiNode('invGrid').innerHTML.includes('data-inv-inspect="'+inspectedId+'" aria-pressed="true"'));assert.ok(uiNode('invInspector').innerHTML.includes('data-id="'+inspectedId+'"'));uiNode('invInspector').events.click({target:{closest:()=>({dataset:{id:inspectedId,invAct:'lock'}})}});assert.ok(E.item(uiState.equipment,inspectedId).locked);uiNode('invInspector').events.click({target:{closest:()=>({dataset:{id:inspectedId,invAct:'lock'}})}});assert.ok(!E.item(uiState.equipment,inspectedId).locked);
fire('invWeaponsTab');assert.equal(uiNode('invSlot').value,'weapon');
uiNode('invAll').checked=true;fire('invAll','change');assert.ok(uiNode('invSelected').textContent.includes('60 / 60'));
fire('invNext');assert.equal((uiNode('invGrid').innerHTML.match(/is-selected/g)||[]).length,20);
fire('invStar');assert.equal(uiState.equipment.items.filter(x=>x.favorite).length,60);assert.ok(uiNode('invSell').disabled);
fire('invUnstar');assert.ok(!uiNode('invSell').disabled);
uiNode('invSet').value='imu';fire('invSet','change');assert.ok(uiNode('invSelected').textContent.includes('0 / 0'));assert.ok(uiNode('invSell').disabled);
fire('invReset');uiNode('invSlot').value='armor';fire('invSlot','change');uiNode('invAll').checked=true;fire('invAll','change');fire('invSell');
assert.equal(uiState.equipment.items.length,60);
fire('invPresetsTab');uiNode('invPresetName').value='Raid';fire('invSavePreset');assert.equal(uiState.equipment.presets.length,1);assert.ok(uiNode('invPresetList').innerHTML.includes('Raid'));
console.log('PASS inventory UI handlers: filtering, select-all across pages, star/unstar, protected sale, filtered sale, preset tab and save');
