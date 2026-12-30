const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'src/game-hud.css'),'utf8');
const js=fs.readFileSync(path.join(root,'src/game-hud.js'),'utf8');
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(new Set(ids).size,ids.length,'No duplicate IDs');
for(const [,name] of html.matchAll(/data-open-panel="([^"]+)"/g))assert(ids.includes('panel-'+name),'Missing panel '+name);
for(const id of ['stageViewport','boardGrid','heroLayer','monsterLayer','fxLayer','challengeBtn','autoQuickBtn','formationQuickBtn','teamSlots','heroList','collectionDisclosure','summonHundredBtn','farmMode','enterDungeonBtn','offlineBtn','resetAccountBtn'])assert(ids.includes(id),id);
assert.match(html,/class="game-nav hub-nav game-dock"/);
assert.match(html,/href="\.\/adventure\.html"/);
assert.match(html,/src\/game-hud\.js\?v=0\.20\.195/);
assert.match(css,/aspect-ratio:1520\/1550/);
assert.match(css,/#stageViewport:not\(\.formation-active\)/);
assert(!html.match(/id="formationQuickBtn"[^>]*hidden/));
assert.match(css,/#formationQuickBtn\{display:block\}/);
assert.match(css,/grid-template-areas:"arena mission" "arena party"/);
class Node {
 constructor(id){this.id=id;this.events={};this.attrs={};this.hidden=false;this.open=false;this.checked=false;this.textContent='';this.classes=new Set();this.classList={contains:x=>this.classes.has(x),toggle:(x,v)=>v?this.classes.add(x):this.classes.delete(x)};this.dataset={};}
 addEventListener(name,fn){this.events[name]=fn}
 fire(name){this.events[name]?.({target:this})}
 setAttribute(name,value){this.attrs[name]=value}
 removeAttribute(name){delete this.attrs[name]}
 closest(){return null}
 focus(){this.focused=true}
 appendChild(){}
 remove(){}
 click(){this.clicked=true}
}
const nodes=Object.fromEntries(ids.map(id=>[id,new Node(id)]));
const body=new Node('body');body.classes.add('world-nexus-hud');
const dock=new Node('dock'),sidebar=new Node('sidebar');
const panelButtons=['summon','inventory','activities','guide'].map(name=>{const n=new Node(name);n.dataset.openPanel=name;return n;});
dock.querySelectorAll=sel=>sel==='button'?[nodes.battleShortcut,nodes.collectionShortcut,...panelButtons]:panelButtons;
dock.querySelector=sel=>panelButtons.find(n=>sel.includes('"'+n.dataset.openPanel+'"'));
const panels=['farm','dungeon','raid','inventory','activities','guide','upgrade','summon','tutorial'].map(n=>nodes['panel-'+n]);
for(const panel of panels)panel.hidden=true;
const store=new Map([['AUTOCHEST_SAO_IDLE_V1','{"version":1,"gold":42}']]);
const document={body,activeElement:body,fullscreenEnabled:false,getElementById:id=>nodes[id],querySelector:s=>s==='.game-dock'?dock:sidebar,querySelectorAll:s=>s==='.management-modal'?panels:[],createElement:()=>new Node('download')};
let exported,scrolled=false;
const ctx={document,window:{scrollTo:()=>{scrolled=true},AUTOCHEST_IDLE_CORE:{KEY:'AUTOCHEST_SAO_IDLE_V1'}},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},MutationObserver:class{constructor(fn){this.fn=fn}observe(){}},URL:{createObjectURL:b=>{exported=b;return 'blob:test'},revokeObjectURL:()=>{}},Blob,Date,setTimeout:fn=>fn()};
vm.runInNewContext(js,ctx);
assert(body.classes.has('hud-grid-off'));
assert(!body.classes.has('hud-numbers-off'));
nodes.hudGridToggle.checked=true;nodes.hudGridToggle.fire('change');
assert(!body.classes.has('hud-grid-off'));
nodes.hudNumbersToggle.checked=false;nodes.hudNumbersToggle.fire('change');
assert(body.classes.has('hud-numbers-off'));
assert.equal(JSON.parse(store.get('AUTOCHEST_HUD_PREFS_V1')).numbers,false);
nodes.collectionDisclosure.open=true;nodes.collectionDisclosure.fire('toggle');
assert.equal(nodes.collectionShortcut.attrs['aria-current'],'page');
nodes.battleShortcut.fire('click');
assert(scrolled);assert.equal(nodes.collectionDisclosure.open,false);assert.equal(nodes.battleShortcut.attrs['aria-current'],'page');
nodes.hudBackupBtn.fire('click');
assert(exported);assert.equal(exported.type,'application/json');assert.equal(store.get('AUTOCHEST_SAO_IDLE_V1'),'{"version":1,"gold":42}');
exported.text().then(raw=>{assert.equal(raw,store.get('AUTOCHEST_SAO_IDLE_V1'));console.log('World Nexus HUD: panel targets, game bindings, default grid, saved UI prefs, dock navigation and read-only backup passed')});
