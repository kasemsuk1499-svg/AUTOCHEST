/* Run with node scripts/test-rin.cjs from any directory. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
global.window=global;
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const [,file] of html.matchAll(/src="\.\/(src\/characters[\w/.-]*\.js)\?/g))require(path.join(root,file));
require('../src/idle-core.js');
require('../src/idle-vfx.js');
const C=AUTOCHEST_IDLE_CORE,H=AUTOCHEST_CHARACTERS.HEROES,V=AUTOCHEST_VFX;
assert.equal(C.floorBossId(106,H),'rin');
assert.equal(C.floorBossId(110,H),'rin');
assert(C.summonOdds(H).some(x=>x.id==='rin'&&x.rate>0));
assert.equal(H.rin.rarity,'UR');
const state={owned:Object.fromEntries(Object.keys(H).map(id=>[id,{level:1,stars:5}]))};
for(const [form,...others] of [['Solar','asuna'],['Lunar','megumin'],['Harmony','asuna','megumin'],['Harmony']]){
 state.squad=['rin',...others];
 const tags=C.teamSynergies(state,H);
 assert.equal(C.rinForm(state,H),form);
 assert.equal(C.partyHero(state,H,'rin').damageType,form==='Solar'?'physical':'magic');
 for(const [id,active] of [['support',true],['physical',form!=='Lunar'],['mage',form!=='Solar']])
  assert.equal(tags.find(t=>t.id===id).members.includes('rin'),active);
 assert.equal(C.teamSynergies(state,H,'enemy').length,0);
 const base=C.stats(H.rin,state.owned.rin).atk;
 assert.equal(C.teamHeroStats(state,H,'rin').atk,Math.round(base*(others.length===0?1.4:form==='Harmony'?1.5:1.7)));
}
state.squad=['qingmei','maruko','valle','sarah','daisy','mei','rin'];
assert(C.teamSynergies(state,H).find(t=>t.id==='celestial_beast').active.phoenixRebirth);
for(const stars of [1,2,3,4,5]){
 const h=C.heroAtStars(H.rin,stars),a={attacks:0};
 for(let i=1;i<=12;i++)assert.equal(C.consumeSkillAttack(a,h,i*1.5),i%6===0);
 assert.equal(h.skillPower,stars>=2?8:5);
 assert.equal(h.passive.store,stars>=3?.55:.4);
 assert.equal(h.passive.balancedStore,stars>=3?.35:.25);
 assert.equal(h.passive.aura,stars>=4?.6:.4);
 assert.equal(h.passive.balancedAura,stars>=4?.4:.25);
 assert.equal(h.passive.echo,stars===5?.7:0);
}
function dimensions(src,w,h){
 const png=fs.readFileSync(path.join(root,src));
 assert.equal(png.readUInt32BE(16),w);assert.equal(png.readUInt32BE(20),h);
 return png.length;
}
for(const name of ['floor-22','nightmare-floor-22'])dimensions('assets/backgrounds/'+name+'.png',1520,1550);
for(const slot of ['idle','attack'])dimensions(H.rin.images[slot],1024,1024);
const slots=Object.keys(H.rin.visual.fxLabels);
assert.equal(slots.length,24);
for(const key of slots){
 const s=V.getSpec(H.rin,key);
 assert.deepEqual([s.cols,s.rows,s.frames],[5,2,10]);
 assert(dimensions(s.src,1280,512)<1.5*1024*1024);
}
console.log('Rin: floor, summon pool, forms, team stats, 7 beasts, upgrades, attack cycle and 24 sheets passed');
