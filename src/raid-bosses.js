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
 const b={milim:{id:milim.id,set:'milim',name:milim.name,arena:asset+'arena.webp',time:120,available:true},saitama:{name:'ไซตามะ',set:'saitama',available:false},imu:{name:'อิม',set:'imu',available:false}};
 window.AUTOCHEST_RAID=Object.freeze(b);
})();
