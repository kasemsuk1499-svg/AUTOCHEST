const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const film=require('../src/summon-cinematic.js'),root=path.resolve(__dirname,'..');
const data=vm.createContext({window:{},Date,Math,console});
for(const f of ['src/characters.js',...fs.readdirSync(path.join(root,'src/characters/heroes')).filter(f=>f.endsWith('.js')).map(f=>'src/characters/heroes/'+f)])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),data);
const heroes=data.window.AUTOCHEST_CHARACTERS.HEROES,tiers=['R','SR','SSR','UR','LR'];
const samples=tiers.map(t=>Object.values(heroes).find(h=>h.rarity===t));
const make=(h,isNew=false)=>({id:h.id,isNew,shards:isNew?0:1,universal:0});
const pick=tier=>film.spotlight([make(samples[tiers.indexOf(tier)])],heroes);
assert(samples.every(Boolean));for(const actor of film.cast)assert(heroes[actor]?.images?.idle);
const rand=(...vals)=>()=>vals.shift()??.99;
const possibilities={};
for(let rank=1;rank<=5;rank++){
 const tier=tiers[rank-1],p=film.spotlight(samples.slice(0,rank).map(h=>make(h)).reverse(),heroes);
 assert.equal(p.tier,tier);assert.equal(p.scene.rank,rank);
 const set=new Set();let cameos=0,checked=0;
 for(let i=0;i<100;i++)for(let j=0;j<100;j++)for(const third of [.1,.8]){
  const route=film.chooseOpening(p,rand(i/100,j/100,third));set.add(route.id);checked++;cameos+=Number(route.cameo);
  assert(route.minRank<=rank,'A guaranteed cue may not occur for lower actual rarity');
  assert(!route.fakeout||route.guest,'Fake-out is reserved for an actual special route');
 }
 assert.equal(cameos/checked,.35,'Neutral cameo must have identical independent frequency at every tier');
 assert(set.has('ritual'),'Every rarity may have a plain opening');
 possibilities[tier]=[...set];
}
assert(!possibilities.R.includes('seals')&&!possibilities.SR.includes('phoenix'));
assert(possibilities.SSR.includes('seals')&&!possibilities.SSR.includes('phoenix'));
assert(possibilities.UR.includes('phoenix')&&!possibilities.UR.includes('dragon'));
assert(possibilities.LR.includes('dragon'));
assert.equal(film.chooseOpening(pick('R'),rand(.1,.1,.9)).cameo,true);
assert.equal(film.chooseOpening(pick('LR'),rand(.99,.1,.9)).id,'ritual');
assert.equal(film.chooseOpening(pick('LR'),rand(.1,.8,.1)).fakeout,true);
class Node {
 constructor(){this.nodes=new Map();this.children=[];this.style={setProperty:()=>{}};this.classes=new Set();this.classList={add:x=>this.classes.add(x)};this.events={};}
 querySelector(q){if(!this.nodes.has(q))this.nodes.set(q,new Node());return this.nodes.get(q);}
 addEventListener(n,fn){this.events[n]=fn;}
 getAttribute(n){return this[n];}
 appendChild(child){this.children.push(child);}
 replaceChildren(...children){this.firstChild=children[0];}
}
const host=new Node();host.ownerDocument={createElement:()=>new Node()};
let previous;
for(const [tier,values,expectActors] of [
 ['R',[.1,.9,.9],['maruko']],
 ['R',[.1,.1,.9],['maruko','valle']],
 ['SSR',[.1,.9,.9],['maruko']],
 ['UR',[.1,.1,.9],['maruko','valle','qingmei']],
 ['LR',[.1,.9,.1],['maruko','rin']]
]){
 const p=pick(tier),duration=film.play(host,p,100,{heroes,rng:rand(...values)});
 assert(duration>0);assert.notEqual(host.firstChild,previous);previous=host.firstChild;
 const actors=previous.querySelector('.nexus-story-actors').children;
 assert.deepEqual(actors.map(a=>a.className.replace('nexus-story-actor actor-','')),expectActors);
 assert(!previous.innerHTML.includes(p.hero.name),'Do not show the pulled hero before result');
 for(let i=0;i<actors.length;i++)assert.equal(actors[i].querySelector('.actor-idle').src,heroes[expectActors[i]].images.idle);
}
const low=pick('R');
film.play(host,low,1,{heroes,opening:{...film.routes.dragon,cameo:false}});
assert(host.firstChild.className.includes('route-ritual'),'Unsafe test override falls back to ordinary scene');
const img=host.firstChild.querySelector('.nexus-story-actors').children[0].querySelector('.actor-idle');
img.events.error();assert.equal(img.src,heroes.maruko.images.art);img.events.error();assert.equal(img.hidden,true);
assert.equal(film.play(host,pick('LR'),1,{heroes,reducedMotion:true}),0);
film.clear(host);assert.equal(host.firstChild,undefined);
const css=fs.readFileSync(path.join(root,'src/summon-cinematic.css'),'utf8');
assert(css.includes('prefers-reduced-motion:reduce'));assert(!/animation:[^;{}]*\binfinite\b/.test(css));
console.log('PASS: 100,000 cosmetic RNG cases, equal cameo chance at all tiers, minimum rarity guarantees, fakeout, concealed high pulls, fixed cast, asset fallback, skip cleanup.');
console.log(possibilities);
