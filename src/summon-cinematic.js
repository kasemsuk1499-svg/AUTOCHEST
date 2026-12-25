/* Nexus Gate — original story cutscenes; cosmetic RNG only, never changes a reward. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.AUTOCHEST_SUMMON_FILM=api;
})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const scenes=Object.freeze({R:{rank:1},SR:{rank:2},SSR:{rank:3},UR:{rank:4},LR:{rank:5}});
 const routes=Object.freeze({
  ritual:Object.freeze({id:'ritual',minRank:1,duration:2700}),
  echo:Object.freeze({id:'echo',minRank:1,duration:3000}),
  seals:Object.freeze({id:'seals',minRank:3,duration:3400}),
  phoenix:Object.freeze({id:'phoenix',minRank:4,duration:4100,guest:'qingmei'}),
  dragon:Object.freeze({id:'dragon',minRank:5,duration:4600,guest:'rin'})
 });
 const cast=Object.freeze(['maruko','valle','qingmei','rin']);
 function spotlight(rewards,heroes){
  let best=null;
  for(const reward of rewards||[]){
   const hero=heroes[reward.id],tier=hero?.rarity,scene=scenes[tier];
   if(!hero||!scene)continue;
   if(!best||scene.rank>best.scene.rank||(scene.rank===best.scene.rank&&reward.isNew&&!best.reward.isNew))best={hero,reward,tier,scene};
  }
  return best;
 }
 // Each route has a minimum actual result rank. A normal route can conceal every
 // rarity; the harmless cameo has the same chance at ALL ranks.
 function chooseOpening(pick,rng=Math.random){
  const rank=scenes[pick?.tier]?.rank||1;
  const roll=rng(),cameo=rng()<.35,surprise=rng()<.35;
  let route;
  if(rank===5&&roll<.60)route=routes.dragon;
  else if(rank>=4&&roll<(rank===5?.82:.58))route=routes.phoenix;
  else if(rank>=3&&roll<.86)route=routes.seals;
  else if(roll<.94&&roll>=.60)route=routes.echo;
  else route=routes.ritual;
  const fakeout=Boolean(route.guest&&surprise);
  return Object.freeze({...route,cameo,fakeout,duration:route.duration+(fakeout?300:0)});
 }
 const markup='<div class="nexus-story-sky" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+
 '<div class="nexus-story-world"><div class="nexus-story-pillars" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+
 '<div class="nexus-story-floor" aria-hidden="true"><i></i></div>'+
 '<div class="nexus-story-gate" aria-hidden="true"><div class="gate-cap"></div><div class="gate-ring"></div><div class="gate-inner"></div><div class="gate-seals"><i></i><i></i><i></i></div><div class="gate-core"></div></div>'+
 '<div class="nexus-story-actors"></div><div class="nexus-story-bolt" aria-hidden="true"></div>'+
 '<div class="nexus-story-ripples" aria-hidden="true"><i></i><i></i><i></i></div>'+
 '<div class="nexus-story-special" aria-hidden="true"><i></i><i></i><i></i></div></div>'+
 '<div class="nexus-story-flash" aria-hidden="true"></div>'+
 '<div class="nexus-story-frame" aria-hidden="true"></div>'+
 '<div class="nexus-story-header"><span>WORLD NEXUS</span><span>ประตูแห่งเจ็ดทวีป</span></div>'+
 '<div class="nexus-story-footer"><i></i></div>';
 function actor(doc,hero,id,resolveAsset,attacks=true){
  if(!hero?.images?.idle)return null;
  const el=doc.createElement('div');el.className='nexus-story-actor actor-'+id;
  el.innerHTML='<div class="actor-shadow"></div><img class="actor-idle" alt="" decoding="async">'+
   (attacks?'<img class="actor-attack" alt="" decoding="async">':'');
  const idle=el.querySelector('.actor-idle'),attack=el.querySelector('.actor-attack');
  idle.alt=hero.name;
  const load=(image,url,fallback)=>{
   if(!image)return;
   image.addEventListener('load',()=>image.classList.add('is-loaded'));
   image.addEventListener('error',()=>{if(fallback&&image.getAttribute('src')!==fallback){image.src=fallback;return;}image.hidden=true;});
   image.src=url;
  };
  const idleURL=resolveAsset(hero.images.idle);
  load(idle,idleURL,hero.images.art?resolveAsset(hero.images.art):null);
  if(attack)load(attack,resolveAsset(hero.images.attack||hero.images.idle),idleURL);
  return el;
 }
 function play(host,pick,count,options={}){
  if(!host||!pick)return 0;
  const heroes=options.heroes||{};
  const selected=options.opening||chooseOpening(pick,options.rng||Math.random);
  // Even test overrides cannot show a success cue for an incompatible result.
  const opening=selected.minRank<=pick.scene.rank?selected:chooseOpening(pick,()=>.99);
  const resolveAsset=options.resolveAsset||((url)=>url);
  const doc=host.ownerDocument,film=doc.createElement('div');
  film.className='nexus-story route-'+opening.id+(opening.cameo?' has-cameo':'')+(opening.fakeout?' fake-out':'');
  film.style.setProperty('--story-duration',opening.duration+'ms');
  film.innerHTML=markup;
  const actors=film.querySelector('.nexus-story-actors');
  const add=(id,attacks=true)=>{const el=actor(doc,heroes[id],id,resolveAsset,attacks);if(el)actors.appendChild(el);return !!el;};
  // The fixed cast is independent of the reward character and tier.
  if(!add('maruko'))return 0;
  if(opening.cameo)add('valle',false);
  if(opening.guest&&!add(opening.guest))return 0;
  host.replaceChildren(film);
  if(options.reducedMotion)film.classList.add('nexus-story-static');
  return options.reducedMotion?0:opening.duration;
 }
 // Only the lead actor is warmed on opening the gacha page; no roster-wide prefetch.
 let warm=false;
 function prewarm(heroes){
  if(warm||typeof Image==='undefined'||!heroes.maruko?.images)return;
  warm=true;
  for(const url of [heroes.maruko.images.idle,heroes.maruko.images.attack].filter(Boolean)){
   const image=new Image();image.decoding='async';image.src=url;
  }
 }
 function clear(host){if(host?.firstChild)host.replaceChildren();}
 return Object.freeze({scenes,routes,cast,spotlight,chooseOpening,play,prewarm,clear});
});
