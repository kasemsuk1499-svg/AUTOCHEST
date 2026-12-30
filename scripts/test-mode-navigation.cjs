const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html'),source=read('src/idle-game.js'),navSource=read('src/mode-navigation.js');
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
for(const m of html.matchAll(/data-open-panel="([^"]+)"/g))assert(ids.includes('panel-'+m[1]),m[1]);
const navHtml=html.slice(html.indexOf('class="mode-tiles"'),html.indexOf('</nav>',html.indexOf('class="mode-tiles"')));
assert.deepEqual([...navHtml.matchAll(/data-mode-tile="([^"]+)"/g)].map(m=>m[1]),['normal','nightmare','farm','raid','dungeon','adventure']);
const dockHtml=html.slice(html.indexOf('class="game-nav hub-nav game-dock"'),html.indexOf('</nav>',html.indexOf('class="game-nav hub-nav game-dock"')));
assert.equal([...dockHtml.matchAll(/<button\b/g)].length,6);
assert(html.includes('id="upgradeShortcutReady"'));assert(html.includes('id="dungeonStopBtn"'));assert(html.includes('id="farmLeaveActivity"'));
assert(html.includes('id="panel-tutorial"'));assert(html.includes('href="./adventure.html" data-exit-combat-page'));
const coreCtx=vm.createContext({window:{},Date,Math});
vm.runInContext(read('src/idle-core.js'),coreCtx);vm.runInContext(navSource,coreCtx);
const CORE=coreCtx.window.AUTOCHEST_IDLE_CORE,NAV=coreCtx.window.AUTOCHEST_NAV;
const fresh=CORE.initial();assert.equal(NAV.describe(fresh,null).active,'normal');
fresh.mode='nightmare';fresh.nightmare.stage=4;
assert.equal(NAV.describe(fresh,null,{nightmareUnlocked:true}).active,'nightmare');
fresh.farmMode='smart';
assert.equal(NAV.describe(fresh,null,{stage:3}).detail,'Nightmare · Smart Farm · ด่าน 3');
assert.equal(NAV.describe(fresh,{kind:'raid',tier:2},{bossName:'มิลิม'}).active,'raid');
assert.equal(NAV.describe(fresh,{kind:'exp',tier:3}).detail,'EXP · ระดับ 3');
assert.equal(NAV.describe(fresh,null,{formation:true}).status,'พักเพื่อจัดทัพ');
fresh.autoBattle=false;assert.equal(NAV.describe(fresh,null).status,'Auto หยุดอยู่');
assert(NAV.switchWarning({kind:'gold'}).includes('1,000'));assert.equal(NAV.switchWarning(null),'');
assert.equal(NAV.lessons.length,7);assert(NAV.lessons.every(l=>l.title&&l.tip&&l.lines.length>=2));
assert(NAV.lessons.some(l=>l.action==='farm'));assert(NAV.lessons.some(l=>l.action==='summon'));
const take=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert(a>=0&&b>a,start);return source.slice(a,b)};
let confirmations=0,allow=false,stopped=0,saves=0,spawns=[],renders=0;
const controls={raidTier:{value:'20'},raidBoss:{value:'milim'},dungeonType:{value:'gold'},dungeonTier:{value:'5'}};
const state=CORE.initial();state.stage=6;state.clearedStage=5;state.rubies=3000;state.equipment={};
const ctx=vm.createContext({state,NAV,studioMode:false,dungeon:null,HEROES:{},waveCount:0,formationMode:false,
 CORE:{...CORE,canEnterDungeon:(s,kind,stage)=>s.rubies>=1000&&stage===5,dungeonTiers:()=>[{stage:5,tier:1}]},
 EQ:{canEnter:()=>true,start:()=>{}},RAID:{milim:{available:true}},managementPanel:{id:'panel-dungeon'},
 $:id=>controls[id],window:{confirm:()=>{confirmations++;return allow}},
 farming:()=>CORE.farming(state),finishDungeon:()=>{stopped++;ctx.dungeon=null},syncFarmRecords:()=>{},beginTravel:()=>{},renderPanels:()=>renders++,save:()=>saves++,toast:()=>{},
 spawnRaidBoss:()=>spawns.push('raid'),spawnDungeonBoss:()=>{state.rubies-=1000;spawns.push('dungeon')},closeManagement:()=>{}});
