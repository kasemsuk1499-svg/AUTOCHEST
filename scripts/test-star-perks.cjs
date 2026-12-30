const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
global.window=global;
require('../src/characters.js');
for(const m of fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/src="\.\/(src\/characters\/heroes\/[^?"]+)\?/g))require('../'+m[1]);
const heroes=Object.values(AUTOCHEST_CHARACTERS.HEROES);
for(const file of ['idle-game.js','adventure-game.js']){
 const source=fs.readFileSync(path.join(root,'src',file),'utf8');
 const begin=source.indexOf('function starUpgradeHtml('),end=source.indexOf('\nfunction skillDescription(',begin);
 assert(begin>=0&&end>begin);
 const render=vm.runInNewContext('('+source.slice(begin,end).trim()+')',{escapeText:String,starPerkLabel:step=>step.label});
 assert.equal(render({starBaseLabel:'base only',starUpgrades:[{star:1,label:'base only'}]}),'');
 for(const h of heroes){
  const output=render(h,3);
  assert(!output.includes('<b>1★</b>'),file+' '+h.id);
  for(const step of h.starUpgrades||[]){
   if(step.star<2)continue;
   assert(output.includes('star-perk '+(step.star<=3?'unlocked':'locked-perk')+'"><b>'+step.star+'★</b>'),file+' '+h.id+' '+step.star);
  }
 }
}
console.log('All roster upgrade panels hide 1★ and preserve earned/locked 2–5★ rows in idle and adventure.');
