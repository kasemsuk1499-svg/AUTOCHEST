/* Subaru — R physical support. No active skill; a single team resurrection on death. */
window.AUTOCHEST_CHARACTERS.registerHero({
 id:'subaru',name:'นัตสึกิ สุบารุ',subtitle:'Re:Zero • Return by Death',
 team:'นักรบ',damageType:'physical',role:'SUPPORT / REVIVER',cost:1,
 traits:['โจมตีปกติด้วยหมัด','คืนชีพเพื่อนทั้งทีม','อมตะ 5 ดาว'],
 hp:520,dmg:52,range:1.15,melee:true,cool:1.25,move:100,critChance:.08,critDamage:1.5,
 skill:'Return by Death',effect:'passive',triggerEvery:1,
 passive:{name:'Return by Death',returnByDeath:true},
 starBaseLabel:'Return by Death · เมื่อเสียชีวิตจริง คืนชีพเพื่อนที่ล้ม HP 100% (1 ครั้งต่อการต่อสู้)',
 starUpgrades:[
  {star:2,label:'อัตราคริติคอล +10 จุดเปอร์เซ็นต์',patch:{critChance:.18}},
  {star:3,label:'ความเร็วโจมตี +10%',patch:{cool:1.25/1.10}},
  {star:4,label:'ลดความเสียหายกายภาพและเวทที่ได้รับ 15%',patch:{passive:{damageReduction:.15}}},
  {star:5,label:'อมตะตั้งแต่เริ่มต่อสู้ จนเพื่อนร่วมทีมล้มพร้อมกันอย่างน้อย 3 ตัว',patch:{passive:{returnByDeathImmortal:3}}}
 ],
 col:'#e89c4b',e:'⏳',portrait:'./assets/heroes/subaru/art.webp',
 images:{art:'./assets/heroes/subaru/art.webp',idle:'./assets/heroes/subaru/idle.webp',attack:'./assets/heroes/subaru/attack.webp'},
 visual:{scale:1,walkBob:5,attackMs:320,modelScaleDefaults:{idle:1,attack:1},
  fxLabels:{hit:'หมัดโจมตีปกติ',subaruDeath:'สุบารุเสียชีวิต',subaruReturn:'Return by Death · กลางสนาม',revive:'คืนชีพเพื่อน · HP 100%',subaruImmortal:'อมตะ 5 ดาว · ติดตามตัว',subaruImmortalBreak:'สิ้นสุดอมตะ'},
  layout:{subaruReturn:'field'},
  fx:{
   hit:{src:'./assets/effects/subaru/Subaru_Hit_4x2.png',cols:4,rows:2,frames:8,size:90,ms:320},
   subaruDeath:{src:'./assets/effects/subaru/Subaru_Death_4x2.png',cols:4,rows:2,frames:8,size:140,ms:650},
   subaruReturn:{src:'./assets/effects/subaru/Subaru_ReturnByDeath_4x3.png',cols:4,rows:3,frames:12,size:400,ms:1200},
   revive:{src:'./assets/effects/subaru/Subaru_Revive_4x3.png',cols:4,rows:3,frames:12,size:160,ms:1000},
   subaruImmortal:{src:'./assets/effects/subaru/Subaru_Immortal_4x3.png',cols:4,rows:3,frames:12,size:115,ms:1000,loopFrames:true},
   subaruImmortalBreak:{src:'./assets/effects/subaru/Subaru_ImmortalBreak_4x2.png',cols:4,rows:2,frames:8,size:145,ms:450}
  }
 }
});
