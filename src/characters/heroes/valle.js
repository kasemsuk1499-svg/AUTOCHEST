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
  {star:2,label:'CRIT +20 จุด% · CRIT DMG +40 จุด% · ฮีลเมื่อศัตรูตาย 10% HP สูงสุด',patch:{support:{critUp:.20,critDamageUp:.40},passive:{enemyDeathHeal:.10}}},
  {star:3,label:'CRIT +25 จุด% · CRIT DMG +50 จุด% · ฮีลเมื่อศัตรูตาย 12% HP สูงสุด',patch:{support:{critUp:.25,critDamageUp:.50},passive:{enemyDeathHeal:.12}}},
  {star:4,label:'CRIT +30 จุด% · CRIT DMG +60 จุด% · ฮีลเมื่อศัตรูตาย 15% HP สูงสุด',patch:{support:{critUp:.30,critDamageUp:.60},passive:{enemyDeathHeal:.15}}},
  {star:5,label:'CRIT +35 จุด% · CRIT DMG +70 จุด% · ฮีล 20% · เวทหมู่ 180% MATK · ลดดาเมจศัตรู 50% 3 วิ',patch:{skillPower:1.8,support:{critUp:.35,critDamageUp:.70,damageAll:1,damageDown:.50,damageDownSeconds:3},passive:{enemyDeathHeal:.20}}}
 ],
 col:'#b9eaff',e:'🐋',portrait:'./assets/heroes/valle/art.png',
 images:{art:'./assets/heroes/valle/art.png',idle:'./assets/heroes/valle/idle.png',attack:'./assets/heroes/valle/attack.png'},
 visual:{scale:1,walkBob:5,skillGlow:1,attackMs:460,layout:{area:'field'}}
});
