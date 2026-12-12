/* Regression: Uchiha synergy is clan-only, unique and PvE player-only. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const [,file] of html.matchAll(/src="\.\/(src\/characters[\w/.-]*\.js)\?/g))require(path.join(root,file));
require('../src/idle-core.js');
const C=AUTOCHEST_IDLE_CORE,H=AUTOCHEST_CHARACTERS.HEROES;
const state={owned:Object.fromEntries(['itachi','madara','minato'].map(id=>[id,{level:1,stars:1}])),squad:['itachi','minato']};
const tag=()=>C.teamSynergies(state,H).find(t=>t.id==='uchiha');
assert.deepEqual(tag().available.sort(),['itachi','madara']);
assert.equal(tag().active,null);
state.squad=['itachi','itachi','minato'];
assert.equal(tag().active,null);
state.squad=['itachi','madara','minato'];
const tags=C.teamSynergies(state,H),t=tag(),without=tags.filter(t=>t.id!=='uchiha');
assert.equal(t.active.count,2);
assert.deepEqual(t.recipients.sort(),['itachi','madara']);
for(const id of ['itachi','madara']){
 const base=C.stats(H[id],state.owned[id]),before=C.teamHeroStats(state,H,id,state.owned[id],without),after=C.teamHeroStats(state,H,id,state.owned[id],tags);
 assert.equal(C.synergyBonus(id,tags).atk-C.synergyBonus(id,without).atk,.20);
 assert(Math.abs(after.crit-before.crit-.15)<1e-9);
 assert(Math.abs(after.atk-before.atk-base.atk*.20)<=1);
}
assert.deepEqual(C.teamHeroStats(state,H,'minato',state.owned.minato,tags),C.teamHeroStats(state,H,'minato',state.owned.minato,without));
assert.deepEqual(C.teamSynergies(state,H,'enemy','pve'),[]);
state.squad=['madara','minato'];
assert.equal(tag().active,null);
console.log('Uchiha: clan members, unique threshold, PATK/MATK, crit, outsider isolation and PvE enemy exclusion passed');
