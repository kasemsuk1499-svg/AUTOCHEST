/* Klein: rarity, exact charge cadence, finite directional collision, actual skill dispatch, assets and save compatibility. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
global.window=global;
require('../src/characters.js');
for(const m of fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/src="\.\/(src\/characters\/heroes\/[^?"]+)\?/g))require('../'+m[1]);
require('../src/idle-core.js');require('../src/idle-tft-combat.js');require('../src/idle-vfx.js');
const H=AUTOCHEST_CHARACTERS.HEROES,C=AUTOCHEST_IDLE_CORE,T=AUTOCHEST_TFT_COMBAT,V=AUTOCHEST_VFX,h=H.klein;
assert.equal(h.rarity,'R');assert.equal(h.damageType,'physical');assert.equal(h.faction,'sao');
assert.equal(h.effect,'forwardDash');assert.equal(h.passive?.lockTarget,undefined);assert.equal(h.passive?.approachDash,undefined);
assert.equal(C.maxStage(H),125);assert.equal(C.floorBossId(116,H),'subaru');assert.equal(C.floorBossId(121,H),'klein');
assert.equal(C.monster(125,true).level,160);assert.equal(C.stageName(121,H),'ลานดาบวายุสีชาด');
const odds=C.summonOdds(H),rates=odds.filter(o=>H[o.id].rarity==='R');
assert.equal(rates.length,4);assert.ok(Math.abs(rates.reduce((a,r)=>a+r.rate,0)-.55)<1e-9);
assert.ok(Math.abs(odds.find(o=>o.id==='klein').rate-.1375)<1e-9);
const state=C.initial();state.owned.subaru={level:10,stars:2,shards:3};state.stage=116;state.clearedStage=115;
const beforeKlein=odds.slice(0,odds.findIndex(o=>o.id==='klein')).reduce((a,r)=>a+r.rate,0)+.05;
const oldTickets=state.tickets;C.drawDetailed(state,H,2,()=>beforeKlein);
assert.equal(state.tickets,oldTickets-4);assert.equal(state.owned.klein.shards,1);
const roundTrip=C.normalized(JSON.parse(JSON.stringify(state)),H);
assert.equal(roundTrip.stage,116);assert.equal(roundTrip.owned.klein.shards,1);assert.deepEqual(roundTrip.owned.subaru.level,state.owned.subaru.level);
for(const [stars,charge,mul,crit] of [[1,3,1.7,.12],[2,3,2.1,.12],[3,3,2.1,.22],[4,2,2.1,.22],[5,2,2.8,.22]]){
 const unit=C.heroAtStars(h,stars),a={attacks:0};
 assert.equal(C.skillAttackCount(unit),charge);assert.equal(unit.skillPower,mul);assert.equal(unit.critChance,crit);
 for(let i=0;i<charge;i++)assert.equal(C.consumeSkillAttack(a,unit,i),false,'normal '+i+' at '+stars+'★');
 assert.equal(a.attacks,charge);assert.equal(C.consumeSkillAttack(a,unit,charge),true);assert.equal(a.attacks,0);
}
// Do not change prior dash and non-dash skill cadence.
assert.equal(C.skillAttackCount(H.minato),H.minato.triggerEvery+5);
const actor=(id,x,y,side='enemy',hp=100)=>({id,x,y,side,hp,maxHp:100,alive:hp>0,atk:100});
const a=actor('klein',30,50,'ally'),one=actor('one',39,50),two=actor('two',47,52),off=actor('off',45,57),rear=actor('rear',23,50),beyond=actor('beyond',61,50),friend=actor('friend',40,50,'ally'),dead=actor('dead',42,50,'enemy',0);
const p=T.forwardDashPath(a,one,h,[one,two,two,off,rear,beyond,friend,dead]);
assert.deepEqual(p.hits.map(x=>x.id),['one','two']);assert.ok(Math.abs(p.distance-1.75*T.SX)<1e-8);
assert.equal(a.x,30); // planning never mutates the actor
const flip=T.forwardDashPath(actor('klein',70,50,'ally'),actor('target',60,50),h,[actor('l',60,50),actor('r',80,50)]);
assert.deepEqual(flip.hits.map(x=>x.id),['l']);assert.ok(flip.end.x<70);
const edge=T.forwardDashPath(actor('klein',91,90,'ally'),actor('target',100,100),h,[]);
assert.ok(edge.end.x<=94.5+1e-8&&edge.end.y<=92+1e-8);
const clipped=T.forwardDashPath(a,one,h,[one,two],.45);
assert.ok(clipped.distance<p.distance);assert.equal(clipped.hits.length,1);
for(const name of ['idle-game.js','adventure-game.js']){
 const src=fs.readFileSync(path.join(root,'src',name),'utf8');
 const begin=src.indexOf('function performForwardDash('),end=src.indexOf('\nfunction tftSkill(',begin);
 assert(begin>=0&&end>begin);assert(src.includes("case 'forwardDash':return performForwardDash(attacker,target,hero,foes());"));
 const hits=[],adv=name.startsWith('adventure'),wall=adv?[{x:49,y:43,w:4,h:14}]:[];
 const ctx={TFT:T,backgroundSession:true,trialContext:true,combat:true,
   faceDirection:()=>{},position:()=>{},tftDamage:(...args)=>hits.push(args),
   advProps:()=>wall};
 if(adv){const i=src.indexOf('function advWallHit('),j=src.indexOf('\n function advFree(',i);assert(i>=0&&j>i);ctx.advWallHit=vm.runInNewContext('('+src.slice(i,j).trim()+')',ctx);}
 const perform=vm.runInNewContext('('+src.slice(begin,end).trim()+')',ctx);
 const aa=actor('klein',30,50,'ally'),u=actor('first',39,50),v=actor('second',50,50),out=actor('outside',48,60);
 assert.equal(perform(aa,u,C.heroAtStars(h,5),[u,v,out,u]),true);
 assert.ok(aa.x>30);assert.equal(hits.length,adv?1:2);
 if(adv)assert(aa.x<49-2.7);
 for(const hit of hits){assert.equal(hit[2],280);assert.equal(hit[5],false);assert.equal(hit[6],'skillHit');assert.equal(hit[8],true);}
}
for(const [event,fx] of Object.entries(h.visual.fx)){
 const spec=V.getSpec(h,event),file=path.join(root,fx.src),data=fs.readFileSync(file);
 assert.equal(fx.cols*fx.rows,fx.frames);assert.equal(fx.frames,8);assert.ok(data.length<1500000);
 assert.equal(data.readUInt32BE(16)%fx.cols,0);assert.equal(data.readUInt32BE(20)%fx.rows,0);
 assert.equal(spec.mode,event==='dash'?'beam':'point');
}
for(const f of Object.values(h.images)){const b=fs.readFileSync(path.join(root,f));assert.equal(b.toString('ascii',8,12),'WEBP');}
for(const f of ['floor-25','nightmare-floor-25']){const b=fs.readFileSync(path.join(root,'assets/backgrounds',f+'.png'));assert.equal(b.readUInt32BE(16),1520);assert.equal(b.readUInt32BE(20),1550);}
for(const f of ['index.html','adventure.html','studio.html'])assert(fs.readFileSync(path.join(root,f),'utf8').includes('./src/characters/heroes/klein.js'));
console.log('Klein: R 13.75%, 3/2 normal attacks before dash, skill damage, path hits, walls, assets, VFX, old save, level cap and load order pass.');

