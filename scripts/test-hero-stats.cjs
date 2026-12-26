const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({window:{},Math,Date,console});
const load=f=>vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
load('src/idle-core.js');load('src/idle-tft-combat.js');load('src/characters.js');
for(const f of fs.readdirSync(path.join(root,'src/characters/heroes')).filter(f=>f.endsWith('.js')))load('src/characters/heroes/'+f);
load('src/hero-stats.js');
const {AUTOCHEST_IDLE_CORE:CORE,AUTOCHEST_TFT_COMBAT:TFT,AUTOCHEST_CHARACTERS:{HEROES},AUTOCHEST_HERO_STATS:sheet}=ctx.window;
const keys=['hp','atk','interval','crit','range','crit-damage','physical-defense','magic-defense','move','penetration'];
const asMap=rows=>Object.fromEntries(rows.map(r=>[r.id,r.value]));
let checked=0;
for(const id of Object.keys(HEROES)){
 const state=CORE.initial();
 for(let stars=1;stars<=5;stars++){
  for(const blessing of [null,'life','thunder','fatal','illusion','vampire']){
   const p={level:35,stars,shards:0,blessings:{slots:[blessing,null],active:0}};
   state.owned[id]=p;
   const h=CORE.blessedHero(CORE.partyHero(state,HEROES,id),p),stat=CORE.teamHeroStats(state,HEROES,id,p);
   const rows=sheet.rows(h,stat),v=asMap(rows);
   assert.equal(Array.from(rows,r=>r.id).join(','),keys.join(',') ,'identical universal stats: '+id);
   assert.equal(v.hp,stat.hp.toLocaleString('en-US'));assert.equal(v.atk,stat.atk.toLocaleString('en-US'));
   assert.equal(Number(v.interval.split(' ')[0]),Number(TFT.meiAttackBase({},h,stat.cool).toFixed(2)));
   assert.equal(parseFloat(v.crit),Number((stat.crit*100).toFixed(2)));
   assert.equal(parseFloat(v['crit-damage']),Number((stat.critDamage*100).toFixed(2)));
   assert(!rows.some(r=>/NaN|undefined|Infinity/.test(r.value)),id);
   assert.equal((sheet.render(rows).match(/data-hero-stat=/g)||[]).length,10);
   assert(!rows.some(r=>r.id.includes('dot')||r.id.includes('dodge')||r.id.includes('lifesteal')));
   checked++;
  }
 }
}
const mei=HEROES.mei,p={level:1,stars:1},stat=CORE.stats(mei,p);
assert(sheet.skillNotes(mei,{...stat,dotDamage:.35}).some(x=>x.includes('DOT')&&x.includes('35%')));
assert(sheet.skillNotes(mei,stat).some(x=>x.includes('พยัคฆ์')));
const a=CORE.blessedHero(HEROES.asuna,p);
assert.equal(sheet.skillNotes(a,CORE.stats(a,p)).length,0);
const enemy=asMap(sheet.rows(a,CORE.stats(a,p),{active:{maxHp:123456,atk:789,crit:.37,delay:1.23,critDamage:1.8},enemy:true}));
assert.equal(enemy.hp,'123,456');assert.equal(enemy.atk,'789');assert.equal(enemy.crit,'37%');assert.equal(enemy.interval,'1.23 วิ');assert.equal(enemy['crit-damage'],'180%');
console.log('Universal hero stats: '+checked+' roster/star/blessing combinations; same 10 keys, real stat values, conditional notes and enemy values passed.');
