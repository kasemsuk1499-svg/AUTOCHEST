const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'src/adventure-game.js'),'utf8');
const ctx=vm.createContext({Math,Map,Set,console,window:{},TFT:{W:760,H:775}});
const code=source.slice(source.indexOf('const ADV_DIRS='),source.indexOf('function advRoom()'));
vm.runInContext(code+';globalThis.map=advMap;globalThis.ray=advRay;globalThis.advance=advAdvanceRay;globalThis.slide=advSlide;globalThis.route=advRoute;globalThis.blocked=advBlocked;globalThis.wallHit=advWallHit;globalThis.free=advFree;',ctx);
for(let i=0;i<500;i++){const rooms=ctx.map();assert.equal(rooms.size,10);assert.equal([...rooms.values()].filter(r=>r.type==='treasure').length,1);assert.equal([...rooms.values()].filter(r=>r.type==='boss').length,1);const seen=new Set(['0,0']),queue=['0,0'];while(queue.length){const k=queue.shift(),r=rooms.get(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(r.x+dx)+','+(r.y+dy);if(rooms.has(n)&&!seen.has(n)){seen.add(n);queue.push(n);}}}assert.equal(seen.size,rooms.size);}
ctx.fighters=[{x:50,y:50,alive:true,hp:100}];let shot={x:40,y:50,speed:760,life:2,adventureRay:ctx.ray({x:40,y:50},{x:50,y:50})};assert.equal(ctx.advance(shot,.1).hit,true);
ctx.fighters=[{x:50,y:65,alive:true,hp:100}];shot={x:40,y:50,speed:760,life:2,adventureRay:ctx.ray({x:40,y:50},{x:50,y:50})};assert.equal(ctx.advance(shot,.1).hit,false);
assert(source.includes('if(adventureMode)return;'));assert(source.includes('const raw=JSON.parse(localStorage.getItem(CORE.KEY)'));
console.log('Adventure alpha: 500 connected room maps, one boss and treasure each, fixed-flight projectile hit/miss, isolated save gate.');

const props=[{x:40,y:35,w:15,h:30}];
let actor={x:30,y:50};ctx.slide(actor,35,0,props);assert(actor.x<38);assert(!ctx.blocked(actor.x,actor.y,props));
actor={x:30,y:50};const target={x:70,y:50};
assert(ctx.wallHit(actor,target,props)<1);
let reached=false;for(let i=0;i<150;i++){const q=ctx.route(actor,target,props);assert(q);const dx=q.x-actor.x,dy=q.y-actor.y,d=Math.hypot(dx,dy);if(d<.1)break;ctx.slide(actor,dx/d*Math.min(2,d),dy/d*Math.min(2,d),props);assert(!ctx.blocked(actor.x,actor.y,props));if(Math.hypot(target.x-actor.x,target.y-actor.y)<2){reached=true;break;}}assert(reached,'AI routes around solid wall');
actor={x:45,y:45};ctx.free(actor,props);assert(!ctx.blocked(actor.x,actor.y,props));
for(let n=0;n<80;n++){for(const r of ctx.map().values()){assert(r.props.length>0);for(const start of [{x:50,y:8},{x:50,y:92},{x:6,y:50},{x:94,y:50}]){assert(!ctx.blocked(start.x,start.y,r.props));assert(ctx.route(start,{x:50,y:80},r.props));}}}
assert(source.includes("KeyW:'w'"));console.log('Dungeon geometry: solid collision, no tunnelling, AI detour, safe spawn, open doors, physical WASD.');

const manual=source.slice(source.indexOf('function advCharge('),source.indexOf('function advTick('));
ctx.CORE={skillAttackCount:()=>5,SKILL_MIN_INTERVAL:0};
ctx.TFT.meiHumanActive=()=>false;ctx.TFT.isFrozen=()=>false;ctx.stageClock=1;
vm.runInContext(manual+';globalThis.charge=advCharge;globalThis.gauge=advGauge;globalThis.ready=advSkillReady;',ctx);
const hero={effect:'slash'},main={attacks:0,alive:true,hp:100};
for(let i=0;i<5;i++)ctx.charge(main,hero);
assert(ctx.ready(main,hero));ctx.charge(main,hero);assert.equal(main.attacks,5);
main.castUntil=2;assert(!ctx.ready(main,hero));
ctx.enemies=[{x:50,y:50,alive:true,hp:100}];ctx.fighters=[{x:45,y:50,alive:true,hp:100}];
shot={side:'ally',x:40,y:50,speed:760,life:2,adventureRay:ctx.ray({x:40,y:50},{x:50,y:50})};assert(ctx.advance(shot,.1).hit);assert.equal(shot.target,ctx.enemies[0]);
assert(source.includes('KeyQ:\'q\''));assert(source.includes('tftAttack(a,target,false,true)'));console.log('Manual combat: charge capped until Q, cooldown/cast guard, ally ray hits enemy not ally.');

