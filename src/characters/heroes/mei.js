/* Mei — Celestial White Tiger, magic tank. */
window.AUTOCHEST_CHARACTERS.registerHero({
 id:'mei',name:'เหมย',subtitle:'Celestial White Tiger • พยัคฆ์ขาวสวรรค์',faction:'celestial_beast',team:'ป้องกัน',damageType:'magic',role:'TANK / TRANSFORM',melee:true,cost:4,
 traits:['กรงเล็บเวท','คืนชีพไม่สนผนึก','พยัคฆ์ 10 วิ','ยั่วยุ','ปรับ HP เหลือ 50%','ล็อกฮีล 5 วิ'],
 hp:1550,dmg:145,range:1.25,cool:1.10,move:110,critChance:.10,critDamage:1.6,
 skill:'Celestial Claws — กรงเล็บพยัคฆ์',effect:'slash',triggerEvery:2,skillPower:1.8,
 passive:{name:'White Tiger Rebirth',tigerFormSeconds:10,tigerHpBonus:2,tigerShieldRate:2,tigerMove:200,tigerNormalPower:1,tigerBitePower:1.2,tigerBiteHp:.5,tigerHealLockSeconds:5},
 starBaseLabel:'คืนชีพเป็นพยัคฆ์ 1 ครั้งต่อเวฟ/บอส · HP สูงสุด +200% · โล่ 200% ของ HP เดิม · ยั่วยุ 10 วิ',
 starUpgrades:[
 {star:2,label:'กรงเล็บเวทร่างมนุษย์ 220% MATK',patch:{skillPower:2.2}},
 {star:3,label:'CRIT พื้นฐาน 20%',patch:{critChance:.20}},
 {star:4,label:'สะสมโจมตีก่อนใช้สกิลลดลง 1 ครั้ง',patch:{triggerEvery:1}},
 {star:5,label:'โจมตีปกติรอบตัวในร่างพยัคฆ์ 130% MATK',patch:{passive:{tigerNormalPower:1.3}}}],
 col:'#9de7ef',e:'🐯',portrait:'./assets/heroes/mei/art.png',
 images:{art:'./assets/heroes/mei/art.png',idle:'./assets/heroes/mei/idle.png',attack:'./assets/heroes/mei/attack.png'},
 formImages:{idle:'./assets/heroes/mei/skill-idle.png',attack:'./assets/heroes/mei/skill-attack.png'},
 visual:{scale:1,walkBob:5,skillGlow:1,attackMs:460}
});
