/* Sukuna — six-action combo and conditional Fuga, using the supplied Studio sheets. */
(()=>{
 const fxLabels={sukunaDismantle:'Dismantle · คมพลังพุ่ง',sukunaDouble:'Double Slash · ฟันคู่',sukunaCleave:'Cleave · ฟันเจาะเกราะ',sukunaSlaughter:'Slaughter · ฟันต่อเนื่อง',sukunaImpact:'คมฟันกระทบ',sukunaUnlock:'ฟูกะพร้อมใช้',sukunaCharge:'ฟูกะ · รวมพลัง',sukunaArrow:'ฟูกะ · ยิงเพลิง',sukunaFuga:'ฟูกะ · เสาระเบิดเพลิง',sukunaDomainSlash:'อาณาเขต · เอฟเฟกต์สำรอง',sukunaDomainOpen:'อาณาเขต · ปลดปล่อยพลัง',sukunaImmortal:'อาณาเขต · ออร่าอมตะ'};
 const sheet=(name,cols,rows,frames,size,ms,extra={})=>({src:'./assets/effects/sukuna/'+name+'.png',cols,rows,frames,size,ms,...extra});
 window.AUTOCHEST_CHARACTERS.registerHero({
  id:'sukuna',name:'สุคุนะ',subtitle:'ราชาคำสาป · ร่างยูจิ',faction:'curse_king',
  team:'นักรบ',damageType:'physical',role:'ASSASSIN / DPS',traits:['ราชาคำสาป','คอมโบ 4 ท่า','ฟูกะ'],cost:5,
  hp:850,dmg:142,range:2.5,cool:.72/1.15,move:155,critChance:.20,critDamage:1.75,melee:true,
  skill:'Fuga — ฟูกะ',effect:'fuga',triggerEvery:6,skillPower:12,
  passive:{cleavePenetration:.30,slaughterHits:5,fugaRadius:3,fugaSpeed:1050},
  starBaseLabel:'ความเร็วโจมตี +15% · คอมโบ 4 ท่า · ฟัน 1 ×2 · ฟัน 2 ×2 · ฟัน 3 ×1 · ฟัน 4 ×1 → ฟูกะ',
  starUpgrades:[
   {star:2,label:'ความแรงคริติคอล +30%',patch:{critDamage:2.05}},
   {star:3,label:'Cleave เจาะเกราะ 60% · คืนชีพ 1 HP + อมตะและอาณาเขต 15 วิ (1 ครั้ง/การต่อสู้) · อาณาเขตสุ่มฟัน 4 ท่าทั่วสนาม ฟื้น HP 0.5% ต่อฮิต',patch:{passive:{cleavePenetration:.60,domainRevive:true,domainSeconds:15,domainHealPerHit:.005}}},
   {star:4,label:'Slaughter ฟันหมู่เพิ่มจาก 5 เป็น 8 ฮิตต่อเป้าหมาย',patch:{passive:{slaughterHits:8}}},
   {star:5,label:'ฟูกะดาเมจ +50% · Cleave เจาะเกราะ 100% · ฟูกะ 1 ครั้งเปิดอาณาเขต 15 วิ (นอกเหนือจากคืนชีพ 3 ดาว)',patch:{skillPower:18,passive:{cleavePenetration:1,domainCasts:1,domainRevive:true}}}
  ],
  col:'#ff394d',e:'⛩️',portrait:'./assets/heroes/sukuna/art.png',
  images:{art:'./assets/heroes/sukuna/art.png',idle:'./assets/heroes/sukuna/idle.png',attack:'./assets/heroes/sukuna/attack.png'},
  visual:{scale:1,walkBob:5,skillGlow:1,attackMs:340,fxLabels,fx:{
   sukunaDismantle:sheet('dismantle',4,5,20,140,300,{rotation:-90}),
   sukunaDouble:sheet('slash',4,2,5,170,300,{rotation:-90}),
   sukunaCleave:sheet('cleave',4,2,8,170,320),
   sukunaSlaughter:sheet('slaughter',4,2,8,250,300,{scaleX:3,airtimeMs:2000}),
   sukunaImpact:sheet('impact',4,2,8,90,220),
   sukunaUnlock:sheet('unlock',4,2,8,130,550),
   sukunaCharge:sheet('charge',4,2,8,140,350),
   sukunaArrow:sheet('arrow',4,2,8,150,260,{delayMs:0}),
   sukunaFuga:sheet('fuga',4,8,32,300,950,{delayMs:0,offsetY:-85}),
   sukunaDomainSlash:sheet('cleave',4,2,8,175,330,{scaleX:1.8,rotation:-35}),
   sukunaDomainOpen:sheet('unlock',4,2,8,245,650),
   sukunaImmortal:sheet('unlock',4,2,8,125,1200,{loopFrames:true,opacity:65})
  }}
 });
})();
