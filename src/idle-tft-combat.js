/* TFT combat motion and projectiles for Idle (adapted from original src/game.js). */
(function(){'use strict';
 const W=760,H=775,SX=94;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const pxDist=(a,b)=>Math.hypot((a.x-b.x)*W/100,(a.y-b.y)*H/100);
 const attackRange=hero=>hero.globalRange?Math.hypot(W,H)+1:Math.max(40,Number(hero.range||1)*SX);
 const isRanged=hero=>hero?.melee!==true&&Number(hero?.range)>=1.8;
 // Berserk is derived from current HP for both sides, never stored or stacked.
 const berserkActive=(actor,hero)=>actor?.hp>0&&actor.maxHp>0&&hero?.passive?.berserkThreshold>0&&actor.hp/actor.maxHp<=hero.passive.berserkThreshold;
 const movementMultiplier=(actor,hero)=>berserkActive(actor,hero)?1+Math.max(0,Number(hero.passive.berserkMove)||0):1;
 function pursue(actor,target,hero,dt,side='ally'){
  if(!actor||!target||!hero||!Number.isFinite(dt))return {inRange:false,moved:false};
  const dx=(target.x-actor.x)*W/100,dy=(target.y-actor.y)*H/100,d=Math.hypot(dx,dy);
  const range=attackRange(hero),ranged=isRanged(hero),tolerance=meiHumanActive(actor,hero)?0:3;
  const engage=side==='enemy'&&ranged&&!hero.globalRange?Math.min(range,Math.max(165,range*.72)):range;
  const safe=ranged?Math.min(140,Math.max(96,range*.32)):0;
  const maxStep=Math.max(0,Number(hero.move)||80)*Math.max(0,dt)*movementMultiplier(actor,hero);
  let step=0,mode='hold';
  if(d>engage+tolerance+1e-8){step=Math.min(d-engage+3,maxStep);mode='approach'}
  else if(ranged&&d<safe-8&&d>.01){step=-Math.min(safe-d,maxStep*.80);mode='retreat'}
  if(Math.abs(step)>.03&&d>.01){
   const x=clamp(actor.x+dx/d*step/W*100,5.5,94.5);
   const y=clamp(actor.y+dy/d*step/H*100,8,92);
   actor.walking=Math.hypot((x-actor.x)*W/100,(y-actor.y)*H/100)>.10;
   actor.x=x;actor.y=y;
  }else actor.walking=false;
  const after=pxDist(actor,target);
  return {inRange:after<=range+(tolerance===0?1e-8:3.05),moved:actor.walking,mode,distance:after,range};
 }
 function findTarget(actor,others,clock){
  let best=null,bestDist=Infinity,taunter=null,tauntDist=Infinity;
  for(const u of others){
   if(!u||u.hp<=0||u.alive===false||(u.cloakUntil||0)>clock)continue;
   const d=pxDist(actor,u);
   if((u.tauntUntil||0)>clock&&d<tauntDist){taunter=u;tauntDist=d}
   if(d<bestDist){best=u;bestDist=d}
  }
  return taunter||best;
 }
 // A marked victim is retained even while cloaked, until it leaves combat or dies.
 function lockedTarget(actor,others){
  const u=actor.lockedTarget;
  if(u&&others.includes(u)&&u.hp>0&&u.alive!==false)return u;
  actor.lockedTarget=null;return null;
 }
 function lowestHpTarget(actor,others,clock){
  let best=null;
  for(const u of others){
   if(!u||u.hp<=0||u.alive===false||(u.cloakUntil||0)>clock)continue;
   if(!best||u.hp/u.maxHp<best.hp/best.maxHp||(u.hp/u.maxHp===best.hp/best.maxHp&&(u.hp<best.hp||(u.hp===best.hp&&pxDist(actor,u)>pxDist(actor,best)))))best=u;
  }
  return best;
 }
 function judgmentReady(hero,target){
  const p=hero?.passive,limit=target?.boss?p?.judgmentBossThreshold:p?.judgmentThreshold;
  return !!(limit>0&&target.hp>0&&target.hp/target.maxHp<=limit+1e-9);
 }
 // Cloak damage reduction ends together with the cloak.
 function cloakDamageMultiplier(actor,hero,clock){
  return (actor?.cloakUntil||0)>clock?1-clamp(hero?.passive?.cloakReduction||0,0,.95):1;
 }
 function releaseUnsupportedCloaks(units,clock,heroFor){
  // Snapshot the team's targetability before revealing any unit.
  if(units.some(u=>u&&u.hp>0&&u.alive!==false&&(u.cloakUntil||0)<=clock))return [];
  const revealed=[];
  for(const u of units){
   if(!u||u.hp<=0||u.alive===false||(u.cloakUntil||0)<=clock||!heroFor(u)?.passive?.cloakNeedsVisibleAlly)continue;
   u.cloakUntil=0;revealed.push(u);
  }
  return revealed;
 }
 function selectCombatTarget(actor,others,clock,hero){
  if(hero?.passive?.lowestHpTarget){
   if(!hero.passive.lockTarget)return lowestHpTarget(actor,others,clock);
   const locked=lockedTarget(actor,others);
   if(locked)return (locked.cloakUntil||0)>clock?null:locked;
   const victim=lowestHpTarget(actor,others,clock);
   if(victim)actor.lockedTarget=victim;
   return victim;
  }
  if(!hero?.passive?.lockTarget)return findTarget(actor,others,clock);
  const locked=lockedTarget(actor,others);
  return locked?((locked.cloakUntil||0)>clock?null:locked):findTarget(actor,others,clock);
 }
 function dashVictim(actor,others,clock,heroFor){
  const locked=lockedTarget(actor,others);
  if(locked)return (locked.cloakUntil||0)>clock?null:locked;
  return others.filter(u=>u&&u.alive!==false&&u.hp>0&&(u.cloakUntil||0)<=clock)
   .sort((a,b)=>Number(isRanged(heroFor(b)))-Number(isRanged(heroFor(a)))||pxDist(actor,b)-pxDist(actor,a))[0]||null;
 }
 function advanceShot(shot,dt){
  if(!shot.target||shot.target.hp<=0||shot.target.alive===false)return {hit:false,expired:true};
  shot.life-=dt;if(shot.life<=0)return {hit:false,expired:true};
  const d=pxDist(shot,shot.target),step=Math.max(0,shot.speed||340)*Math.max(0,dt);
  if(d<=step+9)return {hit:true,expired:true};
  if(d>0){shot.x+=(shot.target.x-shot.x)*step/d;shot.y+=(shot.target.y-shot.y)*step/d}
  return {hit:false,expired:false};
 }
 // Generic resurrection passive: resolve lethal damage before death or loot.
 function tryRevive(actor,hero,clock,alreadyUsed=false){
  const p=hero?.passive;
  if(!actor||actor.hp>0||actor.sealed||actor.finalFlameSpent||!(p?.reviveHp>0))return false;
  const used=Math.max(actor.reviveCount||0,actor.reviveUsed?1:0,Number(alreadyUsed)||0);
  const limit=Math.max(1,Math.floor(p.reviveLimit||1));
  if(used>=limit)return false;
  actor.reviveCount=used+1;actor.reviveUsed=true;
  if(p.finalFlameSeconds>0&&actor.reviveCount===limit){
   actor.hp=1;actor.finalFlameUntil=clock+p.finalFlameSeconds;actor.immortalUntil=actor.finalFlameUntil;
  }else{
   actor.hp=Math.max(1,Math.round(actor.maxHp*Math.min(1,p.reviveHp)));
   actor.immortalUntil=clock+Math.max(0,p.immortalSeconds||0);
  }
  actor.alive=true;
  return true;
 }
 // Terminal phoenix form cannot be prolonged by healing, shields or another resurrection.
 function expireFinalFlame(actor,clock){
  if(!actor?.finalFlameUntil||actor.finalFlameUntil>clock)return false;
  actor.finalFlameUntil=0;actor.finalFlameSpent=true;actor.immortalUntil=0;actor.hp=0;actor.shield=0;actor.shieldSource=null;return true;
 }
 // A caster can resurrect a fallen ally only a limited number of times per encounter.
 function reviveAlly(caster,allies,config,clock){
  if(!caster||caster.hp<=0||caster.alive===false||!(config?.reviveHp>0)||!(config?.reviveLimit>0)||(caster.supportRevives||0)>=config.reviveLimit)return null;
  const target=allies.filter(u=>u&&u!==caster&&u.side===caster.side&&u.hp<=0&&u.alive===false&&!u.sealed&&!u.finalFlameSpent&&!u.revivedByAlly&&u.maxHp>0)
   .sort((a,b)=>b.maxHp-a.maxHp)[0];
  if(!target)return null;
  caster.supportRevives=(caster.supportRevives||0)+1;
  target.revivedByAlly=true;target.hp=Math.max(1,Math.round(target.maxHp*clamp(config.reviveHp,0,1)));
  target.alive=true;target.immortalUntil=clock+Math.max(0,config.reviveImmortalSeconds||0);
  target.shield=0;target.shieldSource=null;target.castUntil=0;target.cloakUntil=0;target.ambush=false;target.walking=false;
  target.attackDown=null;target.vulnerability=null;target.remaining=.5;
  return target;
 }
 const livingHero=(allies,id,side)=>allies.find(u=>u.id===id&&u.side===side&&u.alive!==false&&u.hp>0);
 function linkedRevive(actor,hero,allies,clock){
  const p=hero?.passive;
  if(!actor||actor.hp>0||actor.sealed||!(p?.aquaReviveHp>0)||!livingHero(allies,'aqua',actor.side))return false;
  actor.hp=Math.max(1,Math.round(actor.maxHp*Math.min(1,p.aquaReviveHp)));
  actor.alive=true;actor.immortalUntil=clock+Math.max(0,p.aquaImmortalSeconds||0);
  actor.shield=0;actor.shieldSource=null;actor.attackDown=null;actor.vulnerability=null;actor.remaining=.5;
  return true;
 }
 function explosionParty(actor,allies,heroFor,assistedBy=null,defaultRest=2){
  if(actor?.id!=='megumin'||actor.hp<=0||actor.alive===false)return null;
  const kazuma=livingHero(allies,'kazuma',actor.side),aqua=livingHero(allies,'aqua',actor.side);
  if(!kazuma||!aqua){
   // The wildcard replaces exactly one absent party slot, not both or a dead deployed member.
   if(!assistedBy||!livingHero(allies,assistedBy,actor.side)||(!kazuma&&!aqua)||allies.some(u=>u.side===actor.side&&u.id===(kazuma?'aqua':'kazuma')))return null;
  }
  const rest=kazuma?heroFor(kazuma)?.passive?.explosionRestSeconds:defaultRest;
  return rest>0?{rest}:null;
 }
 const blocksExplosion=(attackerHero,targetHero)=>attackerHero?.effect==='explosion'&&targetHero?.passive?.explosionImmune===true;
 // RBD's once-per-encounter token is separate from ordinary ally/self revival.
 function subaruStart(actor,hero,team){
  const p=hero?.passive;
  if(!p?.returnByDeath||actor.subaruStarted)return false;
  actor.subaruStarted=true;
  const need=p.returnByDeathImmortal||0;
  actor.subaruImmortalNeed=need;
  const friends=team.filter(u=>u!==actor&&u.side===actor.side);
  // Solo PvE bosses must remain beatable: their team cannot meet the release condition.
  actor.subaruImmortal=!!(need&&actor.hp>0&&actor.alive!==false&&!actor.subaruReturnUsed&&(actor.side==='ally'||friends.length>=need)&&friends.filter(u=>u.hp<=0&&u.alive===false).length<need);
  return actor.subaruImmortal;
 }
 function subaruRelease(team){
  const released=[];
  for(const u of team){
   if(!u.subaruImmortal)continue;
   if(u.hp<=0||u.alive===false){u.subaruImmortal=false;continue;}
   if(team.filter(v=>v!==u&&v.side===u.side&&v.hp<=0&&v.alive===false).length>=u.subaruImmortalNeed){
    u.subaruImmortal=false;released.push(u);
   }
  }
  return released;
 }
 function subaruReturn(actor,hero,team){
  if(!hero?.passive?.returnByDeath||actor.hp>0||actor.alive!==false||actor.subaruReturnUsed)return null;
  actor.subaruReturnUsed=true;actor.subaruImmortal=false;
  const revived=[];
  for(const u of new Set(team)){
   // Hard resurrection locks still apply; ordinary prior revive limits do not block this passive.
   if(u===actor||u.side!==actor.side||u.hp>0||u.alive!==false||u.sealed||u.finalFlameSpent||!(u.maxHp>0))continue;
   Object.assign(u,{hp:u.maxHp,alive:true,revivedByAlly:true,immortalUntil:0,shield:0,shieldSource:null,castUntil:0,attackUntil:0,cloakUntil:0,ambush:false,walking:false,attackDown:null,vulnerability:null,healDown:null,healLockUntil:0,shieldDown:null,freezeUntil:0,tsukuyomiUntil:0,dots:[],remaining:.5});
   revived.push(u);
  }
  return revived;
 }
 const isImmortal=(actor,clock)=>!!(actor?.subaruImmortal&&actor.hp>0&&actor.alive!==false)||(actor?.immortalUntil||0)>clock;
 // Focus stacks are tied to the actual target object, not its character ID.
 function focusCritBonus(actor,target,hero){
  const p=hero?.passive;
  if(!(p?.focusCritStep>0))return 0;
  if(actor.focusTarget!==target){actor.focusTarget=target;actor.focusHits=0}
  else actor.focusHits=Math.min(Math.ceil(p.focusCritMax/p.focusCritStep), (actor.focusHits||0)+1);
  return Math.min(p.focusCritMax,actor.focusHits*p.focusCritStep);
 }
 // Sharingan stacks belong to the combat actor, not the current target.
 function addSharingan(actor,hero){
  const max=hero?.passive?.sharinganMax||0;if(!max)return 0;
  actor.sharinganStacks=Math.min(max,(actor.sharinganStacks||0)+1);return actor.sharinganStacks;
 }
 function sharinganBonus(actor,hero){
  const p=hero?.passive,n=Math.min(p?.sharinganMax||0,actor.sharinganStacks||0);
  return {atk:n*(p?.sharinganAtk||0),crit:n*(p?.sharinganCrit||0)};
 }
 function applyTsukuyomi(actor,target,hero,clock){
  const p=hero?.passive;
  if(!p?.tsukuyomiSeconds||!(p.sharinganMax>0)||(actor.sharinganStacks||0)<p.sharinganMax||target.boss||target.hp<=0||target.alive===false||isImmortal(target,clock))return false;
  const key=target.side==='ally'?target.id:target;
  actor.sharinganSeen??=new Set();if(actor.sharinganSeen.has(key))return false;
  if(!applyFreeze(target,p.tsukuyomiSeconds,clock))return false;
  actor.sharinganSeen.add(key);target.tsukuyomiUntil=clock+p.tsukuyomiSeconds;return true;
 }
 function markTotsukaSeal(target,hero,event){
  if(event!=='totsuka'||!hero?.passive?.totsukaSeal||target.hp>0)return false;
  target.sealed=true;return true;
 }
 // Straight piercing shot in physical board coordinates, with swept collision.
 function makePierce(actor,target){
  const x=actor.x*W/100,y=actor.y*H/100;
  let dx=(target.x-actor.x)*W/100,dy=(target.y-actor.y)*H/100;
  let len=Math.hypot(dx,dy);
  if(len<.001){dx=0;dy=actor.side==='enemy'?1:-1;len=1}
  dx/=len;dy/=len;
  const limit=Math.min(dx>0?(W-x)/dx:dx<0?-x/dx:Infinity,dy>0?(H-y)/dy:dy<0?-y/dy:Infinity);
  return {x,y,dx,dy,distance:0,limit:Math.max(0,limit),hitSet:new Set()};
 }
 // Forked piercing casts share their hit set, but each arm has independent travel.
 function makePierceSpread(actor,target,config){
  const base=makePierce(actor,target),angle=Math.atan2(base.dy,base.dx),spread=config.angleDeg*Math.PI/180;
  const hitSet=new Set(),range=config.rangeCells*W/6;
  return [-spread,spread].map(offset=>{
   const dx=Math.cos(angle+offset),dy=Math.sin(angle+offset),{x,y}=base;
   const edge=Math.min(dx>1e-9?(W-x)/dx:dx< -1e-9?-x/dx:Infinity,dy>1e-9?(H-y)/dy:dy< -1e-9?-y/dy:Infinity);
   return {x,y,dx,dy,distance:0,limit:Math.max(0,Math.min(range,edge)),hitSet,limited:true};
  });
 }
 // Fill the interior of the V with a visual-free sweeping sector.
 // Share the arm hit set so overlap never multiplies damage.
 function makePierceSpreadFill(actor,target,config,hitSet){
  const p=makePierce(actor,target);
  return {...p,limit:config.rangeCells*W/6,hitSet,sectorCos:Math.cos(config.angleDeg*Math.PI/180),limited:true};
 }
 // Instant basic attack sector: same full V geometry as the ice skill, without a projectile.
 function normalSpreadTargets(actor,target,targets,config){
  const p=makePierceSpreadFill(actor,target,config,new Set());
  return advancePierce({pierce:p,speed:p.limit,radius:0},1,[...new Set(targets)]).hits;
 }
 function advancePierce(shot,dt,targets){
  const p=shot.pierce,start=p.distance,end=Math.min(p.limit,start+Math.max(0,shot.speed*dt));
  const hits=[];
  for(const u of targets){
   if(!u||u.hp<=0||u.alive===false||p.hitSet.has(u))continue;
   const dx=u.x*W/100-p.x,dy=u.y*H/100-p.y,along=dx*p.dx+dy*p.dy,across=Math.abs(dx*p.dy-dy*p.dx);
   if(p.sectorCos!==undefined){
    const distance=Math.hypot(dx,dy);
    if(along<0||distance>p.limit+1e-8||along+1e-8<distance*p.sectorCos||distance<start-1e-8||distance>end+1e-8)continue;
    hits.push({u,along:distance});p.hitSet.add(u);continue;
   }
   if(along<0||across>shot.radius||(p.limited&&along>p.limit))continue;
   const offset=Math.sqrt(Math.max(0,shot.radius**2-across**2));
   if(along+offset<start||along-offset>end)continue;
   hits.push({u,along});p.hitSet.add(u);
  }
  hits.sort((a,b)=>a.along-b.along);p.distance=end;
  shot.x=(p.x+p.dx*end)*100/W;shot.y=(p.y+p.dy*end)*100/H;
  return {hits:hits.map(h=>h.u),expired:end>=p.limit};
 }
  // Finite, forward-only dash in logical arena pixels. The same segment drives movement and hit detection.
 function forwardDashPath(actor,target,hero,targets,fraction=1,bounds={left:5.5,right:94.5,top:8,bottom:92}){
  const from={x:actor.x,y:actor.y},cfg=hero.forwardDash;
  const deltaX=(target.x-from.x)*W/100,deltaY=(target.y-from.y)*H/100,d=Math.hypot(deltaX,deltaY);
  const dx=d>1e-6?deltaX/d:(actor.facing<0?-1:1),dy=d>1e-6?deltaY/d:0;
  const x=from.x*W/100,y=from.y*H/100;
  const left=bounds.left*W/100,right=bounds.right*W/100,top=bounds.top*H/100,bottom=bounds.bottom*H/100;
  const edge=Math.min(dx>1e-9?(right-x)/dx:dx< -1e-9?(left-x)/dx:Infinity,dy>1e-9?(bottom-y)/dy:dy< -1e-9?(top-y)/dy:Infinity);
  const distance=Math.max(0,Math.min(cfg.distanceCells*SX,edge))*clamp(Number.isFinite(fraction)?fraction:1,0,1);
  const end={x:from.x+dx*distance*100/W,y:from.y+dy*distance*100/H};
  const hits=[];
  if(distance>1e-8)for(const u of new Set(targets)){
   if(!u||u===actor||u.hp<=0||u.alive===false||u.side===actor.side)continue;
   const ux=(u.x-from.x)*W/100,uy=(u.y-from.y)*H/100,along=ux*dx+uy*dy,across=Math.abs(ux*dy-uy*dx);
   if(along>=-1e-8&&along<=distance+1e-8&&across<=cfg.halfWidth+1e-8)hits.push({u,along});
  }
  hits.sort((a,b)=>a.along-b.along);
  return {from,end,distance,hits:hits.map(h=>h.u)};
 }
 // Independent timed ground trail per cast; physical board coordinates.
 function makeFireTrail(ray,config,speed,clock,dotBonus=0){
  return {x:ray.x,y:ray.y,dx:ray.dx,dy:ray.dy,limit:ray.limit,head:0,speed,started:clock,nextTick:clock+1,
   duration:config.duration,width:config.widthCells*(W/6),rate:config.hpRate*(1+Math.max(0,dotBonus))};
 }
 function fireBounds(f,clock){
  const age=Math.max(0,clock-f.started),head=Math.min(f.head,f.limit,age*f.speed);
  const tail=Math.max(0,(age-f.duration)*f.speed);
  return {head,tail,active:head>tail+1e-7,expired:tail>f.limit+1e-7};
 }
 function fireContains(f,u,clock){
  const b=fireBounds(f,clock);if(!b.active||!u||u.hp<=0||u.alive===false)return false;
  const dx=u.x*W/100-f.x,dy=u.y*H/100-f.y,along=dx*f.dx+dy*f.dy,across=Math.abs(dx*f.dy-dy*f.dx);
  return along>=b.tail-1e-7&&along<=b.head+1e-7&&across<=f.width/2+1e-7;
 }
 function fireTicks(f,clock,targets){
  const hits=[];
  while(f.nextTick<=clock+1e-7&&f.nextTick<=f.started+f.limit/f.speed+f.duration+1e-7){
   const at=f.nextTick;f.nextTick+=1;
   for(const target of targets)if(fireContains(f,target,at))hits.push({target,power:target.maxHp*f.rate});
  }
  return hits;
 }
 // Shields refresh rather than stack indefinitely; all living teammates receive protection.
 function applyGuard(actor,allies,hero,clock){
  const g=hero?.guard;if(!g||actor.hp<=0)return [];
  const protectedUnits=[];
  for(const u of new Set([actor,...allies])){
   if(!u||u.hp<=0||u.alive===false)continue;
   const amount=Math.round(u.maxHp*(u===actor?g.selfShield:g.allyShield)*(1-debuffValue(u,'shieldDown',clock)));
   if(amount>0&&amount>=(u.shield||0))u.shieldSource=actor.id||hero.id||null;
   u.shield=Math.max(u.shield||0,amount);protectedUnits.push(u);
  }
  actor.tauntUntil=clock+g.tauntSeconds;
  return protectedUnits;
 }
 const bossDamageMultiplier=(hero,target)=>target?.boss===true?Math.max(1,hero?.passive?.bossMultiplier||1):1;
 const cleaveTargets=(target,others,radius)=>others.filter(u=>u!==target&&u.hp>0&&u.alive!==false&&pxDist(u,target)<=radius);
 // Typed armor is separate from shields and existing percentage reductions.
 const defenseMultiplier=(hero,type,penetration=0)=>100/(100+Math.max(0,Number(type==='magic'?hero?.magicDefense:hero?.physicalDefense)||0)*(1-clamp(Number(penetration)||0,0,1)));
 // Independent sources combine multiplicatively; 100% skill penetration remains 100%.
 const armorPenetration=(hero,type,skill=0)=>1-(1-clamp(Number(type==='magic'?hero?.magicPenetration:hero?.physicalPenetration)||0,0,1))*(1-clamp(Number(skill)||0,0,1));
 const incomingDamage=(raw,hero,damageType,penetration=0)=>Math.max(0,raw*defenseMultiplier(hero,damageType,penetration)*(1-clamp(hero?.passive?.damageReduction||0,0,.95))*(damageType==='magic'?1-clamp(hero?.passive?.magicResistance||0,0,1):1));
 // Timed debuffs refresh; overlapping applications retain the strongest active amount.
 function applyDebuff(target,config,clock){
  if(!target||target.hp<=0||target.alive===false||!config)return false;
  for(const k of ['attackDown','vulnerability','healDown','shieldDown']){
   const amount=clamp(config[k]||0,0,.95);if(!amount)continue;
   const prev=target[k],until=clock+config.duration;
   target[k]={amount:Math.max(prev?.until>clock?prev.amount:0,amount),until:Math.max(prev?.until||0,until)};
  }
  return true;
 }
 const debuffValue=(actor,key,clock)=>key==='healDown'&&actor?.healLockUntil>clock?1:actor?.[key]?.until>clock?actor[key].amount:0;
 const attackBuff=(actor,clock)=>debuffValue(actor,'attackUp',clock)+debuffValue(actor,actor?.damageType==='magic'?'magicAttackUp':'physicalAttackUp',clock);
 const outgoingMultiplier=(actor,clock)=>(1-debuffValue(actor,'attackDown',clock))*(1+attackBuff(actor,clock));
 const attackInterval=(actor,base,clock)=>base/(1+debuffValue(actor,'speedUp',clock));
 const vulnerabilityMultiplier=(actor,clock)=>1+debuffValue(actor,'vulnerability',clock);
 const healDownDamageMultiplier=(hero,target,clock)=>1+(debuffValue(target,'healDown',clock)>0?Math.max(0,hero?.passive?.bonusVsHealDown||0):0);
 const boostedDebuff=(config,bonus=0)=>config?.healDown?{...config,healDown:Math.min(.95,config.healDown*(1+Math.max(0,bonus)))}:config;
 // Healing only affects living units; priority is lowest percentage HP.
 function healWeakest(allies,count,amount,clock=0,healPower=0){
  const units=[...new Set(allies)].filter(u=>u&&u.alive!==false&&u.hp>0&&!u.finalFlameUntil&&u.maxHp>u.hp)
   .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,count);
  return units.map(u=>{
   const healed=Math.min(u.maxHp-u.hp,Math.max(0,Math.round(amount(u)*(1+Math.max(0,healPower))*(1-debuffValue(u,'healDown',clock)))));
   u.hp+=healed;return {unit:u,healed};
  });
 }
 function applySupport(allies,config,clock,healPower=0){
  const units=[...new Set(allies)].filter(u=>u&&u.hp>0&&u.alive!==false);
  const healed=healWeakest(units,config.healTargets,u=>u.maxHp*config.healHp,clock,healPower);
  for(const u of units)for(const k of ['attackUp','physicalAttackUp','magicAttackUp','speedUp','critUp','critDamageUp']){
   if(k==='physicalAttackUp'&&u.damageType==='magic'||k==='magicAttackUp'&&u.damageType!=='magic')continue;
   const amount=clamp(config[k]||0,0,1);if(!amount)continue;
   const prev=u[k];u[k]={amount:Math.max(prev?.until>clock?prev.amount:0,amount),until:Math.max(prev?.until||0,clock+config.duration)};
  }
  return {healed,units};
 }
 // DOT stacks independently when enabled by the caster; otherwise refresh per source.
 function applyDot(target,source,p,clock){
  if(!target||target.hp<=0||target.alive===false||!(p?.dotPower>0)||!(p?.dotTicks>0))return false;
  const same=d=>d.source===source||(source.side==='ally'&&d.source.side==='ally'&&d.source.id===source.id);
  const existing=(target.dots||[]).find(same);
  const config={source,power:source.atk*p.dotPower,pierceShield:p.dotPierceShield===true,freezeSeconds:Math.max(0,p.dotFreezeSeconds||0)};
  // A reapplication updates damage without postponing completion of the active curse.
  if(existing&&!p.dotStack){Object.assign(existing,config);return true;}
  (target.dots||(target.dots=[])).push({...config,left:Math.min(30,Math.floor(p.dotTicks)),next:clock+1});return true;
 }
 function dueDots(target,clock){
  const due=[];
  for(const dot of target.dots||[])while(dot.left>0&&dot.next<=clock+1e-9){dot.left--;due.push({source:dot.source,power:dot.power,pierceShield:dot.pierceShield,freezeSeconds:dot.left===0?dot.freezeSeconds:0});dot.next++;}
  if(target.dots)target.dots=target.dots.filter(d=>d.left>0);
  return due;
 }
 const isFrozen=(actor,clock)=>(actor?.freezeUntil||0)>clock;
 function applyFreeze(target,seconds,clock){
  if(!target||target.hp<=0||target.alive===false||isImmortal(target,clock)||!(seconds>0))return false;
  target.freezeUntil=Math.max(target.freezeUntil||0,clock+seconds);target.walking=false;return true;
 }
 // Split after original target mitigation; transferred damage never redirects again.
 function splitMagicDamage(target,allies,heroFor,clock,raw){
  const total=Math.max(0,Math.round(raw));
  if(target.damageType!=='magic'||!total)return {target:total,guard:null,redirected:0};
  const eligible=allies.filter(u=>u!==target&&u.side===target.side&&u.alive!==false&&u.hp>0&&!isImmortal(u,clock)&&heroFor(u)?.passive?.magicGuard>0)
   .sort((a,b)=>heroFor(b).passive.magicGuard-heroFor(a).passive.magicGuard||b.hp-a.hp);
  const guard=eligible[0]||null,redirected=guard?Math.round(total*clamp(heroFor(guard).passive.magicGuard,0,.95)):0;
  return {target:total-redirected,guard,redirected};
 }
 // One integer damage transaction supplies both HP/shield state and combat text.
 // Mei's rapid attacks are instantaneous DOT ticks, not queued per-hit timers.
 // A finite straight strike, measured in the same logical pixels as attackRange.
 function meiPierceLine(actor,target,hero,targets){
  const ray=makePierce(actor,target),limit=Math.min(attackRange(hero),ray.limit),radius=hero.passive.humanPierceRadius||22;
  const hits=[];
  for(const u of new Set(targets)){
   if(!u||u===actor||u.hp<=0||u.alive===false||u.side===actor.side)continue;
   const dx=u.x*W/100-ray.x,dy=u.y*H/100-ray.y;
   const along=dx*ray.dx+dy*ray.dy,across=Math.abs(dx*ray.dy-dy*ray.dx);
   if(along< -1e-8||along>limit+1e-8||across>radius+1e-8||Math.hypot(dx,dy)>attackRange(hero)+1e-8)continue;
   hits.push({unit:u,along});
  }
  hits.sort((a,b)=>a.along-b.along);
  return {end:{x:(ray.x+ray.dx*limit)*100/W,y:(ray.y+ray.dy*limit)*100/H},hits:hits.map(h=>h.unit)};
 }
 function meiHumanActive(actor,hero){return !!hero?.passive?.humanTickSeconds&&!actor?.tigerUntil;}
 function meiAttackBase(actor,hero,base){
  return meiHumanActive(actor,hero)?Math.max(.08,base*hero.passive.humanTickSeconds/hero.cool):base;
 }
 function meiDotPower(actor,hero){
  const p=hero.passive;return p.humanDotBase+Math.min(p.humanStackCap,actor.meiStacks||0)*p.humanDotPerStack;
 }
 function meiGuardActive(actor,clock){return !actor?.tigerUntil&&(actor?.meiGuardUntil||0)>clock;}
 function meiPhysicalMultiplier(actor,hero,damageType,clock){
  if(damageType!=='physical')return 1;
  const p=hero?.passive;
  const permanent=p?.meiPermanentPhysicalReduction||0,guard=meiGuardActive(actor,clock)?p?.humanPhysicalReduction||0:0;
  return 1-clamp(Math.max(permanent,guard),0,1);
 }
 function meiHumanHit(actor,hero,clock,force=false){
  const p=hero?.passive;if(!meiHumanActive(actor,hero)||actor.hp<=0||actor.alive===false)return {gain:0,activated:false};
  actor.meiStacks=Math.min(p.humanStackCap,(actor.meiStacks||0)+1);
  actor.meiCharge=(actor.meiCharge||0)+1;
  const shield=Math.max(0,actor.shield||0);
  const gain=Math.max(0,Math.min(Math.round(actor.maxHp*p.humanShieldRate*(1-debuffValue(actor,'shieldDown',clock))),Math.round(actor.maxHp*p.humanShieldCap)-shield));
  if(gain){actor.shield=shield+gain;actor.shieldSource=actor.id;}
  const activated=force||actor.meiCharge>=p.humanGuardHits;
  if(activated){actor.meiCharge=0;actor.meiGuardUntil=clock+p.humanGuardSeconds;actor.tauntUntil=Math.max(actor.tauntUntil||0,actor.meiGuardUntil);if(p.humanTransformSkills>0)actor.meiSkillStacks=Math.min(p.humanTransformSkills,(actor.meiSkillStacks||0)+1);}
  return {gain,activated,transformReady:p.humanTransformSkills>0&&(actor.meiSkillStacks||0)>=p.humanTransformSkills};
 }
 function resetMeiHuman(actor){actor.meiStacks=0;actor.meiCharge=0;actor.meiGuardUntil=0;actor.meiSkillStacks=0;}
 function beginTigerForm(actor,hero,clock,fromSkill=false){
 const p=hero?.passive;
 if(!actor||actor.tigerUntil||actor.alive===false||!(p?.tigerFormSeconds>0))return false;
 if(fromSkill){
  if(actor.hp<=0||!(p.humanTransformSkills>0)||(actor.meiSkillStacks||0)<p.humanTransformSkills)return false;
  resetMeiHuman(actor);actor.tigerFromSkill=true;actor.tigerUntil=clock+p.tigerFormSeconds;actor.tigerBaseHp=actor.maxHp;
  // Active shift keeps current/max HP, debuffs and the independent death-revive charge.
  const gain=Math.max(0,Math.round(actor.maxHp*p.humanTransformShieldRate*(1-debuffValue(actor,'shieldDown',clock))));
  actor.tigerTempShield=gain;actor.shield=Math.max(0,actor.shield||0)+gain;if(gain)actor.shieldSource=actor.id;
  actor.tauntUntil=actor.tigerUntil;actor.attackUntil=0;actor.attacks=0;actor.remaining=0;return true;
 }
 if(actor.hp>0||actor.tigerUsed)return false;
 actor.tigerFromSkill=false;
 resetMeiHuman(actor);actor.tigerUsed=true;actor.tigerUntil=clock+p.tigerFormSeconds;actor.tigerBaseHp=Math.max(1,actor.maxHp);
 actor.maxHp=Math.round(actor.tigerBaseHp*(1+p.tigerHpBonus));actor.hp=actor.maxHp;
 actor.tigerTempShield=Math.round(actor.tigerBaseHp*p.tigerShieldRate);actor.shield=actor.tigerTempShield;actor.shieldSource=actor.id;actor.alive=true;
 actor.tauntUntil=actor.tigerUntil;actor.sealed=false;actor.immortalUntil=0;actor.finalFlameUntil=0;actor.finalFlameSpent=false;
 actor.castUntil=0;actor.exhausted=false;actor.attackUntil=0;actor.attacks=0;actor.remaining=0;actor.healLockUntil=0;return true;
}
function endTigerForm(actor){
 if(!actor?.tigerUntil)return false;
 const base=Math.max(1,actor.tigerBaseHp||actor.maxHp);
 actor.hp=actor.hp>0?Math.max(1,Math.min(base,Math.round(actor.hp/actor.maxHp*base))):0;
 actor.maxHp=base;actor.shield=Math.max(0,(actor.shield||0)-(actor.tigerTempShield||0));if(!actor.shield)actor.shieldSource=null;
 actor.tigerUntil=0;actor.tigerFromSkill=false;actor.tigerBaseHp=0;actor.tigerTempShield=0;actor.tauntUntil=0;actor.attackUntil=0;return true;
}
function prepareTigerBite(target,hero,clock){
 const p=hero?.passive;if(!target||target.hp<=0||target.alive===false||!p?.tigerBiteHp||isImmortal(target,clock))return 0;
 const before=target.hp;target.hp=Math.min(before,Math.max(1,Math.floor(target.maxHp*p.tigerBiteHp)));
 target.healLockUntil=Math.max(target.healLockUntil||0,clock+p.tigerHealLockSeconds);return before-target.hp;
}
function resolveDamage(target,raw,pierceShield=false){
  const total=Math.max(0,Math.round(raw)),hpBefore=Math.max(0,Math.round(target.hp||0));
  const shieldBefore=Math.max(0,Math.round(target.shield||0));
  const bypass=pierceShield===true?total:Math.round(total*clamp(Number(pierceShield)||0,0,1));
  const absorbed=Math.min(shieldBefore,total-bypass);
  const damage=Math.min(hpBefore,total-absorbed);
  target.shield=shieldBefore-absorbed;target.hp=hpBefore-damage;
 if(target.madaraShield)target.madaraShield=Math.max(0,target.madaraShield-absorbed);
 if(target.tigerUntil)target.tigerTempShield=Math.max(0,(target.tigerTempShield||0)-absorbed);
  if(!target.shield)target.shieldSource=null;
  return {damage,absorbed,total};
 }
 // Six successful attack actions, independent of generic charge and star tier.
 const SUKUNA_SEQUENCE=Object.freeze([0,0,1,1,2,3]);
 function sukunaDomainActive(actor,clock){return (actor?.sukunaDomainUntil||0)>clock;}
 function sukunaStartDomain(actor,hero,clock){
  actor.sukunaCombo=0;actor.sukunaStep=0;actor.sukunaCasts=0;actor.lastDomainAttack=null;actor.sukunaDomainUntil=clock+(hero.passive.domainSeconds||15);
 }
 function sukunaRegisterFuga(actor,hero,clock){
  if(!hero.passive.domainCasts||sukunaDomainActive(actor,clock)||actor.hp<=0||actor.alive===false)return false;
  actor.sukunaCasts=(actor.sukunaCasts||0)+1;
  if(actor.sukunaCasts<hero.passive.domainCasts)return false;
  sukunaStartDomain(actor,hero,clock);return true;
 }
 function sukunaTryRevive(actor,hero,clock,used=false){
  if(!hero?.passive?.domainRevive||actor.hp>0||actor.sealed||actor.sukunaRevived||used)return false;
  actor.sukunaRevived=true;actor.hp=1;actor.alive=true;
  sukunaStartDomain(actor,hero,clock);actor.immortalUntil=Math.max(actor.immortalUntil||0,actor.sukunaDomainUntil);return true;
 }
 // Home toward the living target; if it dies, finish travelling to its last position.
 function advanceFugaShot(shot,dt){
  if(shot.target?.hp>0&&shot.target.alive!==false){shot.destination={x:shot.target.x,y:shot.target.y};}
  const dest=shot.destination,d=pxDist(shot,dest),step=shot.speed*Math.max(0,dt);
  if(d<=step||d<.001){shot.x=dest.x;shot.y=dest.y;return {hit:true,expired:true};}
  shot.x+=(dest.x-shot.x)*step/d;shot.y+=(dest.y-shot.y)*step/d;
  shot.life-=dt;return {hit:false,expired:shot.life<=0};
 }
 function sukunaGauge(actor,hero){
  const need=SUKUNA_SEQUENCE.length;
  return {count:Math.min(need,Math.max(0,Math.floor(actor.sukunaCombo||0))),need};
 }
 function sukunaAction(actor,hero,allowFuga=true){
  const g=sukunaGauge(actor,hero);
  if(g.count>=g.need&&allowFuga){actor.sukunaCombo=0;actor.sukunaStep=0;return {fuga:true,power:hero.skillPower};}
  const index=g.count<g.need?g.count:Math.max(0,Math.floor(actor.sukunaStep||0))%g.need;
  const step=SUKUNA_SEQUENCE[index];
  actor.sukunaStep=(index+1)%g.need;
  actor.sukunaCombo=Math.min(g.need,g.count+1);
  return {...sukunaSlash(hero,step),ready:g.count<g.need&&actor.sukunaCombo===g.need};
 }
 function sukunaSlash(hero,step){
  const p=hero.passive;
  return {step,event:['sukunaDismantle','sukunaDouble','sukunaCleave','sukunaSlaughter'][step],
   name:['Dismantle','Double Slash','Cleave','Slaughter'][step],
   area:step===3,hits:[1,2,1,p.slaughterHits][step],power:[1,.75,1.8,.6][step],penetration:step===2?p.cleavePenetration:0};
 }
 // One unbiased roll per attack action, applied to the entire domain. No combo or Fuga charge.
 function sukunaDomainAction(hero,rng=Math.random){
  const step=Math.min(3,Math.max(0,Math.floor(rng()*4)));
  return {...sukunaSlash(hero,step),area:true,domain:true};
 }
 // Only landed hits count, including damage to a shield. Normal healing rules
 // still apply: healing reduction, heal power, alive check, and max HP.
 function sukunaDomainHeal(actor,hero,landed,clock,healPower=0){
  const rate=hero?.passive?.domainHealPerHit||0;
  if(!sukunaDomainActive(actor,clock)||!rate||landed<=0)return [];
  return healWeakest([actor],1,u=>u.maxHp*rate*landed,clock,healPower);
 }
 // Slaughter's visible stroke envelope: the sprite's nontransparent peak spans
 // ~74% width and ~60% height of a cell. Use the same logical arena for display
 // and collision, so zoom, mobile and background simulation cannot change range.
 function sukunaSlaughterRegion(from,to,spec={}){
  const f=W/540,dx=(to.x-from.x)*W/100,dy=(to.y-from.y)*H/100;
  const heading=Math.hypot(dx,dy)>.001?Math.atan2(dx,-dy):0;
  const c=Math.cos(heading),s=Math.sin(heading),ox=(spec.offsetX||0)*f,oy=(spec.offsetY||0)*f;
  const size=clamp(Number(spec.size)||250,16,400),sx=clamp(Number(spec.scaleX)||3,.1,5),sy=clamp(Number(spec.scaleY)||1,.1,5);
  return {left:to.x*W/100+ox*c-oy*s,top:to.y*H/100+ox*s+oy*c,width:size*f*sx,height:size*f*sy,angle:(Number(spec.rotation)||0)+heading*180/Math.PI};
 }
 function sukunaSlaughterTargets(foes,region){
  const r=region.angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  return foes.filter(u=>{
   if(!u||u.hp<=0||u.alive===false)return false;
   const dx=u.x*W/100-region.left,dy=u.y*H/100-region.top;
   return Math.abs(dx*c+dy*s)<=region.width*.37&&Math.abs(-dx*s+dy*c)<=region.height*.30;
  });
 }
 window.AUTOCHEST_TFT_COMBAT=Object.freeze({subaruStart,subaruRelease,subaruReturn,sukunaDomainActive,sukunaStartDomain,sukunaRegisterFuga,sukunaTryRevive,advanceFugaShot,sukunaGauge,sukunaAction,sukunaDomainAction,sukunaDomainHeal,sukunaSlaughterRegion,sukunaSlaughterTargets,defenseMultiplier,armorPenetration,W,H,SX,pxDist,attackRange,isRanged,berserkActive,movementMultiplier,pursue,findTarget,lockedTarget,selectCombatTarget,lowestHpTarget,judgmentReady,cloakDamageMultiplier,releaseUnsupportedCloaks,dashVictim,advanceShot,tryRevive,expireFinalFlame,reviveAlly,livingHero,linkedRevive,explosionParty,blocksExplosion,isImmortal,focusCritBonus,addSharingan,sharinganBonus,applyTsukuyomi,markTotsukaSeal,makePierce,makePierceSpread,makePierceSpreadFill,normalSpreadTargets,advancePierce,forwardDashPath,makeFireTrail,fireBounds,fireContains,fireTicks,applyGuard,incomingDamage,bossDamageMultiplier,cleaveTargets,applyDebuff,debuffValue,attackBuff,outgoingMultiplier,vulnerabilityMultiplier,healDownDamageMultiplier,boostedDebuff,attackInterval,healWeakest,applySupport,applyDot,dueDots,isFrozen,applyFreeze,splitMagicDamage,meiPierceLine,meiHumanActive,meiAttackBase,meiDotPower,meiGuardActive,meiPhysicalMultiplier,meiHumanHit,resetMeiHuman,beginTigerForm,endTigerForm,prepareTigerBite,resolveDamage});
})();
