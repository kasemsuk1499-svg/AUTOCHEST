/* Non-modal coach: never intercepts combat, drag, navigation or game input. */
(()=>{'use strict';
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
 const steps=[
  ['อัญเชิญฮีโร่ 10 ครั้ง','เปิดอัญเชิญ แล้วสุ่ม ×10 (สะสมทีละ 1 ได้)'],
  ['เพิ่มฮีโร่ลงทีม','เปิดฮีโร่ เลือกตัวที่ยังไม่อยู่ในทีม แล้วกดเพิ่มเข้าทีม'],
  ['จัดตำแหน่งฮีโร่','กดจัดทัพ เลือกหรือลากฮีโร่ไปยังช่องใหม่'],
  ['เพิ่มเลเวลฮีโร่','เปิดฮีโร่ เลือกตัวที่มี แล้วกดอัปเลเวล'],
  ['เปิดใช้โบนัสทีม','เปิด Team Synergy และตรวจว่ามีแท็กที่ทำงานอย่างน้อย 1 แท็ก'],
  ['ชนะบอส Normal ครั้งแรก','เปิด Auto Battle และ Auto Boss รอชนะบอส หรือท้าทายเองเมื่อพร้อม'],
  ['ตั้งค่าฟาร์มอัตโนมัติ','เปิดฟาร์ม แล้วเลือกล็อกด่านฟาร์มหรือ Smart Farm']
 ];
 let cfg=null,frame=0,target=null,claim=null,earnedTimer=0,completeTimer=0,shownStep=-1;
 const text=(id,v)=>{const n=$(id);if(n&&n.textContent!==String(v))n.textContent=v;};
 const visible=n=>!!(n&&n.isConnected&&!n.closest('[hidden]')&&n.getClientRects().length);
 const first=(...nodes)=>nodes.find(visible)||null;
 const rewardLabel=r=>[r?.gold&&r.gold+' Gold',r?.exp&&r.exp+' EXP',r?.tickets&&r.tickets+' ตั๋ว'].filter(Boolean).join(' · ');
 const active=()=>cfg&&!cfg.studio()&&cfg.state().tutorial?.status==='active';
 function welcome(){
  if(!cfg)return;
  const t=cfg.state().tutorial,done=t.status==='complete';
  text('tutorialProgress',t.step+' / 7');$('tutorialProgressFill').style.width=(t.step/7*100)+'%';
  $('tutorialProgressFill').parentElement.setAttribute('aria-valuenow',String(t.step));
  text('tutorialWelcomeText',done?'ยอดเยี่ยม! ทำครบแล้ว รางวัลถูกบันทึกในเซฟของคุณเรียบร้อย':'เรียนรู้จากการเล่นจริง 7 ภารกิจ ข้ามและกลับมาทำต่อได้ รางวัลแต่ละขั้นรับได้ครั้งเดียว');
  $('tutorialChecklist').replaceChildren(...steps.map(([title],i)=>{const li=document.createElement('li');li.textContent=(i<t.step?'✓ ':'')+title+' · '+(i<t.step?'สำเร็จ':rewardLabel(cfg.core.TUTORIAL_REWARDS[i]));li.classList.toggle('done',i<t.step);return li;}));
  text('tutorialAction',done?'กลับสนาม':t.step||['paused','active'].includes(t.status)?'เล่นต่อ':'เริ่มสอนเล่น');
  $('tutorialPauseWelcome').hidden=done;
 }
 function route(step){
  const s=cfg.state(),panel=q('.management-modal:not([hidden])'),close=panel?.querySelector('.panel-close');
  const info=(node,hint,confirm=null)=>({node,hint,confirm});
  if(step===0){
   if(panel?.id==='panel-summon'){
    if(visible($('summonReveal')))return info(null,'รอผลอัญเชิญ หรือข้ามคัตซีนได้');
    return info(first($('summonTenBtn'),q('[data-summon-view="featured"]'),$('summonBackBtn')),steps[0][1]+' · '+Math.min(10,Math.max(0,s.totalSummons-s.tutorial.summons))+'/10');
   }
   return info(panel?close:q('.game-dock [data-open-panel="summon"]'),steps[0][1]);
  }
  if(step===1||step===3){
   if(panel&&panel.id!=='panel-upgrade')return info(close,'ปิดหน้านี้ แล้วไปที่ฮีโร่');
   if(!panel){
    if(cfg.formation()&&step===3)return info($('formationQuickBtn'),'กดจัดทัพอีกครั้งเพื่อกลับสู่ Auto แล้วเปิดฮีโร่');
    return info($('collectionShortcut'),steps[step][1]);
   }
   const roster=q('.hero-studio-grid[data-studio-view="roster"]'),id=cfg.selected(),owned=s.owned[id],inTeam=s.squad.includes(id),full=s.squad.length>=cfg.core.maxSquad(s.stage);
   if(roster){
    const cards=[...document.querySelectorAll('#studioRoster [data-studio-hero],#studioTeam [data-studio-hero]')];
    const reserve=cards.find(n=>visible(n)&&s.owned[n.dataset.studioHero]&&!s.squad.includes(n.dataset.studioHero));
    const team=cards.find(n=>visible(n)&&s.squad.includes(n.dataset.studioHero)&&(step!==3||s.owned[n.dataset.studioHero].level<cfg.core.levelCap(s.owned[n.dataset.studioHero])));
    if(step===1){
     if(full||!Object.keys(s.owned).some(k=>!s.squad.includes(k)))return info(team||$('studioTeam'),'เลือกสมาชิกทีมแล้วถอนเข้าตัวสำรอง จากนั้นเพิ่มกลับหรือเพิ่มฮีโร่ใหม่');
     return info(reserve||$('filterStatusStudio'),'เลือกฮีโร่ที่มีแต่ยังไม่อยู่ในทีม (ใช้ตัวกรอง มีแล้ว หากหาไม่พบ)');
    }
    return info(team||first(...cards.filter(n=>s.owned[n.dataset.studioHero]&&s.owned[n.dataset.studioHero].level<cfg.core.levelCap(s.owned[n.dataset.studioHero])),$('studioRoster')),steps[3][1]);
   }
   if(step===1){
    if(owned&&((!inTeam&&!full)||(inTeam&&(full||!Object.keys(s.owned).some(k=>!s.squad.includes(k))))))return info($('deployHeroBtn'),inTeam?'ถอนเข้าตัวสำรองก่อน แล้วเพิ่มกลับหรือเลือกตัวใหม่':'กดเพิ่มเข้าทีม');
    return info($('studioRosterTab'),'กลับทีมและคลัง เลือกฮีโร่ตัวสำรอง หรือถอนสมาชิกหากทีมเต็ม');
   }
   if(owned&&visible($('levelHeroBtn')))return info($('levelHeroBtn'),$('levelHeroBtn').disabled?'Gold หรือ EXP ไม่พอ ฟาร์มต่อได้แล้วค่อยกลับมา':'กดอัปเลเวล +1');
   return info($('studioRosterTab'),'เลือกฮีโร่ที่ยังไม่ถึงเลเวลสูงสุด');
  }
  if(step===2){
   if(panel)return info(close,'กลับสนามเพื่อจัดตำแหน่ง');
   return cfg.formation()?info($('boardGrid'),'แตะฮีโร่ในทีม แล้วแตะช่องว่างฝั่งตนเอง หรือลากฮีโร่ไปช่องใหม่'):info($('formationQuickBtn'),steps[2][1]);
  }
  if(step===4){
   if(panel)return info(close,'กลับสนามเพื่อดูแท็กทีม');
   const synergy=q('.team-synergy-panel');
   if(synergy?.open){
    const valid=cfg.core.teamSynergies(s,cfg.roster).some(x=>x.active);
    return info($('teamSynergies'),valid?'มีแท็กทำงานแล้ว กดตรวจโบนัสเพื่อผ่านภารกิจ':'ปรับทีมให้มีฮีโร่แท็กเดียวกันตามจำนวนที่กำหนด',valid?'synergy':null);
   }
   return info(synergy?.querySelector('summary'),steps[4][1]);
  }
  if(step===5){
   if(panel)return info(close,'กลับสนามเพื่อสู้บอส Normal');
   if(cfg.activity()||s.mode!=='normal'||cfg.core.farming(s))return info($('normalModeBtn'),'กลับโหมด Normal เพื่อดันด่านและชนะบอส');
   if(cfg.formation())return info($('formationQuickBtn'),'ออกจากการจัดทัพเพื่อเริ่มต่อสู้');
   if(!s.autoBattle)return info($('autoQuickBtn'),'เปิด Auto Battle ให้ทีมต่อสู้');
   if(!s.autoBoss)return info($('autoBossBtn'),'เปิด Auto Boss หรือกดท้าทายเมื่อปลดล็อก');
   return info(!$('challengeBtn').disabled?$('challengeBtn'):null,'ทีมกำลังสู้เอง รอชัยชนะบอส Normal ครั้งแรก · อัปเลเวลหรือจัดทีมเพิ่มได้');
  }
  if(panel?.id==='panel-farm'){
   if(cfg.activity())return info($('farmLeaveActivity'),'ออกจากกิจกรรมเดิมก่อนตั้งค่าฟาร์ม');
   if(cfg.core.farming(s))return info($('farmMode'),'โหมดฟาร์มพร้อมใช้งานแล้ว กดยืนยันการตั้งค่า','farm');
   return info($('farmMode'),steps[6][1]);
  }
  return info(panel?close:q('[data-mode-tile="farm"]'),steps[6][1]);
 }
 function hideSpot(){ $('tutorialSpotlight').hidden=true;$('tutorialArrow').hidden=true; }
 function place(n){
  const mission=$('tutorialMission'),w=document.documentElement.clientWidth,h=window.innerHeight;
  const r=visible(n)?n.getBoundingClientRect():null;
  const clip=r&&{left:Math.max(3,r.left-4),top:Math.max(3,r.top-4),right:Math.min(w-3,r.right+4),bottom:Math.min(h-3,r.bottom+4)};
  // Respect scrolling panels and overflow clipping, rather than highlighting obscured controls.
  if(clip)for(let p=n.parentElement;p&&p!==document.body;p=p.parentElement){
   const cs=getComputedStyle(p);if(!/(auto|scroll|hidden|clip)/.test(cs.overflow+xoverflow(cs)))continue;
   const x=p.getBoundingClientRect();clip.left=Math.max(clip.left,x.left);clip.right=Math.min(clip.right,x.right);clip.top=Math.max(clip.top,x.top);clip.bottom=Math.min(clip.bottom,x.bottom);
  }
  const on=clip&&clip.right-clip.left>12&&clip.bottom-clip.top>12;
  if(on){
   const box=$('tutorialSpotlight'),arrow=$('tutorialArrow');box.hidden=false;
   Object.assign(box.style,{left:clip.left+'px',top:clip.top+'px',width:(clip.right-clip.left)+'px',height:(clip.bottom-clip.top)+'px'});
   const below=clip.top<55;
   arrow.hidden=false;arrow.classList.toggle('below',below);
   Object.assign(arrow.style,{left:Math.max(15,Math.min(w-35,(clip.left+clip.right)/2-12))+'px',top:(below?Math.min(h-30,clip.bottom+5):Math.max(1,clip.top-35))+'px'});
  }else hideSpot();
  const mw=mission.offsetWidth,mh=mission.offsetHeight;
  let left=12,top=12;
  if(on){
   const options=[[12,12],[w-mw-12,12],[12,h-mh-12],[w-mw-12,h-mh-12]];
   const area=([x,y])=>Math.max(0,Math.min(x+mw,clip.right)-Math.max(x,clip.left))*Math.max(0,Math.min(y+mh,clip.bottom)-Math.max(y,clip.top));
   options.sort((a,b)=>area(a)-area(b));[left,top]=options[0];
  }
  mission.style.left=Math.max(6,left)+'px';mission.style.top=Math.max(6,top)+'px';
 }
 function xoverflow(cs){return cs.overflowX+' '+cs.overflowY;}
 function refresh(){
  if(!cfg)return;
  if(!active()||document.hidden){hideSpot();$('tutorialMission').hidden=true;return;}
  if(!frame)frame=requestAnimationFrame(draw);
 }
 function draw(){
  frame=0;
  if(!active()||document.hidden){hideSpot();$('tutorialMission').hidden=true;return;}
  const t=cfg.state().tutorial,mission=$('tutorialMission');
  if(['panel-tutorial','rewardModal','skillModal','trialModal','summonReveal'].some(id=>visible($(id)))){hideSpot();mission.hidden=true;return;}
  const r=route(t.step);target=r.node;claim=r.confirm;mission.hidden=false;
  text('tutorialMissionStep','ภารกิจ '+(t.step+1)+' / 7');text('tutorialMissionTitle',steps[t.step][0]);text('tutorialMissionHint',r.hint);
  text('tutorialMissionReward','รางวัล '+rewardLabel(cfg.core.TUTORIAL_REWARDS[t.step]));
  text('tutorialLocate',claim==='synergy'?'ตรวจโบนัส':claim==='farm'?'ยืนยันฟาร์ม':'ชี้ตำแหน่ง');
  $('tutorialLocate').disabled=!target&&!claim;
  if(shownStep!==t.step){shownStep=t.step;mission.dataset.step=String(t.step);}
  place(target);
 }
 function earned(result){
  if(!cfg)return;
  if(result.reward){text('tutorialEarned','✓ รับ '+rewardLabel(result.reward));clearTimeout(earnedTimer);earnedTimer=setTimeout(()=>{text('tutorialEarned','');refresh();},3500);}
  if(result.complete){const n=$('tutorialCompletion');n.textContent='✓ ผ่าน 7 ภารกิจ! '+(result.reward?'รับ '+rewardLabel(result.reward):'');n.hidden=false;clearTimeout(completeTimer);completeTimer=setTimeout(()=>n.hidden=true,5500);}
  refresh();
 }
 function init(options){
  if(cfg||!$('tutorialMission'))return;cfg=options;
  $('tutorialAction').addEventListener('click',()=>{cfg.core.tutorialStart(cfg.state());cfg.save();cfg.close();refresh();});
  const pause=()=>{cfg.core.tutorialPause(cfg.state());cfg.save();refresh();};
  $('tutorialPauseWelcome').addEventListener('click',()=>{pause();cfg.close();});
  $('tutorialPause').addEventListener('click',pause);
  $('tutorialLocate').addEventListener('click',()=>{
   if(!active())return;
   if(claim==='synergy'&&q('.team-synergy-panel')?.open)cfg.save('synergy');
   else if(claim==='farm'&&!cfg.activity()&&visible($('panel-farm'))&&cfg.core.farming(cfg.state()))cfg.save('farm');
   else target?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
   refresh();
  });
  document.addEventListener('click',refresh);document.addEventListener('change',refresh);document.addEventListener('toggle',refresh,true);
  document.addEventListener('scroll',refresh,{capture:true,passive:true});document.addEventListener('visibilitychange',refresh);
  window.addEventListener('resize',refresh,{passive:true});window.visualViewport?.addEventListener('resize',refresh,{passive:true});refresh();
 }
 window.AUTOCHEST_TUTORIAL_UI=Object.freeze({init,welcome,refresh,earned});
})();
