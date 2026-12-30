/* Studio: drafts are private to this tab; publishing requires repository write permission. */
(()=>{'use strict';
const $=id=>document.getElementById(id),V=window.AUTOCHEST_VFX,roster=window.AUTOCHEST_CHARACTERS.HEROES,raidRoster=Object.values(window.AUTOCHEST_RAID||{}).filter(b=>(b.available||b.studioAvailable)&&roster[b.id]).map(b=>roster[b.id]),studioRoster=[...Object.values(roster),...raidRoster],previewImages=roster.kirito?.images||Object.values(roster)[0].images,H={system:{...V.systemHero,images:previewImages},...Object.fromEntries(Object.entries(V.scopeHeroes).map(([k,h])=>[k,{...h,images:previewImages}])),...roster,...Object.fromEntries(raidRoster.map(h=>[h.id,h]))};
const repo='kasemsuk1499-svg/AUTOCHEST',base='https://api.github.com/repos/'+repo,manifestPath='assets/effects/published.json',draftKey='AUTOCHEST_VFX_DRAFT';
const labels={madaraFire:'คาถาไฟรูป V',madaraWar:'พลังสงคราม',madaraSlash:'ฟาดดาบรูป V',madaraMeteor:'อุกกาบาตกลางสนาม',madaraImpact:'อุกกาบาตกระทบ',humanPierce:'กรงเล็บ DOT · ทะลุแนว 1.25 ช่อง',execute:'เนตรพิพากษา · สังหารทันที',sharingan:'เนตรวงแหวน · สะสมสแต็ก',tsukuyomi:'อ่านจันทรา · Tsukuyomi',susanoo:'ซูซาโนะโอะ · ติดหลังผู้ร่าย',totsuka:'ดาบโทสึกะ · ฟันโดน',totsukaSeal:'ผนึกวิญญาณ · ห้ามคืนชีพ',rasengan:'กระสุนวงจักร · Rasengan',dash:'แดช · เส้นทางวาร์ป',dodge:'หลบหลีก · เมื่อหลบสำเร็จ',freeze:'แช่แข็ง · เมื่อคำสาปครบ',dot:'คำสาป · ดาเมจต่อเนื่อง',hit:'โจมตีปกติ · ตอนโดน',skillHit:'สกิล · ตอนโดน',projectile:'กระสุนปกติ',skillProjectile:'กระสุนสกิล',area:'กระแทกวงกว้าง',heal:'ฟื้นฟู HP',buff:'บัฟทีม',debuff:'ดีบัฟศัตรู',shield:'โล่',revive:'คืนชีพ',cloak:'พรางตัว',cast:'วงเวทขณะร่าย',aftermath:'ควันหลังระเบิด',cleave:'ฟันหมู่ปกติ',groundFire:'ทางไฟ · พื้นสนาม'};
Object.assign(labels,...studioRoster.map(h=>h.visual?.fxLabels||{}),V.systemStatuses,V.systemEvents,V.scopeCatalog('tag'),V.scopeCatalog('blessing'));
const previewOnly=()=>Object.values(window.AUTOCHEST_RAID||{}).some(b=>b.id===$('hero').value&&b.studioAvailable&&!b.available);
const isSystem=()=>!Object.hasOwn(roster,$('hero').value),isPersistent=()=>($('hero').value==='system'&&Object.hasOwn(V.systemStatuses,$('event').value))||($('hero').value==='subaru'&&$('event').value==='subaruImmortal');
let file=null,dataURL='',ext='',animatedAsset=false,busy=false,sequence=0,sheet=null,pick='start',loop=false,loopTimer=0;
const status=(id,msg,error=false)=>{$(id).textContent=msg;$(id).classList.toggle('error',error)};
function eventsFor(h){
 if(h.visual?.fxLabels)return Object.keys(h.visual.fxLabels);
 if(h.id==='system')return [...Object.keys(V.systemStatuses),...Object.keys(V.systemEvents)];
 if(Object.hasOwn(V.scopeHeroes,h.id))return Object.keys(V.scopeCatalog(h.id));
 const ranged=h.melee!==true&&Number(h.range)>=1.8,events=['hit'];
 if(h.passive?.tigerFormSeconds)return ['humanPierce','dot','buff','shield','skillHit','cleave','revive','debuff'];
 if(h.effect==='madara')return ['hit','madaraFire','madaraWar','susanoo','madaraSlash','skillHit','shield','debuff','madaraMeteor','madaraImpact'];
 if(h.effect==='totsuka')return ['hit','sharingan','tsukuyomi','susanoo','totsuka','totsukaSeal'];
 if(h.effect==='explosion')return ['hit','projectile','cast','area','aftermath'];
 const direct=!['heal','shield','slam','chain'].includes(h.effect);
 const damageAll=h.support?.damageAll||h.starUpgrades?.some(step=>step.patch?.support?.damageAll);
 if(direct||h.support?.damageTargets||damageAll)events.push(h.effect==='dash'?'rasengan':'skillHit');
 if(ranged)events.push('projectile');
 if((ranged&&direct)||h.effect==='pierce')events.push('skillProjectile');
 if(h.cleave)events.push('cleave');
 for(const event of Object.keys(h.visual?.layout||{}))if(labels[event]&&!events.includes(event))events.push(event);
 if(h.effect==='slam')events.push('area','debuff');
 if(h.effect==='dot')events.push('dot','debuff');
 if(h.effect==='firetrail')events.push('groundFire');
 if(h.effect==='dash')events.push('dash');
 if(h.passive?.dodgeChance)events.push('dodge');
 if(h.passive?.dotFreezeSeconds||h.pierceFreezeSeconds)events.push('freeze');
 if(h.passive?.lifesteal&&!events.includes('heal'))events.push('heal');
 if(h.passive?.magicGuard&&!events.includes('shield'))events.push('shield');
 if(h.effect==='heal'||h.support||h.passive?.healOnAttack)events.push('heal');
 if(h.support?.attackUp||h.support?.speedUp||h.support?.critUp||h.support?.critDamageUp)events.push('buff');
 if(damageAll)events.push('area','debuff');
 if(h.effect==='shield'||h.guard||h.starUpgrades?.some(step=>step.patch?.passive?.deathOverhealShield))events.push('shield');
 if(h.passive?.reviveHp||h.passive?.aquaReviveHp||h.support?.reviveHp)events.push('revive');
 if((h.passive?.skillImmortalSeconds||h.passive?.skillSpeedUp||h.passive?.berserkThreshold)&&!events.includes('buff'))events.push('buff');
 if(h.effect==='cloakshot'||h.passive?.openingCloakSeconds)events.push('cloak');
 if(h.passive?.judgmentThreshold)events.push('execute','buff');
 return [...new Set(events)];
}
const selectedCostume=()=>$('costume').value;
function costumeDef(){return H[$('hero').value].costumes?.find(c=>c.id===selectedCostume())}
function costumeSpecs(){const c=costumeDef();if(!c)return null;const root='./assets/heroes/'+$('hero').value+'/costumes/'+c.id+'/vfx/';return Object.fromEntries(Object.entries(c.fx||{}).filter(([k,v])=>v&&typeof v.file==='string').map(([k,v])=>[k,{...v,src:root+v.file}]))}
function currentSpec(){return V.getSpec(H[$('hero').value],$('event').value,costumeSpecs(),selectedCostume())}
function previewImage(node,slot,h,c){
 const fallback=h.images[slot];node.onerror=null;node.src=fallback;if(!c)return;
 const base='./assets/heroes/'+h.id+'/costumes/'+c.id+'/'+slot;
 const img=new Image();img.onload=()=>{if($('hero').value===h.id&&selectedCostume()===c.id)node.src=img.src};img.onerror=()=>{img.onerror=null;img.src=base+'.gif'};img.src=base+'.png';
}
function clearAsset(){sequence++;file=null;dataURL='';ext='';animatedAsset=false;sheet=null;$('asset').value='';$('sheetHelper').hidden=true;status('fileInfo','')}
function selectCostume(){clearAsset();const h=H[$('hero').value],c=costumeDef();previewImage($('portrait'),'art',h,c);previewImage($('previewUnit'),'idle',h,c);$('heroName').textContent=h.rarity+' · '+h.name+(c?' / '+c.name:'')+(previewOnly()?' · Studio Preview':'');selectEvent();$('modelPanel').hidden=isSystem();$('publishModelBtn').hidden=isSystem();if(!isSystem())loadModelEditor();else $('previewUnit').style.scale='1';}
function selectHero(){
 const h=H[$('hero').value];$('costume').replaceChildren(new Option('ชุดดั้งเดิม',''),...(h.costumes||[]).map(c=>new Option((c.rarity?c.rarity+' · ':'')+c.name,c.id)));$('costume').disabled=!(h.costumes||[]).length;$('heroSkill').textContent=h.skill;
 const prior=$('event').value;$('event').replaceChildren(...eventsFor(h).map(event=>new Option(event==='hit'&&Object.hasOwn(roster,h.id)&&!window.AUTOCHEST_TFT_COMBAT.isRanged(h)?'โจมตีปกติ · ตีใกล้ (ทิศบนหัว)':labels[event],event)));if(eventsFor(h).includes(prior))$('event').value=prior;
 selectCostume();
}
function selectEvent(){
 const event=$('event').value;const notes={madaraFire:'ลูกไฟหันตามทิศโจมตีจริง · ตั้ง Rotation ให้หัวไฟชี้ขึ้นในภาพพรีวิว · Offset จะหมุนตามทิศ',madaraSlash:'หางดาบหันตามทิศโจมตีจริง · ตั้ง Rotation ให้หัวดาบชี้ขึ้นในภาพพรีวิว · Offset จะหมุนตามทิศ',sharingan:'เนตรวงแหวนภาพเดียวหมุนด้วยระบบ · แสดงบนอิทาจิเมื่อสะสมสแต็ก · ปรับองศาหมุนและ Airtime ได้ · กดทดลองพาสซีฟ',tsukuyomi:'แสดงบนศัตรูที่ถูกอ่านจันทราเมื่อเนตรเต็ม · ไม่ติดบอส',susanoo:'ติดตามตัวอิทาจิด้านหลังและหันตามอัตโนมัติ · ตั้ง Flip X ให้ภาพหันขวาเป็นมาตรฐาน · Offset X จะกลับตามทิศด้วย',totsuka:'แสดงที่ศัตรูทุกตัวที่โดนฟันจริง 2 ครั้ง · ที่วินาที 1.25 และ 1.75',totsukaSeal:'แสดงบนศัตรูที่ถูกดาบโทสึกะสังหารเมื่ออิทาจิ 5 ดาว',rasengan:'เอฟเฟกต์กระสุนวงจักร ณ จุดที่โจมตีเป้าหมายหลังวาร์ปด้วยสกิล · แยกจากเส้นทางวาร์ป · กดใช้สกิลในสนามทดลอง',dash:'เอฟเฟกต์ยืดจากตำแหน่งก่อนวาร์ปไปยังจุดลงจริง · กดใช้สกิลในสนามทดลอง',dodge:'แสดงบนตัวละครเมื่อสุ่มหลบสำเร็จ · กดทดสอบหลบหลีก ×5 ในสนามทดลอง',groundFire:'ภาพพื้นไฟยืดตามทางนกที่บินผ่าน · ความกว้างและอายุยึดระบบต่อสู้ ไม่ใช้ค่าขนาด/airtime ของภาพ',freeze:'พรีวิวภาพแช่แข็งได้ทันทีด้วยเล่นภาพ · ในสนามทดลองให้กดใช้สกิลแล้วรอคำสาปครบ 5–6 ครั้ง',dot:'แสดงทุกครั้งที่คำสาปสร้างดาเมจจริง',skillHit:'แสดงที่ศัตรูแต่ละตัวที่ได้รับดาเมจจากสกิลโดยตรง รวมถึงสกิลเวทโจมตีพร้อมฮีล',skillProjectile:'ใช้กับกระสุนสกิลที่เดินทางไปยังเป้าหมาย',heal:'แสดงที่พันธมิตรที่ได้รับการฮีลจริง',area:'แสดงเอฟเฟกต์โจมตีหมู่ตามพื้นที่สกิล',revive:'แสดงที่ตัวละครที่คืนชีพหรือได้รับการชุบชีวิตจากเพื่อน',shield:'แสดงเมื่อได้รับหรือถูกตีโล่'};
 const hero=H[$('hero').value],mode=V.slotLayout(hero,event),spec=currentSpec();
 $('eventHint').textContent=hero.id==='subaru'&&event==='subaruImmortal'?'ติดตามสุบารุ 5 ดาวจนเพื่อนล้ม 3 ตัว · วนเฟรมระหว่างอมตะ':hero.id==='subaru'&&event==='subaruImmortalBreak'?'แสดงเมื่อเพื่อนล้มครบ 3 ตัว':hero.id==='mei'&&event==='humanPierce'?'ร่างมนุษย์ · แนวโจมตีตรง 1.25 ช่องจากผู้ร่าย · ความกว้าง VFX ปรับได้โดยไม่เปลี่ยน hitbox':hero.id==='sarah'&&event==='skillProjectile'?'ภูเขาน้ำแข็ง 2 แนวรูป V · ระยะ 5.5 ช่อง · หันตามเป้าหมายและกลับภาพเมื่อยิงซ้าย':isSystem()?(isPersistent()?'ติดตามตัวละครจนสถานะหมด · เวลาแสดงอิงสถานะจริง ไม่ใช้ Delay / Airtime':'แสดงครั้งเดียวตามจังหวะที่เลือก · เฉพาะแท็กที่ทำงาน / พรที่เปิดใช้ · แยกจาก VFX ฮีโร่'):hero.id==='valle'&&event==='area'?'แสดงที่ตำแหน่งศัตรูแต่ละตัวที่โดนสกิลหมู่ 5 ดาว · ขนาดและออฟเซ็ตปรับได้ตามปกติ':event==='dash'?notes.dash:mode==='beam'?'ลำแสงยืดตามแนวโจมตีจริงอัตโนมัติ · ไม่ต้องสร้างภาพยาวเท่าสนาม':mode==='field'?'ภาพยืดตามพื้นที่สนามโดยอัตโนมัติ':notes[event]||'แสดงเมื่อกลไกนี้ทำงานจริงในสนาม';
 $('beamSettings').hidden=mode!=='beam';$('pointSettings').hidden=mode==='beam';$('slotMode').textContent=mode==='beam'?'BEAM · ยืดตามแนวยิง':mode==='field'?'FIELD · พื้นที่สนาม':'POINT · จุดแสดงผล';
 $('delayMs').disabled=$('airtimeMs').disabled=isPersistent();
 $('opacity').value=spec?.opacity??100;
 $('flipX').checked=spec?.flipX===true;$('flipY').checked=spec?.flipY===true;
 if(isSystem()&&!spec){for(const [key,val] of Object.entries({size:105,ms:800,cols:1,rows:1,frames:1,row:0,col:0,scaleX:1,scaleY:1,rotation:0,spin:0,offsetX:0,offsetY:0,hue:0,saturation:100,brightness:100,delayMs:0,airtimeMs:0}))$(key).value=val;$('colorize').checked=false;$('loopFrames').checked=isPersistent();}
 if(spec){for(const key of ['scaleX','scaleY','rotation','spin','thickness','orientation','delayMs','airtimeMs','offsetX','offsetY'])$(key).value=spec[key];$('loopFrames').checked=spec.loopFrames;for(const key of ['hue','saturation','brightness'])$(key).value=spec[key];$('colorize').checked=spec.colorize;if(!dataURL)for(const key of ['size','ms','cols','rows','frames','row','col'])$(key).value=spec[key]}
 if(!dataURL&&raidRoster.includes(hero))showExistingRaidSheet(spec);
 invalidate();play();
}
function num(id,min,max){const n=Number($(id).value);if(!Number.isInteger(n)||n<min||n>max)throw Error(id+' ต้องอยู่ระหว่าง '+min+'–'+max);return n}
function settings(src){
 const cols=num('cols',1,32),rows=num('rows',1,32),row=num('row',0,rows-1),col=num('col',0,cols-1),frames=num('frames',1,cols*(rows-row)-col);
 if(dataURL&&animatedAsset&&(cols!==1||rows!==1||frames!==1))throw Error('GIF / WebP เคลื่อนไหวให้ใช้ 1 คอลัมน์ 1 แถว 1 เฟรม');
 const mode=V.slotLayout(H[$('hero').value],$('event').value);
 const raw={flipX:$('flipX').checked,flipY:$('flipY').checked,scaleX:Number($('scaleX').value),scaleY:Number($('scaleY').value),rotation:Number($('rotation').value),spin:Number($('spin').value),thickness:Number($('thickness').value),orientation:$('orientation').value,offsetX:Number($('offsetX').value),offsetY:Number($('offsetY').value),hue:Number($('hue').value),saturation:Number($('saturation').value),brightness:Number($('brightness').value),opacity:Number($('opacity').value),colorize:$('colorize').checked};
 return {src,cols,rows,row,col,frames,size:num('size',16,400),ms:num('ms',80,3000),...V.appearance(raw,mode),...V.timing({delayMs:num('delayMs',0,5000),airtimeMs:num('airtimeMs',0,10000),loopFrames:$('loopFrames').checked})};
}
function currentSource(){return dataURL||currentSpec()?.src||''}
function validDraft(){return !!(currentSource()&&!busy)}
function sync(){let v=validDraft();$('modelTrial').disabled=isSystem()||previewOnly();$('trialBtn').title=previewOnly()?'ยังไม่เปิดใช้สกิลจริง · ปรับและพรีวิว VFX ได้':'';for(const id of ['trialBtn','exportBtn'])$(id).disabled=!v||(id==='trialBtn'&&(isSystem()||previewOnly()));$('publishBtn').disabled=busy||!v||!$('token').value.trim();$('publishModelBtn').disabled=isSystem()||busy||!$('token').value.trim();}
function invalidate(){if(!$('trialPanel').hidden)closeTrial();sync()}
function updateDyeReadout(){for(const [id,suffix] of [['hue','°'],['saturation','%'],['brightness','%'],['opacity','%']])$(id+'Value').textContent=$(id).value+suffix;}
function play(){
 updateDyeReadout();
 clearTimeout(loopTimer);
 const node=$('previewFx');for(const n of [node,$('previewFxFork')]){n.getAnimations?.({subtree:true}).forEach(a=>a.cancel());}const fork=$('previewFxFork');fork.hidden=true;fork.replaceChildren();
 try{
  const attached=$('event').value==='susanoo';node.parentElement.classList.toggle('susanoo-preview',attached);
  const current=currentSpec();
  const spec=dataURL?settings(dataURL):current?settings(current.src):null;
  if(!spec){node.replaceChildren();status('previewStatus','ยังไม่มีภาพในช่องนี้ · เลือกไฟล์เพื่อเริ่มปรับ');return;}
  const stage=node.parentElement,area={width:stage.clientWidth,height:stage.clientHeight},beam=spec.mode==='beam',from=beam?{x:20,y:76}:{x:50,y:50},target={x:72,y:30};
  const h=H[$('hero').value],to=beam?(h.id==='mei'&&$('event').value==='humanPierce'?window.AUTOCHEST_TFT_COMBAT.meiPierceLine({...from,side:'ally'},target,h,[]).end:h.effect==='pierce'&&$('event').value==='skillProjectile'?V.rayEnd(from,target):target):null;
  $('previewTarget').hidden=!beam;$('previewUnit').classList.toggle('beam-preview',beam);
  const melee=$('event').value==='hit'&&Object.hasOwn(roster,h.id)&&!window.AUTOCHEST_TFT_COMBAT.isRanged(h);
  $('previewHint').textContent=melee?'ตีใกล้ · ด้านบนหัว = ทิศ 0° · ทดลองจริงเพื่อดูการหมุน':'พรีวิว · กากบาท = จุดอ้างอิงเดิม';
  const spread=beam&&$('event').value==='skillProjectile'&&h.pierceSpread;
  const rays=spread?window.AUTOCHEST_TFT_COMBAT.makePierceSpread(from,target,h.pierceSpread):null;
  const T=window.AUTOCHEST_TFT_COMBAT,end=r=>({x:(r.x+r.dx*r.limit)*100/T.W,y:(r.y+r.dy*r.limit)*100/T.H});
  const first=rays?end(rays[0]):to,region=V.geometry(spec,area,from,first),anchor=V.geometry({...spec,offsetX:0,offsetY:0},area,from,first);node.style.opacity='1';V.placeRegion(node,spec,region);
  if(rays){fork.hidden=false;fork.style.opacity='1';V.placeRegion(fork,spec,V.geometry(spec,area,from,end(rays[1])));V.animateLifetime(fork,spec);}
  const marker=$('previewAnchor');marker.style.left=anchor.left+'px';marker.style.top=anchor.top+'px';
  $('offsetSummary').textContent='X '+spec.offsetX+' · Y '+spec.offsetY+' px (อิงสนามกว้าง 540 px)';
  const time=V.animateLifetime(node,spec);
  $('timingSummary').textContent='เริ่ม '+(time.delayMs/1000).toFixed(2)+'s · อยู่ '+(time.visible/1000).toFixed(2)+'s · จบ '+(time.total/1000).toFixed(2)+'s';
  status('previewStatus',(dataURL?'ภาพร่าง':'เอฟเฟกต์ที่ใช้งานอยู่')+' • '+spec.frames+' เฟรม · เล่นหนึ่งรอบ '+spec.ms+' ms'+(spec.spin?' · หมุน '+spec.spin+'°':''));
  if(loop)loopTimer=setTimeout(play,time.total+120);
 }catch(e){status('previewStatus',e.message,true)}
}
function readData(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result));r.onerror=()=>rej(Error('อ่านไฟล์ไม่สำเร็จ'));r.readAsDataURL(f)})}
function applyGrid(c,r,start=0,end=c*r-1){
 if(!sheet)return;
 c=Math.max(1,Math.min(32,c));r=Math.max(1,Math.min(32,r));
 start=Math.max(0,Math.min(c*r-1,start));end=Math.max(start,Math.min(c*r-1,end));
 $('cols').value=c;$('rows').value=r;$('row').value=Math.floor(start/c);$('col').value=start%c;$('frames').value=end-start+1;
 drawGrid();invalidate();play();
}
function drawGrid(){
 if(!sheet)return;
 try{
  const spec=settings(currentSource()),{cols:c,rows:r,row,col,frames}=spec,start=row*c+col,end=start+frames-1;
  $('shownCols').textContent=c;$('shownRows').textContent=r;
  $('sheetGrid').style.gridTemplateColumns='repeat('+c+',minmax(0,1fr))';$('sheetGrid').style.gridTemplateRows='repeat('+r+',minmax(0,1fr))';
  $('frameHint').textContent='ช่อง '+(start+1)+'–'+(end+1)+' / '+c*r+' · '+frames+' เฟรม · '+(sheet.width/c).toFixed(1)+' × '+(sheet.height/r).toFixed(1)+' px ต่อช่อง · คลิกเลือก'+(pick==='start'?'เฟรมแรก':'เฟรมสุดท้าย');
  const grid=document.createDocumentFragment();
  for(let i=0;i<c*r;i++){const b=document.createElement('button');b.type='button';b.textContent=i+1;b.className=(i>=start&&i<=end?'used ':'')+(i===start||i===end?'edge':'');b.setAttribute('aria-label','เฟรม '+(i+1));b.onclick=()=>{if(pick==='start'){pick='end';applyGrid(c,r,i,Math.max(i,end))}else{pick='start';applyGrid(c,r,Math.min(start,i),i)}};grid.append(b)}
  $('sheetGrid').replaceChildren(grid);
  $('pickStart').setAttribute('aria-pressed',String(pick==='start'));$('pickEnd').setAttribute('aria-pressed',String(pick==='end'));
 }catch(e){$('frameHint').textContent=e.message}
}
function suggest(img){
 const canvas=document.createElement('canvas'),scale=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);
 return window.AUTOCHEST_SHEET.analyze(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,img.naturalWidth,img.naturalHeight);
}
function prepareSheet(img){
 sheet=null;$('sheetHelper').hidden=true;$('sheetAdvanced').open=false;
 if(animatedAsset||!['png','webp'].includes(ext))return;
 sheet={width:img.naturalWidth,height:img.naturalHeight};pick='start';$('sheetHelper').hidden=false;$('sheetImage').src=dataURL;
 $('sheetBoard').style.maxWidth=Math.min(460,360*sheet.width/sheet.height)+'px';
 let choices=[];try{choices=suggest(img)}catch(_){}
 $('sheetGuess').textContent=choices.length?'ระบบคาดว่า '+choices[0].cols+' คอลัมน์ × '+choices[0].rows+' แถว — ตรวจเส้นแบ่งก่อนใช้':'ยังแยกช่องไม่ได้แน่ชัด · เริ่มจากภาพเดียว หรือปรับตารางด้วย + / −';
 $('sheetChoices').replaceChildren(...[...choices,{cols:1,rows:1,row:0,col:0,frames:1}].map(v=>{const b=document.createElement('button');b.type='button';b.textContent=v.cols===1&&v.rows===1?'ภาพเดียว':v.cols+' × '+v.rows+' · '+v.frames+' เฟรม';b.onclick=()=>{const start=v.row*v.cols+v.col;applyGrid(v.cols,v.rows,start,start+v.frames-1)};return b}));
 const v=choices[0]||{cols:1,rows:1,row:0,col:0,frames:1};const start=v.row*v.cols+v.col;applyGrid(v.cols,v.rows,start,start+v.frames-1);
}
// Existing raid assets are static WebP sprite sheets; expose the original grid without resetting published values.
function showExistingRaidSheet(spec){
 const seq=++sequence;sheet=null;$('sheetHelper').hidden=true;if(!spec||spec.cols*spec.rows<=1)return;
 const img=new Image();img.src=spec.src;
 img.decode().then(()=>{
  if(seq!==sequence||dataURL||currentSpec()?.src!==spec.src)return;
  sheet={width:img.naturalWidth,height:img.naturalHeight};pick='start';$('sheetHelper').hidden=false;$('sheetImage').src=spec.src;
  $('sheetBoard').style.maxWidth=Math.min(460,360*sheet.width/sheet.height)+'px';
  $('sheetGuess').textContent='ภาพที่ใช้งานอยู่ · เลือกเฟรมและปรับตารางได้โดยไม่ต้องอัปโหลดใหม่';
  $('sheetChoices').replaceChildren();drawGrid();
 }).catch(()=>{});
}
async function loadFile(){
 const seq=++sequence;file=null;dataURL='';ext='';animatedAsset=false;sheet=null;$('sheetHelper').hidden=true;invalidate();
 const f=$('asset').files[0];if(!f){status('fileInfo','');play();return}
 try{
  if(f.size>1.5*1024*1024)throw Error('ไฟล์ใหญ่เกิน 1.5 MB');
  const b=new Uint8Array(await f.slice(0,30).arrayBuffer());let type=b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71?'png':String.fromCharCode(...b.slice(0,3))==='GIF'?'gif':String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP'?'webp':'';
  if(!type)throw Error('รองรับเฉพาะ PNG, GIF และ WebP');
  let url=await readData(f);url='data:image/'+type+';base64,'+url.split(',')[1];
  const img=new Image();img.src=url;await img.decode();
  if(img.naturalWidth*img.naturalHeight>16000000)throw Error('ความละเอียดภาพสูงเกิน 16 ล้านพิกเซล');
  if(seq!==sequence)return;file=f;dataURL=url;ext=type;animatedAsset=type==='gif'||(type==='webp'&&String.fromCharCode(...b.slice(12,16))==='VP8X'&&(b[20]&2)!==0);for(const key of ['cols','rows','frames'])$(key).value=1;$('row').value=0;$('col').value=0;
  status('fileInfo',f.name+' · '+Math.ceil(f.size/1024)+' KB · '+img.naturalWidth+'×'+img.naturalHeight);
  prepareSheet(img);sync();play();
 }catch(e){if(seq!==sequence)return;status('fileInfo',e.message,true);sync()}
}
const modelDrafts=new Map(),modelKey=()=> $('hero').value+'/'+(selectedCostume()||'original');
function modelValues(){const m={idle:Number($('modelIdleScale').value)/100,attack:Number($('modelAttackScale').value)/100};for(const [pose,id] of [['idle','modelIdle'],['attack','modelAttack']])for(const axis of ['X','Y'])m[pose+'Flip'+axis]=$(id+'Flip'+axis).checked;return m;}
function applyModelPreview(node,scale,flip,baseline=true){node.style.setProperty('--model-scale',(flip.flipX?-scale:scale)+' '+(flip.flipY?-scale:scale));node.style.translate=baseline&&flip.flipY?'0 '+(-100*scale)+'%':'';}
function loadModelEditor(){
 const hero=H[$('hero').value],c=costumeDef(),m=modelDrafts.get(modelKey())||Object.fromEntries(['idle','attack'].flatMap(pose=>{const f=V.modelFlip(hero,pose,selectedCostume());return [[pose,V.modelScale(hero,pose,selectedCostume())],[pose+'FlipX',f.flipX],[pose+'FlipY',f.flipY]];}));
 $('modelCurrentName').textContent=hero.name+(c?' / '+c.name:'');
 for(const [pose,id] of [['idle','modelIdle'],['attack','modelAttack']]){previewImage($(id),pose,hero,c);$(id+'Scale').value=Math.round(m[pose]*100);for(const axis of ['X','Y'])$(id+'Flip'+axis).checked=!!m[pose+'Flip'+axis];}
 renderModelScales(false);
}
function loadModelReference(changeCostume=false){
 const hero=H[$('modelReference').value];if(!hero)return;
 if(changeCostume){$('modelRefCostume').replaceChildren(new Option('ชุดดั้งเดิม',''),...(hero.costumes||[]).map(c=>new Option(c.name,c.id)));$('modelRefCostume').disabled=!(hero.costumes||[]).length;}
 const costumeId=$('modelRefCostume').value,c=hero.costumes?.find(c=>c.id===costumeId);
 $('modelRefName').textContent=hero.name+(c?' / '+c.name:'');
 for(const [pose,id] of [['idle','modelRefIdle'],['attack','modelRefAttack']]){
  const node=$(id);previewModelReference(node,pose,hero,c);applyModelPreview(node,V.modelScale(hero,pose,costumeId),V.modelFlip(hero,pose,costumeId));
 }
}
function previewModelReference(node,slot,hero,c){
 node.src=hero.images[slot];if(!c)return;
 const base='./assets/heroes/'+hero.id+'/costumes/'+c.id+'/'+slot,img=new Image();
 img.onload=()=>{if($('modelReference').value===hero.id&&$('modelRefCostume').value===c.id)node.src=img.src};
 img.onerror=()=>{img.onerror=null;img.src=base+'.gif'};img.src=base+'.png';
}
function renderModelScales(remember=true){
 const m=modelValues();if(remember)modelDrafts.set(modelKey(),m);
 for(const [pose,id] of [['idle','modelIdle'],['attack','modelAttack']]){$(id+'Value').textContent=Math.round(m[pose]*100)+'%';applyModelPreview($(id),m[pose],{flipX:m[pose+'FlipX'],flipY:m[pose+'FlipY']});}
 $('previewUnit').style.scale=(m.idleFlipX?-m.idle:m.idle)+' '+(m.idleFlipY?-m.idle:m.idle);
}
function draft(){if(!validDraft())throw Error('เลือกภาพก่อน');return {hero:$('hero').value,costume:selectedCostume(),event:$('event').value,spec:settings(currentSource()),model:modelValues()}}
function openTrial(modelOnly=false){if(isSystem()||previewOnly())return;try{const d=modelOnly?{hero:$('hero').value,costume:selectedCostume(),model:modelValues()}:draft();sessionStorage.setItem(draftKey,JSON.stringify(d));$('trialPanel').hidden=false;$('trialFrame').src='./index.html?studioTrial='+encodeURIComponent(d.hero)+'&studioCostume='+encodeURIComponent(d.costume)+'&v=0.20.187';$('trialPanel').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){status('previewStatus',e.message,true)}}
function closeTrial(){$('trialFrame').src='about:blank';$('trialPanel').hidden=true;try{sessionStorage.removeItem(draftKey)}catch(_){}}
function exportDraft(){try{const d=draft(),url=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='vfx-'+d.hero+'-'+(d.costume?d.costume+'-':'')+d.event+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){status('publishStatus',e.message,true)}}
async function api(token,path,method='GET',body){
 const r=await fetch(base+path,{method,redirect:'error',cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await r.json();if(!r.ok)throw Error('GitHub HTTP '+r.status+(r.status===401?' — token ไม่ถูกต้องหรือหมดอายุ':r.status===403?' — ตรวจสิทธิ์ Contents: Read and write':r.status===422?' — branch อาจมีการอัปเดตพร้อมกัน ให้ลองใหม่':''));return data;
}
async function publishModel(){
 if(isSystem())return;
 if(busy)return;let token=$('token').value.trim();if(!token)return;
 const id=$('hero').value,costume=selectedCostume(),model=modelValues();
 if(!confirm('เผยแพร่ขนาด '+H[id].name+' / '+(costumeDef()?.name||'ชุดดั้งเดิม')+' · Idle '+Math.round(model.idle*100)+'% / Attack '+Math.round(model.attack*100)+'% ?'))return;
 busy=true;$('token').value='';$('commitLink').hidden=true;sync();$('hero').disabled=true;$('costume').disabled=true;
 try{
  status('publishStatus','กำลังบันทึกขนาดและทิศทางโมเดล...');
  const parent=(await api(token,'/git/ref/heads/main')).object.sha,old=await api(token,'/git/commits/'+parent),manifest=await api(token,'/contents/'+manifestPath+'?ref='+parent);
  const config=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(manifest.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));
  if(config.version!==1||!config.heroes||Array.isArray(config.heroes))throw Error('รูปแบบ manifest ไม่ถูกต้อง');
  config.models??={};config.models[id]??={};config.models[id][costume||'original']=model;
  const tree=await api(token,'/git/trees','POST',{base_tree:old.tree.sha,tree:[{path:manifestPath,mode:'100644',type:'blob',content:JSON.stringify(config,null,2)+'\n'}]});
  const commit=await api(token,'/git/commits','POST',{message:'Model Studio: '+id+' / '+(costume||'original'),tree:tree.sha,parents:[parent]});
  await api(token,'/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
  $('commitLink').href='https://github.com/'+repo+'/commit/'+commit.sha;$('commitLink').hidden=false;status('publishStatus','เผยแพร่ขนาดและทิศทางโมเดลสำเร็จ! รีเฟรชเกมหลัง GitHub Pages อัปเดต');
  await V.loadPublished();loadModelReference();
 }catch(e){status('publishStatus',e.message+' — ยังไม่ยืนยันว่าเผยแพร่สำเร็จ',true)}finally{token='';busy=false;$('hero').disabled=false;$('costume').disabled=!(H[$('hero').value].costumes||[]).length;sync()}
}
async function publish(){
 if(busy)return;let token=$('token').value.trim();if(!token)return;
 let d;try{d=draft()}catch(e){status('publishStatus',e.message,true);return}
 if(!confirm('เผยแพร่ '+H[d.hero].name+' / '+(costumeDef()?.name||'ชุดดั้งเดิม')+' / '+labels[d.event]+' ให้ผู้เล่นทุกคน?'))return;
 busy=true;$('token').value='';$('commitLink').hidden=true;sync();$('asset').disabled=true;$('hero').disabled=true;$('event').disabled=true;$('costume').disabled=true;
 try{
  status('publishStatus','กำลังตรวจสิทธิ์และอ่านเวอร์ชันล่าสุด...');
  const ref=await api(token,'/git/ref/heads/main'),parent=ref.object.sha;
  const old=await api(token,'/git/commits/'+parent);
  const manifest=await api(token,'/contents/'+manifestPath+'?ref='+parent);
  const decoded=new TextDecoder().decode(Uint8Array.from(atob(manifest.content.replace(/\s/g,'')),c=>c.charCodeAt(0)));
  const config=JSON.parse(decoded);if(config.version!==1||!config.heroes||Array.isArray(config.heroes))throw Error('รูปแบบ manifest ไม่ถูกต้อง');
  const entries=[];
  let src=d.spec.src;
  if(src.startsWith('data:')){
   status('publishStatus','กำลังอัปโหลดภาพ...');
   const blob=await api(token,'/git/blobs','POST',{content:src.split(',')[1],encoding:'base64'});
   const path=(d.costume?'assets/heroes/'+d.hero+'/costumes/'+d.costume+'/vfx/':'assets/effects/'+d.hero+'/')+d.event+'-'+blob.sha.slice(0,12)+'.'+ext;
   entries.push({path,mode:'100644',type:'blob',sha:blob.sha});src='./'+path;
  }else{
   status('publishStatus','กำลังบันทึกค่าของภาพเดิม...');
   if(!src.startsWith('./assets/effects/')&&!(d.costume&&src.startsWith('./assets/heroes/'+d.hero+'/costumes/'+d.costume+'/vfx/')))throw Error('ไฟล์ VFX ไม่ถูกต้อง');
   await api(token,'/contents/'+src.slice(2)+'?ref='+parent);
  }
  if(d.costume){
   config.costumes??={};config.costumes[d.hero]??={};
   config.costumes[d.hero][d.costume]={...(config.costumes[d.hero][d.costume]||{}),[d.event]:{...d.spec,src}};
  }else config.heroes[d.hero]={...(config.heroes[d.hero]||{}),[d.event]:{...d.spec,src}};
  entries.push({path:manifestPath,mode:'100644',type:'blob',content:JSON.stringify(config,null,2)+'\n'});
  const tree=await api(token,'/git/trees','POST',{base_tree:old.tree.sha,tree:entries});
  const commit=await api(token,'/git/commits','POST',{message:'VFX Studio: '+d.hero+' / '+(d.costume||'original')+' / '+d.event,tree:tree.sha,parents:[parent]});
  await api(token,'/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
  $('commitLink').href='https://github.com/'+repo+'/commit/'+commit.sha;$('commitLink').hidden=false;
  status('publishStatus','เผยแพร่ commit สำเร็จ! ผู้เล่นจะได้รับภาพใหม่เมื่อ GitHub Pages เผยแพร่และรีเฟรชเกม');
 }catch(e){status('publishStatus',e.message+' — ยังไม่ยืนยันว่าเผยแพร่สำเร็จ',true)}finally{token='';busy=false;$('asset').disabled=false;$('hero').disabled=false;$('event').disabled=false;$('costume').disabled=!(H[$('hero').value].costumes||[]).length;sync()}
}
$('hero').replaceChildren(...['system','tag','blessing'].map(id=>new Option(H[id].name,id)),...studioRoster.map(h=>new Option((raidRoster.includes(h)?'RAID BOSS':h.rarity)+' · '+h.name,h.id)));
$('hero').addEventListener('change',selectHero);$('costume').addEventListener('change',selectCostume);$('event').addEventListener('change',selectEvent);$('asset').addEventListener('change',loadFile);
for(const id of ['size','ms','cols','rows','frames','row','col','scaleX','scaleY','rotation','spin','thickness','orientation','delayMs','airtimeMs','loopFrames','offsetX','offsetY','flipX','flipY'])$(id).addEventListener('change',()=>{drawGrid();invalidate();play()});
for(const [id,dc,dr] of [['lessCols',-1,0],['moreCols',1,0],['lessRows',0,-1],['moreRows',0,1]])$(id).onclick=()=>applyGrid(Math.max(1,Math.min(32,Number($('cols').value)+dc)),Math.max(1,Math.min(32,Number($('rows').value)+dr)));
$('pickStart').onclick=()=>{pick='start';drawGrid()};$('pickEnd').onclick=()=>{pick='end';drawGrid()};$('allFrames').onclick=()=>applyGrid(Number($('cols').value),Number($('rows').value));
$('loopBtn').onclick=()=>{loop=!loop;$('loopBtn').setAttribute('aria-pressed',String(loop));$('loopBtn').textContent=loop?'⏸ หยุดวน':'↻ เล่นวน';play()};
for(const id of ['hue','saturation','brightness','opacity','colorize'])$(id).addEventListener('input',()=>{invalidate();play()});
$('resetDye').onclick=()=>{$('hue').value=0;$('saturation').value=100;$('brightness').value=100;$('opacity').value=100;$('colorize').checked=false;invalidate();play()};
$('resetFlip').onclick=()=>{$('flipX').checked=false;$('flipY').checked=false;invalidate();play()};
$('resetOffset').onclick=()=>{$('offsetX').value=0;$('offsetY').value=0;invalidate();play()};
$('playBtn').onclick=play;$('trialBtn').onclick=()=>openTrial(false);$('modelTrial').onclick=()=>openTrial(true);$('closeTrial').onclick=closeTrial;$('exportBtn').onclick=exportDraft;$('token').oninput=sync;$('forgetToken').onclick=()=>{$('token').value='';sync()};$('publishBtn').onclick=publish;$('publishModelBtn').onclick=publishModel;
$('modelReference').replaceChildren(...studioRoster.map(h=>new Option((raidRoster.includes(h)?'RAID BOSS':h.rarity)+' · '+h.name,h.id)));$('modelReference').value=H.kirito?'kirito':Object.keys(roster)[0];$('modelReference').onchange=()=>loadModelReference(true);$('modelRefCostume').onchange=()=>loadModelReference();for(const id of ['modelIdleScale','modelAttackScale'])$(id).oninput=()=>renderModelScales();for(const id of ['modelIdleFlipX','modelIdleFlipY','modelAttackFlipX','modelAttackFlipY'])$(id).onchange=()=>{renderModelScales();invalidate()};$('modelReset').onclick=()=>{$('modelIdleScale').value=100;$('modelAttackScale').value=100;for(const id of ['modelIdleFlipX','modelIdleFlipY','modelAttackFlipX','modelAttackFlipY'])$(id).checked=false;renderModelScales();invalidate()};
window.addEventListener('pagehide',()=>{try{sessionStorage.removeItem(draftKey)}catch(_){}});
V.loadPublished().then(()=>{if(!file)selectEvent();if(!isSystem())loadModelEditor();loadModelReference()});selectHero();loadModelReference(true);sync();
})();