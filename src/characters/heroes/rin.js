/* Rin — one model, three affinities. Only the active palette is rendered. */
(()=>{
 const fx={},fxLabels={};
 const slots={
  Aura:['ออร่า',132,1000,{loopFrames:true,offsetY:20}],
  Blessing:['บัฟทีม',110,600],Pearl:['มุกโจมตี',96,400,{loopFrames:true}],
  Hit:['มุกกระทบ',96,300],Wings:['กางปีก',224,600],
  Seal:['ตราสะสม',84,1000,{loopFrames:true,offsetY:-42,airtimeMs:3000}],
  Nova:['ระเบิด',188,480],Echo:['ระเบิดซ้ำ',154,380]
 };
 for(const [form,name] of Object.entries({Solar:'สุริยัน',Lunar:'จันทรา',Harmony:'สมดุล'})){
  for(const [slot,[label,size,ms,options]] of Object.entries(slots)){
   const event='rin'+form+slot;
   fxLabels[event]=name+' · '+label;
   fx[event]={src:'./assets/effects/rin/'+form+'_'+slot+'.png',cols:5,rows:2,frames:10,size,ms,...options};
  }
 }
 window.AUTOCHEST_CHARACTERS.registerHero({
  id:'rin',name:'ริน',subtitle:'จักรพรรดินีมังกรสวรรค์',faction:'celestial_beast',
  team:'เวท',damageType:'magic',role:'SUPPORT / BURST',traits:['มังกรสองขั้ว','บัฟตามแท็กทีม','ระเบิดตรามังกร'],cost:4,
  hp:980,dmg:125,range:3,cool:1.5,move:96,critChance:.1,critDamage:1.5,
  skill:'Dragon Nova — ระเบิดมังกรสวรรค์',effect:'dragonNova',triggerEvery:6,skillPower:5,
  passive:{name:'มังกรสองขั้ว',aura:.4,balancedAura:.25,store:.4,balancedStore:.25,seconds:3,echo:0,echoDelay:.5},
  starBaseLabel:'มังกรสองขั้ว · ตีปกติ 5 ครั้ง ครั้งที่ 6 ติดตรา 3 วิ · ระเบิด 500% ATK + ดาเมจสะสม',
  starUpgrades:[
   {star:2,label:'Dragon Nova เพิ่มพลังพื้นฐานเป็น 800% ATK',patch:{skillPower:8}},
   {star:3,label:'สะสมดาเมจสายหลัก 55% · สมดุล 35%',patch:{passive:{store:.55,balancedStore:.35}}},
   {star:4,label:'บัฟโจมตีสายหลัก 60% · สมดุลทั้งสองสาย 40%',patch:{passive:{aura:.6,balancedAura:.4}}},
   {star:5,label:'ระเบิดซ้ำหลัง 0.5 วิ ด้วยพลัง 70% ของครั้งแรก',patch:{passive:{echo:.7}}}
  ],
  col:'#ffd477',e:'🐉',portrait:'./assets/heroes/rin/art.png',
  images:{art:'./assets/heroes/rin/art.png',idle:'./assets/heroes/rin/idle.png',attack:'./assets/heroes/rin/attack.png'},
  visual:{scale:1,walkBob:5,skillGlow:1,attackMs:450,fx,fxLabels}
 });
})();