vm.runInContext(take('function leaveCurrentActivity()','$(\'normalModeBtn\').addEventListener')+take('function enterRaid()','function spawnRaidBoss()')+take('function enterDungeon()','function spawnDungeonBoss()'),ctx);
state.farmMode='manual';state.farmStages.normal=4;
assert.equal(ctx.switchMode('normal',true),true);assert.equal(state.farmMode,'push');assert.equal(state.farmStages.normal,4);
ctx.dungeon={kind:'gold'};assert.equal(ctx.switchMode('nightmare',true),false);assert.equal(state.mode,'normal');assert.equal(stopped,0);
ctx.enterRaid();assert.equal(stopped,0);assert.equal(state.rubies,3000);assert.equal(spawns.length,0);
allow=true;ctx.enterRaid();assert.equal(stopped,1);assert.equal(ctx.dungeon.kind,'raid');assert.deepEqual(spawns,['raid']);assert.equal(state.rubies,3000);
state.rubies=0;const beforeConfirm=confirmations;ctx.enterDungeon();assert.equal(ctx.dungeon.kind,'raid');assert.equal(confirmations,beforeConfirm);
state.rubies=2500;allow=false;ctx.enterDungeon();assert.equal(ctx.dungeon.kind,'raid');assert.equal(state.rubies,2500);
allow=true;ctx.enterDungeon();assert.equal(ctx.dungeon.kind,'gold');assert.equal(state.rubies,1500);assert.deepEqual(spawns,['raid','dungeon']);
assert.equal(ctx.switchMode('nightmare',true),true);assert.equal(state.mode,'nightmare');assert.equal(ctx.dungeon,null);
// Exercise real tutorial rendering and event handlers without game state, timers, or payment.
class Node{constructor(){this.events={};this.style={};this.attrs={};this.parentElement={setAttribute:(k,v)=>this.attrs[k]=v};}addEventListener(k,f){this.events[k]=f;}replaceChildren(...kids){this.kids=kids;}click(){this.events.click?.({preventDefault(){}});}}
const nodes=Object.fromEntries(ids.map(id=>[id,new Node()]));let closed=0,opened=[];
const lessonCtx=vm.createContext({NAV,$:id=>nodes[id],setText:(n,v)=>n.textContent=String(v),document:{createElement:()=>new Node(),querySelectorAll:()=>[]},
 openManagement:(p)=>opened.push(p),closeManagement:()=>closed++,leaveCurrentActivity:()=>true,renderFarmControls:()=>{}});
vm.runInContext('let tutorialStep=0;'+take('function renderTutorial()','const picker=')+';initNavigationUI();renderTutorial()',lessonCtx);
assert.equal(nodes.tutorialProgress.textContent,'1 / 7');assert(nodes.tutorialPrev.disabled);assert(nodes.tutorialLines.kids.length>1);
nodes.tutorialNext.click();assert.equal(nodes.tutorialProgress.textContent,'2 / 7');nodes.tutorialAction.click();assert.deepEqual(opened,['upgrade']);
nodes.tutorialPrev.click();assert.equal(nodes.tutorialProgress.textContent,'1 / 7');
for(let i=0;i<6;i++)nodes.tutorialNext.click();assert.equal(nodes.tutorialProgress.textContent,'7 / 7');assert(nodes.tutorialAction.hidden);
nodes.tutorialNext.click();assert.equal(closed,1);
assert(source.includes("else if(NAV&&!loaded&&!studioMode&&$('panel-tutorial'))"));
console.log('Mode navigation: all direct entrances, locked Nightmare, pause, safe cross-mode confirmation, rejected payments, saved farm stages, six dock slots and seven tutorial steps passed.');
