/* Artoria Pendragon (Saber) — Fate. Game-original boss/farm specialist. */
window.AUTOCHEST_CHARACTERS.registerHero({
 starBaseLabel:'Excalibur 600% PATK · ดาเมจบอส ×3 · ฟันหมู่ 110% PATK · ลดดาเมจ 25%',
 starUpgrades:[
  {star:2,label:'Excalibur 750% PATK',patch:{skillPower:7.5}},
  {star:3,label:'ดาเมจบอส ×4 · ฟันหมู่ 130% PATK',patch:{passive:{bossMultiplier:4},cleave:{power:1.3}}},
  {star:4,label:'ใช้ Excalibur ทุก 6 ครั้ง · ลดดาเมจ 30%',patch:{triggerEvery:1,passive:{damageReduction:.30}}},
  {star:5,label:'Excalibur 1000% PATK · ดาเมจบอส ×5 · ฟันหมู่ 160% PATK · ลดดาเมจ 35%',patch:{skillPower:10,passive:{bossMultiplier:5,damageReduction:.35},cleave:{power:1.6}}}
 ],
 // Preserve the original encounter tuning rather than buff the enemy along with the player.
 enemyBalance:{tagWildcard:false,
 hp:950,dmg:120,cool:.8,critChance:.18,critDamage:1.7,triggerEvery:4,skillPower:5,
 cleave:{radius:190,power:1},passive:{name:'Avalon & Mana Burst',damageReduction:.20,bossMultiplier:2},
 traits:['ฟันหมู่ทุกครั้ง','ดาเมจบอส x2','Excalibur ทะลุสนาม'],starBaseLabel:'',
 starUpgrades:[
  {
    "star": 2,
    "label": "Excalibur 650% ATK",
    "patch": {
      "skillPower": 6.5
    }
  },
  {
    "star": 3,
    "label": "ดาเมจบอส ×2.5 · ฟันหมู่ 130% ATK",
    "patch": {
      "passive": {
        "bossMultiplier": 2.5
      },
      "cleave": {
        "power": 1.3
      }
    }
  },
  {
    "star": 4,
    "label": "ใช้ Excalibur ทุก 3 ครั้ง",
    "patch": {
      "triggerEvery": 3
    }
  },
  {
    "star": 5,
    "label": "Excalibur 900% ATK · ดาเมจบอส ×3 · ฟันหมู่ 160% ATK",
    "patch": {
      "skillPower": 9,
      "passive": {
        "bossMultiplier": 3
      },
      "cleave": {
        "power": 1.6
      }
    }
  }
]
 },

 costumes:[{id:'costume_01',name:'เมดผู้พิทักษ์บัลลังก์',rarity:'EPIC',price:100000}],
 id:'artoria',name:'อาเธอเรีย',subtitle:'Fate • King of Knights',team:'นักรบ',role:'BOSS SLAYER / FARMER',
 traits:['ฟันหมู่ทุกครั้ง','ดาเมจบอส x3','Excalibur ทะลุสนาม','เติมแท็กที่ขาด 1'],cost:3,playerOnly:true,tagWildcard:true,
 hp:1100,dmg:155,range:1.12,cool:.72,move:120,critChance:.22,critDamage:1.8,
 skill:'Excalibur — Sword of Promised Victory',effect:'pierce',triggerEvery:3,skillPower:6,
 pierceRadius:110,pierceShield:false,projectileSpeed:1800,
 cleave:{radius:190,power:1.1},passive:{name:'Avalon & Mana Burst',damageReduction:.25,bossMultiplier:3},
 col:'#f4d272',e:'⚔',portrait:'./assets/heroes/artoria/art.png',
 images:{art:'./assets/heroes/artoria/art.png',idle:'./assets/heroes/artoria/idle.png',attack:'./assets/heroes/artoria/attack.png'},
 visual:{scale:1,walkBob:6,skillGlow:1,attackMs:500,layout:{skillProjectile:'beam'},
 fx:{hit:'slashGold',cleave:{src:'./assets/effects/artoria/cleave.svg',size:200,ms:380},skillProjectile:{src:'./assets/effects/artoria/excalibur.svg',size:120,thickness:145,ms:850,airtimeMs:1100},skillHit:{src:'./assets/effects/artoria/impact.svg',size:125,ms:380}}}
});
