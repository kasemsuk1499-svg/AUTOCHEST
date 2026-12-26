/* One shared audio bank for Idle and Adventure. No character-specific tracks.
   Audio is an optional UI preference, independent of the save and battle clock. */
(()=>{'use strict';
 const key='AUTOCHEST_AUDIO_V1',defaults={enabled:true,music:30,sfx:45,combat:true};
 let prefs={...defaults},ctx=null,music=null,gain=null,unlocked=false,loading=null;
 const themes=Object.freeze({menu:'nexus-theme',battle:'nexus-battle',boss:'nexus-boss',dungeon:'nexus-dungeon'});
 let scene='menu',track=null;
 const buffers=new Map(),active=new Set(),last=new Map();
 const files={menu:'menu',upgrade:'upgrade',summon:'summon',coin:'coin',hit:'hit'};
 const interval={menu:140,upgrade:700,summon:1100,coin:500,hit:200};
 const combat=new Set(['hit','coin']);
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  for(const k of ['enabled','combat'])if(typeof saved[k]==='boolean')prefs[k]=saved[k];
  for(const k of ['music','sfx'])if(Number.isFinite(saved[k]))prefs[k]=Math.min(100,Math.max(0,saved[k]));
 }catch(_){}
 const base=new URL('./assets/audio/',document.baseURI);
 function apply(){
  document.querySelectorAll('[data-audio-setting]').forEach(n=>{const k=n.dataset.audioSetting;if(n.type==='checkbox')n.checked=prefs[k];else n.value=prefs[k]});
  document.querySelectorAll('[data-audio-value]').forEach(n=>n.textContent=prefs[n.dataset.audioValue]+'%');
  document.querySelectorAll('[data-audio-toggle]').forEach(n=>{n.textContent=prefs.enabled?'♪ เสียงเปิด':'♪ เสียงปิด';n.setAttribute('aria-pressed',String(prefs.enabled));});
  if(gain)gain.gain.value=prefs.enabled?prefs.sfx/100:0;
  syncMusic();
  if(!prefs.enabled||!prefs.sfx||document.hidden)stopAll();
 }
 // One lazy HTMLAudioElement: never decode or play all themes in parallel.
 function syncMusic(){
  if(!unlocked||document.hidden||!prefs.enabled||!prefs.music){music?.pause();return;}
  if(!music){music=new Audio();music.loop=true;music.preload='none';}
  music.volume=prefs.music/100;
  if(track!==scene){music.pause();music.src=new URL(themes[scene]+'.ogg?v=1',base).href;track=scene;}
  if(music.paused)music.play().catch(()=>{});
 }
 function setScene(next){
  if(!Object.hasOwn(themes,next)||next===scene)return;
  scene=next;syncMusic();
 }
 function stopAll(){for(const s of active){try{s.stop();}catch(_){}}active.clear();}
 function loadBank(){
  if(!ctx||loading)return;
  loading=Promise.allSettled(Object.entries(files).map(async([k,f])=>{
   const r=await fetch(new URL(f+'.ogg?v=1',base));if(!r.ok)throw Error('Audio unavailable');const b=await ctx.decodeAudioData(await r.arrayBuffer());buffers.set(k,b);
  }));
 }
 function unlock(){
  if(!prefs.enabled||document.hidden)return;
  unlocked=true;
  if(!ctx){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){ctx=new AC();gain=ctx.createGain();gain.connect(ctx.destination);loadBank();}}catch(_){}}
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  apply();
 }
 function play(name){
  if(!prefs.enabled||!prefs.sfx||!unlocked||document.hidden||(combat.has(name)&&!prefs.combat)||!ctx||ctx.state!=='running'||!buffers.has(name))return false;
  const now=performance.now();
  if(now-(last.get(name)??-Infinity)<(interval[name]||150)||active.size>=4)return false;
  // Hit/coin are quieter than the intentional menu and progression sounds.
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buffers.get(name);g.gain.value=name==='hit'?.42:name==='coin'?.55:name==='menu'?.46:.8;
  s.connect(g);g.connect(gain);active.add(s);last.set(name,now);
  s.onended=()=>{active.delete(s);s.disconnect();g.disconnect();};
  try{s.start();return true;}catch(_){active.delete(s);s.disconnect();g.disconnect();return false;}
 }
 function change(k,value){
  if(!(k in defaults))return;if(k==='music'||k==='sfx')value=Math.max(0,Math.min(100,Number(value)||0));else value=!!value;
  prefs[k]=value;try{localStorage.setItem(key,JSON.stringify(prefs));}catch(_){}
  if(k==='enabled'&&value)unlock();else apply();
 }
 document.addEventListener('pointerdown',e=>{if(e.isTrusted&&!unlocked)unlock();},true);
 document.addEventListener('keydown',e=>{if(e.isTrusted&&!unlocked)unlock();},true);
 document.addEventListener('click',e=>{
  const toggle=e.target.closest('[data-audio-toggle]');if(toggle){change('enabled',!prefs.enabled);return;}
  const b=e.target.closest('button,a,summary');if(b&&!b.disabled&&!b.closest('[data-audio-setting]'))play('menu');
 });
 document.addEventListener('input',e=>{const n=e.target.closest('[data-audio-setting]');if(n)change(n.dataset.audioSetting,n.type==='checkbox'?n.checked:n.value)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAll();if(ctx?.state==='running')ctx.suspend().catch(()=>{});}else if(unlocked&&prefs.enabled&&ctx?.state==='suspended')ctx.resume().catch(()=>{});apply();});
 window.addEventListener('storage',e=>{if(e.key!==key||!e.newValue)return;try{const p=JSON.parse(e.newValue);for(const k of ['enabled','combat'])if(typeof p[k]==='boolean')prefs[k]=p[k];for(const k of ['music','sfx'])if(Number.isFinite(p[k]))prefs[k]=Math.min(100,Math.max(0,p[k]));apply();}catch(_){}});
 document.addEventListener('DOMContentLoaded',()=>{
  const header=document.querySelector('.adv-header');if(header){const n=document.createElement('button');n.type='button';n.className='adv-audio-button';n.dataset.audioToggle='';header.append(n);}apply();
 });
 // Expose the single event interface; status contains no user account data.
 window.AUTOCHEST_AUDIO=Object.freeze({play,setScene,status:()=>({enabled:prefs.enabled,music:prefs.music,sfx:prefs.sfx,combat:prefs.combat,unlocked,scene,track,loaded:buffers.size,active:active.size,musicPlaying:!!music&&!music.paused})});
})();
