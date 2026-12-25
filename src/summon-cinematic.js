/* AUTOCHEST Nexus Chronicle — presentation only. Never draws or changes rewards. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.AUTOCHEST_SUMMON_FILM=api;
})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const scenes=Object.freeze({
  R:Object.freeze({rank:1,label:'RARE',signal:'ประกายแห่งการเดินทาง',cue:350,duration:1500,glyph:'✦'}),
  SR:Object.freeze({rank:2,label:'SUPER RARE',signal:'จันทร์คู่แห่งพันธสัญญา',cue:560,duration:1900,glyph:'✧'}),
  SSR:Object.freeze({rank:3,label:'SUPER SUPER RARE',signal:'ตราทองแห่งวีรชน',cue:800,duration:2450,glyph:'◆'}),
  UR:Object.freeze({rank:4,label:'ULTRA RARE',signal:'รอยแยกแห่งดวงดาว',cue:1100,duration:3100,glyph:'✶'}),
  LR:Object.freeze({rank:5,label:'LEGENDARY RARE',signal:'สุริยุปราคาแห่งตำนาน',cue:1450,duration:3700,glyph:'✺'})
 });
 // Highest actual rarity wins; among identical rarity, prioritize a new hero.
 // Equal candidates retain original roll order. No extra random rolls.
 function spotlight(rewards,heroes){
  let best=null;
  for(const reward of rewards||[]){
   const hero=heroes[reward.id],tier=hero?.rarity;
   if(!hero||!scenes[tier])continue;
   const scene=scenes[tier];
   if(!best||scene.rank>best.scene.rank||
      (scene.rank===best.scene.rank&&reward.isNew&&!best.reward.isNew)){
    best={hero,reward,tier,scene};
   }
  }
  return best;
 }
 const markup='<div class="nexus-film-fx" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+
 '<div class="nexus-film-corners" aria-hidden="true"></div>'+
 '<div class="nexus-film-kicker">NEXUS CHRONICLE <span></span></div>'+
 '<div class="nexus-film-intro" aria-hidden="true"><div class="nexus-film-sigil"><i></i><i></i><b></b></div><p></p></div>'+
 '<div class="nexus-film-reveal"><div class="nexus-film-info"><span class="nexus-film-tier"></span><div class="nexus-film-rarity"></div><h3></h3><p></p><span class="nexus-film-status"></span></div>'+
 '<div class="nexus-film-portrait"><div class="nexus-film-placeholder" aria-hidden="true">✦</div><img alt="" decoding="async"></div></div>'+
 '<div class="nexus-film-footer"><span></span><span class="nexus-film-progress" aria-hidden="true"><i></i></span></div>';
 function play(host,pick,count,options={}){
  if(!host||!pick)return 0;
  const {hero,reward,tier,scene}=pick;
  // Fresh DOM restarts each timeline, without reflow hacks or reusable timers.
  const film=host.ownerDocument.createElement('div');
  film.className='nexus-film nexus-film--'+tier.toLowerCase();
  film.style.setProperty('--cue',scene.cue+'ms');
  film.style.setProperty('--film-duration',scene.duration+'ms');
  film.innerHTML=markup;
  const $=selector=>film.querySelector(selector);
  $('.nexus-film-kicker span').textContent='CHRONICLE / '+String(count).padStart(2,'0');
  $('.nexus-film-sigil b').textContent=scene.glyph;
  $('.nexus-film-intro p').textContent=scene.signal;
  $('.nexus-film-tier').textContent=tier;
  $('.nexus-film-rarity').textContent=scene.label;
  $('.nexus-film-info h3').textContent=hero.name;
  $('.nexus-film-info p').textContent=hero.subtitle||hero.role||hero.team||'';
  $('.nexus-film-status').textContent=reward.isNew?'ฮีโร่ใหม่ · NEW HERO':'ได้รับฮีโร่ · ACQUIRED';
  $('.nexus-film-footer>span').textContent=count>1?'ระดับสูงสุดจากการอัญเชิญ '+count+' ครั้ง':'อัญเชิญฮีโร่สำเร็จ';
  const image=$('.nexus-film-portrait img');
  const art=options.resolveAsset?options.resolveAsset(hero.images.art):hero.images.art;
  const idle=options.resolveAsset?options.resolveAsset(hero.images.idle):hero.images.idle;
  image.alt=hero.name;
  // If full artwork is unavailable, fall back to the existing idle asset, then a glyph.
  image.addEventListener('load',()=>image.classList.add('is-loaded'));
  image.addEventListener('error',()=>{
   if(image.getAttribute('src')!==idle&&idle){image.src=idle;return;}
   image.hidden=true;
  });
  image.src=art||idle||'';
  host.replaceChildren(film);
  if(options.reducedMotion)film.classList.add('nexus-film-static');
  return options.reducedMotion?0:scene.duration;
 }
 function clear(host){if(host?.firstChild)host.replaceChildren();}
 return Object.freeze({scenes,spotlight,play,clear});
});
