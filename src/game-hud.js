/* Local UI preferences only — no changes to the economy, save schema or combat. */
(()=>{'use strict';
 if(!document.body.classList.contains('world-nexus-hud'))return;
 const $=id=>document.getElementById(id);
 const storageKey='AUTOCHEST_HUD_PREFS_V1';
 const defaults={grid:false,numbers:true,reducedMotion:false};
 let prefs={...defaults};
 try{const stored=JSON.parse(localStorage.getItem(storageKey)||'{}');for(const name of Object.keys(defaults)){if(typeof stored[name]==='boolean')prefs[name]=stored[name]}}catch(_){}
 const controls={grid:'hudGridToggle',numbers:'hudNumbersToggle',reducedMotion:'hudMotionToggle'};
 function apply(){
  document.body.classList.toggle('hud-grid-off',!prefs.grid);
  document.body.classList.toggle('hud-numbers-off',!prefs.numbers);
  document.body.classList.toggle('hud-reduced-motion',prefs.reducedMotion);
  for(const [name,id] of Object.entries(controls))$(id).checked=prefs[name];
 }
 for(const [name,id] of Object.entries(controls))$(id).addEventListener('change',e=>{
  prefs[name]=e.target.checked;apply();
  try{localStorage.setItem(storageKey,JSON.stringify(prefs))}catch(_){}
 });
 apply();
 const dock=document.querySelector('.game-dock'),battle=$('battleShortcut'),collection=$('collectionShortcut'),disclosure=$('collectionDisclosure');
 function setCurrent(which){
  for(const button of dock.querySelectorAll('button')){
   if(button===which)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
 }
 battle.addEventListener('click',()=>{
  disclosure.open=false;setCurrent(battle);
  window.scrollTo({top:0,behavior:'auto'});document.querySelector('.sidebar').scrollTop=0;
 });
 collection.addEventListener('click',()=>setCurrent(collection));
 disclosure.addEventListener('toggle',()=>{if(disclosure.open||!$('panel-upgrade').hidden)setCurrent(collection);else setCurrent(battle)});
 // The existing game owns the dialogs. Mirror state for the docking highlight.
 const panels=[...document.querySelectorAll('.management-modal')];
 let lastPanel=null;
 function syncDock(){
  const shown=panels.find(panel=>!panel.hidden);
  for(const button of dock.querySelectorAll('[data-open-panel]')){
   const active=shown&&(shown.id==='panel-'+button.dataset.openPanel||
     (button.dataset.openPanel==='activities'&&['panel-farm','panel-dungeon','panel-raid'].includes(shown.id))||
     (button.dataset.openPanel==='guide'&&shown.id==='panel-tutorial'));
   button.setAttribute('aria-expanded',String(Boolean(active)));
  }
  if(!shown&&lastPanel&&(document.activeElement===document.body||document.activeElement?.closest('.management-modal[hidden]'))){
   const name=['panel-farm','panel-dungeon','panel-raid','panel-activities'].includes(lastPanel.id)?'activities':lastPanel.id==='panel-tutorial'?'guide':lastPanel.id.slice(6);
   dock.querySelector('[data-open-panel="'+name+'"]')?.focus({preventScroll:true});
  }
  if(shown?.id==='panel-upgrade')setCurrent(collection);else if(!shown&&lastPanel?.id==='panel-upgrade')setCurrent(battle);
  lastPanel=shown||null;
 }
 for(const panel of panels)new MutationObserver(syncDock).observe(panel,{attributes:true,attributeFilter:['hidden']});
 syncDock();
 // Prevent large resource totals from overflowing the compact HUD on phones.
 for(const number of document.querySelectorAll('.resource-box strong')){
  const fit=()=>{const text=number.textContent;number.title=text;number.style.fontSize='';const room=Math.max(0,number.clientWidth-2);if(room>0&&number.scrollWidth>room){const base=parseFloat(getComputedStyle(number).fontSize)||14;number.style.fontSize=Math.max(9,base*room/number.scrollWidth)+'px'}};
  new MutationObserver(fit).observe(number,{childList:true,characterData:true,subtree:true});
  if(typeof ResizeObserver==='function')new ResizeObserver(fit).observe(number.parentElement);
  fit();
 }
 // Fullscreen is progressive enhancement; not supported in some mobile browsers.
 const fullscreen=$('hudFullscreen');
 function fsLabel(){fullscreen.textContent=document.fullscreenElement?'⛶ ออกจากเต็มหน้าจอ':'⛶ เต็มหน้าจอ'}
 if(!document.fullscreenEnabled||!document.documentElement.requestFullscreen){fullscreen.hidden=true;}
 else{
  fullscreen.addEventListener('click',async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(_){fullscreen.textContent='อุปกรณ์นี้ไม่อนุญาตให้เปิดเต็มหน้าจอ';}
  });document.addEventListener('fullscreenchange',fsLabel);
 }
 // Export the latest completed local autosave, without writing or resetting it.
 $('hudBackupBtn').addEventListener('click',()=>{
  const status=$('hudBackupStatus');
  try{
   const raw=localStorage.getItem(window.AUTOCHEST_IDLE_CORE.KEY);
   if(!raw||JSON.parse(raw).version!==1){status.textContent='ยังไม่พบเซฟที่พร้อมสำรอง';return;}
   const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download='ANIME-CHEST-save-'+new Date().toISOString().slice(0,10)+'.json';
   document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   status.textContent='ส่งออกเซฟอัตโนมัติล่าสุดแล้ว';
  }catch(_){status.textContent='ไม่สามารถส่งออกเซฟได้ กรุณาลองใหม่';}
 });
})();
