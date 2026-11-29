/* Valle — UR celestial white whale, critical support and kill-triggered healing. */
window.AUTOCHEST_CHARACTERS.registerHero({
 id:'valle',name:'วัลเล่',subtitle:'Celestial White Whale',faction:'celestial_beast',
 team:'เวท',damageType:'magic',role:'SUPPORT / CRIT BUFFER / HEALER',
 traits:['บัฟคริทั้งทีม','ฮีลทีมเมื่อศัตรูตาย','5★ เวทหมู่และลดดาเมจ'],cost:4,
 hp:1000,dmg:130,range:4.2,cool:1.12,move:96,critChance:.15,critDamage:1.6,
 skill:'Celestial Tide — พรแห่งมหาสมุทร',effect:'heal',triggerEvery:3,skillPower:0,
 support:{healTargets:0,healHp:0,critUp:.15,critDamageUp:.30,duration:6,damageAll:0,damageDown:0,damageDownSeconds:0},
 passive:{name:'Ocean of Life — สายธารแห่งชีวิต',enemyDeathHeal:.08},
 starUpgrades:[
  {star:2,label:'ฮีลจากศัตรูตายส่วนเกิน 50% กลายเป็นโล่ · สะสมได้ไม่เกิน 20% HP สูงสุด',patch:{passive:{deathOverhealShield:.50,deathShieldCap:.20}}},
  {star:3,label:'เมื่อเริ่มเวฟหรือบอส มอบบัฟคริทั้งทีมทันที',patch:{passive:{openingCritBuff:1}}},
  {star:4,label:'เมื่อศัตรูตาย สมาชิกที่ยังมีชีวิตสะสมโจมตีก่อนใช้สกิล +1 · ไม่ข้ามคูลดาวน์',patch:{passive:{deathSkillCharge:1}}},
  {star:5,label:'เวทหมู่ทั่วสนาม 180% MATK · ศัตรูที่โดนสร้างดาเมจลดลง 50% 3 วิ',patch:{skillPower:1.8,support:{damageAll:1,damageDown:.50,damageDownSeconds:3}}}
 ],
 col:'#b9eaff',e:'🐋',portrait:'./assets/heroes/valle/art.png',
 images:{art:'./assets/heroes/valle/art.png',idle:'./assets/heroes/valle/idle.png',attack:'./assets/heroes/valle/attack.png'},
 visual:{scale:1,walkBob:5,skillGlow:1,attackMs:460,layout:{area:'field'}}
});
