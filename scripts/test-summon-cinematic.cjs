const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const film=require('../src/summon-cinematic.js'),root=path.resolve(__dirname,'..');
const data=vm.createContext({window:{},Date,Math,console});
for(const f of ['src/characters.js',...fs.readdirSync(path.join(root,'src/characters/heroes')).filter(f=>f.endsWith('.js')).map(f=>'src/characters/heroes/'+f)])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),data);
const heroes=data.window.AUTOCHEST_CHARACTERS.HEROES;
const tiers=['R','SR','SSR','UR','LR'];
const samples=tiers.map(t=>Object.values(heroes).find(h=>h.rarity===t));
assert(samples.every(Boolean));
const make=(h,isNew=false)=>({id:h.id,isNew,shards:isNew?0:1,universal:0});
for(let rank=1;rank<=tiers.length;rank++){
 const picks=samples.slice(0,rank).map(h=>make(h)).reverse();
 const result=film.spotlight(picks,heroes);
 assert.equal(result.tier,tiers[rank-1]);
 assert.equal(result.hero.id,samples[rank-1].id);
 assert.equal(result.scene.rank,rank);
 assert(result.scene.duration>result.scene.cue+650);
}
const high=samples[4],low=samples[0],same=Object.values(heroes).filter(h=>h.rarity==='SR');
assert.equal(film.spotlight([make(high),make(low,true)],heroes).hero.id,high.id,'New low-tier must not replace higher rarity');
assert.equal(film.spotlight([make(same[0]),make(same[1],true)],heroes).hero.id,same[1].id,'New hero priority for equal tier');
assert.equal(film.spotlight([make(same[0]),make(same[1])],heroes).hero.id,same[0].id,'Original order resolves ties');
assert.equal(film.spotlight([],heroes),null);
assert.equal(film.spotlight([{id:'unknown'}],heroes),null);
class Node{
 constructor(){this.nodes=new Map();this.style={values:{},setProperty:(key,val)=>this.style.values[key]=val};this.attrs={};this.classes=new Set();this.classList={add:x=>this.classes.add(x)};this.events={};}
 querySelector(q){if(!this.nodes.has(q))this.nodes.set(q,new Node());return this.nodes.get(q);}
 addEventListener(n,fn){this.events[n]=fn;}
 getAttribute(n){return this[n];}
 replaceChildren(...children){this.firstChild=children[0];}
}
const host=new Node();host.ownerDocument={createElement:()=>new Node()};
let previous;
for(const sample of samples){
 const selected=film.spotlight([make(sample,true)],heroes);
 const duration=film.play(host,selected,100);
 assert.equal(duration,selected.scene.duration);
 assert.notEqual(host.firstChild,previous,'Fresh animation DOM each roll');
 previous=host.firstChild;
 assert(previous.className.includes(sample.rarity.toLowerCase()));
 assert.equal(previous.querySelector('.nexus-film-info h3').textContent,sample.name);
 assert.equal(previous.querySelector('.nexus-film-portrait img').src,sample.images.art);
 assert.equal(previous.querySelector('.nexus-film-tier').textContent,sample.rarity);
 const img=previous.querySelector('.nexus-film-portrait img');
 img.events.error();assert.equal(img.src,sample.images.idle);
 img.events.error();assert.equal(img.hidden,true);
}
assert.equal(film.play(host,film.spotlight([make(high)],heroes),1,{reducedMotion:true}),0);
assert(host.firstChild.classes.has('nexus-film-static'));
film.clear(host);assert.equal(host.firstChild,undefined);
const css=fs.readFileSync(path.join(root,'src/summon-cinematic.css'),'utf8');
for(const tier of tiers)assert(css.includes('.nexus-film--'+tier.toLowerCase()));
assert(css.includes('prefers-reduced-motion:reduce'));
assert(!/animation:[^;{}]*\binfinite\b/.test(css));
console.log('Five tier scenarios, actual roster spotlight, new-hero priority, image fallback, replay DOM, reduced motion and cleanup passed.');
