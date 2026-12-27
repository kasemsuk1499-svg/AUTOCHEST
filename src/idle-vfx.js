/* Image-based combat effects. Presentation only; never calculates damage. */
(function(){'use strict';
 const atlas='./assets/effects/combat-atlas.svg';
 const rows=['slashGold','slashBlue','hammer','shield','heal','cloak','bullet','darkBullet','revive','impact','debuff','buff'];
 const specs=Object.fromEntries(rows.map((name,row)=>[name,{src:atlas,cols:4,rows:12,row,frames:4,size: name==='hammer'?180:name==='shield'||name==='heal'||name==='revive'?122:105,ms:440}]));
 const defaults={
  asuna:{hit:'slashGold',skillHit:'slashGold'},
  minato:{hit:'slashGold',skillHit:'impact',rasengan:'impact',dash:'slashGold',dodge:'cloak'},
  itachi:{sharingan:{src:'./assets/effects/itachi/sharingan.svg',cols:1,rows:1,frames:1,size:104,ms:760,airtimeMs:760,offsetY:-24,spin:360}},
  kirito:{hit:'slashBlue',skillHit:'slashBlue',revive:'revive'},
  sinon:{projectile:'bullet',skillProjectile:'bullet',hit:'impact',skillHit:'impact'},
  heathcliff:{hit:'impact',shield:'shield'},
  lisbeth:{hit:'impact',area:'hammer',debuff:'debuff'},
  silica:{projectile:'bullet',heal:'heal',buff:'buff',hit:'impact'},
  deathgun:{projectile:'darkBullet',skillProjectile:'darkBullet',hit:'impact',cloak:'cloak',skillHit:'impact'}
 };
 const generic={madaraFire:'slashGold',madaraWar:'buff',madaraSlash:'slashBlue',madaraMeteor:'hammer',madaraImpact:'impact',humanPierce:'slashGold',sharingan:'buff',tsukuyomi:'debuff',susanoo:'buff',totsuka:'slashGold',totsukaSeal:'cloak',rasengan:'impact',dash:'slashGold',dodge:'cloak',freeze:'shield',dot:'debuff',hit:'impact',skillHit:'impact',projectile:'bullet',skillProjectile:'bullet',area:'hammer',heal:'heal',shield:'shield',revive:'revive',buff:'buff',debuff:'debuff',cloak:'cloak',cast:'buff',aftermath:'impact',cleave:'slashGold',execute:false,groundFire:false};
 const systemHero=Object.freeze({id:'system',name:'SYSTEM VFX',rarity:'ระบบ',skill:'เอฟเฟกต์ส่วนกลาง'});
 const systemStatuses=Object.freeze({"antiHeal":"ลดฮีล","shieldDown":"ลดการสร้างโล่","damageDown":"ลดความเสียหาย","vulnerability":"ได้รับความเสียหายเพิ่ม","frozen":"แช่แข็ง","taunt":"ยั่วยุ","immune":"อมตะ","systemShield":"มีโล่ · ออร่าต่อเนื่อง","bossAura":"บอส · ออร่าต่อเนื่อง","castingAura":"กำลังร่ายเวท · ออร่าต่อเนื่อง"}),systemEvents=Object.freeze({"spawn":"ศัตรูเข้าสนาม","bossArrival":"บอสเข้าสนาม","death":"ตายถาวร","critical":"คริติคอล","systemDodge":"หลบหลีก","regeneration":"ฟื้นฟูจากพร","lifesteal":"ดูดเลือด","synergy":"โล่จากแท็กเริ่มเวฟ","systemRevive":"คืนชีพ","projectileImpact":"กระสุนโดน · เอฟเฟกต์ส่วนกลาง","pierceImpact":"โจมตีทะลวงโดน · เอฟเฟกต์ส่วนกลาง","warpDeparture":"วาร์ป · จุดเริ่ม","warpArrival":"วาร์ป · จุดปลาย","supportCast":"ใช้สกิลซัพพอร์ต · ออร่าผู้ร่าย"});
 const scopeHeroes=Object.freeze({tag:Object.freeze({id:'tag',name:'TAG VFX',rarity:'แท็กทีม',skill:'เอฟเฟกต์ตามระดับแท็ก'}),blessing:Object.freeze({id:'blessing',name:'BLESSING VFX',rarity:'พร',skill:'เอฟเฟกต์ตามพรที่เปิดใช้งาน'})});
 function scopeCatalog(scope){const c=window.AUTOCHEST_IDLE_CORE;return scope==='tag'?c?.tagVfxCatalog()||{}:scope==='blessing'?c?.blessingVfxCatalog()||{}:{};}
 let scopeSpecs={tag:{},blessing:{}};
 function scopeSpec(scope,event){return scopeSpecs[scope]?.[event]||null;}
 function hasScope(scope){return !!Object.keys(scopeSpecs[scope]||{}).length;}
 function rebuildScopeSpecs(){for(const scope of Object.keys(scopeHeroes))scopeSpecs[scope]=Object.freeze(Object.fromEntries(Object.keys(scopeCatalog(scope)).map(k=>[k,getSpec(scopeHeroes[scope],k)]).filter(([,s])=>s)));}
 let systemSpecs=Object.freeze({}),statusSpecs=[],published={},publishedCostumes={},publishedModels={},draft=null;
 function systemSpec(event){return systemSpecs[event]||null;}
 function activeSystemStatuses(){return statusSpecs;}
 function rebuildSystemSpecs(){systemSpecs=Object.freeze(Object.fromEntries(Object.keys({...systemStatuses,...systemEvents}).map(k=>[k,getSpec(systemHero,k)]).filter(([,s])=>s)));statusSpecs=Object.entries(systemSpecs).filter(([k])=>Object.hasOwn(systemStatuses,k));}

 const studioMode=new URLSearchParams(window.location?.search||'').has('studioTrial');
 if(studioMode){try{draft=JSON.parse(sessionStorage.getItem('AUTOCHEST_VFX_DRAFT')||'null')}catch(_){}}
 async function loadPublished(){try{const response=await fetch('./assets/effects/published.json',{cache:'no-cache'});if(response.ok){const data=await response.json();if(data.version===1&&data.heroes&&typeof data.heroes==='object'){published=data.heroes;publishedModels=data.models&&typeof data.models==='object'?data.models:{};publishedCostumes=data.costumes&&typeof data.costumes==='object'?data.costumes:{}}}}catch(_){}rebuildSystemSpecs();rebuildScopeSpecs();}
 // Model scale settings are independent from visual effects and combat geometry.
 function modelScale(hero,pose,costumeId=''){
  const key=pose==='attack'?'attack':'idle',id=hero?.id;
  const override=studioMode&&draft?.hero===id&&(draft.costume||'')===costumeId?draft.model?.[key]:undefined;
  const value=override??publishedModels[id]?.[costumeId||'original']?.[key]??publishedModels[id]?.original?.[key]??hero?.visual?.modelScaleDefaults?.[key]??1;
  return Math.max(.5,Math.min(2,Number.isFinite(Number(value))?Number(value):1));
 }
 // Flip flags are independent from scale, inherited by costumes like model scale.
 function modelFlip(hero,pose,costumeId=''){
  const key=pose==='attack'?'attack':'idle',id=hero?.id;
  const override=studioMode&&draft?.hero===id&&(draft.costume||'')===costumeId?draft.model:undefined;
  const read=axis=>{const k=key+'Flip'+axis;return (override?.[k]??publishedModels[id]?.[costumeId||'original']?.[k]??publishedModels[id]?.original?.[k])===true};
  return {flipX:read('X'),flipY:read('Y')};
 }
 function flipTransform(raw){return raw.flipX||raw.flipY?' scale('+(raw.flipX?-1:1)+','+(raw.flipY?-1:1)+')':'';}
 // Mirror enemy basic-hit artwork only. All skill, projectile and status
 // effects retain their authored orientation, offsets and existing aiming.
 function forSide(spec,event,side,moving=false){
  if(!spec||side!=='enemy'||event!=='hit'||moving||spec.mode!=='point')return spec;
  return {...spec,flipY:!spec.flipY,rotation:-(spec.rotation||0),spin:-(spec.spin||0),offsetY:-(spec.offsetY||0)};
 }
 // The game owns slot geometry. Uploaded art can tune appearance, never hit detection.
 function slotLayout(hero,event){
  const mode=hero?.visual?.layout?.[event];
  if(['point','beam','field'].includes(mode))return mode;
  return (hero?.effect==='pierce'&&event==='skillProjectile')||(hero?.effect==='dash'&&event==='dash')?'beam':'point';
 }
 const bounded=(value,fallback,min,max)=>Number.isFinite(Number(value))&&value!==null&&value!==''?Math.max(min,Math.min(max,Number(value))):fallback;
 function appearance(raw,mode='point'){
  return {mode,flipX:raw.flipX===true,flipY:raw.flipY===true,scaleX:bounded(raw.scaleX,1,.1,5),scaleY:bounded(raw.scaleY,1,.1,5),rotation:bounded(raw.rotation,0,-180,180),spin:mode==='point'?bounded(raw.spin,0,-1080,1080):0,
   offsetX:bounded(raw.offsetX,0,-540,540),offsetY:bounded(raw.offsetY,0,-540,540),
   thickness:bounded(raw.thickness,48,4,300),orientation:raw.orientation==='vertical'?'vertical':'horizontal',
   hue:bounded(raw.hue,0,-180,180),saturation:bounded(raw.saturation,100,0,300),brightness:bounded(raw.brightness,100,0,250),opacity:bounded(raw.opacity,100,0,100),colorize:raw.colorize===true};
 }
 // Backward compatible: zero airtime means playback duration for regions,
 // and natural flight lifetime for travelling projectiles.
 function timing(raw){
  return {delayMs:Math.round(bounded(raw.delayMs,0,0,5000)),airtimeMs:Math.round(bounded(raw.airtimeMs,0,0,10000)),loopFrames:raw.loopFrames===true};
 }
 function lifetime(spec,moving=false){
  const t=timing(spec),visible=t.airtimeMs||(moving?0:spec.ms);
  return {...t,visible,total:t.delayMs+visible};
 }
 function animateLifetime(node,spec,moving=false){
  const t=lifetime(spec,moving);
  if(!node.animate){
   if(t.delayMs){node.style.opacity='0';setTimeout(()=>{if(node.isConnected)node.style.opacity='1'},t.delayMs)}
   if(t.visible)setTimeout(()=>{if(node.isConnected)node.style.opacity='0'},t.total);
   return t;
  }
  if(!t.visible){
   if(t.delayMs)node.animate([{opacity:0},{opacity:1}],{duration:1,delay:t.delayMs,fill:'both'});
   return t;
  }
  node.animate([{opacity:0,offset:0},{opacity:1,offset:.001},{opacity:1,offset:.85},{opacity:0,offset:1}],
   {duration:t.visible,delay:t.delayMs,fill:'both'});
  return t;
 }
 function rayEnd(from,to){
  const dx=to.x-from.x,dy=to.y-from.y;
  if(Math.hypot(dx,dy)<.0001)return {x:from.x,y:from.y};
  const t=Math.min(dx>0?(100-from.x)/dx:dx<0?-from.x/dx:Infinity,dy>0?(100-from.y)/dy:dy<0?-from.y/dy:Infinity);
  return {x:from.x+dx*Math.max(0,t),y:from.y+dy*Math.max(0,t)};
 }
 // Screen-axis offsets are authored in reference pixels at a 540px arena width.
 function visualOffset(spec,area){const factor=Math.min(1.1,Math.max(1,area.width)/540);return {x:bounded(spec?.offsetX,0,-540,540)*factor,y:bounded(spec?.offsetY,0,-540,540)*factor};}
 function geometry(spec,area,from,to,scale=1){
  const w=Math.max(1,area.width),h=Math.max(1,area.height),factor=Math.min(1.1,w/540)*scale;
  const sx=from.x*w/100,sy=from.y*h/100,offset=visualOffset(spec,area);
  if(spec.mode==='beam'&&to){
   const ex=to.x*w/100,ey=to.y*h/100,dx=ex-sx,dy=ey-sy;
   return {left:(sx+ex)/2+offset.x,top:(sy+ey)/2+offset.y,width:Math.max(1,Math.hypot(dx,dy)),height:spec.thickness*factor,angle:Math.atan2(dy,dx)*180/Math.PI};
  }
  if(spec.mode==='field')return {left:w/2+offset.x,top:h/2+offset.y,width:w*spec.scaleX,height:h*spec.scaleY,angle:spec.rotation};
  return {left:sx+offset.x,top:sy+offset.y,width:spec.size*factor*spec.scaleX,height:spec.size*factor*spec.scaleY,angle:spec.rotation};
 }
 // Directional point artwork is authored aiming up (after Studio rotation).
 // Rotate the authored offset with the same heading; leave beam/field geometry intact.
 function aimedPointGeometry(spec,area,from,to,scale=1){
  const region=geometry(spec,area,to,null,scale);
  if(spec.mode!=='point')return region;
  const w=Math.max(1,area.width),h=Math.max(1,area.height);
  const dx=(to.x-from.x)*w/100,dy=(to.y-from.y)*h/100;
  if(Math.hypot(dx,dy)<.001)return region;
  const angle=Math.atan2(dx,-dy),c=Math.cos(angle),s=Math.sin(angle),offset=visualOffset(spec,area);
  return {...region,left:to.x*w/100+offset.x*c-offset.y*s,top:to.y*h/100+offset.x*s+offset.y*c,angle:region.angle+angle*180/Math.PI};
 }
 function placeRegion(node,spec,region){
  node.style.left=region.left+'px';node.style.top=region.top+'px';node.style.width=region.width+'px';node.style.height=region.height+'px';
  node.style.setProperty('--vfx-angle',region.angle+'deg');
  // The frame painter lives inside the region, so vertical source art can be rotated
  // without rotating the actual beam path or stretching its collision geometry.
  const art=node.ownerDocument.createElement('span');art.style.position='absolute';art.style.left='50%';art.style.top='50%';art.style.pointerEvents='none';
  const vertical=spec.mode==='beam'&&spec.orientation==='vertical';
  art.style.width=(vertical?region.height:region.width)+'px';art.style.height=(vertical?region.width:region.height)+'px';
  art.style.transform='translate(-50%,-50%)'+(vertical?' rotate(-90deg)':'')+flipTransform(spec);
  node.replaceChildren(art);paint(art,spec,true);
  // Spin the artwork itself, not the region anchor or its beam direction.
  if(spec.spin&&spec.mode==='point'&&art.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){const t=lifetime(spec);art.animate([{rotate:'0deg'},{rotate:spec.spin+'deg'}],{duration:Math.max(1,t.visible),delay:t.delayMs,fill:'both',easing:'cubic-bezier(.2,.65,.35,1)'});}
  return art;
 }
 function getSpec(hero,event,costumeFx=null,costumeId=''){
  const override=studioMode&&draft?.hero===hero?.id&&draft?.event===event&&(draft.costume||'')===costumeId?draft.spec:null;
  // Rasengan is a named impact slot; preserve any previously published skill-hit artwork until it is replaced.
  const legacy=event==='rasengan'&&hero?.effect==='dash'?'skillHit':event;
  const key=published[hero?.id]?.[event]??published[hero?.id]?.[legacy]??hero?.visual?.fx?.[event]??hero?.visual?.fx?.[legacy]??defaults[hero?.id]?.[event]??(hero?.id==='system'||Object.hasOwn(scopeHeroes,hero?.id)?undefined:generic[event]);
  const base=typeof key==='string'?specs[key]:key;
  const costume=(costumeId?(publishedCostumes[hero?.id]?.[costumeId]?.[event]??publishedCostumes[hero?.id]?.[costumeId]?.[legacy]):undefined)??costumeFx?.[event]??costumeFx?.[legacy];
  if(override===false||(!override&&(costume===false||(!costume&&key===false))))return null;
  const raw=override??(costume?{...base,cols:1,rows:1,row:0,col:0,frames:1,...costume}:base);
  if(!raw||typeof raw.src!=='string'||!(/^\.\/assets\/effects\/[a-z0-9_/-]+\.(svg|png|webp|gif)$/i.test(raw.src)||/^\.\/assets\/heroes\/[a-z0-9_-]+\/costumes\/[a-z0-9_-]+\/vfx\/[a-z0-9_-]+\.(svg|png|webp|gif)$/i.test(raw.src)||(override===raw&&/^data:image\/(png|gif|webp);base64,[a-z0-9+/=]+$/i.test(raw.src))))return null;
  const cols=Math.max(1,Math.min(32,Math.floor(raw.cols||1))),rows=Math.max(1,Math.min(32,Math.floor(raw.rows||1)));
  const row=Math.max(0,Math.min(rows-1,Math.floor(raw.row||0))),col=Math.max(0,Math.min(cols-1,Math.floor(raw.col||0))),frames=Math.max(1,Math.min((rows-row)*cols-col,Math.floor(raw.frames||cols)));
  return {src:raw.src,cols,rows,row,col,frames,size:Math.max(16,Math.min(400,Number(raw.size)||100)),ms:Math.max(80,Math.min(3000,Number(raw.ms)||440)),...appearance(raw,slotLayout(hero,event)),...timing(raw)};
 }
 function colorFilter(raw){
  const a=appearance(raw);
  if(!a.colorize&&a.hue===0&&a.saturation===100&&a.brightness===100&&a.opacity===100)return 'none';
  return (a.colorize?'grayscale(1) sepia(1) saturate(4) ':'')+'hue-rotate('+a.hue+'deg) saturate('+a.saturation+'%) brightness('+a.brightness+'%)'+(a.opacity===100?'':' opacity('+a.opacity+'%)');
 }
 function paint(node,spec,animate=true){
  // Repainting a looping sprite must replace its old programmatic animation.
  for(const a of node.getAnimations?.()||[]){if((typeof CSSAnimation!=='undefined'&&a instanceof CSSAnimation)||(typeof CSSTransition!=='undefined'&&a instanceof CSSTransition))continue;a.cancel();}
  node.style.filter=colorFilter(spec);
  if(node.classList.contains('fire-ground-art'))node.style.transform=flipTransform(spec).trim();
  node.style.backgroundImage='url("'+spec.src+'")';
  node.style.backgroundSize=(spec.cols*100)+'% '+(spec.rows*100)+'%';
  node.style.backgroundRepeat='no-repeat';
  const pos=i=>{const j=i+(spec.col||0),x=j%spec.cols,y=spec.row+Math.floor(j/spec.cols);return (spec.cols>1?x/(spec.cols-1)*100:0)+'% '+(spec.rows>1?y/(spec.rows-1)*100:0)+'%'};
  node.style.backgroundPosition=pos(0);
  if(animate&&spec.frames>1&&node.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   const frames=Array.from({length:spec.frames+1},(_,i)=>({backgroundPosition:pos(Math.min(i,spec.frames-1)),offset:i/spec.frames,easing:'steps(1,end)'}));
   const t=timing(spec);node.animate(frames,{duration:spec.ms,delay:t.delayMs,iterations:t.loopFrames?Infinity:1,fill:'both'});
  }
 }
 // Warm only assets requested by active fighters, with bounded parallel decoding.
 // No image objects are held after loading; the browser manages its own decoded cache.
 const warmQueue=new Set(),warming=new Set(),warmRecent=new Set(),warmFailed=new Map();
 const MAX_WARM_QUEUE=48,MAX_WARM_RECENT=96,MAX_WARM_PARALLEL=2;
 let warmScheduled=false;
 function pumpWarm(){
  warmScheduled=false;
  if(document.hidden){warmQueue.clear();return;}
  while(warming.size<MAX_WARM_PARALLEL&&warmQueue.size){
   const url=warmQueue.values().next().value;warmQueue.delete(url);warming.add(url);
   const img=new Image();img.decoding='async';let done=false,timeout=0;
   const finish=ok=>{if(done)return;done=true;clearTimeout(timeout);img.onload=img.onerror=null;warming.delete(url);
    if(ok){warmFailed.delete(url);warmRecent.add(url);if(warmRecent.size>MAX_WARM_RECENT)warmRecent.delete(warmRecent.values().next().value);}
    else{warmFailed.set(url,Date.now()+60000);if(warmFailed.size>MAX_WARM_RECENT)warmFailed.delete(warmFailed.keys().next().value);}
    scheduleWarm();
   };
   timeout=setTimeout(()=>{finish(false);img.removeAttribute('src');},15000);
   img.onerror=()=>finish(false);
   img.onload=()=>{if(img.decode&&!/\.gif(?:[?#]|$)/i.test(url))img.decode().then(()=>finish(true),()=>finish(true));else finish(true);};
   img.src=url;
  }
 }
 function scheduleWarm(){
  if(warmScheduled||document.hidden||!warmQueue.size||warming.size>=MAX_WARM_PARALLEL)return;
  warmScheduled=true;
  if(typeof requestIdleCallback==='function')requestIdleCallback(pumpWarm,{timeout:600});
  else setTimeout(pumpWarm,0);
 }
 function warmAssets(urls){
  if(document.hidden)return;
  for(const url of urls){if(typeof url!=='string'||!url||url.startsWith('data:')||warming.has(url)||warmRecent.has(url)||warmQueue.has(url)||(warmFailed.get(url)||0)>Date.now())continue;
   if(warmQueue.size>=MAX_WARM_QUEUE)break;warmQueue.add(url);}
  scheduleWarm();
 }
 function cancelPreload(){warmQueue.clear();}
 function preloadActor(hero,costumeFx=null,costumeId=''){
  if(!hero)return;
  const urls=new Set([atlas]);
  for(const event of new Set([...Object.keys(generic),...Object.keys(hero.visual?.fx||{})])){const s=getSpec(hero,event,costumeFx,costumeId);if(s)urls.add(s.src);}
  warmAssets(urls);
 }
 function preload(heroes){for(const hero of Object.values(heroes))preloadActor(hero);}
 window.AUTOCHEST_VFX=Object.freeze({scopeHeroes,scopeCatalog,scopeSpec,hasScope,systemHero,systemStatuses,systemEvents,systemSpec,activeSystemStatuses,modelScale,modelFlip,flipTransform,forSide,getSpec,paint,preload,preloadActor,warmAssets,cancelPreload,loadPublished,slotLayout,appearance,colorFilter,rayEnd,visualOffset,geometry,aimedPointGeometry,placeRegion,timing,lifetime,animateLifetime});
})();
