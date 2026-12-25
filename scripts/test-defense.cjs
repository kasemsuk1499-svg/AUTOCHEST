/* Full roster armor contract and deterministic damage/encounter checks. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;
require('../src/characters.js');
const H=AUTOCHEST_CHARACTERS.HEROES;
for(const f of fs.readdirSync(path.join(__dirname,'../src/characters/heroes')).filter(f=>f.endsWith('.js')))require('../src/characters/heroes/'+f);
require('../src/idle-core.js');require('../src/idle-tft-combat.js');
const C=AUTOCHEST_IDLE_CORE,T=AUTOCHEST_TFT_COMBAT;
assert.equal(Object.keys(H).length,23);
const profiles=new Set();
for(const h of Object.values(H)){
 const low=C.stats(h,{level:1,stars:1});
 const mid=C.stats(h,{level:60,stars:3});
 const high=C.stats(h,{level:200,stars:5,limitStars:5});
 assert(low.physicalDefense>0&&low.magicDefense>0,h.id);
 assert(high.physicalDefense>=mid.physicalDefense&&mid.physicalDefense>=low.physicalDefense,h.id);
 assert(high.magicDefense>=mid.magicDefense&&mid.magicDefense>=low.magicDefense,h.id);
 assert(high.physicalDefense<=60&&high.magicDefense<=60);
 profiles.add(low.physicalDefense+':'+low.magicDefense);
 for(const type of ['physical','magic']){
  const damage=T.incomingDamage(100,h,type);
  assert(damage>=0&&damage<=100);
  assert(T.incomingDamage(100,high,type)<=100);
  assert(T.incomingDamage(100,high,type,1)===100);
 }
 // Hero-specific PvE armor follows level, star and boss type; nightmares retain original HP/ATK multipliers.
 for(const stage of [1,20,60,100,115]){
  const mob=C.enemyStats(h,stage,false),boss=C.enemyStats(h,stage,true),night=C.enemyStats(h,stage,true,'nightmare');
  assert(mob.physicalDefense>0&&mob.magicDefense>0);
  assert(boss.physicalDefense>=mob.physicalDefense&&boss.magicDefense>=mob.magicDefense);
  assert(boss.physicalDefense<=55&&boss.magicDefense<=55);
  assert(night.hp>boss.hp&&night.atk>boss.atk);
  assert.equal(boss.physicalDefense,night.physicalDefense);
 }
}
assert.equal(profiles.size,23);
assert(H.sarah.physicalDefense>H.sarah.magicDefense);
assert(H.aqua.magicDefense>H.aqua.physicalDefense);
assert(H.megumin.physicalDefense<H.heathcliff.physicalDefense);
const human=C.defenseStats(H.mei,{level:80,stars:5}),tiger=C.defenseStats(H.mei,{level:80,stars:5},{tiger:true});
assert(tiger.physicalDefense>human.physicalDefense&&tiger.magicDefense<human.magicDefense);
const solar=C.defenseStats(H.rin,{level:50,stars:3},{form:'Solar'}),lunar=C.defenseStats(H.rin,{level:50,stars:3},{form:'Lunar'});
assert(solar.physicalDefense>lunar.physicalDefense&&lunar.magicDefense>solar.magicDefense);
const armor={physicalDefense:50,magicDefense:100,passive:{damageReduction:.2,magicResistance:.5}};
assert(Math.abs(T.incomingDamage(1000,armor,'physical')-1000*100/150*.8)<1e-8);
assert.equal(T.incomingDamage(1000,armor,'magic'),200);
assert.equal(T.incomingDamage(1000,armor,'magic',1),400);
const pen=T.armorPenetration({physicalPenetration:.2,magicPenetration:.1},'physical',.5);
assert(Math.abs(pen-.6)<1e-9);
assert.equal(T.armorPenetration(H.sukuna,'physical',1),1);
assert(Math.abs(T.armorPenetration(H.sukuna,'physical',.3)-.3)<1e-9);
assert(T.incomingDamage(1000,armor,'physical',pen)>T.incomingDamage(1000,armor,'physical',0));
assert(T.incomingDamage(1000,armor,'magic',.5)>T.incomingDamage(1000,armor,'magic',0));
const victim={hp:1000,maxHp:1000,shield:100};
const mitigated=T.incomingDamage(300,armor,'physical',1);
const hit=T.resolveDamage(victim,mitigated,false);
assert.equal(hit.absorbed,100);assert.equal(victim.hp,860);
// Existing 90% human guard and 50% magic resistance are still applied separately.
assert.equal(T.meiPhysicalMultiplier({meiGuardUntil:5},H.mei,'physical',1),.09999999999999998);
const sarah=C.heroAtStars(H.sarah,5),sr=C.defenseStats(sarah,{level:200,stars:5,limitStars:5});
assert(T.incomingDamage(100,{...sarah,...sr},'magic')>=40);
const ratios=[];
for(const h of Object.values(H))for(const level of [1,60,140]){
 for(const boss of [false,true]){
  const d=C.defenseStats(h,{level,stars:boss?5:1},{side:'enemy',boss});
  const pace=C.defenseEncounterScale(level,boss);
  const eff=pace.hp*(1+(d.physicalDefense+d.magicDefense)/200);
  ratios.push(eff);assert(eff>=.90&&eff<=1.25,'EHP '+h.id+' '+eff);
 }
}
// Armor does not alter underlying skill cadence, execution threshold or shield piercing.
assert.equal(H.daisy.passive.pierceImmortal,true);
assert.equal(H.sukuna.passive.cleavePenetration,.30);
assert.equal(C.heroAtStars(H.sukuna,5).passive.cleavePenetration,1);
assert.equal(C.heroAtStars(H.mei,5).passive.meiPermanentPhysicalReduction,.5);
console.log('23 unique defense profiles; growth, forms, typed mitigation, penetration, shields, passive pass; encounter mixed EHP ratio',Math.min(...ratios).toFixed(3),Math.max(...ratios).toFixed(3));
