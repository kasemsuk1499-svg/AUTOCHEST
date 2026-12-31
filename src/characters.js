/** AUTOCHEST roster registry. Character data lives in individual files. */
(function(){'use strict';
 const HEROES=Object.create(null);
 // Per-character balancing, not class defaults. [DEF, MDEF, physical penetration, magic penetration].
 // Existing shields, immunity, dodge, revive and percentage reductions already consume durability budget.
 const DEFENSE_PROFILES=Object.freeze({
  asuna:       [17,12,.04,0], // agile rapier duelist
  kirito:      [24,17,.07,0], // dual swords and frontline endurance
  sinon:       [9,8,.14,0],   // precision sniper, fragile at close range
  lisbeth:     [22,14,.05,0], // smith armor + existing damage reduction
  deathgun:    [12,10,.18,0], // precision rifle; relies on stealth
  heathcliff:  [34,23,0,0],   // shield and existing heavy mitigation
  silica:      [11,16,0,0],   // agile beast tamer with support
  megumin:     [5,19,0,.10],  // fragile body, explosion specializes in magic
  artoria:     [29,33,.08,0], // armor, magic resistance and existing reduction
  aqua:        [9,30,0,0],    // divine magic, healing and revival
  kazuma:      [7,8,0,0],     // ordinary body; survival through immunity
  maruko:      [15,22,0,.05], // curse and life drain; already redirects damage
  mamon:       [27,14,.06,0], // sturdy melee pressure, weak to spells
  qingmei:     [14,25,0,.04], // phoenix rebirth already provides extra lives
  minato:      [13,17,.06,0], // evasion and mobility instead of armor
  itachi:      [14,27,.07,0], // fragile body, chakra techniques and control
  valle:       [18,25,0,0],   // ocean support, healing and shields
  sarah:       [36,12,.04,0], // bear physique; existing 50% magic resistance
  daisy:       [10,13,.12,0], // global sniper, cloak and execution
  mei:         [22,23,0,.04], // human guard reduces physical damage by up to 90%
  rin:         [24,30,.04,.04], // dragon dual affinity, affinity adjustments below
  madara:      [29,24,0,.06], // war stacks already grant up to 40% reduction
  subaru:      [5,5,0,0],      // R support; passive is his main value
  klein:       [19,11,0,0],   // R melee fighter, fair armor without special mitigation
  sukuna:      [30,34,0,0]    // cursed reinforcement; Cleave has its own penetration
 });

 function registerHero(unit){
  const list=HEROES;
  if(!unit||typeof unit.id!=='string'||!/^[a-z0-9_]+$/.test(unit.id))throw Error('Invalid character id');
  if(list[unit.id])throw Error('Duplicate character id '+unit.id);
  if(!unit.name||!unit.portrait)throw Error('Missing character art/name: '+unit.id);
  // Every asset slot accepts PNG, WebP or animated GIF. Allow local project paths only.
  const validAsset=p=>typeof p==='string'&&/^\.\/assets\/heroes\/[a-z0-9_-]+\/[a-zA-Z0-9_-]+\.(?:png|gif|webp)$/i.test(p);
  const images={art:unit.images?.art||unit.portrait,idle:unit.images?.idle||unit.portrait,attack:unit.images?.attack||unit.images?.idle||unit.portrait};
  if(!validAsset(unit.portrait)||Object.values(images).some(p=>!validAsset(p))||(unit.formImages&&(!validAsset(unit.formImages.idle)||!validAsset(unit.formImages.attack))))throw Error('Use local PNG/GIF/WebP images for '+unit.id);
  if(unit.visual?.attackMs!==undefined && !(Number.isFinite(unit.visual.attackMs)&&unit.visual.attackMs>=100&&unit.visual.attackMs<=5000))throw Error('attackMs must be 100-5000ms');
  if(unit.critChance!==undefined&&(!Number.isFinite(unit.critChance)||unit.critChance<0||unit.critChance>1))throw Error('Invalid critChance for '+unit.id);
  if(unit.critDamage!==undefined&&(!Number.isFinite(unit.critDamage)||unit.critDamage<1||unit.critDamage>5))throw Error('Invalid critDamage for '+unit.id);
  if(unit.traits!==undefined&&(!Array.isArray(unit.traits)||unit.traits.some(t=>typeof t!=='string'||!t.trim())))throw Error('Invalid traits for '+unit.id);
  if(unit.effect==='cloakshot'){
    for(const key of ['cloakDuration','cloakShotMultiplier','cloakCritBonus','executeThreshold','executeMultiplier'])
      if(!Number.isFinite(unit[key]))throw Error('Missing/invalid cloakshot '+key+' for '+unit.id);
    if(unit.cloakDuration<0.5||unit.cloakDuration>8||unit.cloakShotMultiplier<1||unit.cloakShotMultiplier>5||
       unit.cloakCritBonus<0||unit.cloakCritBonus>1||unit.executeThreshold<0||unit.executeThreshold>1||
       unit.executeMultiplier<1||unit.executeMultiplier>3)throw Error('Invalid cloakshot effect configuration for '+unit.id);
  }
  for(const key of ['hp','dmg','range','cool','move'])if(!(Number.isFinite(unit[key])&&unit[key]>0))throw Error('Invalid '+key+' for '+unit.id);
  if(!['นักรบ','เวท','ยิงไกล','ป้องกัน'].includes(unit.team)||!['slash','chain','triple','shield','blink','slam','cloakshot','pierce','heal','explosion','dot','firetrail','dash','forwardDash','totsuka','madara','dragonNova','fuga','passive'].includes(unit.effect)||!Number.isInteger(unit.triggerEvery)||unit.triggerEvery<=0)throw Error('Invalid hero class/skill: '+unit.id);
  if(unit.effect==='dash'&&(!(unit.skillPower>0&&unit.skillPower<=10)||!(unit.passive?.dodgeChance>=0&&unit.passive.dodgeChance<=.75)||!(unit.melee===true)))throw Error('Invalid dash configuration');
  if(unit.effect==='forwardDash'&&(!(unit.skillPower>0&&unit.skillPower<=5)||unit.melee!==true||unit.damageType!=='physical'||!(unit.forwardDash?.distanceCells>0&&unit.forwardDash.distanceCells<=4)||!(unit.forwardDash?.halfWidth>0&&unit.forwardDash.halfWidth<=80)))throw Error('Invalid forward dash configuration');
  if(unit.effect==='explosion'&&(!(unit.castSeconds>=1&&unit.castSeconds<=10)||!(unit.skillPower>0&&unit.skillPower<=20)))throw Error('Invalid explosion configuration');
  if(unit.effect==='firetrail'&&(!(unit.fireTrail?.hpRate>0&&unit.fireTrail.hpRate<=.1)||!(unit.fireTrail.duration>0&&unit.fireTrail.duration<=15)||!(unit.fireTrail.widthCells>0&&unit.fireTrail.widthCells<=6)))throw Error('Invalid fire trail');
  if(unit.cleave&&(!(unit.cleave.radius>0&&unit.cleave.radius<=500)||!(unit.cleave.power>0&&unit.cleave.power<=5)))throw Error('Invalid cleave');
  if(unit.passive?.bossMultiplier!==undefined&&!(unit.passive.bossMultiplier>=1&&unit.passive.bossMultiplier<=5))throw Error('Invalid boss multiplier');
  // Rarity tier is independent of upgrade stars and summon probability.
  if(![1,2,3,4,5].includes(unit.cost))throw Error('Invalid rarity tier for '+unit.id);
  const rarity=['','R','SR','SSR','UR','LR'][unit.cost];
  const damageType=unit.damageType??(unit.team==='เวท'?'magic':'physical');
  if(!['physical','magic'].includes(damageType))throw Error('Invalid damage type: '+unit.id);
  const profile=DEFENSE_PROFILES[unit.id]||[unit.physicalDefense??0,unit.magicDefense??0,unit.physicalPenetration??0,unit.magicPenetration??0];
  const [physicalDefense,magicDefense,physicalPenetration,magicPenetration]=profile;
  for(const n of [physicalDefense,magicDefense])if(!Number.isFinite(n)||n<0||n>100)throw Error('Invalid defense: '+unit.id);
  for(const n of [physicalPenetration,magicPenetration])if(!Number.isFinite(n)||n<0||n>1)throw Error('Invalid penetration: '+unit.id);
  list[unit.id]=Object.freeze({...unit,physicalDefense,magicDefense,physicalPenetration,magicPenetration,damageType,rarity,images:Object.freeze(images)});
 }
 window.AUTOCHEST_CHARACTERS={HEROES,registerHero};
})();
