/* Presentation only. Battle timers and damage remain owned by the combat engine. */
(()=>{'use strict';
 const scenes=new WeakMap();
 function element(tag,klass){const n=document.createElement(tag);n.className=klass;return n;}
 function scene(arena){
  if(!arena)return null;
  let s=scenes.get(arena);
  if(s?.stage.isConnected)return s;
  const stage=element('div','sukuna-domain-stage');stage.setAttribute('aria-hidden','true');
  const veil=element('div','sukuna-domain-veil'),seal=element('div','sukuna-domain-seal'),altar=element('div','sukuna-domain-altar');
  altar.append(element('i','domain-altar-base'),element('i','domain-altar-roof'),element('i','domain-altar-beam'));
  for(let i=0;i<5;i++){const p=element('i','domain-altar-pillar');p.style.setProperty('--pillar',String(i));altar.append(p);}
  altar.append(element('i','domain-altar-core'));
  stage.append(veil,seal,altar);arena.append(stage);
  s={stage,cut:null};scenes.set(arena,s);return s;
 }
 function start(arena,actor,art,revived){
  const s=scene(arena);if(!s)return;
  s.stage.classList.add('active');s.cut?.remove();
  const cut=element('div','sukuna-domain-cutin'+(actor.side==='enemy'?' enemy':''));
  cut.setAttribute('role','status');cut.setAttribute('aria-label',revived?'ราชาคำสาปคืนชีพ กางอาณาเขต':'กางอาณาเขต');
  const panel=element('div','domain-cut-panel'),img=element('img','domain-cut-art');
  img.src=art;img.alt='';img.draggable=false;
  const words=element('div','domain-cut-words'),eyebrow=element('small','');eyebrow.textContent=revived?'ราชาคำสาป · คืนชีพ':'ราชาคำสาป';
  const title=element('strong','');title.textContent='กางอาณาเขต';const sub=element('span','');sub.textContent='ศาลเจ้าแห่งคำสาป';
  words.append(eyebrow,title,sub);panel.append(img,words);cut.append(panel);arena.append(cut);s.cut=cut;arena.classList.add('sukuna-cutscene-active');
 }
 function sync(arena,active,paused){
  if(!arena)return;
  const s=active?scene(arena):scenes.get(arena);
  if(s?.stage.isConnected)s.stage.classList.toggle('active',!!active);
  if(!paused){s?.cut?.remove();if(s)s.cut=null;arena.classList.remove('sukuna-cutscene-active');}
 }
 function clear(arena){
  if(!arena)return;
  const s=scenes.get(arena);s?.stage.remove();s?.cut?.remove();scenes.delete(arena);arena.classList.remove('sukuna-cutscene-active');
 }
 function actorAura(actor,active,immortal,spec,area,V){
  if(!actor?.node)return;
  let n=actor.node.querySelector('.sukuna-domain-aura');
  // CSS is a guaranteed persistent status marker even if custom Studio artwork is disabled.
  if(!active&&!immortal){if(n){for(const a of n.getAnimations({subtree:true}))a.cancel();n.remove();}return;}
  if(!n){n=element('span','sukuna-domain-aura');n.setAttribute('aria-hidden','true');n.append(element('i','domain-aura-ring'),element('span','domain-aura-art'));actor.node.prepend(n);}
  n.classList.toggle('immortal-aura',immortal);n.classList.toggle('domain-aura',active);
  const art=n.querySelector('.domain-aura-art'),key=immortal&&spec?JSON.stringify(spec)+':'+area.width:'';
  if(art.dataset.key!==key){art.dataset.key=key;for(const a of art.getAnimations({subtree:true}))a.cancel();art.replaceChildren();art.removeAttribute('style');
   if(immortal&&spec){const box=element('span','system-status-vfx');box.style.position='absolute';box.style.animation='none';
    const conf={...spec,mode:'point',delayMs:0,airtimeMs:0,loopFrames:true};
    const region=V.geometry(conf,area,{x:0,y:0});V.placeRegion(box,conf,region);box.style.left='calc(50% + '+region.left+'px)';box.style.top='calc(50% + '+region.top+'px)';art.append(box);}
  }
 }
 window.AUTOCHEST_SUKUNA_DOMAIN_VFX=Object.freeze({start,sync,clear,actorAura});
})();
