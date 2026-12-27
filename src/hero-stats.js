/* Shared compact hero stat sheet for the hall and combat inspector.
   Every hero has the same ten rows; character-specific mechanics belong in skills. */
(()=>{'use strict';
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=v=>Number.isFinite(Number(v))?Number(v):0;
 const fmt=v=>Math.floor(num(v)).toLocaleString('en-US');
 const decimal=v=>num(v).toFixed(2).replace(/\.?0+$/,'');
 const percent=v=>decimal(num(v)*100)+'%';
 function rows(h,stat,{active=null,defense=stat,enemy=false}={}){
  const core=window.AUTOCHEST_IDLE_CORE,tft=window.AUTOCHEST_TFT_COMBAT;
  if(!h||!stat)return [];
  const magic=core.damageType(h)==='magic';
  const cooldown=num(active?.delay||active?.cool||stat.cool);
  const attackInterval=tft.meiAttackBase(active||{},h,cooldown);
  const pd=num(defense?.physicalDefense),md=num(defense?.magicDefense);
  return [
   {id:'hp',icon:'♥',tone:'hp',label:'พลังชีวิต',value:fmt(active?.maxHp??stat.hp)},
   {id:'atk',icon:magic?'✦':'⚔',tone:magic?'magic':'attack',label:magic?'โจมตีเวท':'โจมตีกายภาพ',value:fmt(active?.atk??stat.atk)},
   {id:'interval',icon:'»',tone:'speed',label:'โจมตีทุก',value:decimal(attackInterval)+' วิ'},
   {id:'crit',icon:'◎',tone:'critical',label:'โอกาสคริ',value:percent(active?.crit??stat.crit)},
   {id:'range',icon:'⌖',tone:'speed',label:'ระยะโจมตี',value:h.globalRange?'ทั่วสนาม':decimal(active?.gear?h.range+active.gear.range:stat.range??h.range)+' ช่อง'},
   {id:'crit-damage',icon:'✷',tone:'critical',label:'ดาเมจคริ',value:percent(enemy?(active?.critDamage||h.critDamage||1.5):stat.critDamage)},
   {id:'physical-defense',icon:'◆',tone:'defense',label:'เกราะกายภาพ',value:fmt(pd),hint:'ลดดาเมจกายภาพจากเกราะ '+percent(1-tft.defenseMultiplier(defense,'physical'))+' ก่อนเจาะเกราะ'},
   {id:'magic-defense',icon:'◆',tone:'magic',label:'เกราะเวท',value:fmt(md),hint:'ลดดาเมจเวทจากเกราะ '+percent(1-tft.defenseMultiplier(defense,'magic'))+' ก่อนเจาะเกราะ'},
   {id:'move',icon:'→',tone:'speed',label:'ความเร็วเดิน',value:fmt(h.move*(1+(active?.gear?.move??stat.gearMove??0)))+' px/s'},
   {id:'penetration',icon:'➶',tone:'attack',label:'เจาะ DEF / MDEF',value:percent(defense?.physicalPenetration)+' / '+percent(defense?.magicPenetration),hint:'เจาะเกราะกายภาพ / เจาะเกราะเวท'}
  ];
 }
 function render(data,extraClass=''){
  return '<section class="hero-stat-sheet '+esc(extraClass)+'" aria-label="ค่าสถานะฮีโร่"><h4>ค่าสถานะ</h4><dl class="hero-stat-grid">'+data.map(r=>
   '<div class="hero-stat-line stat-'+esc(r.tone)+'" data-hero-stat="'+esc(r.id)+'"'+(r.hint?' title="'+esc(r.hint)+'"':'')+'><dt><span class="hero-stat-icon" aria-hidden="true">'+esc(r.icon)+'</span><span>'+esc(r.label)+'</span></dt><dd>'+esc(r.value)+'</dd></div>').join('')+'</dl></section>';
 }
 function sync(host,data){
  if(!host)return;
  for(const r of data){
   const item=host.querySelector('[data-hero-stat="'+r.id+'"]');if(!item)continue;
   const value=item.querySelector('dd');if(value&&value.textContent!==r.value)value.textContent=r.value;
   if(r.hint&&item.title!==r.hint)item.title=r.hint;
  }
 }
 // Only exceptional properties are appended to skill descriptions. Do not add
 // an extra stat row for form-specific speeds or conditional DOT modifiers.
 function skillNotes(h,stat,enemy=false){
  const notes=[];
  if(h.passive?.humanTickSeconds)notes.push('ร่างพยัคฆ์โจมตีทุก '+decimal(stat.cool)+' วิ (ก่อนบัฟชั่วคราว)');
  if(!enemy&&stat.dotDamage>0&&(h.passive?.dotPower||h.fireTrail||h.passive?.humanDotBase))notes.push('โบนัสความเสียหายต่อเนื่อง (DOT) จากทีม +'+percent(stat.dotDamage));
  return notes;
 }
 window.AUTOCHEST_HERO_STATS=Object.freeze({rows,render,sync,skillNotes});
})();
