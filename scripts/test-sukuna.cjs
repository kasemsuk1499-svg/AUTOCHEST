const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({window:{},Date,Math,URLSearchParams});
const run=f=>vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
run('src/characters.js');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const m of html.matchAll(/src="\.\/(src\/characters\/heroes\/[^?"]+)\?/g))run(m[1]);
run('src/idle-core.js');run('src/idle-tft-combat.js');run('src/idle-vfx.js');
const H=ctx.window.AUTOCHEST_CHARACTERS.HEROES,C=ctx.window.AUTOCHEST_IDLE_CORE,T=ctx.window.AUTOCHEST_TFT_COMBAT,V=ctx.window.AUTOCHEST_VFX,h=H.sukuna;
assert.equal(h.rarity,'LR');assert.equal(C.floorBossId(111,H),'sukuna');assert.equal(C.maxStage(H),115);
assert(C.summonOdds(H).some(x=>x.id==='sukuna'&&x.rate>0));
const state=C.initial();state.owned.sukuna={level:1,stars:1};state.owned.artoria={level:1,stars:1};state.squad=['sukuna','asuna','kirito','artoria'];
const tags=C.teamSynergies(state,H);assert.equal(tags.find(x=>x.id==='curse_king').active.crit,.2);
for(const id of state.squad)assert(Math.abs(C.synergyBonus(id,tags).crit-.2)<1e-9);
assert.equal(C.teamSynergies(state,H,'enemy').length,0);
state.squad=['asuna','artoria'];assert.equal(C.teamSynergies(state,H).find(x=>x.id==='curse_king').active,null);
for(const n of [1,2,3,4,5]){
 const hero=C.heroAtStars(h,n),a={attacks:999};
 const steps=[0,0,1,1,2,3],need=steps.length;
 assert.equal(C.skillAttackCount(hero),6);
 for(let i=0;i<need;i++){
  const action=T.sukunaAction(a,hero);
  assert.equal(action.step,steps[i]);assert.equal(action.hits,[1,2,1,n>=4?8:5][steps[i]]);assert.equal(action.area,steps[i]===3);
  assert.equal(action.power,[1,.75,1.8,.6][steps[i]]);assert.equal(action.penetration,steps[i]===2?(n>=5?1:n>=3?.6:.3):0);
  assert.equal(!!action.ready,i===need-1);assert.equal(T.sukunaGauge(a,hero).count,i+1);
 }
 assert.equal(T.sukunaAction(a,hero,false).fuga,undefined);
 assert.equal(T.sukunaGauge(a,hero).count,need);
 const f=T.sukunaAction(a,hero);
 assert.equal(f.fuga,true);assert.equal(f.power,n>=5?18:12);assert.equal(T.sukunaGauge(a,hero).count,0);assert.equal(T.sukunaAction(a,hero).step,0);
}
// Slaughter uses the active VFX scale, orientation and offset, independent of viewport.
const spec=V.getSpec(h,'sukunaSlaughter'),from={x:50,y:70},to={x:50,y:40};
const center={x:50,y:40,hp:100},left={x:24,y:37,hp:100},right={x:76,y:43,hp:100},outside={x:50,y:65,hp:100},dead={x:50,y:40,hp:0};
const area=T.sukunaSlaughterRegion(from,to,spec);
assert.deepEqual(Array.from(T.sukunaSlaughterTargets([center,left,right,outside,dead],area)),[center,left,right]);
const rotated=T.sukunaSlaughterRegion({x:20,y:40},to,spec);
assert.deepEqual(Array.from(T.sukunaSlaughterTargets([center,left,right,outside,dead],rotated)),[center,outside]);
const narrow=T.sukunaSlaughterRegion(from,to,{...spec,scaleX:1});
assert.deepEqual(Array.from(T.sukunaSlaughterTargets([center,left,right],narrow)),[center]);
assert.equal(T.incomingDamage(100,{physicalDefense:100},'physical'),50);
assert.equal(T.incomingDamage(100,{physicalDefense:100},'physical',1),100);
assert.equal(T.incomingDamage(100,{},'physical'),100);
assert.equal(T.incomingDamage(100,{magicDefense:100},'magic'),50);
for(const k of Object.keys(h.visual.fxLabels)){
 const spec=V.getSpec(h,k),p=path.resolve(root,spec.src),b=fs.readFileSync(p);
 assert(b.length<1.5*1024*1024);assert.equal(b.readUInt32BE(16)%spec.cols,0);assert.equal(b.readUInt32BE(20)%spec.rows,0);assert(spec.frames<=spec.cols*spec.rows);
}
for(const n of ['floor-23','nightmare-floor-23']){const b=fs.readFileSync(path.join(root,'assets/backgrounds',n+'.png'));assert.equal(b.readUInt32BE(16),1520);assert.equal(b.readUInt32BE(20),1550)}
console.log('Sukuna: roster, floor, player-only tag, wildcard exclusion, combo gates, star bonuses, typed defense, and VFX grids passed.');

