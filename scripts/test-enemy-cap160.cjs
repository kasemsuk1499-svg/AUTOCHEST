const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function loadCore(file){const ctx=vm.createContext({window:{},console});vm.runInContext(fs.readFileSync(file,'utf8'),ctx);return ctx.window.AUTOCHEST_IDLE_CORE;}
const C=loadCore('src/idle-core.js');
assert.equal(C.ENEMY_LEVEL_CAP,160);
for(const [stage,level] of [[1,1],[80,100],[85,120],[95,120],[105,140],[115,140],[116,144],[117,148],[118,152],[119,156],[120,160],[125,160],[1000,160]]){
 const mob=C.monster(stage),boss=C.monster(stage,true);
 assert.equal(mob.level,level,'mob stage '+stage);
 assert.equal(boss.level,level,'boss stage '+stage);
}
for(const boss of [false,true]){
 let last=C.monster(115,boss);
 for(let stage=116;stage<=120;stage++){const cur=C.monster(stage,boss); assert.ok(cur.hp>last.hp&&cur.atk>last.atk);last=cur;}
}
console.log('Enemy level cap 160: normal/boss progression and old milestones verified');
