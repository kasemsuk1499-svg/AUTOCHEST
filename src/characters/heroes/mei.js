/* Mei — Celestial White Tiger, magic tank. */
window.AUTOCHEST_CHARACTERS.registerHero({
 id:'mei',name:'เหมย',subtitle:'Celestial White Tiger • พยัคฆ์ขาวสวรรค์',faction:'celestial_beast',team:'ป้องกัน',damageType:'magic',role:'TANK / TRANSFORM',melee:true,cost:4,
 traits:['DOT รัวทะลุแนว 5 ครั้ง/วิ','สะสมพลังและโล่','ยั่วยุ · ลดกายภาพ 90%','ใช้สกิลมนุษย์ 2 ครั้งแปลงร่าง · โล่ 50%','คืนชีพไม่สนผนึก','พยัคฆ์ 10 วิ','ยั่วยุ','ปรับ HP เหลือ 50%','ล็อกฮีล 5 วิ'],
 hp:1550,dmg:145,range:1.25,cool:1.10,move:110,critChance:.10,critDamage:1.6,
 skill:'Celestial Claws — กรงเล็บพยัคฆ์',effect:'slash',triggerEvery:2,skillPower:1.8,
 passive:{name:'White Tiger Rebirth',humanTickSeconds:.2,humanPierceRadius:22,humanDotBase:.08,humanDotPerStack:.01,humanStackCap:25,humanGuardHits:25,humanShieldRate:.008,humanShieldCap:.40,humanGuardSeconds:4,humanPhysicalReduction:.90,humanTransformSkills:2,humanTransformShieldRate:.50,tigerFormSeconds:10,tigerHpBonus:2,tigerShieldRate:2,tigerMove:200,tigerNormalPower:1,tigerBitePower:1.2,tigerBiteHp:.5,tigerHealLockSeconds:5},
 starBaseLabel:'DOT รัว · สะสมพลังและโล่ · ลดกายภาพ 90% เมื่อครบฮิต · ใช้สกิลมนุษย์ 2 ครั้งแปลงร่าง 10 วิ · โล่ +50% HP สูงสุด ไม่ฮีล · คืนชีพเป็นพยัคฆ์ 1 ครั้งต่อเวฟ/บอส (HP สูงสุด +200% และโล่ 200% ของ HP เดิม)',
 starUpgrades:[
 {star:2,label:'DOT เริ่มต้น 10% MATK ต่อฮิต',patch:{passive:{humanDotBase:.10}}},
 {star:3,label:'สร้างโล่ 1% HP สูงสุดต่อฮิต (เพดาน 40%)',patch:{passive:{humanShieldRate:.01}}},
 {star:4,label:'ยั่วยุและลดกายภาพเมื่อครบ 20 ฮิต · ร่างพยัคฆ์ลดจำนวนโจมตีสะสม 1 ครั้ง',patch:{triggerEvery:1,passive:{humanGuardHits:20}}},
 {star:5,label:'โจมตีปกติรอบตัวในร่างพยัคฆ์ 130% MATK · ลดดาเมจกายภาพ 50% ตลอดเวลาทั้งสองร่าง (ช่วงยั่วยุใช้ 90% ไม่ซ้อนกัน)',patch:{passive:{tigerNormalPower:1.3,meiPermanentPhysicalReduction:.50}}}],
 col:'#9de7ef',e:'🐯',portrait:'./assets/heroes/mei/art.png',
 images:{art:'./assets/heroes/mei/art.png',idle:'./assets/heroes/mei/idle.png',attack:'./assets/heroes/mei/attack.png'},
 formImages:{idle:'./assets/heroes/mei/skill-idle.png',attack:'./assets/heroes/mei/skill-attack.png'},
 visual:{scale:1,walkBob:5,skillGlow:1,attackMs:460,layout:{humanPierce:'beam'}}
});
