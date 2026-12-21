import {parseCommand,newRequest,claimHash,isId,keyApproval,unseal} from '../lib/key-request.js';
import '../assets/theme.js';
import {createHmac,createCipheriv,createDecipheriv,randomBytes,randomUUID} from 'node:crypto';
import {roomKey,codeHash,makeCode,signResident,readResident,txt,ident,safeUrl,configInput} from '../lib/security.js';
const errors={KEY_RATE:"Quá nhiều yêu cầu. Vui lòng thử lại sau.",KEY_INVALID:"Yêu cầu không hợp lệ.",KEY_NOT_FOUND:"Không tìm thấy yêu cầu hoặc sai mã tra cứu.",KEY_STATE:"Trạng thái đã thay đổi. Tải lại danh sách.",KEY_VERIFY:"Mã đối chiếu không đúng hoặc chưa xác minh.",KEY_MISMATCH:"KEY trong file không khớp mã đang hoạt động của căn hộ.",THEME_CHANGED:"Chủ đề đã thay đổi trên thiết bị khác. Cập nhật trang trước khi lưu.",THEME_INVALID:"Cấu hình chủ đề không hợp lệ.",UNLOCK_OPEN:"Cần đóng cổng biểu quyết trước khi mở khóa.",UNLOCK_HAS_BALLOTS:"Đã có phiếu chính thức. Không được thay đổi nội dung.",UNLOCK_ALREADY:"Nội dung đã được mở khóa. Hãy tải lại.",UNLOCK_INVALID:"Lý do mở khóa không hợp lệ.",UNLOCK_FORBIDDEN:"Chỉ Super Admin được mở khóa.",REGULATION_CHANGED:'Bản dự thảo đã được cập nhật bởi người khác. Tải lại trước khi lưu.',REGULATION_FORBIDDEN:'Không có quyền sửa quy chế.',REGULATION_INVALID:'Dự thảo không hợp lệ.',BRAND_CHANGED:'Nhận diện website đã thay đổi. Tải lại để chỉnh sửa.',INVALID_CONFIG:'Cấu hình hội nghị không hợp lệ.',NOMINATION_CHANGED:'Nhiệm kỳ đã thay đổi. Tải lại trang.',NOMINATION_CLOSED:'Chưa mở đề cử thành viên này.',NO_NOMINATIONS:'Chưa có lượt đề cử.',IMPORT_CONFLICT:'Hồ sơ hoặc danh sách đã thay đổi. Mở lại hồ sơ để đối chiếu.',IMPORT_NOT_FOUND:'Không tìm thấy hồ sơ nhập.',INVALID_IMPORT:'Dữ liệu hồ sơ nhập không hợp lệ.',EMPTY_ROSTER:'Chưa có căn hộ đủ điều kiện.',NOT_VERIFIED:'Xác thực không hợp lệ hoặc đã bị thu hồi.',VOTING_CLOSED:'Cổng biểu quyết đã đóng.',STALE_QUESTIONS:'Nội dung đã thay đổi. Tải lại trước khi biểu quyết.',INVALID_VOTE:'Cần chọn đầy đủ nội dung hợp lệ.',INVALID_EVAL:'Điểm đánh giá không hợp lệ.',FORBIDDEN:'Không có quyền thực hiện.',STALE_CONFIG:'Dữ liệu đã thay đổi. Tải lại trước khi lưu.',QUESTIONS_LOCKED:'Nội dung đã khóa sau lần mở đầu tiên.',ROSTER_LOCKED:'Danh sách và trọng số đã khóa sau lần mở đầu tiên.',INVALID_CANDIDATE:'Ứng viên không hợp lệ.'};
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
  if(!b||typeof b!=='object'||JSON.stringify(b).length>(b.action==='media_upload'?4300000:2000000))return send(400,{error:'Yêu cầu quá lớn hoặc sai định dạng'});
  const d=b.data||{};const token=String(req.headers.authorization||'').replace(/^Bearer /,'');
  const keyRpc=(a,actor,data)=>rpc('hnn_key_request_v27',{p_action:a,p_actor:actor,p_data:data});
  if(b.action==='key_submit'){
   const info=parseCommand(d.command),r=newRequest(secret);
   const ip=String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim();
   if(!await rpc('hnn_attempt',{p_key:'key-request-ip:'+claimHash(secret,ip)}))return send(429,{error:'Quá nhiều yêu cầu. Thử lại sau 15 phút.'});
   await keyRpc('submit',null,{...info,id:r.id,hash:r.hash,challenge:r.challenge});
   return send(200,{id:r.id,token:r.token,challenge:r.challenge,state:'pending'});
  }
  if(['key_status','key_claim'].includes(b.action)){
   if(!isId(d.id)||typeof d.token!=='string'||! /^[a-f0-9]{64}$/.test(d.token))throw Error('Mã tra cứu không hợp lệ.');
   const result=await keyRpc(b.action==='key_status'?'status':'claim',null,{id:d.id,hash:claimHash(secret,d.token)});
   if(result.cipher){const code=unseal(secret,d.id,result.cipher);return send(200,{state:'claimed',code});}
   return send(200,result);
  }
  if(b.action==='branding_public')return send(200,await rpc('hnn_brand_v241',{p_action:'get',p_role:'',p_actor:'',p_data:{}}));
  if(b.action==='public')return send(200,await action('public'));
  if(b.action==='regulations_list')return send(200,await http('/rest/v1/hnn_regulations?select=id,revision,data,updated_at'));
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
  if(['nomination_submit','nomination_state'].includes(b.action)){
   const user=readResident(secret,token);if(!user)return send(401,{error:'Vui lòng xác thực lại căn hộ'});
   return send(200,await rpc('hnn_nomination',{p_action:b.action==='nomination_submit'?'submit':'state',p_role:'resident',p_actor:'',p_room:user.room,p_hash:user.hash,p_data:b.action==='nomination_submit'?{id:ident(d.id),term:txt(d.term,30)}:{}}));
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
  if(['key_list','key_approve','key_reject'].includes(b.action)){
   if(role!=='super')return send(403,{error:'Chỉ Super Admin được cấp KEY.'});
   if(b.action==='key_list')return send(200,await keyRpc('list',auth.id,{}));
   if(!isId(d.id))throw Error('Yêu cầu không hợp lệ.');
   if(b.action==='key_approve'){
    if(!await rpc('hnn_attempt',{p_key:'key-approval:'+auth.id+':'+d.id}))return send(429,{error:'Quá nhiều lần đối chiếu. Thử lại sau 15 phút.'});
    return send(200,await keyRpc('approve',auth.id,keyApproval(secret,d)));
   }
   return send(200,await keyRpc('reject',auth.id,{id:d.id}));
  }
  if(b.action==='summary')return send(200,await action('summary',role,auth.id));
  if(b.action==='backup'){
   if(role!=='super')return send(403,{error:'Chỉ Super Admin được sao lưu'});
   const backup=await action('backup',role,auth.id);
   backup.nominations=await rpc('hnn_nomination',{p_action:'backup',p_role:role,p_actor:auth.id,p_room:'',p_hash:'',p_data:{}});
   try{backup.regulations=await http('/rest/v1/hnn_regulations?select=id,revision,data,updated_at')}catch{backup.regulationsBackupWarning='Chưa sao lưu được dự thảo quy chế; kiểm tra migration V2.5.';}
   return send(200,backup);
  }
  if(!['super','bqt'].includes(role))return send(403,{error:'Chỉ có quyền xem'});
  if(b.action==='theme_update'){
   if(role!=='super')return send(403,{error:'Chỉ Super Admin được đổi chủ đề'});
   if(!Number.isSafeInteger(d.revision)||d.revision<0||d.revision>2147483646)throw Error('Phiên bản chủ đề không hợp lệ');
   const theme=globalThis.EcoTheme.validate(d.theme);
   return send(200,await rpc('hnn_theme_v263',{p_actor:auth.id,p_revision:d.revision,p_theme:theme}));
  }
  if(b.action==='unlock_voting'){
   if(role!=='super')return send(403,{error:'Chỉ Super Admin được mở khóa'});
   if(!Number.isSafeInteger(d.revision)||d.revision<1||d.revision>2147483647)throw Error('Phiên bản cấu hình không hợp lệ');
   const reason=txt(d.reason,200);
   return send(200,await rpc('hnn_unlock_voting_v262',{p_actor:auth.id,p_revision:d.revision,p_reason:reason}));
  }
  if(b.action==='regulations_save'){
   const id=ident(d.id),revision=d.revision,source=d.document;
   if(!Number.isSafeInteger(revision)||revision<1||!source||source.id!==id||!Array.isArray(source.clauses)||!source.clauses.length||source.clauses.length>250)throw Error('Dự thảo không hợp lệ');
   const clauses=source.clauses.map(c=>({id:ident(c.id),chapter:txt(c.chapter??'',300,false),code:txt(c.code,80),title:txt(c.title,500),content:txt(c.content,20000)}));
   if(new Set(clauses.map(c=>c.id)).size!==clauses.length)throw Error('Mã điều khoản bị trùng');
   const order=Number(source.order);
   if(!Number.isInteger(order)||order<1||order>100)throw Error('Thứ tự không hợp lệ');
   const doc={id,order,title:txt(source.title,500),shortTitle:txt(source.shortTitle,180),subtitle:txt(source.subtitle??'',500,false),clauses};
   return send(200,await rpc('hnn_regulation_save_v25',{p_actor:auth.id,p_id:id,p_revision:revision,p_data:doc}));
  }
  // Private, durable import drafts. Only Super Admin can access originals.
  if(['import_list','import_save','import_get','import_preview','import_delete','import_sync'].includes(b.action)){
   if(role!=='super')return send(403,{error:'Chỉ Super Admin quản lý file gốc'});
   const id=b.action==='import_list'?null:String(d.id||'').toLowerCase();
   if(id!==null&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('ID hồ sơ không hợp lệ');
   const imp=(a,data={})=>rpc('hnn_import',{p_action:a,p_role:role,p_actor:auth.id,p_id:id,p_data:data});
   const key=createHmac('sha256',secret).update('hnncc:private-import:v1').digest();
   const seal=raw=>{const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(id));const body=Buffer.concat([cipher.update(raw),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64')};
   const unseal=encoded=>{try{const blob=Buffer.from(encoded,'base64'),dec=createDecipheriv('aes-256-gcm',key,blob.subarray(0,12));dec.setAAD(Buffer.from(id));dec.setAuthTag(blob.subarray(12,28));return Buffer.concat([dec.update(blob.subarray(28)),dec.final()]).toString('base64')}catch{throw Error('Không giải mã được file gốc. Kiểm tra SESSION_SECRET đã dùng khi lưu.')}};

   if(b.action==='import_list')return send(200,await imp('list'));
   if(b.action==='import_preview')return send(200,await imp('rows'));
   if(b.action==='import_get'){const f=await imp('get');return send(200,{...f,original_b64:unseal(f.original_b64)})}
   if(b.action==='import_delete')return send(200,await imp('delete'));
   if(b.action==='import_save'){
    const filename=txt(d.filename,200);
    if(!/\.(csv|json)$/i.test(filename)||/[\\/\x00-\x1f]/.test(filename))throw Error('Tên file không hợp lệ');
    if(typeof d.original_b64!=='string'||d.original_b64.length>700000||!d.original_b64.length||!/^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(d.original_b64))throw Error('File gốc không hợp lệ hoặc quá lớn');
    if(!Array.isArray(d.rows)||d.rows.length<1||d.rows.length>5000||!['skip','replace'].includes(d.mode))throw Error('Dữ liệu nhập không hợp lệ');
    const data=d.rows.map(row=>{const room=roomKey(row.room),area=Number(row.area),weight=Number(row.weight);
     if(!/^[A-Z0-9]{2,30}$/.test(room)||!Number.isFinite(area)||area<=0||!Number.isFinite(weight)||weight<=0||typeof row.active!=='boolean')throw Error('Dữ liệu căn hộ không hợp lệ');
     return {room,owner:txt(row.owner,120),area,weight,active:row.active};});
    if(new Set(data.map(x=>x.room)).size!==data.length)throw Error('Mã căn trùng');
    const original=Buffer.from(d.original_b64,'base64');if(original.length>500*1024||!original.length)throw Error('File gốc vượt quá 500 KB');
    const digest=createHmac('sha256',key).update(original).digest('hex');
    return send(200,await imp('save',{filename,original_b64:seal(original),original_digest:digest,rows:data,mode:d.mode}));
   }
   const draft=await imp('rows');
   if(draft.synced_at)return send(200,{...draft.result,already:true,codes:[]});
   const codes=draft.rows.map(r=>({room:r.room,code:makeCode()}));
   const hashes=Object.fromEntries(codes.map(c=>[c.room,codeHash(secret,c.room,c.code)]));
   const expected=Array.isArray(d.expected_existing)?d.expected_existing.map(roomKey):[];
   if(expected.length>5000||new Set(expected).size!==expected.length||expected.some(x=>! /^[A-Z0-9]{2,30}$/.test(x)))throw Error('Danh sách đối chiếu không hợp lệ');
   const result=await imp('sync',{hashes,expected_existing:expected.sort()});
   const written=new Set(result.written||[]);
   const {written:ignored,...summary}=result;
   return send(200,{...summary,codes:codes.filter(c=>written.has(c.room))});
  }
  if(b.action==='brand_update'){
   if(role!=='super')return send(403,{error:'Chỉ Super Admin được thay đổi nhận diện website'});
   const prefix=url.replace(/\/$/,'')+'/storage/v1/object/public/hnn-public-media/portraits/';
   const brandUrl=v=>{if(v==='')return '';if(typeof v!=='string'||!v.startsWith(prefix)||! /^[a-f0-9-]{36}\.png$/.test(v.slice(prefix.length)))throw Error('Ảnh phải được tải lên từ mục Nhận diện website');return v};
   if(!d.brand||!d.expected)throw Error('Dữ liệu nhận diện không hợp lệ');
   const brand={logo:brandUrl(d.brand.logo),icon:brandUrl(d.brand.icon)};
   const expected={logo:brandUrl(d.expected.logo),icon:brandUrl(d.expected.icon)};
   return send(200,await rpc('hnn_brand_v241',{p_action:'update',p_role:role,p_actor:auth.id,p_data:{brand,expected}}));
  }
  if(b.action==='media_upload'){
   if(d.publicConfirmed!==true)throw Error('Xác nhận tài liệu hoặc ảnh được phép công khai');
   const type=String(d.type||''),ext={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[type];
   if(!ext||typeof d.base64!=='string'||d.base64.length>4200000||! /^[A-Za-z0-9+/]+={0,2}$/.test(d.base64))throw Error('Chỉ hỗ trợ PDF, JPG, PNG, WEBP');
   const data=Buffer.from(d.base64,'base64'), max=type==='application/pdf'?3145728:1048576;
   if(!data.length||data.length>max)throw Error('PDF tối đa 3 MB; ảnh tối đa 1 MB');
   const sig=type==='application/pdf'?data.subarray(0,5).toString()==='%PDF-':type==='image/jpeg'?data.subarray(0,3).equals(Buffer.from([255,216,255])):type==='image/png'?data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):data.subarray(0,4).toString()==='RIFF'&&data.subarray(8,12).toString()==='WEBP';
   if(!sig)throw Error('Nội dung file không đúng định dạng');
   if(type==='application/pdf'){
    const current=await action('summary',role,auth.id);if(current.config.locked)throw Error('Nội dung hội nghị đã khóa');
   }
   const path=(type==='application/pdf'?'documents/':'portraits/')+randomUUID()+'.'+ext;
   const base=url.replace(/\/$/,'');
   const uploaded=await fetch(base+'/storage/v1/object/hnn-public-media/'+path,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':type,'x-upsert':'false'},body:data});
   if(!uploaded.ok)return send(503,{error:'Không lưu được file. Kiểm tra bucket hnn-public-media trong Supabase Storage.'});
   return send(200,{url:base+'/storage/v1/object/public/hnn-public-media/'+path,type});
  }
  if(b.action==='nomination_summary'||b.action==='nomination_candidate')return send(200,await rpc('hnn_nomination',{p_action:b.action==='nomination_summary'?'summary':'publish_candidate',p_role:role,p_actor:auth.id,p_room:'',p_hash:'',p_data:b.action==='nomination_candidate'?{id:ident(d.id)}:{}}));
  if(b.action==='config')return send(200,await rpc('hnn_config_v24',{p_role:role,p_actor:auth.id,p_data:configInput(d)}));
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
