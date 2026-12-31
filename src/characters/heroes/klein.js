/* Klein — R physical swordsman. Finite, targeted forward dash, no backline lock or immunity. */
window.AUTOCHEST_CHARACTERS.registerHero({
 id:'klein',name:'ไคลน์',subtitle:'SAO • นักดาบวายุสีชาด',faction:'sao',
 team:'นักรบ',damageType:'physical',role:'FIGHTER / DASH',
 traits:['ดาบคาตานะ','แดชไปข้างหน้า','โจมตีเป็นแนวเส้นตรง'],cost:1,
 hp:740,dmg:62,range:1.1,melee:true,cool:1.05,move:115,critChance:.12,critDamage:1.5,
 skill:'ดาบพุ่งทะลวง',effect:'forwardDash',triggerEvery:3,skillPower:1.7,
 forwardDash:{distanceCells:1.75,halfWidth:26},
 starBaseLabel:'โจมตีปกติครบ 3 ครั้ง · แดช 1.75 ช่อง · ทำดาเมจกายภาพ 170% PATK ต่อศัตรูทุกตัวในเส้นทาง ครั้งเดียวต่อตัว',
 starUpgrades:[
  {star:2,label:'ดาเมจแดชเพิ่มจาก 170% เป็น 210% PATK',patch:{skillPower:2.1}},
  {star:3,label:'อัตราคริติคอล +10 จุดเปอร์เซ็นต์ (12% → 22%)',patch:{critChance:.22}},
  {star:4,label:'สะสมโจมตีปกติ 2 ครั้งก่อนแดช',patch:{triggerEvery:2}},
  {star:5,label:'ดาเมจแดชเพิ่มเป็น 280% PATK',patch:{skillPower:2.8}}
 ],
 col:'#e89c50',e:'⚔',portrait:'./assets/heroes/klein/art.webp',
 images:{art:'./assets/heroes/klein/art.webp',idle:'./assets/heroes/klein/idle.webp',attack:'./assets/heroes/klein/attack.webp'},
 visual:{scale:1,walkBob:6,attackMs:340,modelScaleDefaults:{idle:1,attack:1},
  fxLabels:{hit:'ฟันดาบปกติ',dash:'ดาบพุ่งทะลวง · ตามเส้นทาง',skillHit:'ดาบกระทบเป้าหมาย'},
  layout:{dash:'beam'},
  fx:{
   hit:{src:'./assets/effects/klein/Klein_Hit_4x2.png',cols:4,rows:2,frames:8,size:112,ms:320},
   dash:{src:'./assets/effects/klein/Klein_Dash_4x2.png',cols:4,rows:2,frames:8,size:150,ms:400,thickness:68,orientation:'horizontal'},
   skillHit:{src:'./assets/effects/klein/Klein_SkillHit_4x2.png',cols:4,rows:2,frames:8,size:104,ms:350}
  }
 }
});
