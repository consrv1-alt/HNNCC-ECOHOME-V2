import {randomUUID} from 'node:crypto';
import {validate,visible} from '../assets/anlac/settings.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');const send=(s,b)=>res.status(s).json(b);
 if(req.method!=='POST')return send(405,{error:'Chỉ hỗ trợ POST'});
 const {SUPABASE_URL, SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:service,APP_ORIGIN:origin}=process.env;
 if(!SUPABASE_URL||!anon||!service||!origin)return send(503,{error:'Thiếu cấu hình Vercel'});
 if(req.headers.origin!==origin)return send(403,{error:'Nguồn truy cập không hợp lệ'});
 const base=SUPABASE_URL.replace(/\/$/,'');
 const fail=(message,status=400)=>Object.assign(Error(message),{status});
 async function http(path,method='GET',data,key=service,bearer=key,extra={}){
  const r=await fetch(base+path,{method,headers:{apikey:key,Authorization:'Bearer '+bearer,'Content-Type':'application/json',...extra},...(data===undefined?{}:{body:JSON.stringify(data)})});const j=await r.json().catch(()=>null);
  if(!r.ok&&String(j?.message||'').startsWith('AL40_')){const errors={AL40_FORBIDDEN:['Chỉ thành viên Google đã duyệt mới hiện diện trực tuyến.',403],AL40_INVALID:['Dữ liệu hiện diện không hợp lệ.',400]};const [m,code]=errors[j.message]||['Không đồng bộ được người chơi trực tuyến.',503];throw Object.assign(fail(m,code),{code:j.message})}
  if(!r.ok&&String(j?.message||'').startsWith('AL39_')){const errors={AL39_FORBIDDEN:['Chỉ thành viên Google đã duyệt được tham gia chính điện chung.',403],AL39_EXPIRED:['Phiên giữ chỗ đã hết hoặc mở ở thiết bị khác. Vào lại để nhận chỗ.',409],AL39_TAKEN:['Chỗ này vừa có người chọn. Hãy chọn bồ đoàn khác.',409],AL39_FULL:['Đã đạt giới hạn 10.000 chỗ.',409],AL39_INVALID:['Vị trí không hợp lệ.',400]};const [m,code]=errors[j.message]||['Không đồng bộ được chỗ ngồi.',503];throw Object.assign(fail(m,code),{code:j.message})}
  if(!r.ok&&String(j?.message||'').startsWith('AL35_')){const errors={AL35_FORBIDDEN:['Tài khoản không có quyền hoặc đang bị khóa.',403],AL35_RATE:['Chờ vài giây trước khi gửi tiếp.',429],AL35_CHAT_OFF:['Admin đã tạm đóng trò chuyện.',403],AL35_INVALID:['Nội dung không hợp lệ.',400],AL35_CONFIG:['Chưa khởi tạo cấu hình An Lạc.',503]};const [m,code]=errors[j.message]||['Không thể xử lý cộng đồng.',400];throw fail(m,code)}
  if(!r.ok)throw fail(j?.message==='ANLAC_CONFLICT'?'Cấu hình vừa được sửa ở nơi khác. Tải lại trước khi lưu.':r.status===401?'Phiên đăng nhập không hợp lệ':'Kiểm tra SQL V3.4/V3.5/V3.9 và nhật ký Vercel.',j?.message==='ANLAC_CONFLICT'?409:r.status===401?401:503);return j
 }
 const bearer=String(req.headers.authorization||'').match(/^Bearer (\S+)$/)?.[1];
 const getUser=()=>bearer?http('/auth/v1/user','GET',undefined,anon,bearer):Promise.reject(fail('Cần đăng nhập',401));
 const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
 const google=u=>u?.app_metadata?.provider==='google'||u?.app_metadata?.providers?.includes('google');
 const conf=()=>http('/rest/v1/hnn_anlac_config_v34?id=eq.1&select=data,revision').then(x=>{if(!x[0])throw fail('Chưa khởi tạo SQL V3.4',503);return {revision:x[0].revision,settings:validate(x[0].data)}});
 const community=(u,action,data={})=>http('/rest/v1/rpc/hnn_anlac_community_v35','POST',{p_actor:u.id,p_action:action,p_data:data});
 const me=u=>http('/rest/v1/hnn_anlac_residents_v34?user_id=eq.'+encodeURIComponent(u.id)+'&select=status').then(x=>x[0]?.status||'unregistered');
 try{
 const b=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!b||JSON.stringify(b).length>4300000)throw fail('Yêu cầu quá lớn');const d=b.data||{};
 if(b.action==='snapshot'){const c=await conf();let status='guest',profile=null;if(c.settings.google_login&&bearer){const u=await getUser();if(google(u)&&u.email&&u.email_confirmed_at){const joined=await community(u,'join');status=joined.status;profile=joined.profile||null}}return send(200,{revision:c.revision,settings:visible(c.settings,status==='approved'),status,profile,auth:c.settings.google_login?{url:base,anon}:null})}
 if(['community_poll','community_send','community_profile'].includes(b.action)){const u=await getUser();if(!google(u)||!u.email||!u.email_confirmed_at)throw fail('Cần Gmail đã xác thực',403);const action=b.action.slice(10);let payload={};if(action==='send'){if(typeof d.body!=='string'||d.body.trim().length<1||d.body.trim().length>300||/[\u0000-\u001f\u007f]/.test(d.body)||!uuid(d.id))throw fail('Tin nhắn không hợp lệ (tối đa 300 ký tự)');payload={body:d.body.trim(),id:d.id}}if(action==='profile'){if(typeof d.name!=='string'||d.name.trim().length<2||d.name.trim().length>30||/[\u0000-\u001f\u007f]/.test(d.name)||!['👨','👩','👦','👧','👴','👵'].includes(d.avatar))throw fail('Tên hoặc avatar không hợp lệ');payload={name:d.name.trim(),avatar:d.avatar}}return send(200,await community(u,action,payload))}
 if(['hall_join','hall_poll','hall_select','hall_leave'].includes(b.action)){
  const u=await getUser();if(!google(u)||!u.email||!u.email_confirmed_at)throw fail('Cần Google đã xác thực',403);
  const action=b.action.slice(5);if(!uuid(d.session)||action==='select'&&(!Number.isInteger(d.seat)||d.seat<1||d.seat>10000))throw fail('Chỗ ngồi không hợp lệ');
  return send(200,await http('/rest/v1/rpc/hnn_anlac_hall_v39','POST',{p_actor:u.id,p_session:d.session,p_action:action,p_seat:action==='select'?d.seat:null}));
 }
 if(['presence_sync','presence_leave'].includes(b.action)){
  const u=await getUser();if(!google(u)||!u.email||!u.email_confirmed_at)throw fail('Cần Google đã xác thực',403);
  const action=b.action==='presence_sync'?'sync':'leave';
  const payload=action==='sync'?{
   name:typeof d.name==='string'?d.name.trim().slice(0,30):'',
   avatar:['👨','👩','👦','👧','👴','👵'].includes(d.avatar)?d.avatar:'👨',
   x:Number.isFinite(Number(d.x))?Number(d.x):505,
   y:Number.isFinite(Number(d.y))?Number(d.y):770,
   face:['front','back','side'].includes(d.face)?d.face:'front',
   flip:Number(d.flip)<0?-1:1,
   pose:typeof d.pose==='string'?d.pose.slice(0,16):'',
   zone:d.zone==='hall'?'hall':'map',
   seat:Number.isInteger(d.seat)&&d.seat>=1&&d.seat<=10000?d.seat:null
  }:{};
  return send(200,await http('/rest/v1/rpc/hnn_anlac_presence_v40','POST',{p_actor:u.id,p_action:action,p_data:payload}));
 }
 if(b.action==='register'){const c=await conf();if(!c.settings.google_login)throw fail('Đăng ký đang tắt',403);const u=await getUser();if(!google(u)||!u.email||!u.email_confirmed_at)throw fail('Cần Gmail đã xác thực',403);const apartment=String(d.apartment||'').trim().toUpperCase();if(!/^[A-Z0-9.-]{2,24}$/.test(apartment))throw fail('Mã căn hộ không hợp lệ');await http('/rest/v1/hnn_anlac_residents_v34?on_conflict=user_id','POST',{user_id:u.id,email:u.email,full_name:String(u.user_metadata?.full_name||'').slice(0,120),apartment,status:c.settings.auto_approve?'approved':'pending'},service,service,{Prefer:'resolution=ignore-duplicates,return=minimal'});return send(200,{status:await me(u)})}
 const u=await getUser();const roles=await http('/rest/v1/hnn_admins?user_id=eq.'+encodeURIComponent(u.id)+'&select=role');if(roles[0]?.role!=='super')throw fail('Chỉ Super Admin được quản lý An Lạc',403);
 if(b.action==='get')return send(200,await conf());
 if(b.action==='save'){if(!Number.isInteger(d.revision)||d.revision<0)throw fail('Phiên bản không hợp lệ');const settings=validate(d.settings);return send(200,await http('/rest/v1/rpc/hnn_anlac_save_v34','POST',{p_actor:u.id,p_revision:d.revision,p_data:settings}))}
 if(b.action==='residents'){const page=Math.max(0,Math.min(10000,Number(d.page)||0));return send(200,await http('/rest/v1/hnn_anlac_residents_v34?select=*&order=created_at.desc&limit=50&offset='+page*50))}
 if(b.action==='review'){if(!uuid(d.id)||!['approved','blocked','pending'].includes(d.status))throw fail('Trạng thái không hợp lệ');return send(200,await community(u,'admin_review',{id:d.id,status:d.status}))}
 if(b.action==='chat_admin')return send(200,await community(u,'admin_messages'));
 if(b.action==='chat_delete'){if(!uuid(d.id))throw fail('Tin nhắn không hợp lệ');return send(200,await community(u,'admin_delete',{id:d.id}))}
 if(b.action==='upload_ticket'){
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','audio/mpeg':'mp3'}[d.type];
  if(!ext||!Number.isInteger(d.size)||d.size<1||d.size>20*1024*1024)throw fail('Chỉ nhận JPG/PNG/WEBP/MP3 tối đa 20 MB');
  const path=randomUUID()+'.'+ext,bucket='hnn-anlac-v34';
  const r=await fetch(base+'/storage/v1/object/upload/sign/'+bucket+'/'+path,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json','x-upsert':'false'},body:'{}'});
  const j=await r.json().catch(()=>null);if(!r.ok)throw fail('Không tạo được phiên tải tệp (Storage HTTP '+r.status+'). Kiểm tra bucket hnn-anlac-v34 và SQL V3.8.',503);
  let signed;try{signed=new URL(base+'/storage/v1'+j.url)}catch{throw fail('Storage không trả link tải tệp hợp lệ.',503)}
  if(signed.origin!==new URL(base).origin||signed.pathname!=='/storage/v1/object/upload/sign/'+bucket+'/'+path||!signed.searchParams.get('token'))throw fail('Storage không trả link tải tệp hợp lệ.',503);
  return send(200,{upload_url:signed.href,anon,url:base+'/storage/v1/object/public/'+bucket+'/'+path});
 }
 if(b.action==='upload'){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','audio/mpeg':'mp3'}[d.type];if(!ext||typeof d.base64!=='string'||d.base64.length>4194304||!/^[A-Za-z0-9+/]+={0,2}$/.test(d.base64))throw fail('Tệp JPG/PNG/WEBP/MP3 tối đa 3 MB');const bytes=Buffer.from(d.base64,'base64');const ok=ext==='jpg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:ext==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):ext==='webp'?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP':bytes.toString('ascii',0,3)==='ID3'||bytes[0]===255&&(bytes[1]&224)===224;if(!ok||bytes.length>3145728)throw fail('Tệp không hợp lệ');const path=randomUUID()+'.'+ext;const r=await fetch(base+'/storage/v1/object/hnn-anlac-v34/'+path,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':d.type,'x-upsert':'false'},body:bytes});
  if(!r.ok)throw fail('Không tải được tệp (Storage HTTP '+r.status+'). Kiểm tra bucket V3.4.',503);return send(200,{url:base+'/storage/v1/object/public/hnn-anlac-v34/'+path})}

 throw fail('Chức năng không hợp lệ');
 }catch(e){return send(e.status||400,{error:e.message||'Không xử lý được yêu cầu',...(e.code?{code:e.code}:{})})}
}