const coreWindow={};
vm.runInNewContext(fs.readFileSync(path.join(root,'src/idle-core.js'),'utf8'),{window:coreWindow,console});
const core=coreWindow.AUTOCHEST_IDLE_CORE,roster={asuna:{},kirito:{},silica:{}};
const initial=core.initial();initial.accountEpoch='test';const account=core.normalized(initial,roster);
const apply=vm.runInNewContext(source.slice(source.indexOf('function advApplyReceipt('),source.indexOf('function advShowReceipt('))+';advApplyReceipt');
const receipt={id:'run-1',hero:'asuna',epoch:'test',loot:{gold:20,heroExp:30,rubies:40,universalShards:1,shards:2}};
const gold=account.gold,shards=account.owned.asuna.shards;
assert.equal(apply(account,receipt),true);assert.equal(account.gold,gold+20);assert.equal(account.owned.asuna.shards,shards+2);
assert.equal(apply(account,receipt),false);assert.equal(account.gold,gold+20);
assert.throws(()=>apply(account,{...receipt,epoch:'wrong'}));assert.throws(()=>apply(account,{...receipt,id:'wrong',loot:{...receipt.loot,gold:-1}}));
assert(core.normalized(account,roster).adventureReceipts.includes('run-1'));
const pixelSource=source.slice(source.indexOf('function advPixelProp('),source.indexOf('function advPaintRoom('));
let boxes=0;const pixel=vm.runInNewContext(pixelSource+';advPixelProp',{el:()=>({getContext:()=>({fillRect:()=>boxes++})})});
for(const kind of ['pillar','wall','crate','chest','brazier','altar','rock']){const canvas=pixel(kind,30,8);assert(canvas.width>=32);assert.equal(canvas.height,32);}
assert(boxes>50);
assert(fs.readFileSync(path.join(root,'index.html'),'utf8').includes("location.href='./adventure.html'"));
console.log('Adventure release: pixel sprite geometry, menu entry, validated idempotent receipt, account epoch and normalized persistence.');

const dashSource=source.slice(source.indexOf('const ADV_DASH_DURATION'),source.indexOf('function advDashTrail('));
ctx.advSlide=ctx.slide;ctx.adventureMode=true;ctx.adventure={phase:'fight',perfectDodges:0};ctx.statusFx=()=>{};ctx.visualEffect=()=>{};ctx.systemEffect=()=>{};
vm.runInContext(dashSource+';globalThis.dashStart=advDashStart;globalThis.dashAdvance=advDashAdvance;globalThis.dodge=advDodgeOutcome;globalThis.dodgeHit=advDodgeHit;',ctx);
const dashActor=()=>({x:30,y:50,alive:true,hp:100,facing:1});
let d=dashActor();assert(ctx.dashStart(d,1,1,0,null));assert(!ctx.dashStart(d,1.1,1,0,null));
ctx.dashAdvance(d,.24,props);assert(d.x<38);assert(!ctx.blocked(d.x,d.y,props));
d=dashActor();assert(ctx.dashStart(d,1,1,1,null));ctx.dashAdvance(d,.24,[]);
assert(Math.abs(Math.hypot((d.x-30)*7.6,(d.y-50)*7.75)-148.8)<.01);
assert.equal(ctx.dodge(d,1.05,true),null);assert.equal(ctx.dodge(d,1.10),'perfect');
assert(Math.abs(d.advDashReadyAt-2.25)<1e-9);assert.equal(ctx.dodge(d,1.11),'dodge');
assert(Math.abs(d.advDashReadyAt-2.25)<1e-9);assert.equal(ctx.dodge(d,1.23),'dodge');assert.equal(ctx.dodge(d,1.25),null);
assert(!ctx.dashStart(d,2.24,0,0,null));assert(ctx.dashStart(d,2.25,0,0,null));
d=dashActor();assert(!ctx.dashStart(d,1,1,0,null,true));d.castUntil=2;assert(!ctx.dashStart(d,1,1,0,null));
d=dashActor();assert(ctx.dashStart(d,1,1,0,null));ctx.fighters=[d];ctx.stageClock=1.08;
assert(!ctx.dodgeHit({side:'ally'},d));assert(!ctx.dodgeHit({side:'enemy'},dashActor()));assert(!ctx.dodgeHit({side:'enemy'},d,true));
assert(ctx.dodgeHit({side:'enemy'},d));assert.equal(ctx.adventure.perfectDodges,1);
assert(ctx.dodgeHit({side:'enemy'},d));assert.equal(ctx.adventure.perfectDodges,1);
ctx.adventureMode=false;assert(!ctx.dodgeHit({side:'enemy'},d));
assert(source.includes("ShiftLeft:'shift'"));assert(source.includes('if(advDodgeHit(attacker,target,dot))return false;'));
console.log('Adventure dash: normalized movement, wall collision, cooldown, perfect window, once per dash, direct enemy hits only, legacy mode isolation.');
