/* Daisy — UR celestial eagle sniper. */
window.AUTOCHEST_CHARACTERS.registerHero({
 id:'daisy',name:'เดซี่',subtitle:'Divine Eagle • อินทรีสวรรค์',faction:'celestial_beast',
 team:'ยิงไกล',damageType:'physical',role:'SNIPER / EXECUTIONER',globalRange:true,
 traits:['ยิงทั่วสนาม','ล็อกเป้า %HP ต่ำสุดจนตาย','ทะลุอมตะ','พิพากษาหลังดาเมจ','พรางตัว 30 วิ'],cost:4,
 hp:650,dmg:210,range:12,cool:2.5,move:250,critChance:.35,critDamage:2,
 skill:'กระสุนพิพากษาสวรรค์',effect:'slash',triggerEvery:1,skillPower:4.5,projectileSpeed:1100,
 passive:{name:'เนตรพิพากษาสวรรค์',lowestHpTarget:true,lockTarget:true,pierceImmortal:true,judgmentThreshold:.15,judgmentBossThreshold:.05,openingCloakSeconds:30,cloakReduction:.8,cloakNeedsVisibleAlly:true,shootWhileCloaked:true},
 starBaseLabel:'ยิงทั่วสนาม · ล็อกเป้า %HP ต่ำสุดจนตาย · พรางตัวสูงสุด 30 วิ (ยกเลิกเมื่อไม่มีเพื่อนให้เล็ง) · ลดดาเมจ 80% นาน 30 วิ · พิพากษา HP ≤15% (บอส ≤5%) หลังดาเมจ',
 starUpgrades:[
  {star:2,label:'กระสุนพิพากษา 550% PATK',patch:{skillPower:5.5}},
  {star:3,label:'เกณฑ์พิพากษา HP ≤20% · บอส ≤7%',patch:{passive:{judgmentThreshold:.20,judgmentBossThreshold:.07}}},
  {star:4,label:'สังหารศัตรูจนตายจริง รับสะสมสกิล +3',patch:{passive:{killSkillCharge:3}}},
  {star:5,label:'CRIT 100% · สกิล 700% PATK · พิพากษา HP ≤25% (บอส ≤10%)',patch:{critChance:1,skillPower:7,passive:{judgmentThreshold:.25,judgmentBossThreshold:.10}}}
 ],
 col:'#edc875',e:'🦅',portrait:'./assets/heroes/daisy/art.png',
 images:{art:'./assets/heroes/daisy/art.png',idle:'./assets/heroes/daisy/idle.png',attack:'./assets/heroes/daisy/attack.png'},
 visual:{scale:1,walkBob:5,skillGlow:1,attackMs:440,fx:{execute:false,cloak:false}}
});
