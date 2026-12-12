/* Madara Uchiha — UR magic tank / sustained area damage. */
window.AUTOCHEST_CHARACTERS.registerHero({
 id:'madara',name:'มาดาระ',subtitle:'Naruto • เทพสงครามแห่งอุจิวะ',faction:'naruto',clan:'uchiha',
 team:'ป้องกัน',damageType:'magic',role:'TANK / AOE / SCALING DPS',cost:4,
 traits:['คาถาไฟรูป V','พลังสงคราม','ซูซาโนะโอะ','อุกกาบาต 5★','Naruto'],
 hp:1300,dmg:200,range:2.5,melee:true,cool:1.8,move:105,critChance:.15,critDamage:1.7,
 skill:'ซูซาโนะโอะสมบูรณ์',effect:'madara',triggerEvery:5,skillPower:4.5,
 normalSpread:{rangeCells:2.5,angleDeg:35,power:1},
 passive:{name:'ประสบการณ์แห่งสงคราม',warMax:20,warAtk:.03,warReduction:.02,warShield:.20,warShieldSeconds:5,warCastSeconds:1.5,warRange:6,warAngle:35,warStun:1.5,meteorPower:0,meteorGap:1.5,meteorStun:2},
 starBaseLabel:'โจมตีปกติรูป V 100% MATK · พลังสงคราม 20 ชั้น · ซูซาโนะโอะ 450% MATK',
 starUpgrades:[
 {star:2,label:'ซูซาโนะโอะ 550% MATK',patch:{skillPower:5.5}},
 {star:3,label:'พลังสงครามต่อชั้น MATK +5%',patch:{passive:{warAtk:.05}}},
 {star:4,label:'โจมตีปกติ 4 ครั้งก่อนใช้สกิล · โล่ 30% HP',patch:{triggerEvery:4,passive:{warShield:.30}}},
 {star:5,label:'ครบ 20 ชั้น: อุกกาบาตทั่วสนาม 350% MATK ×2 ห่าง 1.5 วิ · สตัน 2 วิหลังลูกที่สอง · ครั้งเดียวต่อการต่อสู้',patch:{passive:{meteorPower:3.5}}}
 ],
 col:'#bf453f',e:'🔥',portrait:'./assets/heroes/madara/art.png',
 images:{art:'./assets/heroes/madara/art.png',idle:'./assets/heroes/madara/idle.png',attack:'./assets/heroes/madara/attack.png'},
 visual:{scale:1,walkBob:4,skillGlow:1,attackMs:450}
});
