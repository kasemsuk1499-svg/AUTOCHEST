/* UI-only mode descriptions and beginner tutorial. No game-save or economy writes. */
(function(){'use strict';
 const labels={normal:'Normal',nightmare:'Nightmare',raid:'Raid Boss',dungeon:'ดันเจี้ยนทรัพยากร',farm:'ฟาร์ม'};
 function describe(state,dungeon,options={}){
  const difficulty=state.mode==='nightmare'?'nightmare':'normal';
  const farm=state.farmMode==='manual'||state.farmMode==='smart';
  const active=dungeon?(dungeon.kind==='raid'?'raid':'dungeon'):farm?'farm':difficulty;
  const stage=options.stage??(difficulty==='nightmare'?state.nightmare.stage:state.stage);
  let title=labels[active],detail='';
  if(active==='raid'){detail=(options.bossName||'บอส')+' · ระดับ '+dungeon.tier;}
  else if(active==='dungeon'){detail=(dungeon.kind==='gold'?'Gold':'EXP')+' · ระดับ '+dungeon.tier;}
  else if(active==='farm'){detail=labels[difficulty]+' · '+(state.farmMode==='smart'?'Smart Farm':'ล็อกด่าน')+' · ด่าน '+stage;}
  else detail='ดันด่าน '+stage;
  const status=options.formation?'พักเพื่อจัดทัพ':state.autoBattle?'Auto กำลังทำงาน':'Auto หยุดอยู่';
  return {active,title,detail,status,difficulty,nightmareUnlocked:!!options.nightmareUnlocked};
 }
 // The player must explicitly confirm before abandoning an active paid encounter.
 function switchWarning(dungeon){
  if(!dungeon)return '';
  return dungeon.kind==='raid'?'หยุด Raid รอบปัจจุบันและเปลี่ยนโหมด? อุปกรณ์ที่รับแล้วจะยังอยู่':'ออกจากดันเจี้ยนทรัพยากรและเปลี่ยนโหมด? ค่าเข้า 1,000 รูบี้ของรอบที่เริ่มแล้วจะไม่คืน';
 }
 const lessons=[
  {icon:'⚔',title:'เริ่มจากด่าน Normal',lines:['ระบบ Auto จะต่อสู้ เก็บ Gold และ EXP ให้เอง','เปิด Auto Boss เพื่อทำด่านต่อเนื่อง เมื่อแพ้บอส เกมจะกลับไปฟาร์มก่อนลองใหม่'],tip:'ดูสถานะ “กำลังเล่น” บนหน้าสนาม และปุ่ม Auto ON / OFF',action:'battle',button:'ไปดูสนาม'},
  {icon:'♟',title:'จัดตำแหน่งทีม',lines:['แตะ “จัดทัพ” เพื่อพักการต่อสู้ชั่วคราว','ลากฮีโร่ลงพื้นที่ฝ่ายเรา วางตัวถึกด้านหน้า ตัวตีไกลและซัพพอร์ตด้านหลัง','เมื่อจัดเสร็จ กดจัดทัพเสร็จเพื่อกลับไปสู้'],tip:'เมนูฮีโร่มีทั้งทีม คลัง และข้อมูลสกิลอยู่ในที่เดียว',action:'heroes',button:'เปิดหน้าฮีโร่'},
  {icon:'⬆',title:'เพิ่มพลังฮีโร่',lines:['เลือกฮีโร่จากคลัง แล้วใช้ Gold และ EXP เพื่อเพิ่มเลเวล','ใช้เศษฮีโร่เพื่อเพิ่มดาวและปลดล็อกโบนัสใหม่','สังเกตแท็ก Team Synergy เพื่อให้ตัวละครสนับสนุนกัน'],tip:'เริ่มจากอัปทีมที่ใช้งานจริงก่อน',action:'heroes',button:'ดูข้อมูลและอัปเกรด'},
  {icon:'✦',title:'อัญเชิญตัวละครใหม่',lines:['เข้าเมนูอัญเชิญ เลือกตู้ แล้วตรวจราคาก่อนสุ่ม','เลือกสุ่ม 1 / 10 / 100 ได้ตามทรัพยากรที่มี','ตัวละครซ้ำจะกลายเป็นเศษสำหรับเพิ่มดาว'],tip:'คู่มือนี้ไม่ใช้ตั๋วหรือรูบี้แทนคุณ',action:'summon',button:'เปิดตู้กาชา'},
  {icon:'◈',title:'ฟาร์มและ Nightmare',lines:['เลือกฟาร์มเพื่อหยุดดันด่านและเก็บทรัพยากรจากด่านที่ผ่านแล้ว','ล็อกด่านเอง หรือให้ Smart Farm วัดผลและเลือกด่าน','ผ่าน Normal 5 เพื่อปลดล็อก Nightmare'],tip:'ปุ่ม Normal / Nightmare บนหน้าสนามใช้กลับไปดันด่าน ส่วนการเลือกฟาร์มแยกอยู่ที่ปุ่มฟาร์ม',action:'farm',button:'ดูการตั้งค่าฟาร์ม'},
  {icon:'⛨',title:'หาอุปกรณ์และทรัพยากร',lines:['Raid Boss ให้รางวัลอาวุธและเกราะเมื่อชนะ เริ่มได้โดยไม่เสียค่าเข้า','ดันเจี้ยน Gold / EXP ใช้ 1,000 รูบี้ต่อรอบ และปลดล็อกตามความคืบหน้า','เปิดกระเป๋าเพื่อสวมใส่ กรอง ล็อก หรือบันทึกพรีเซ็ตอุปกรณ์'],tip:'ตรวจความยากและ Auto Repeat ก่อนเริ่ม ใช้คำสั่งหยุดเพื่อเปลี่ยนกิจกรรม',action:'activities',button:'ดูโหมดทั้งหมด'},
  {icon:'✧',title:'ออกผจญภัยด้วยตัวเอง',lines:['Dungeon Adventure เป็นโหมดแยก เลือกฮีโร่แล้วต่อสู้ด้วยตัวเอง','ใช้ WASD หรือปุ่มบนจอเพื่อเคลื่อนที่ กด Q ใช้สกิล และ Shift แดช','ดูอันดับผู้เล่นและเปิดคู่มือนี้ได้อีกจากเมนูตั้งค่า'],tip:'เซฟหลักจะถูกบันทึกในอุปกรณ์ แต่การออกจากหน้าสนามจะหยุดการต่อสู้อัตโนมัติ',action:'done',button:'เริ่มเล่น'}
 ];
 window.AUTOCHEST_NAV=Object.freeze({describe,switchWarning,lessons:Object.freeze(lessons)});
})();
