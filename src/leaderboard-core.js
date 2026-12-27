/* AUTOCHEST leaderboard: separate local records; never changes game saves. */
(function(root){
'use strict';
const KEY='AUTOCHEST_SAO_IDLE_V1', RECORD=KEY+':leaderboard-record-v1', PROFILE=KEY+':leaderboard-profile-v1';
const boards=Object.freeze({normal:{label:'Normal',unit:'ด่าน'},nightmare:{label:'Nightmare',unit:'ด่าน'},adventure:{label:'Dungeon Adventure',unit:'ชั้น'},gold:{label:'Gold Dungeon',unit:'ระดับ'},exp:{label:'EXP Dungeon',unit:'ระดับ'}});
const cap={normal:10000,nightmare:10000,adventure:10000,gold:1000,exp:1000};
const parse=(key)=>{try{return JSON.parse(root.localStorage.getItem(key)||'null')}catch{return null}};
const write=(key,value)=>{try{root.localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const epoch=s=>String(s?.accountEpoch||'')+'|'+String(s?.floorResetEvent||0);
const score=(key,x)=>Number.isSafeInteger(x)&&x>0&&x<=cap[key]?x:0;
function records(save=parse(KEY)){
 const tag=epoch(save),r=parse(RECORD);
 return r?.epoch===tag&&r.scores&&typeof r.scores==='object'?{epoch:tag,scores:r.scores}:{epoch:tag,scores:{}};
}
function record(key,value,save){if(!Object.hasOwn(boards,key)||!score(key,value)||!save||save.version!==1)return false;
 const r=records(save);if(score(key,r.scores[key])>=value)return false;r.scores[key]=value;return write(RECORD,r);}
function getScores(save=parse(KEY)){if(save?.version!==1)return {};
 const raw=records(save).scores, s={normal:score('normal',save.clearedStage),nightmare:score('nightmare',save.nightmare?.clearedStage)};
 for(const k of ['adventure','gold','exp'])s[k]=score(k,raw[k]);return s;}
function getProfile(save=parse(KEY)){if(save?.version!==1)return null;const p=parse(PROFILE);return p&&/^[a-f0-9]{64}$/.test(p.token)&&typeof p.name==='string'?p:null;}
function profile(name,save=parse(KEY)){if(save?.version!==1)throw Error('ไม่พบเซฟเกมในอุปกรณ์นี้');const n=name.trim();if([...n].length<2||[...n].length>24||/[\p{Cc}\p{Cf}]/u.test(n))throw Error('ชื่อจะต้องมี 2–24 ตัวอักษร และไม่มีอักขระควบคุม');
 const old=getProfile(save),token=old?.token||Array.from(root.crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 const p={name:n,token,epoch:epoch(save)};if(!write(PROFILE,p))throw Error('ไม่สามารถบันทึกชื่อในเครื่องได้');return p;}
root.AUTOCHEST_RANK=Object.freeze({boards,record,getScores,getProfile,profile});
})(typeof window!=='undefined'?window:globalThis);
