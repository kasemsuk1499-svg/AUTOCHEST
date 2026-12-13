/* Artoria player buff and legacy PvE encounter regression. */
const assert=require('node:assert/strict');
global.window=global;
require('../src/characters.js');
require('../src/characters/heroes/artoria.js');
require('../src/idle-core.js');
require('../src/idle-tft-combat.js');
const C=AUTOCHEST_IDLE_CORE,T=AUTOCHEST_TFT_COMBAT,H=AUTOCHEST_CHARACTERS.HEROES.artoria;
const old={...H,...H.enemyBalance};delete old.enemyBalance;
assert.equal(H.rarity,'SSR');
for(let s=1;s<=5;s++){
 const h=C.heroAtStars(H,s),enemy=C.enemyHero(H,s,true),legacy=C.heroAtStars(old,s);
 assert.equal(T.bossDamageMultiplier(h,{boss:true}),[3,3,4,4,5][s-1]);
 assert.equal(T.bossDamageMultiplier(h,{boss:false}),1);
 assert.equal(h.skillPower,[6,7.5,7.5,7.5,10][s-1]);
 assert.equal(C.skillAttackCount(h),s>=4?6:8);
 assert.equal(h.pierceShield,false);
 const actor={attacks:0};
 for(let i=1;i<=16;i++)assert.equal(C.consumeSkillAttack(actor,h,i),i%C.skillAttackCount(h)===0);
 for(const k of ['hp','dmg','cool','critChance','critDamage','skillPower','triggerEvery','cleave','passive'])assert.deepEqual(enemy[k],legacy[k]);
 for(const stage of [1,45,50,100,110])for(const mode of ['normal','nightmare'])for(const boss of [true,false])assert.deepEqual(C.enemyStats(H,stage,boss,mode,s),C.enemyStats(old,stage,boss,mode,s));
}
console.log('Artoria: boss specialization, charge cadence and original PvE encounters passed');
