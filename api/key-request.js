import {deliverKeyNotice} from '../lib/key-notice.js';
import {mac} from '../lib/security.js';
import {requestInput,updateInput,states,isId} from '../lib/key-manual.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
 const send=(status,data)=>res.status(status).json(data);
 if(req.method!=='POST')return send(405,{error:'Chỉ hỗ trợ POST'});
 const {SUPABASE_URL:url,SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:service,SESSION_SECRET:secret,APP_ORIGIN:origin}=process.env;
 if(!url||!anon||!service||!secret||secret.length<32||!origin)return send(503,{error:'Chưa cấu hình hệ thống.'});
 if(req.headers.origin!==origin)return send(403,{error:'Nguồn truy cập không hợp lệ.'});
 const known={KEY_MANUAL_RATE:'Quá nhiều yêu cầu. Vui lòng thử lại sau.',KEY_MANUAL_STATE:'Trạng thái đã thay đổi. Vui lòng cập nhật.',KEY_MANUAL_NOT_FOUND:'Không tìm thấy yêu cầu.',KEY_MANUAL_INVALID:'Thông tin không hợp lệ.',KEY_MANUAL_FORBIDDEN:'Không có quyền thực hiện.'};
 async function http(path,body,key=service,bearer=key){
  const r=await fetch(url.replace(/\/$/,'')+path,{method:body===undefined?'GET':'POST',headers:{apikey:key,Authorization:'Bearer '+bearer,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const j=await r.json().catch(()=>null);
  if(!r.ok){const msg=j?.message||'';const e=Error(known[msg]||'Máy chủ chưa xử lý được yêu cầu. Kiểm tra SQL V2.7.1.');e.status=msg==='KEY_MANUAL_RATE'?429:msg==='KEY_MANUAL_FORBIDDEN'?403:known[msg]?409:r.status===401||r.status===403?401:503;throw e}return j;
 }
 const rpc=(a,actor,data)=>http('/rest/v1/rpc/hnn_key_manual_v271',{p_action:a,p_actor:actor,p_data:data});
 async function notify(id){
  if(!isId(id))return 'skipped';
  let claim;
  try{claim=await http('/rest/v1/rpc/hnn_key_email_v272',{p_action:'claim',p_id:id,p_attempt:null,p_result:null});}
  catch{console.warn('KEY_NOTICE_CLAIM_FAILED');return 'failed'}
  if(!claim?.claimed||!isId(claim.attempt))return 'skipped';
  const result=await deliverKeyNotice(id);
  try{const finished=await http('/rest/v1/rpc/hnn_key_email_v272',{p_action:'finish',p_id:id,p_attempt:claim.attempt,p_result:result});if(!finished?.updated)return 'uncertain';}
  catch{console.warn('KEY_NOTICE_STATUS_FAILED');return 'uncertain'}
  if(result!=='accepted')console.warn('KEY_NOTICE_'+result.toUpperCase());
  return result;
 }
 try{
  const b=typeof req.body==='string'?JSON.parse(req.body):req.body;
  if(!b||typeof b!=='object'||JSON.stringify(b).length>5000)return send(400,{error:'Dữ liệu không hợp lệ.'});
  const d=b.data||{};
  if(b.action==='submit'){
   const input=requestInput(d),ip=String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim();
   const outcome=await rpc('submit',null,{...input,ip_hash:mac(secret,'manual-key-ip:'+ip)});
   if(outcome?.limited)return send(429,{error:'Quá nhiều yêu cầu. Vui lòng thử lại sau.'});
   if(outcome?.notice_id)await notify(outcome.notice_id);
   if(!outcome?.ok)return send(503,{error:'Máy chủ chưa xác nhận lưu yêu cầu.'});
   return send(200,{ok:true}); // email errors do not block accepted requests
  }
  if(!['list','update','notify_retry'].includes(b.action))return send(400,{error:'Chức năng không hợp lệ.'});
  const token=String(req.headers.authorization||'').match(/^Bearer (\S+)$/)?.[1];
  if(!token)return send(401,{error:'Cần đăng nhập quản trị.'});
  const user=await http('/auth/v1/user',undefined,anon,token);
  const roles=await http('/rest/v1/hnn_admins?user_id=eq.'+encodeURIComponent(user.id)+'&select=role');
  if(roles[0]?.role!=='super')return send(403,{error:'Chỉ Super Admin được quản lý yêu cầu KEY.'});
  if(b.action==='notify_retry'){
   if(!isId(d.id))return send(400,{error:'Mã yêu cầu không hợp lệ.'});
   const status=await notify(d.id);return send(200,{status});
  }
  if(b.action==='list'){
   const status=states.includes(d.status)?d.status:'all',page=Number.isSafeInteger(d.page)?Math.max(1,Math.min(d.page,10000)):1;
   return send(200,await rpc('list',user.id,{status,page,q:String(d.q||'').slice(0,120).trim()}));
  }
  return send(200,await rpc('update',user.id,updateInput(d)));
 }catch(e){return send(e.status||400,{error:e.status?e.message:(e instanceof SyntaxError?'Dữ liệu không hợp lệ.':e.message||'Không thể xử lý yêu cầu.')})}
}
