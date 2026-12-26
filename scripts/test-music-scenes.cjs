const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.ogg':'audio/ogg'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/nexus-.*\.ogg/.test(r.url()))requests.push(r.url())});
  await page.route('**/fonts.googleapis.com/**',r=>r.abort());
  await page.addInitScript(()=>{
   window.__audioInstances=[];
   window.Audio=new Proxy(window.Audio,{construct(target,args){const a=new target(...args);window.__audioInstances.push(a);return a;}});
   if(!localStorage.getItem('AUTOCHEST_SAO_IDLE_V1'))localStorage.setItem('AUTOCHEST_SAO_IDLE_V1',JSON.stringify({version:1,stage:6,clearedStage:5,kills:7,floorResetEvent:999,gold:100000000,heroExp:100000000,rubies:100000,tickets:100,owned:{asuna:{level:1,stars:1,shards:0},kirito:{level:1,stars:1,shards:0},silica:{level:1,stars:1,shards:0}},squad:['asuna','kirito'],autoBattle:false,autoWalk:false,autoBoss:false,lastSaved:Date.now()}));
  });
  const url='http://127.0.0.1:'+server.address().port;
  const scene=async(next)=>{await page.waitForFunction(next=>{const s=AUTOCHEST_AUDIO.status();return s.scene===next&&s.track===next&&s.musicPlaying&&window.__audioInstances[0]?.readyState>=2},next);assert.equal(await page.evaluate(()=>window.__audioInstances.length),1);};
  await page.goto(url+'/index.html');await page.waitForFunction(()=>window.__AUTOCHEST_IDLE_READY__);
  if(await page.locator('#rewardModal').isVisible())await page.locator('#closeOfflineBtn').click();
  assert.equal(await page.evaluate(()=>window.__audioInstances.length),0);
  await page.locator('#collectionShortcut').click();await scene('menu');
  assert(requests.every(r=>r.includes('nexus-theme.ogg')),'Only the selected theme loaded initially');
  await page.locator('#panel-upgrade .panel-close').click();
  await page.locator('#autoQuickBtn').click();await scene('battle');
  await page.locator('#autoQuickBtn').click();await scene('menu');
  await page.locator('#challengeBtn').click();await scene('boss');
  await page.locator('[data-open-panel="activities"]').click();await scene('menu');
  await page.locator('[data-open-panel="dungeon"]').click();await page.locator('#enterDungeonBtn').click();await scene('dungeon');
  const n=requests.length;
  await page.evaluate(()=>{for(let i=0;i<1000;i++)AUTOCHEST_AUDIO.setScene('dungeon')});await page.waitForTimeout(300);
  assert.equal(requests.length,n,'Same-scene updates do not reload the track');
  await page.locator('.hud-settings').click();await page.locator('[data-audio-setting="enabled"]').uncheck();
  assert.equal(await page.evaluate(()=>AUTOCHEST_AUDIO.status().musicPlaying),false);
  await page.locator('[data-audio-setting="enabled"]').check();
  await page.waitForFunction(()=>{const s=AUTOCHEST_AUDIO.status();return s.enabled&&s.musicPlaying&&s.scene===s.track});
  await page.goto(url+'/adventure.html');await page.waitForFunction(()=>window.__AUTOCHEST_IDLE_READY__);
  await page.locator('#advRoster [data-start]').first().click();await scene('dungeon');
  await page.locator('#advLeave').click();await scene('menu');
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('Four lazy themes; real Idle/menu/boss/resource dungeon/Adventure entry and exit; single audio element, idempotent switching, mute and resume passed.');
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
