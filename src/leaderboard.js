/* Public alpha leaderboard UI. Data is fetched only on open/refresh or explicit submission. */
(()=>{'use strict';
const R=window.AUTOCHEST_RANK,C=window.AUTOCHEST_RANK_CONFIG||{},$=id=>document.getElementById(id);
let board='normal', generation=0;
const fmt=n=>Number(n||0).toLocaleString('th-TH');
const txt=(tag,value)=>{const node=document.createElement(tag);node.textContent=value;return node};
const profile=R.getProfile();if(profile)$('nickname').value=profile.name;
function local(){const scores=R.getScores();const frag=document.createDocumentFragment();for(const [key,b] of Object.entries(R.boards)){const box=txt('div','');box.className='record';box.append(txt('small',b.label),txt('b',scores[key]?fmt(scores[key])+' '+b.unit:'—'));frag.append(box)}$('localRecords').replaceChildren(frag);return scores;}
function select(key){board=key;for(const button of $('boards').children)button.setAttribute('aria-pressed',String(button.dataset.board===key));$('boardTitle').textContent=R.boards[key].label;$('scoreTitle').textContent=R.boards[key].unit;load();}
for(const [key,b] of Object.entries(R.boards)){const button=txt('button',b.label);button.type='button';button.dataset.board=key;button.addEventListener('click',()=>select(key));$('boards').append(button)}
async function api(action,body={}){
 if(!C.url||!C.key)throw Error('ระบบออนไลน์ยังรอการเชื่อมต่อฐานข้อมูล');
 const res=await fetch(C.url,{method:'POST',headers:{'Content-Type':'application/json',apikey:C.key},body:JSON.stringify({action,...body}),signal:AbortSignal.timeout(12000)});
 const data=await res.json();if(!res.ok||data.error)throw Error(data.error||'ไม่สามารถติดต่อเซิร์ฟเวอร์ได้');return data;
}
async function load(){const id=++generation,key=board;$('ranking').replaceChildren();$('own').hidden=true;$('boardNotice').textContent='กำลังโหลดอันดับ…';$('refresh').disabled=true;
 try{const p=R.getProfile();const data=await api('list',{board:key,token:p?.token});if(id!==generation)return;
  const frag=document.createDocumentFragment();for(const row of data.rows||[]){const tr=document.createElement('tr');tr.dataset.top=String(row.rank);tr.append(txt('td','#'+fmt(row.rank)),txt('td',row.name),txt('td',fmt(row.score)));frag.append(tr)}
  $('ranking').replaceChildren(frag);$('boardNotice').textContent=data.rows?.length?'อันดับสูงสุด '+data.rows.length+' คน':'ยังไม่มีผู้ส่งสถิติในโหมดนี้';
  if(data.own){$('own').textContent='อันดับของคุณ #'+fmt(data.own.rank)+' · '+fmt(data.own.score)+' '+R.boards[key].unit;$('own').hidden=false}
 }catch(e){if(id===generation)$('boardNotice').textContent=e.message+' · กดรีเฟรชเพื่อลองใหม่';}finally{if(id===generation)$('refresh').disabled=false;}}
$('refresh').addEventListener('click',()=>{local();load()});
$('join').addEventListener('submit',async ev=>{ev.preventDefault();$('submit').disabled=true;$('submitStatus').textContent='กำลังส่งสถิติ…';
 try{const scores=local();if(!Object.values(scores).some(n=>n>0))throw Error('ยังไม่มีสถิติที่ผ่านแล้ว');if(!C.url||!C.key)throw Error('ระบบออนไลน์ยังรอการเชื่อมต่อฐานข้อมูล');const p=R.profile($('nickname').value);await api('submit',{token:p.token,name:p.name,scores});$('submitStatus').textContent='บันทึกสถิติสูงสุดแล้ว';await load();}
 catch(e){$('submitStatus').textContent=e.message;}finally{$('submit').disabled=false;}});
local();select('normal');
})();