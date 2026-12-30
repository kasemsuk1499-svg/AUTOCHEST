const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;
require('../src/characters.js');
for(const m of fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').matchAll(/src="\.\/(src\/characters\/heroes\/[^?"]+)\?/g))require('../'+m[1]);
require('../src/idle-core.js');require('../src/idle-tft-combat.js');
const H=AUTOCHEST_CHARACTERS.HEROES,C=AUTOCHEST_IDLE_CORE,T=AUTOCHEST_TFT_COMBAT,h=H.subaru;
assert.equal(h.rarity,'R');assert.equal(h.damageType,'physical');assert.equal(h.effect,'passive');assert.deepEqual(h.starUpgrades.map(s=>s.star),[2,3,4,5]);
assert.equal(C.maxStage(H),120);assert.equal(C.floorBossId(116,H),'subaru');assert.equal(C.summonOdds(H).find(x=>x.id==='subaru').rate,.55/Object.values(H).filter(u=>u.cost===1).length);
const actor=(id,side='ally',hp=100)=>({id,side,hp,maxHp:100,alive:hp>0});
const kill=u=>{u.hp=0;u.alive=false;};
for(let stars=1;stars<=5;stars++){
 const hero=C.heroAtStars(h,stars),s=actor('subaru'),a=actor('a'),b=actor('b'),c=actor('c'),w=actor('w','ally',42),enemy=actor('enemy','enemy',0);
 const team=[s,a,b,c,w,enemy];
 const stats=C.stats(h,{level:1,stars});
 assert.equal(stats.crit,stars>=2?.18:.08);
 assert.equal(stats.cool,stars>=3?1.25/1.10:1.25);
 assert.equal(hero.passive.damageReduction||0,stars>=4?.15:0);
 for(const type of ['physical','magic']){
  const baseline=T.incomingDamage(100,{...hero,passive:{}},type);
  assert(Math.abs(T.incomingDamage(100,hero,type)-baseline*(stars>=4?.85:1))<1e-9);
 }
 assert.equal(hero.passive.returnByDeath,true);
 assert.equal(C.skillAttackCount(hero),0);assert.equal(C.consumeSkillAttack(s,hero,1,true),false);
 assert.equal(T.subaruStart(s,hero,team),stars===5);
 assert.equal(T.isImmortal(s,1),stars===5);
 kill(a);kill(b);T.subaruRelease(team);assert.equal(T.isImmortal(s,1),stars===5);
 kill(c);T.subaruRelease(team);assert.equal(T.isImmortal(s,1),false);
 a.hp=100;a.alive=true;T.subaruRelease(team);assert.equal(T.subaruStart(s,hero,team),false);assert(!T.isImmortal(s,1));kill(a);
 b.revivedByAlly=true;kill(s);assert.deepEqual(T.subaruReturn(s,hero,team),[a,b,c]);assert.equal(s.hp,0);assert.equal(enemy.hp,0);assert.equal(w.hp,42);
 for(const u of [a,b,c]){assert.equal(u.hp,100);assert.equal(u.alive,true);}
 s.hp=100;s.alive=true;kill(a);kill(s);assert.equal(T.subaruReturn(s,hero,team),null);assert.equal(a.hp,0);
}
const hero=C.heroAtStars(h,5),solo=actor('subaru','enemy');assert(!T.subaruStart(solo,hero,[solo]));
const s=actor('subaru'),sealed=actor('sealed','ally',0);sealed.sealed=true;kill(s);assert.deepEqual(T.subaruReturn(s,hero,[s,sealed]),[]);
const helpers=Array.from({length:3},(_,i)=>actor('ally'+i,'enemy'));const boss=actor('subaru','enemy');assert(T.subaruStart(boss,hero,[boss,...helpers]));helpers.forEach(kill);T.subaruRelease([boss,...helpers]);kill(boss);assert.deepEqual(T.subaruReturn(boss,hero,[boss,...helpers]),helpers);
for(const n of ['floor-24','nightmare-floor-24']){const b=fs.readFileSync(path.join(__dirname,'../assets/backgrounds',n+'.png'));assert.equal(b.readUInt32BE(16),1520);assert.equal(b.readUInt32BE(20),1550);}
for(const fx of Object.values(h.visual.fx)){const b=fs.readFileSync(path.join(__dirname,'..',fx.src));assert.equal(b.readUInt32BE(16)%fx.cols,0);assert.equal(b.readUInt32BE(20)%fx.rows,0);assert.equal(fx.frames,fx.cols*fx.rows);assert(b.length<1500000);}
for(const p of Object.values(h.images)){const b=fs.readFileSync(path.join(__dirname,'..',p));assert.equal(b.toString('ascii',8,12),'WEBP');}
console.log('Subaru: rarity, 1–5★, no active skill, 3 simultaneous deaths, once per encounter, 100% revive, side/lock/solo rules, field and sprites pass');
