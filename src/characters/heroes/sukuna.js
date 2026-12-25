/* Sukuna — four-action combo and conditional Fuga, using the supplied Studio sheets. */
(()=>{
 const fxLabels={sukunaDismantle:'Dismantle · คมพลังพุ่ง',sukunaDouble:'Double Slash · ฟันคู่',sukunaCleave:'Cleave · ฟันเจาะเกราะ',sukunaSlaughter:'Slaughter · ฟันต่อเนื่อง',sukunaImpact:'คมฟันกระทบ',sukunaUnlock:'ฟูกะพร้อมใช้',sukunaCharge:'ฟูกะ · รวมพลัง',sukunaArrow:'ฟูกะ · ยิงเพลิง',sukunaFuga:'ฟูกะ · เสาระเบิดเพลิง'};
 const sheet=(name,cols,rows,frames,size,ms,extra={})=>({src:'./assets/effects/sukuna/'+name+'.png',cols,rows,frames,size,ms,...extra});
 window.AUTOCHEST_CHARACTERS.registerHero({
  id:'sukuna',name:'สุคุนะ',subtitle:'ราชาคำสาป · ร่างยูจิ',faction:'curse_king',
  team:'นักรบ',damageType:'physical',role:'ASSASSIN / DPS',traits:['ราชาคำสาป','คอมโบ 4 ท่า','ฟูกะ'],cost:4,
  hp:850,dmg:142,range:2.5,cool:.72/1.15,move:155,critChance:.20,critDamage:1.75,melee:true,
  physicalDefense:25,magicDefense:15,
  skill:'Fuga — ฟูกะ',effect:'fuga',triggerEvery:12,skillPower:12,
  passive:{comboRounds:3,cleavePenetration:.30,slaughterHits:5,fugaRadius:3},
  starBaseLabel:'ความเร็วโจมตี +15% · คอมโบ 4 ท่า · ฟูกะหลังครบ 3 รอบ',
  starUpgrades:[
   {star:2,label:'ความแรงคริติคอล +30%',patch:{critDamage:2.05}},
   {star:3,label:'Cleave เจาะพลังป้องกันกายภาพ 60%',patch:{passive:{cleavePenetration:.60}}},
   {star:4,label:'Slaughter เพิ่มจาก 5 เป็น 8 ฮิต',patch:{passive:{slaughterHits:8}}},
   {star:5,label:'ฟูกะใช้ได้เมื่อครบ 2 รอบ · ดาเมจ +50% · Cleave เจาะเกราะ 100%',patch:{skillPower:18,triggerEvery:8,passive:{comboRounds:2,cleavePenetration:1}}}
  ],
  col:'#ff394d',e:'⛩️',portrait:'./assets/heroes/sukuna/art.png',
  images:{art:'./assets/heroes/sukuna/art.png',idle:'./assets/heroes/sukuna/idle.png',attack:'./assets/heroes/sukuna/attack.png'},
  visual:{scale:1,walkBob:5,skillGlow:1,attackMs:340,fxLabels,fx:{
   sukunaDismantle:sheet('dismantle',4,5,20,140,300,{rotation:-90}),
   sukunaDouble:sheet('slash',4,2,5,170,300,{rotation:-90}),
   sukunaCleave:sheet('cleave',4,2,8,170,320),
   sukunaSlaughter:sheet('slaughter',4,2,8,185,400),
   sukunaImpact:sheet('impact',4,2,8,90,220),
   sukunaUnlock:sheet('unlock',4,2,8,130,550),
   sukunaCharge:sheet('charge',4,2,8,140,350),
   sukunaArrow:sheet('arrow',4,2,8,150,260,{delayMs:140}),
   sukunaFuga:sheet('fuga',4,8,32,300,950,{delayMs:260,offsetY:-85})
  }}
 });
})();
