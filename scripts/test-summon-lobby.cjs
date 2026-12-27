const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  for(const viewport of [{width:1920,height:893},{width:1366,height:768},{width:390,height:844},{width:360,height:640}]){
   const ctx=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/fonts.googleapis.com/**',r=>r.abort());
   // Only this isolated localhost context uses synthetic test balances.
   await page.addInitScript(()=>{if(!localStorage.getItem('AUTOCHEST_SAO_IDLE_V1'))localStorage.setItem('AUTOCHEST_SAO_IDLE_V1',JSON.stringify({version:1,floorResetEvent:1,tickets:20,rubies:24240,gold:654321,heroExp:123456,totalSummons:7,universalShards:12,owned:{qingmei:{level:12,stars:5,shards:0}},autoBattle:false,autoWalk:false,autoBoss:false,lastSaved:Date.now()}))});
   await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');await page.waitForFunction(()=>window.__AUTOCHEST_IDLE_READY__);
   if(await page.locator('#rewardModal').isVisible())await page.locator('#closeOfflineBtn').click();
   const saved=()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('AUTOCHEST_SAO_IDLE_V1'));return {tickets:s.tickets,rubies:s.rubies,total:s.totalSummons,shards:s.universalShards,owned:s.owned,gold:s.gold,exp:s.heroExp}});
   const before=await saved();
   await page.locator('[data-open-panel="summon"]').click();
   await page.locator('#summonFeaturedView').waitFor({state:'visible'});
   await page.waitForFunction(()=>[...document.querySelectorAll('#summonFeaturedView .celestial-hero img')].every(e=>e.complete&&e.naturalWidth>0));
   await page.locator('#summonFeaturedView .celestial-hero img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const layout=await page.evaluate(()=>{
    const bounds=s=>document.querySelector(s).getBoundingClientRect().toJSON();
    return {banner:bounds('.summon-celestial-banner'),dock:bounds('.summon-action-dock'),panel:bounds('#summonBanner'),note:bounds('.summon-lobby-note'),foot:bounds('.celestial-foot'),w:innerWidth,h:innerHeight};
   });
   assert(layout.banner.width>Math.min(viewport.width*.65,950),'Large character banner');
   assert(layout.dock.bottom<=layout.h&&layout.dock.top>=layout.panel.bottom-1,'Always visible draw controls');
   assert(layout.foot.bottom<=layout.panel.bottom+1&&layout.note.bottom<=layout.panel.bottom+1,'Banner, rates link and disclosure all visible');
   assert(layout.banner.left>=0&&layout.banner.right<=layout.w,'No horizontal clipping');
   if(process.env.SUMMON_SCREENSHOT_DIR&&[1366,390].includes(viewport.width))await page.screenshot({path:path.join(process.env.SUMMON_SCREENSHOT_DIR,'summon-'+viewport.width+'.png')});
   await page.locator('.summon-lobby-tabs [data-summon-view="standard"]').click();
   await page.waitForFunction(()=>[...document.querySelectorAll('#summonStandardView .celestial-hero img')].every(e=>e.complete&&e.naturalWidth>0));
   await page.locator('#summonStandardView .celestial-hero img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
   assert(await page.locator('.summon-standard-banner').isVisible());
   assert(!(await page.locator('#summonStandardCatalog').evaluate(e=>e.open)),'Default permanent view shows the banner');
   const standardLayout=await page.evaluate(()=>{const banner=document.querySelector('.summon-standard-banner').getBoundingClientRect(),panel=document.querySelector('#summonBanner').getBoundingClientRect(),catalog=document.querySelector('#summonStandardCatalog').getBoundingClientRect();return {banner:banner.toJSON(),panel:panel.toJSON(),catalog:catalog.toJSON()}});
   assert(standardLayout.banner.width>Math.min(viewport.width*.65,950));
   assert(standardLayout.catalog.bottom<=standardLayout.panel.bottom+1,'Permanent banner and catalog link both fit');
   if(process.env.SUMMON_SCREENSHOT_DIR&&[1366,390].includes(viewport.width)){await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.screenshot({path:path.join(process.env.SUMMON_SCREENSHOT_DIR,'standard-'+viewport.width+'.png')})}
   await page.locator('#summonStandardCatalog > summary').click();
   assert(await page.locator('#summonPool').isVisible());
   await page.locator('.summon-lobby-tabs [data-summon-view="featured"]').click();
   await page.locator('#summonFeaturedView [data-summon-rates]').click();
   assert(await page.locator('#summonStandardView').isVisible());
   assert(await page.locator('#summonRateDetails').evaluate(e=>e.open));
   assert(await page.locator('#summonTierRates span').count()>0);
   await page.locator('.summon-lobby-tabs [data-summon-view="exchange"]').click();
   assert(await page.locator('#exchangeDetails').evaluate(e=>e.open));
   await page.waitForFunction(()=>document.querySelectorAll('#exchangeList .exchange-row').length>0);
   assert(!(await page.locator('#summonOneBtn').isVisible()),'No draw controls in shard shop');
   await page.locator('.summon-lobby-tabs [data-summon-view="featured"]').click();
   assert(await page.locator('#summonOneBtn').isVisible());
   assert.deepEqual(await saved(),before,'Navigation does not change existing save or currency');
   // Match real draw to a known UR bucket and exercise max-star duplicate conversion.
   const expected=await page.evaluate(()=>{
    const core=window.AUTOCHEST_IDLE_CORE,heroes=window.AUTOCHEST_CHARACTERS.HEROES,odds=core.summonOdds(heroes);
    let start=0;for(const o of odds){if(o.id==='qingmei'){Math.random=()=>start+o.rate/2;break}start+=o.rate}
    const state=core.normalized(JSON.parse(localStorage.getItem(core.KEY)),heroes);
    const result=[1,10,100].map(n=>core.drawDetailed(state,heroes,n,Math.random));
    return {tickets:state.tickets,rubies:state.rubies,total:state.totalSummons,shards:state.universalShards,hero:state.owned.qingmei,counts:result.map(r=>r.rewards.length)};
   });
   for(const [count,id] of [[1,'summonOneBtn'],[10,'summonTenBtn'],[100,'summonHundredBtn']]){
    if(count===10){await page.locator('#summonBackBtn').click();await page.locator('.summon-lobby-tabs [data-summon-view="standard"]').click()}
    await page.locator('#'+id).click();
    await page.locator('#summonOutcome').waitFor({state:'visible'});
    await page.waitForFunction(n=>document.querySelectorAll('#summonResults article').length===n,count);
   }
   assert.deepEqual(expected.counts,[1,10,100]);
   assert.equal(expected.tickets,0);assert.equal(expected.rubies,0);assert.equal(expected.total,118);assert.equal(expected.shards,2232);
   const after=await saved();
   for(const k of ['tickets','rubies','total','shards'])assert.equal(after[k],expected[k],k);
   assert.deepEqual(after.owned.qingmei,expected.hero);
   assert.equal(after.gold,before.gold);assert.equal(after.exp,before.exp);
   assert(after.shards>before.shards,'Max-star duplicates convert to universal shards');
   assert(await page.locator('#summonHundredBtn').isDisabled(),'Insufficient funds cannot draw again');
   await page.reload();await page.waitForFunction(()=>window.__AUTOCHEST_IDLE_READY__);
   assert.deepEqual(await saved(),after,'Saved draw rewards survive reload');
   assert.equal(errors.length,0,errors.join('\n'));
   console.log('Lobby '+viewport.width+'x'+viewport.height+': images, tabs, live odds, shard shop, 1/10/100, mixed currency, duplicate conversion and reload passed.');
   await ctx.close();
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
