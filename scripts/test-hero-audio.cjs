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
 try {
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
   const ctx=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/fonts.googleapis.com/**',r=>r.abort());
   await page.addInitScript(()=>{if(!localStorage.getItem('AUTOCHEST_SAO_IDLE_V1'))localStorage.setItem('AUTOCHEST_SAO_IDLE_V1',JSON.stringify({version:1,stage:1,floorResetEvent:999,gold:100000000,heroExp:100000000,rubies:1000,tickets:100,owned:{asuna:{level:1,stars:1,shards:1000},kirito:{level:1,stars:1,shards:0},silica:{level:1,stars:1,shards:0}},squad:['asuna','kirito'],autoBattle:false,autoWalk:false,autoBoss:false,lastSaved:Date.now()}))});
   await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');await page.waitForFunction(()=>window.__AUTOCHEST_IDLE_READY__);
   if(await page.locator('#rewardModal').isVisible())await page.locator('#closeOfflineBtn').click();
   await page.locator('#collectionShortcut').click();
   await page.waitForFunction(()=>AUTOCHEST_AUDIO.status().loaded===5&&AUTOCHEST_AUDIO.status().musicPlaying);
   await page.locator('#filterQueryStudio').fill('silica');
   await page.locator('#studioRoster [data-studio-hero="silica"]').click();
   assert.equal(await page.locator('#studioTeam [data-studio-hero="silica"]').count(),0,'Selection does not silently deploy');
   assert(await page.locator('#deployHeroBtn').isVisible());
   await page.locator('#deployHeroBtn').click();assert.equal(await page.locator('#studioTeam [data-studio-hero="silica"]').count(),1);
   await page.locator('#deployHeroBtn').click();assert.equal(await page.locator('#studioTeam [data-studio-hero="silica"]').count(),0);
   if(viewport.width<900)await page.locator('#studioRosterTab').click();
   await page.locator('#studioTeam [data-studio-hero="asuna"]').click();
   const hpBefore=Number((await page.locator('#heroDetails [data-hero-stat="hp"] dd').innerText()).replace(/,/g,''));
   await page.locator('#levelHeroBtn').click();
   assert(Number((await page.locator('#heroDetails [data-hero-stat="hp"] dd').innerText()).replace(/,/g,''))>hpBefore);
   const statKeys=await page.locator('#heroDetails [data-hero-stat]').evaluateAll(nodes=>nodes.map(n=>n.dataset.heroStat));
   const hallValues=await page.locator('#heroDetails [data-hero-stat] dd').allTextContents();
   assert.equal(statKeys.length,10);
   assert((await page.locator('#heroDetails .upgrade-badges').innerText()).includes('Lv.2'));
   const before=await page.locator('#heroDetails .upgrade-hero-header img').getAttribute('src');
   await page.locator('[data-studio-portrait]').click();
   assert.notEqual(await page.locator('#heroDetails .upgrade-hero-header img').getAttribute('src'),before);
   await page.locator('#openSkillBtn').click();await page.locator('#skillModal').waitFor({state:'visible'});assert.equal(await page.locator('#skillModal [data-hero-stat]').count(),10);
   assert.deepEqual(await page.locator('#skillModal [data-hero-stat]').evaluateAll(nodes=>nodes.map(n=>n.dataset.heroStat)),statKeys);
   assert.deepEqual(await page.locator('#skillModal [data-hero-stat] dd').allTextContents(),hallValues);
   const dialog=await page.locator('#skillModal .skill-dialog').boundingBox();assert(dialog.x>=0&&dialog.x+dialog.width<=viewport.width+1,'Skill dialog fits viewport');
   const aligned=await page.locator('#skillModal [data-hero-stat]').evaluateAll(nodes=>nodes.every(n=>{const a=n.querySelector('dt').getBoundingClientRect(),b=n.querySelector('dd').getBoundingClientRect(),r=n.getBoundingClientRect();return a.right<=b.left+1&&b.right<=r.right+1&&a.left>=r.left-1;}));assert(aligned,'Rows keep labels separate from values');
   if(process.env.HERO_SHOTS)await page.screenshot({path:'/tmp/hero-skill-'+viewport.width+'.png'});
   await page.locator('#closeSkillBtn').click();
   if(process.env.HERO_SHOTS)await page.screenshot({path:'/tmp/hero-detail-'+viewport.width+'.png'});
   if(viewport.width<900)await page.locator('#studioRosterTab').click();
   await page.locator('#filterQueryStudio').fill('');await page.locator('#filterStatusStudio').selectOption('locked');
   await page.locator('#studioRoster [data-studio-hero]').first().click();
   assert(await page.locator('.upgrade-lock').isVisible());assert.equal(await page.locator('#levelHeroBtn').count(),0);
   assert.deepEqual(await page.locator('#heroDetails [data-hero-stat]').evaluateAll(nodes=>nodes.map(n=>n.dataset.heroStat)),statKeys);
   await page.locator('#panel-upgrade .panel-close').click();
   await page.locator('.hud-settings').click();
   assert(await page.locator('[data-audio-setting="combat"]').isChecked());
   await page.waitForTimeout(800);
   const hits=await page.evaluate(()=>Array.from({length:40},()=>AUTOCHEST_AUDIO.play('hit')).filter(Boolean).length);
   assert.equal(hits,1,'Shared hit sound debounced even under burst load');
   await page.waitForTimeout(300);
   await page.locator('[data-audio-setting="combat"]').uncheck();
   assert.equal(await page.evaluate(()=>AUTOCHEST_AUDIO.play('hit')),false);
   assert.equal(await page.evaluate(()=>AUTOCHEST_AUDIO.play('coin')),false);
   await page.locator('[data-audio-setting="enabled"]').uncheck();
   assert.equal(await page.evaluate(()=>AUTOCHEST_AUDIO.status().musicPlaying),false);
   await page.reload();await page.waitForFunction(()=>window.__AUTOCHEST_IDLE_READY__);
   assert.equal(await page.evaluate(()=>AUTOCHEST_AUDIO.status().enabled),false,'Sound preference persists independently in local storage');
   assert.equal(errors.length,0,errors.join('\n'));
   console.log('Hero Hall '+viewport.width+'×'+viewport.height+': selection, deploy/remove, level, art, stats, locked preview; decoded 5 compressed shared SFX, loop, hit throttling, mute and persistence passed');
   await ctx.close();
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
