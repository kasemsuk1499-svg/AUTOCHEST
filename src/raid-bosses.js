/* Raid-only actors: deliberately non-enumerable in the shared lookup, never enter summons/floors. */
(function(){'use strict';
 const asset='./assets/raid/milim/',fxRoot='./assets/effects/milim/';
 const fx=(name,cols,size,ms,extra={})=>({src:fxRoot+name+'.webp',cols,rows:1,frames:cols,size,ms,...extra});
 const milim=Object.freeze({id:'raid_milim',name:'มิลิม',subtitle:'จอมมารแห่งการทำลายล้าง',team:'เวท',role:'RAID BOSS',rarity:'UR',cost:4,damageType:'magic',
  hp:22000,dmg:350,range:4.2,cool:1.65,move:105,critChance:.10,critDamage:1.5,
  physicalDefense:28,magicDefense:34,physicalPenetration:.08,magicPenetration:.08,
  effect:'raidMilim',skill:'Dragon Destruction',skillPower:2.2,triggerEvery:3,passive:{},col:'#fb479f',e:'🐉',
  portrait:asset+'idle.webp',images:{idle:asset+'idle.webp',attack:asset+'attack.webp',art:asset+'idle.webp'},
  visual:{scale:1,attackMs:650,modelScaleDefaults:{idle:1,attack:1.40},layout:{raidWave:'beam'},fxLabels:{projectile:'Energy Shot · กระสุนโจมตีปกติ',hit:'Energy Impact · กระสุนกระทบ',raidWave:'Dragon Wave · ลำแสงมังกร',raidBurst:'Ground Burst · ระเบิดพื้น',raidBarrier:'Dragon Barrier · เปิดโล่',shield:'Dragon Barrier · ตอนโล่ถูกโจมตี',raidMeteor:'Dragon Meteor · อุกกาบาต',raidAura:'Ultimate Aura · คลั่งพลัง'},fx:{
   projectile:fx('energy_shot',6,95,450),hit:fx('ground_burst',5,100,450),
   raidWave:fx('dragon_wave',5,280,700,{mode:'beam'}),raidBurst:fx('ground_burst',5,180,650),
   raidBarrier:fx('barrier',4,240,900),shield:fx('barrier',4,180,600),
   raidMeteor:fx('meteor',6,210,850),raidAura:fx('ultimate_aura',5,300,1200)
  }}
 });
 Object.defineProperty(window.AUTOCHEST_CHARACTERS.HEROES,milim.id,{value:milim,enumerable:false,configurable:false});
 // Second live raid encounter: physical area damage.
 const saitamaAsset='./assets/raid/saitama/',saitamaFx='./assets/effects/saitama/';
 const sf=(name,size,ms,extra={})=>({src:saitamaFx+name+'.webp',cols:5,rows:1,frames:5,size,ms,...extra});
 const saitama=Object.freeze({id:'raid_saitama',name:'ไซตามะ',subtitle:'ผู้ท้าชิงหมัดทะลวง',team:'กายภาพ',role:'RAID BOSS',rarity:'UR',cost:4,damageType:'physical',
  hp:22000,dmg:350,range:1.25,cool:1.65,move:105,critChance:.10,critDamage:1.5,
  physicalDefense:34,magicDefense:28,physicalPenetration:.08,magicPenetration:.08,
  effect:'raidSaitama',skill:'Serious Punch',passive:{},col:'#e7a34a',e:'✊',
  portrait:saitamaAsset+'idle.webp',images:{idle:saitamaAsset+'idle.webp',attack:saitamaAsset+'attack.webp',art:saitamaAsset+'idle.webp'},
  visual:{scale:1,attackMs:550,modelScaleDefaults:{idle:1,attack:1},layout:{saitamaRapid:'beam',saitamaShockwave:'beam',saitamaSerious:'beam'},
   fxLabels:{hit:'Normal Punch · หมัดปกติ',saitamaRapid:'Rapid Punch · หมัดรัว',saitamaShockwave:'Shockwave · คลื่นแรงอัด',saitamaGround:'Ground Impact · กระแทกพื้น',saitamaSerious:'Serious Punch · หมัดเอาจริง',saitamaAura:'Ultimate Aura · โหมดเอาจริง'},
   fx:{hit:sf('normal_punch',192,420),saitamaRapid:sf('rapid_punch',180,550,{thickness:142,orientation:'horizontal'}),saitamaShockwave:sf('shockwave',220,650,{thickness:130,orientation:'horizontal'}),saitamaGround:sf('ground_impact',262,750),saitamaSerious:sf('serious_punch',350,900,{thickness:255,orientation:'horizontal'}),saitamaAura:sf('ultimate_aura',326,1100)}
  }
 });
 Object.defineProperty(window.AUTOCHEST_CHARACTERS.HEROES,saitama.id,{value:saitama,enumerable:false,configurable:false});
 const imuAsset='./assets/raid/imu/',imuFx='./assets/effects/imu/';
 const imf=(name,size,ms,extra={})=>({src:imuFx+name+'.webp',cols:5,rows:1,frames:5,size,ms,...extra});
 const imu=Object.freeze({id:'raid_imu',name:'อิม',subtitle:'ผู้ปกครองแห่งเงา',team:'เวท',role:'RAID BOSS',rarity:'UR',cost:4,damageType:'magic',
  hp:22000,dmg:350,range:3.2,cool:1.65,move:100,critChance:.10,critDamage:1.5,physicalDefense:36,magicDefense:36,physicalPenetration:.08,magicPenetration:.08,
  effect:'raidImu',skill:'Sovereign Aura',passive:{},col:'#bb335f',e:'👁',
  portrait:imuAsset+'idle.webp',images:{idle:imuAsset+'idle.webp',attack:imuAsset+'attack.webp',art:imuAsset+'idle.webp'},
  visual:{scale:1,attackMs:650,modelScaleDefaults:{idle:1,attack:1},layout:{imuSpear:'beam',imuAura:'field'},
   fxLabels:{hit:'Shadow Impact · พลังเงา',imuSpear:'Void Spear · หอกเงา',imuPrison:'Shadow Prison · วงจองจำ',imuBarrier:'Royal Barrier · ม่านบล็อก',imuCounter:'Retaliation · สวนกลับ',imuAura:'Sovereign Aura · อาณาเขต'},
   fx:{hit:imf('shadow_impact',156,520),imuSpear:imf('void_spear',220,650,{thickness:105,orientation:'horizontal'}),imuPrison:imf('shadow_prison',215,850),imuBarrier:imf('barrier',235,900),imuCounter:imf('retaliation',215,650),imuAura:imf('sovereign_aura',350,1150,{mode:'field'})}
  }
 });
 Object.defineProperty(window.AUTOCHEST_CHARACTERS.HEROES,imu.id,{value:imu,enumerable:false,configurable:false});
 const b={milim:{id:milim.id,set:'milim',name:milim.name,arena:asset+'arena.webp',time:120,available:true},saitama:{id:saitama.id,name:'ไซตามะ',set:'saitama',arena:saitamaAsset+'arena.webp',time:120,available:true,studioAvailable:true},imu:{id:imu.id,name:imu.name,set:'imu',arena:imuAsset+'arena.webp',time:120,available:true,studioAvailable:true}};
 window.AUTOCHEST_RAID=Object.freeze(b);
})();
