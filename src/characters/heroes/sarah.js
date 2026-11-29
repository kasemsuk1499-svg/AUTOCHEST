/* Sarah — UR celestial sacred polar bear. */
window.AUTOCHEST_CHARACTERS.registerHero({
 id:'sarah',name:'ซาร่า',subtitle:'Sacred Polar Bear',faction:'celestial_beast',
 team:'นักรบ',damageType:'physical',role:'FIGHTER / BERSERKER / CONTROL',
 traits:['ขวานภูเขาน้ำแข็งรูป V','แช่แข็ง','Berserk เมื่อ HP ต่ำ','อมตะก่อนตาย','ต้านเวท 50%'],cost:4,
 hp:1280,dmg:175,range:1.35,melee:true,cool:1.10,move:104,critChance:.12,critDamage:1.6,
 skill:'Glacier Ruin — ขวานทลายธารน้ำแข็ง',effect:'pierce',triggerEvery:3,skillPower:2.8,
 projectileSpeed:850,pierceRadius:62,pierceSpread:{rangeCells:5.5,angleDeg:20},pierceShield:false,pierceFreezeSeconds:1.5,
 passive:{name:'Sacred Berserk / Last Stand',magicResistance:.50,berserkThreshold:.35,berserkAtk:.35,berserkSpeed:.25,berserkMove:.30,reviveHp:.01,reviveLimit:1,finalFlameSeconds:15},
 starUpgrades:[
 {star:2,label:'ขวานน้ำแข็ง 340% PATK',patch:{skillPower:3.4}},
 {star:3,label:'Berserk เริ่มที่ HP 50% · PATK +50% · ความเร็วโจมตี +40% · ความเร็วเคลื่อนที่ +50%',patch:{passive:{berserkThreshold:.50,berserkAtk:.50,berserkSpeed:.40,berserkMove:.50}}},
 {star:4,label:'แช่แข็ง 2.5 วิ (บอสครึ่งเวลา)',patch:{pierceFreezeSeconds:2.5}},
 {star:5,label:'อมตะก่อนตาย 18 วิ · ขวานน้ำแข็ง 400% PATK · โจมตีปกติหมู่รูป V ด้านหน้า 2.5 ช่อง (100% PATK ต่อตัว)',patch:{passive:{finalFlameSeconds:18},skillPower:4,normalSpread:{rangeCells:2.5,angleDeg:20,power:1}}}
 ],
 col:'#b9eaff',e:'🐻‍❄️',portrait:'./assets/heroes/sarah/art.png',
 images:{art:'./assets/heroes/sarah/art.png',idle:'./assets/heroes/sarah/idle.png',attack:'./assets/heroes/sarah/attack.png'},
 visual:{scale:1,walkBob:5,skillGlow:1,attackMs:460}
});
