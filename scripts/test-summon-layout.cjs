const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  for(const viewport of [{width:1920,height:893},{width:1366,height:768},{width:390,height:844},{width:360,height:640}]){
   const ctx=await browser.newContext({viewport,reducedMotion:'reduce'});
   const page=await ctx.newPage();
   // Only this isolated localhost test context receives test currency.
   await page.addInitScript(()=>{if(!localStorage.getItem('AUTOCHEST_SAO_IDLE_V1'))localStorage.setItem('AUTOCHEST_SAO_IDLE_V1',JSON.stringify({version:1,tickets:1000,rubies:0,autoBattle:false,autoWalk:false,autoBoss:false,lastSaved:Date.now()}));});
   await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
   await page.waitForFunction(()=>window.__AUTOCHEST_IDLE_READY__);
   if(await page.locator('#rewardModal').isVisible())await page.locator('#rewardModal button').last().click();
   await page.locator('[data-open-panel="summon"]').click();
   for(const [count,id] of [[100,'summonHundredBtn'],[100,'summonHundredBtn'],[10,'summonTenBtn'],[1,'summonOneBtn']]){
    await page.locator('#'+id).click();
    await page.locator('#summonOutcome').waitFor({state:'visible'});
    await page.waitForFunction(n=>document.querySelectorAll('#summonResults article').length===n,count);
    const layout=await page.evaluate(()=>{
     const grid=document.querySelector('#summonResults'),dock=document.querySelector('.summon-action-dock'),cards=[...grid.querySelectorAll('article')];
     const bounds=e=>{const b=e.getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right,height:b.height}};
     return {grid:bounds(grid),dock:bounds(dock),height:innerHeight,width:innerWidth,scroll: grid.scrollHeight-grid.clientHeight,scrollTop:grid.scrollTop,cardHeights:cards.map(c=>({height:c.clientHeight,content:c.scrollHeight,art:c.querySelector('.summon-result-art').clientHeight})),back:bounds(document.querySelector('#summonBackBtn'))};
    });
    console.log(viewport.width+'x'+viewport.height+' x'+count,JSON.stringify({card:layout.cardHeights[0],scroll:layout.scroll,dock:layout.dock}));
    assert(layout.cardHeights.every(c=>c.height>=c.art+20&&c.height>=c.content-1),'Every card must show full artwork, name and role; never shrink to a strip');
    assert(layout.dock.top>=layout.grid.bottom-1&&layout.dock.bottom<=layout.height&&layout.dock.left>=0&&layout.dock.right<=layout.width,'Action dock stays visible outside scroll grid');
    assert(layout.back.bottom<=layout.grid.top,'Back button remains outside the scroll grid');
    assert.equal(layout.scrollTop,0,'New result starts at top');
    if(count===100){
     assert(layout.scroll>100,'100 results scroll rather than compress');
     await page.locator('#summonResults').evaluate(e=>e.scrollTop=e.scrollHeight);
     const last=await page.locator('#summonResults article').last().boundingBox(),g=await page.locator('#summonResults').boundingBox(),d=await page.locator('.summon-action-dock').boundingBox();
     assert(last.y>=g.y-1&&last.y+last.height<=g.y+g.height+1,'Last card fully visible on scroll to bottom');
     assert(Math.abs(d.y-layout.dock.top)<1,'Dock does not move when scrolling results');
    }
   }
   await ctx.close();
  }
  console.log('Real Chromium layout: desktop and mobile, 100/100/10/1 draws, all cards intact, fixed buttons, bottom scroll and reset verified.');
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
