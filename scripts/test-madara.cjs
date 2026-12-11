/* Regression: Madara's charge, star upgrades, cone and temporary shield. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({window:{},Math,Date});
for(const file of ['src/characters.js','src/characters/heroes/madara.js','src/characters/heroes/itachi.js','src/idle-core.js','src/idle-tft-combat.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
const {AUTOCHEST_CHARACTERS:{HEROES},AUTOCHEST_IDLE_CORE:C,AUTOCHEST_TFT_COMBAT:T}=ctx.window;
const h=HEROES.madara,star=C.heroAtStars(h,5),actor={attacks:0};
assert.equal(h.damageType,'magic');assert.equal(h.team,'ป้องกัน');assert.equal(C.skillAttackCount(h),5);
for(let i=0;i<5;i++)assert.equal(C.consumeSkillAttack(actor,h,i),false);
assert.equal(C.consumeSkillAttack(actor,h,5),true);assert.equal(actor.attacks,0);
assert.equal(C.skillAttackCount(star),4);assert.equal(star.skillPower,5.5);assert.equal(star.passive.warAtk,.05);assert.equal(star.passive.warShield,.3);assert.equal(star.passive.meteorPower,3.5);
assert.equal(C.skillAttackCount(HEROES.itachi),HEROES.itachi.triggerEvery+5);
assert.equal(C.skillAttackCount({...star,blessingCharge:2}),2);
const source={x:50,y:65},front={x:50,y:42,hp:100},side={x:54,y:42,hp:100},back={x:50,y:80,hp:100};
const hit=T.normalSpreadTargets(source,front,[front,side,back,front],h.normalSpread);
assert.equal(hit.length,2);assert(hit.includes(front)&&hit.includes(side)&&!hit.includes(back));
const shielded={hp:1000,shield:250,madaraShield:200};
T.resolveDamage(shielded,100);assert.equal(shielded.shield,150);assert.equal(shielded.madaraShield,100);
T.resolveDamage(shielded,300,true);assert.equal(shielded.hp,700);assert.equal(shielded.madaraShield,100);
for(const slot of ['idle','attack','art'])assert(fs.existsSync(path.join(root,h.images[slot])));
// Directional art uses screen-space heading, preserving Studio rotation and local offsets.
const vfxCtx=vm.createContext({window:{},URLSearchParams});
vm.runInContext(fs.readFileSync(path.join(root,'src/idle-vfx.js'),'utf8'),vfxCtx);
const V=vfxCtx.window.AUTOCHEST_VFX,area={width:540,height:1080},origin={x:50,y:50};
for(const rotation of [-90,-45]){
 const spec={mode:'point',size:105,scaleX:2,scaleY:2,rotation,offsetX:-35,offsetY:0};
 for(const [target,heading] of [[{x:50,y:40},0],[{x:60,y:50},90],[{x:50,y:60},180],[{x:40,y:50},-90],[{x:60,y:45},45]]){
  const region=V.aimedPointGeometry(spec,area,origin,target);
  assert(Math.abs(region.angle-(rotation+heading))<1e-8);
  assert(Math.abs(region.left-(target.x*5.4-35*Math.cos(heading*Math.PI/180)))<1e-8);
  assert(Math.abs(region.top-(target.y*10.8-35*Math.sin(heading*Math.PI/180)))<1e-8);
  assert.equal(region.width,210);assert.equal(region.height,210);
 }
 assert.deepEqual(V.aimedPointGeometry(spec,area,origin,origin),V.geometry(spec,area,origin,null));
}
console.log('Madara directional VFX geometry passed');
console.log('Madara regression: charge, stars, cone, temporary shield and PNG assets passed');