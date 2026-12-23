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
  if(!r.ok)throw fail(j?.message==='ANLAC_CONFLICT'?'Cấu hình vừa được sửa ở nơi khác. Tải lại trước khi lưu.':r.status===401?'Phiên đăng nhập không hợp lệ':'Kiểm tra SQL V3.4 và nhật ký Vercel.',j?.message==='ANLAC_CONFLICT'?409:r.status===401?401:503);return j
 }
 const bearer=String(req.headers.authorization||'').match(/^Bearer (\S+)$/)?.[1];
 const getUser=()=>bearer?http('/auth/v1/user','GET',undefined,anon,bearer):Promise.reject(fail('Cần đăng nhập',401));
 const google=u=>u?.app_metadata?.provider==='google'||u?.app_metadata?.providers?.includes('google');
 const conf=()=>http('/rest/v1/hnn_anlac_config_v34?id=eq.1&select=data,revision').then(x=>{if(!x[0])throw fail('Chưa khởi tạo SQL V3.4',503);return {revision:x[0].revision,settings:validate(x[0].data)}});
 const me=u=>http('/rest/v1/hnn_anlac_residents_v34?user_id=eq.'+encodeURIComponent(u.id)+'&select=status').then(x=>x[0]?.status||'unregistered');
 try{
 const b=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!b||JSON.stringify(b).length>4300000)throw fail('Yêu cầu quá lớn');const d=b.data||{};
 if(b.action==='snapshot'){const c=await conf();let status='guest';if(c.settings.google_login&&bearer){try{const u=await getUser();if(google(u))status=await me(u)}catch{status='guest'}}return send(200,{revision:c.revision,settings:visible(c.settings,status==='approved'),status,auth:c.settings.google_login?{url:base,anon}:null})}
 if(b.action==='register'){const c=await conf();if(!c.settings.google_login)throw fail('Đăng ký đang tắt',403);const u=await getUser();if(!google(u)||!u.email||!u.email_confirmed_at)throw fail('Cần Gmail đã xác thực',403);const apartment=String(d.apartment||'').trim().toUpperCase();if(!/^[A-Z0-9.-]{2,24}$/.test(apartment))throw fail('Mã căn hộ không hợp lệ');await http('/rest/v1/hnn_anlac_residents_v34?on_conflict=user_id','POST',{user_id:u.id,email:u.email,full_name:String(u.user_metadata?.full_name||'').slice(0,120),apartment,status:'pending'},service,service,{Prefer:'resolution=ignore-duplicates,return=minimal'});return send(200,{status:await me(u)})}
 const u=await getUser();const roles=await http('/rest/v1/hnn_admins?user_id=eq.'+encodeURIComponent(u.id)+'&select=role');if(roles[0]?.role!=='super')throw fail('Chỉ Super Admin được quản lý An Lạc',403);
 if(b.action==='get')return send(200,await conf());
 if(b.action==='save'){if(!Number.isInteger(d.revision)||d.revision<0)throw fail('Phiên bản không hợp lệ');const settings=validate(d.settings);return send(200,await http('/rest/v1/rpc/hnn_anlac_save_v34','POST',{p_actor:u.id,p_revision:d.revision,p_data:settings}))}
 if(b.action==='residents'){const page=Math.max(0,Math.min(10000,Number(d.page)||0));return send(200,await http('/rest/v1/hnn_anlac_residents_v34?select=*&order=created_at.desc&limit=50&offset='+page*50))}
 if(b.action==='review'){if(!/^[a-f0-9-]{36}$/i.test(d.id)||!['approved','blocked','pending'].includes(d.status))throw fail('Trạng thái không hợp lệ');await http('/rest/v1/hnn_anlac_residents_v34?user_id=eq.'+d.id,'PATCH',{status:d.status},service,service,{Prefer:'return=minimal'});return send(200,{ok:true})}
 if(b.action==='upload'){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','audio/mpeg':'mp3'}[d.type];if(!ext||typeof d.base64!=='string'||d.base64.length>4194304||!/^[A-Za-z0-9+/]+={0,2}$/.test(d.base64))throw fail('Tệp JPG/PNG/WEBP/MP3 tối đa 3 MB');const bytes=Buffer.from(d.base64,'base64');const ok=ext==='jpg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:ext==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):ext==='webp'?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP':bytes.toString('ascii',0,3)==='ID3'||bytes[0]===255&&(bytes[1]&224)===224;if(!ok||bytes.length>3145728)throw fail('Tệp không hợp lệ');const path=randomUUID()+'.'+ext;const r=await fetch(base+'/storage/v1/object/hnn-anlac-v34/'+path,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':d.type,'x-upsert':'false'},body:bytes});if(!r.ok)throw fail('Không tải được tệp. Kiểm tra bucket V3.4',503);return send(200,{url:base+'/storage/v1/object/public/hnn-anlac-v34/'+path})}
 throw fail('Chức năng không hợp lệ');
 }catch(e){return send(e.status||400,{error:e.message||'Không xử lý được yêu cầu'})}
}
