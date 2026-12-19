const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'src/adventure-game.js'),'utf8');
const ctx=vm.createContext({Math,Map,Set,console,window:{},TFT:{W:760,H:775}});
const code=source.slice(source.indexOf('const ADV_DIRS='),source.indexOf('function advRoom()'));
vm.runInContext(code+';globalThis.map=advMap;globalThis.ray=advRay;globalThis.advance=advAdvanceRay;',ctx);
for(let i=0;i<500;i++){const rooms=ctx.map();assert.equal(rooms.size,9);assert.equal([...rooms.values()].filter(r=>r.type==='boss').length,1);const seen=new Set(['0,0']),queue=['0,0'];while(queue.length){const k=queue.shift(),r=rooms.get(k);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(r.x+dx)+','+(r.y+dy);if(rooms.has(n)&&!seen.has(n)){seen.add(n);queue.push(n);}}}assert.equal(seen.size,rooms.size);}
ctx.fighters=[{x:50,y:50,alive:true,hp:100}];let shot={x:40,y:50,speed:760,life:2,adventureRay:ctx.ray({x:40,y:50},{x:50,y:50})};assert.equal(ctx.advance(shot,.1).hit,true);
ctx.fighters=[{x:50,y:65,alive:true,hp:100}];shot={x:40,y:50,speed:760,life:2,adventureRay:ctx.ray({x:40,y:50},{x:50,y:50})};assert.equal(ctx.advance(shot,.1).hit,false);
assert(source.includes('if(adventureMode)return;'));assert(source.includes('const raw=JSON.parse(localStorage.getItem(CORE.KEY)'));
console.log('Adventure alpha: 500 connected room maps, one boss each, fixed-flight projectile hit/miss, isolated save gate.');
