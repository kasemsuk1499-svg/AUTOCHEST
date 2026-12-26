const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const original=fs.readFileSync(path.join(root,'index.html'),'utf8');
const ids=[...original.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length);
assert(original.includes('world-nexus-hud pixel-rpg'));
assert(original.includes('src/pixel-rpg.css?v=0.20.173'));
assert(fs.statSync(path.join(root,'assets/ui/pixel-hud.png')).size<4096);
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port;
  for(const viewport of [{width:1920,height:1080},{width:1366,height:768},{width:1024,height:768},{width:390,height:844},{width:360,height:640}]){
   const ctx=await browser.newContext({viewport,reducedMotion:'reduce'});
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   // Isolated local browser: no live accounts, no live ticket spending.
   await page.route('**/fonts.googleapis.com/**',route=>route.abort());
   await page.addInitScript(()=>{if(!localStorage.getItem('AUTOCHEST_SAO_IDLE_V1'))localStorage.setItem('AUTOCHEST_SAO_IDLE_V1',JSON.stringify({version:1,gold:987654321,heroExp:123456789,rubies:456789,tickets:1000,autoBattle:false,autoWalk:false,autoBoss:false,lastSaved:Date.now()}));});
   await page.goto(url+'/index.html');await page.waitForFunction(()=>window.__AUTOCHEST_IDLE_READY__);
   if(await page.locator('#rewardModal').isVisible())await page.locator('#closeOfflineBtn').click();
   await page.waitForFunction(()=>[...document.querySelectorAll('.resource-box strong')].every(e=>e.scrollWidth<=e.clientWidth+1));
   const layout=await page.evaluate(()=>{
    const box=s=>{const e=document.querySelector(s),b=e.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom,right:b.right,position:getComputedStyle(e).position}};
    return{w:innerWidth,h:innerHeight,scrollWidth:document.documentElement.scrollWidth,arena:box('#stageViewport'),action:box('.battle-actions'),nav:box('.game-dock'),mission:box('.mission-card'),party:box('.sidebar'),brand:box('.brand h1'),save:box('.header-badge'),cells:document.querySelectorAll('#boardGrid .board-cell').length,icons:[...document.querySelectorAll('.game-dock .pixel-icon')].map(e=>getComputedStyle(e).backgroundPosition),battleStatusOutside:!document.querySelector('#stageViewport').contains(document.querySelector('#battleMessage'))}
   });
   assert.equal(layout.scrollWidth,layout.w,'No horizontal scroll');
   assert.equal(layout.cells,42,'6×7 arena intact');
   assert(Math.abs(layout.arena.w/layout.arena.h-1520/1550)<.008,'Arena aspect ratio preserved');
   assert(layout.battleStatusOutside,'Battle message must not obstruct unit health bars');
   assert.equal(new Set(layout.icons).size,6,'Six original pixel navigation icons');
   assert(layout.brand.right<=layout.save.x+1,'Logo must not overlap save status');
   const z=await page.evaluate(()=>({dock:+getComputedStyle(document.querySelector('.game-dock')).zIndex,reward:+getComputedStyle(document.querySelector('#rewardModal')).zIndex}));assert(z.dock<z.reward,'Offline reward modal is layered above navigation');
   if(viewport.width>=1120){
    assert(layout.nav.position==='static'&&layout.nav.right<=layout.arena.x&&layout.arena.right<=layout.party.x,'Desktop map centered between side panels');
    assert(layout.action.bottom<=layout.h&&layout.nav.bottom<=layout.h,'Desktop controls visible');
   }else{
    assert(layout.nav.position==='fixed'&&layout.nav.bottom<=layout.h&&layout.nav.w<=layout.w,'Responsive dock stays on screen');
    if(viewport.width>=900||viewport.height>=844)assert(layout.action.bottom<=layout.nav.y+1,'Battle buttons visible above dock at standard resolutions');
   }
   await page.locator('#collectionShortcut').click();await page.locator('#panel-upgrade').waitFor({state:'visible'});
   assert(await page.locator('#studioTeam button').count()>0);assert((await page.locator('#studioRoster [data-studio-hero]').count())<=12);
   await page.locator('#panel-upgrade .panel-close').click();
   await page.locator('#battleShortcut').click();await page.locator('#collectionDisclosure:not([open])').waitFor();
   await page.locator('#formationQuickBtn').click();await page.locator('#stageViewport.formation-active').waitFor();await page.locator('#formationQuickBtn').click();
   await page.locator('[data-open-panel="activities"]').click();await page.locator('#panel-activities').waitFor({state:'visible'});
   assert(await page.locator('#panel-activities a[href="./adventure.html"]').isVisible());
   await page.locator('#panel-activities .panel-close').click();
   await page.locator('[data-open-panel="summon"]').click();await page.locator('#summonBanner').waitFor({state:'visible'});
   const color=await page.locator('#summonHundredBtn').evaluate(e=>getComputedStyle(e).backgroundColor);assert.equal(color,'rgb(255, 198, 87)','x100 prominent yellow button');
   await page.locator('#summonHundredBtn').click();await page.locator('#summonOutcome').waitFor({state:'visible'});
   assert.equal(await page.locator('#summonResults article').count(),100);
   assert.equal(errors.length,0,errors.join('\n'));
   console.log('Pixel HUD '+viewport.width+'×'+viewport.height+': arena, menu, responsive layout, formation, activity and ×100 passed.');
   await ctx.close();
  }
  const ctx=await browser.newContext({viewport:{width:1366,height:768}}),page=await ctx.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/fonts.googleapis.com/**',route=>route.abort());
  await page.goto(url+'/adventure.html');await page.locator('#advRoster button').first().waitFor();await page.locator('#advRoster button').first().click();await page.locator('#advPlay').waitFor({state:'visible'});
  assert(await page.locator('#advDash').isVisible());assert(await page.locator('#advMap').isVisible());assert.equal(errors.length,0,errors.join('\n'));
  assert((await page.locator('#stageViewport').boundingBox()).height>200,'Adventure arena remains playable');
  await ctx.close();console.log('Adventure HUD, hero selection, map and controls passed.');
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