const odds=C.summonOdds(H);
assert(Math.abs(odds.reduce((a,b)=>a+b.rate,0)-1)<1e-10);
assert(Math.abs(odds.find(x=>x.id==='sukuna').rate-.002)<1e-10);
assert(Math.abs(odds.filter(x=>H[x.id].rarity==='UR').reduce((a,b)=>a+b.rate,0)-.008)<1e-10);
assert.equal(C.shardExchangeRate(h),100);assert.equal(C.universalShardYield(h),50);
const saved=C.normalized(JSON.parse(JSON.stringify(state)),H);assert.equal(saved.owned.sukuna.stars,1);
for(const stars of [1,2,3,4,5]){
 const hero=C.heroAtStars(h,stars),actor={hp:100,alive:true,sukunaCombo:6};
 assert.equal(T.sukunaRegisterFuga(actor,hero,1),stars===5);
 assert.equal(T.sukunaRegisterFuga(actor,hero,2),false);
 assert.equal(T.sukunaRegisterFuga(actor,hero,3),false);
 const end=stars===5?16:18;
 assert.equal(T.sukunaDomainActive(actor,end-.001),stars===5);
 assert.equal(T.sukunaDomainActive(actor,end),false);
 // All four moves retain their normal hit count and penetration while becoming full-field.
 for(const [i,draw] of [.01,.26,.51,.76].entries()){
  const r=T.sukunaDomainAction(hero,()=>draw);
  assert.equal(r.step,i);assert.equal(r.area,true);assert.equal(r.domain,true);
  assert.equal(r.hits,[1,2,1,stars>=4?8:5][i]);
  assert.equal(r.power,[1,.75,1.8,.6][i]);
  assert.equal(r.penetration,i===2?(stars>=5?1:stars>=3?.6:.3):0);
  assert.equal(r.fuga,undefined);
 }
 if(stars===5)assert.equal(actor.sukunaCombo,0);
 actor.hp=0;assert.equal(T.sukunaTryRevive(actor,hero,20),stars>=3);
 if(stars>=3){assert.equal(actor.hp,1);assert(T.isImmortal(actor,34.999));assert(T.sukunaDomainActive(actor,34.999));assert(!T.isImmortal(actor,35));actor.hp=0;assert(!T.sukunaTryRevive(actor,hero,35));}
}
const target={x:90,y:50,hp:100},shot={x:10,y:50,target,destination:{x:90,y:50},speed:1050,life:3};
assert.equal(T.advanceFugaShot(shot,.01).hit,false);assert(shot.x>10&&shot.x<90);
target.x=80;assert.equal(T.advanceFugaShot(shot,1).hit,true);assert.equal(shot.x,80);
console.log('LR odds, exchange, save, 3/5-star domain, revival and homing projectile passed.');

const rngCounts=[0,0,0,0];for(let i=0;i<4000;i++)rngCounts[T.sukunaDomainAction(C.heroAtStars(h,5),()=>i/4000).step]++;assert.deepEqual(rngCounts,[1000,1000,1000,1000]);
console.log('Domain four-way RNG, 5-star-only Fuga gate, preserved hit counts and penetration passed.');

const healHero=C.heroAtStars(h,3),wounded={hp:100,maxHp:1000,alive:true,sukunaDomainUntil:15};
assert.equal(T.sukunaDomainHeal(wounded,healHero,6,1)[0].healed,30);assert.equal(wounded.hp,130);
assert.equal(T.sukunaDomainHeal(wounded,healHero,0,1).length,0);assert.equal(T.sukunaDomainHeal(wounded,healHero,6,15).length,0);
wounded.healDown={amount:.5,until:10};assert.equal(T.sukunaDomainHeal(wounded,healHero,6,1)[0].healed,15);
wounded.hp=999;assert.equal(T.sukunaDomainHeal(wounded,healHero,100,1)[0].healed,1);
console.log('Domain healing: 0.5% max HP per landed hit; no heal outside domain or on misses; anti-heal and max HP respected.');
