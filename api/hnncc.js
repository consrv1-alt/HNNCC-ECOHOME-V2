import {roomKey,codeHash,makeCode,signResident,readResident,txt,ident,safeUrl,configInput} from '../lib/security.js';
const errors={EMPTY_ROSTER:'Chưa có căn hộ đủ điều kiện.',NOT_VERIFIED:'Xác thực không hợp lệ hoặc đã bị thu hồi.',VOTING_CLOSED:'Cổng biểu quyết đã đóng.',STALE_QUESTIONS:'Nội dung đã thay đổi. Tải lại trước khi biểu quyết.',INVALID_VOTE:'Cần chọn đầy đủ nội dung hợp lệ.',INVALID_EVAL:'Điểm đánh giá không hợp lệ.',FORBIDDEN:'Không có quyền thực hiện.',STALE_CONFIG:'Dữ liệu đã thay đổi. Tải lại trước khi lưu.',QUESTIONS_LOCKED:'Nội dung đã khóa sau lần mở đầu tiên.',ROSTER_LOCKED:'Danh sách và trọng số đã khóa sau lần mở đầu tiên.',INVALID_CANDIDATE:'Ứng viên không hợp lệ.'};
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
 const send=(status,data)=>res.status(status).json(data);
 if(req.method!=='POST')return send(405,{error:'Chỉ hỗ trợ POST'});
 const {SUPABASE_URL:url,SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:service,SESSION_SECRET:secret,APP_ORIGIN:origin}=process.env;
 if(!url||!anon||!service||!secret||secret.length<32||!origin)return send(503,{error:'Chưa cấu hình hệ thống'});
 if(req.headers.origin!==origin)return send(403,{error:'Nguồn truy cập không hợp lệ'});
 async function http(path,method='GET',body,key=service,bearer=key){
  const r=await fetch(url.replace(/\/$/,'')+path,{method,headers:{apikey:key,Authorization:'Bearer '+bearer,'Content-Type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  const j=await r.json().catch(()=>null);if(!r.ok){const message=j?.message||j?.msg||'';const e=Error(errors[message]||'Máy chủ không thể xử lý yêu cầu.');e.status=errors[message]?409:r.status===401||r.status===403?401:503;throw e;}return j;
 }
 const rpc=(name,body)=>http('/rest/v1/rpc/'+name,'POST',body);
 const action=(a,role='',actor='',room='',hash='',data={})=>rpc('hnn_action',{p_action:a,p_role:role,p_actor:actor,p_room:room,p_hash:hash,p_data:data});
 try{
  const b=typeof req.body==='string'?JSON.parse(req.body):req.body;
  if(!b||typeof b!=='object'||JSON.stringify(b).length>2000000)return send(400,{error:'Yêu cầu quá lớn hoặc sai định dạng'});
  const d=b.data||{};const token=String(req.headers.authorization||'').replace(/^Bearer /,'');
  if(b.action==='public')return send(200,await action('public'));
  if(b.action==='login'){
   const email=txt(d.email,254).toLowerCase(),password=txt(d.password,256);
   const attempt=await rpc('hnn_attempt',{p_key:'admin:'+email});if(!attempt)return send(429,{error:'Quá nhiều lần thử. Đợi 15 phút.'});
   let auth;try{auth=await http('/auth/v1/token?grant_type=password','POST',{email,password},anon)}catch{return send(401,{error:'Đăng nhập không thành công'});}
   const rows=await http('/rest/v1/hnn_admins?user_id=eq.'+encodeURIComponent(auth.user.id)+'&select=role');
   if(!rows.length)return send(403,{error:'Tài khoản chưa được cấp quyền'});
   return send(200,{token:auth.access_token,role:rows[0].role});
  }
  if(b.action==='verify'){
   const room=roomKey(d.room);if(!/^[A-Z0-9]{2,30}$/.test(room)||!/^\d{10}$/.test(String(d.code)))return send(400,{error:'Nhập đúng mã căn và mã xác thực 10 số'});
   const ok=await rpc('hnn_attempt',{p_key:'resident:'+room});if(!ok)return send(429,{error:'Quá nhiều lần thử. Đợi 15 phút.'});
   const hash=codeHash(secret,room,d.code),resident=await action('verify','resident','',room,hash);
   return send(200,{resident,token:signResident(secret,room,hash)});
  }
  if(['vote','evaluation','candidate','like','qa'].includes(b.action)){
   const user=readResident(secret,token);if(!user)return send(401,{error:'Vui lòng xác thực lại căn hộ'});
   let input;
   if(b.action==='vote'){input={choices:d.choices,revision:d.revision}}
   if(b.action==='evaluation'){input={period:txt(d.period,80),scores:d.scores,comment:txt(d.comment??'',3000,false)}}
   if(b.action==='candidate'){input={type:txt(d.type,80),name:txt(d.name,120),room:txt(d.room,40),phone:txt(d.phone,30),role:txt(d.role??'',120,false),bio:txt(d.bio??'',3000,false),avatar:safeUrl(d.avatar,true)}}
   if(b.action==='qa')input={content:txt(d.content,3000)};
   if(b.action==='like')input={id:ident(d.id),liked:d.liked===true};
   return send(200,await action(b.action,'resident','',user.room,user.hash,input));
  }
  if(!token)return send(401,{error:'Cần đăng nhập quản trị'});
  const auth=await http('/auth/v1/user','GET',undefined,anon,token);
  const rows=await http('/rest/v1/hnn_admins?user_id=eq.'+encodeURIComponent(auth.id)+'&select=role');
  const role=rows[0]?.role;if(!role)return send(403,{error:'Chưa được cấp quyền'});
  if(b.action==='summary'||b.action==='backup')return send(200,await action(b.action,role,auth.id));
  if(!['super','bqt'].includes(role))return send(403,{error:'Chỉ có quyền xem'});
  if(b.action==='config')return send(200,await action('config',role,auth.id,'','',configInput(d)));
  if(b.action==='resident'){
   if(!Array.isArray(d.rows)||d.rows.length<1||d.rows.length>150)throw Error('Nhập 1–150 căn hộ mỗi lần');
   const codes=[],data=d.rows.map(row=>{const room=roomKey(row.room);const area=Number(row.area),weight=Number(row.weight);if(!/^[A-Z0-9]{2,30}$/.test(room)||!Number.isFinite(area)||area<=0||!Number.isFinite(weight)||weight<=0)throw Error('Mã căn, diện tích hoặc trọng số không hợp lệ');const code=makeCode();codes.push({room,code});return {room,owner:txt(row.owner,120),area,weight,active:row.active!==false,code_hash:codeHash(secret,room,code)};});
   if(new Set(data.map(x=>x.room)).size!==data.length)throw Error('Mã căn trùng trong danh sách');
   await action('resident',role,auth.id,'','',data);return send(200,{codes});
  }
  if(b.action==='rotate_code'){
   if(role!=='super')return send(403,{error:'Chỉ Super Admin được cấp lại mã'});
   const room=roomKey(d.room);if(!/^[A-Z0-9]{2,30}$/.test(room))throw Error('Mã căn không hợp lệ');
   const code=makeCode();await action('rotate_code',role,auth.id,'','',{room,code_hash:codeHash(secret,room,code)});
   return send(200,{room,code});
  }
  if(b.action==='candidate_status'){if(!['approved','pending','rejected'].includes(d.status))throw Error('Trạng thái không hợp lệ');return send(200,await action(b.action,role,auth.id,'','',{id:ident(d.id),status:d.status}));}
  if(b.action==='qa_reply')return send(200,await action(b.action,role,auth.id,'','',{id:ident(d.id),reply:txt(d.reply,3000)}));
  return send(400,{error:'Chức năng không hợp lệ'});
 }catch(e){return send(e.status||400,{error:e.message||'Yêu cầu không thành công'});}
}
