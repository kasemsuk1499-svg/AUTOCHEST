// Guest-owned alpha leaderboard. The public key is not a secret; guest token is.
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"apikey, content-type, authorization","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const bounds={normal:10000,nightmare:10000,adventure:10000,gold:1000,exp:1000};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const hash=async(token)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,"0")).join("");
async function rpc(name,args){
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)throw Error("Backend unavailable");
 const res=await fetch(url+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(args)});
 if(!res.ok){console.error("ranking database error",res.status);throw Error("Database unavailable");}
 return await res.json();
}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
  if(Number(req.headers.get("content-length")||0)>4096)return reply({error:"Request too large"},413);
  const raw=await req.text();if(raw.length>4096)return reply({error:"Request too large"},413);
  let body;try{body=JSON.parse(raw)}catch{return reply({error:"ข้อมูลไม่ถูกต้อง"},400)}
  if(!body||typeof body!=="object")return reply({error:"ข้อมูลไม่ถูกต้อง"},400);
  const token=body.token;
  if(token!==undefined&&(typeof token!=="string"||!/^[a-f0-9]{64}$/.test(token)))return reply({error:"รหัสผู้เล่นไม่ถูกต้อง"},400);
  if(body.action==="list"){
   if(!Object.hasOwn(bounds,body.board))return reply({error:"ไม่พบประเภทอันดับ"},400);
   return reply(await rpc("autochest_rank_list",{p_board:body.board,p_token:token?await hash(token):null}));
  }
  if(body.action==="submit"){
   if(!token||typeof body.name!=="string"||!body.scores||typeof body.scores!=="object"||Array.isArray(body.scores))return reply({error:"ข้อมูลไม่ถูกต้อง"},400);
   const name=body.name.trim();
   if([...name].length<2||[...name].length>24||/[\p{Cc}\p{Cf}]/u.test(name))return reply({error:"ชื่อไม่ถูกต้อง"},400);
   const scores={};
   for(const [k,v] of Object.entries(body.scores)){if(!Object.hasOwn(bounds,k)||typeof v!=="number"||!Number.isSafeInteger(v)||v<0||v>bounds[k])return reply({error:"สถิติไม่ถูกต้อง"},400);if(v>0)scores[k]=v}
   if(!Object.keys(scores).length)return reply({error:"ยังไม่มีสถิติ"},400);
   const accepted=await rpc("autochest_rank_submit",{p_token:await hash(token),p_name:name,p_scores:scores});
   return accepted?reply({ok:true}):reply({error:"กรุณารอ 5 วินาทีก่อนส่งใหม่"},429);
  }
  return reply({error:"ไม่พบคำสั่ง"},400);
 }catch(e){console.error("leaderboard request failed");return reply({error:"ระบบอันดับไม่พร้อมใช้งาน กรุณาลองใหม่"},503)}
});