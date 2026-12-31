import {createHash} from 'node:crypto';

export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');const send=(s,b)=>res.status(s).json(b);
 if(req.method!=='POST')return send(405,{error:'Chỉ hỗ trợ POST'});
 const {SUPABASE_URL, SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:service,APP_ORIGIN:origin}=process.env;
 if(!SUPABASE_URL||!anon||!service||!origin)return send(503,{error:'Thiếu cấu hình Vercel: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY hoặc APP_ORIGIN'});
 if(req.headers.origin!==origin)return send(403,{error:'Nguồn truy cập không hợp lệ'});
 const base=SUPABASE_URL.replace(/\/$/,'');
 const fail=(message,status=400)=>Object.assign(Error(message),{status});
 async function http(path,method='GET',data,key=service,bearer=key,extra={}){
  const r=await fetch(base+path,{method,headers:{apikey:key,Authorization:'Bearer '+bearer,'Content-Type':'application/json',...extra},...(data===undefined?{}:{body:JSON.stringify(data)})});
  const j=await r.json().catch(()=>null);if(!r.ok){const raw=String(j?.message||j?.msg||'');const mapped={TN_CODE_INVALID:'Mã xác thực không đúng với căn hộ hoặc đã bị vô hiệu hóa.',TN_CODE_USED:'Mã xác thực này đã được sử dụng.',TN_DUPLICATE:'Căn hộ này đã có đăng ký tất niên.',TN_CHECKIN_NOT_FOUND:'Không tìm thấy vé đăng ký.',TN_CHECKIN_UNPAID:'Vé chưa được BQT xác nhận thanh toán.',TN_CHECKIN_DUPLICATE:'Vé này đã check-in trước đó.'};throw fail(mapped[raw]||raw||'Lỗi kết nối cơ sở dữ liệu',r.status>=500?503:r.status)}return j;
 }
 const bearer=String(req.headers.authorization||'').match(/^Bearer (\S+)$/)?.[1];
 const getUser=()=>bearer?http('/auth/v1/user','GET',undefined,anon,bearer):Promise.reject(fail('Cần đăng nhập Google',401));
 const isGoogle=u=>u?.app_metadata?.provider==='google'||u?.app_metadata?.providers?.includes('google');
 const admin=async()=>{const u=await getUser();if(!isGoogle(u)||!u.email_confirmed_at)throw fail('Cần tài khoản Google đã xác thực',403);const rows=await http('/rest/v1/hnn_admins?user_id=eq.'+encodeURIComponent(u.id)+'&select=role');if(rows[0]?.role!=='super')throw fail('Chỉ Super Admin BQT được quản lý đăng ký tất niên',403);return u};
 const config=async()=>{const rows=await http('/rest/v1/hnn_tatnien_config_v1?id=eq.1&select=data,revision');if(!rows?.[0])throw fail('Chưa cài SQL Tất niên V1.0',503);return rows[0]};
 const hash=s=>createHash('sha256').update(String(s).trim().toUpperCase()).digest('hex');
 try{
  const b=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!b||JSON.stringify(b).length>250000)throw fail('Yêu cầu quá lớn');const d=b.data||{};
  if(b.action==='config'){const c=await config();return send(200,{...c.data,revision:c.revision,auth:{url:base,anon}})}
  if(b.action==='register'){
   const c=await config();if(c.data.registration_open!==true)throw fail('Cổng đăng ký đang tạm đóng',403);
   const fullName=String(d.full_name||'').trim(),phone=String(d.phone||'').replace(/[\s().-]/g,''),apartment=String(d.apartment||'').trim().toUpperCase(),code=String(d.verification_code||'').trim(),txn=String(d.payment_txn||'').trim();
   if(fullName.length<2||fullName.length>100||/[\u0000-\u001f\u007f]/.test(fullName))throw fail('Họ tên không hợp lệ');
   if(!/^\+?[0-9]{9,15}$/.test(phone))throw fail('Số điện thoại không hợp lệ');
   if(!/^[A-Z0-9.-]{2,24}$/.test(apartment))throw fail('Mã căn hộ không hợp lệ');
   if(code.length<4||code.length>40||/[\u0000-\u001f\u007f]/.test(code))throw fail('Mã xác thực không hợp lệ');
   if(txn.length>80||/[\u0000-\u001f\u007f]/.test(txn))throw fail('Mã giao dịch thanh toán không hợp lệ');
   if(d.agree!==true)throw fail('Vui lòng xác nhận đồng ý xử lý thông tin đăng ký');
   const rows=await http('/rest/v1/rpc/hnn_tatnien_register_v1','POST',{p_full_name:fullName,p_phone:phone,p_apartment:apartment,p_code_hash:hash(code),p_payment_txn:txn||null});let registration=Array.isArray(rows)?rows[0]:rows;if(Number(c.data.fee||0)===0&&registration?.id){const paid=await http('/rest/v1/hnn_tatnien_registrations_v1?id=eq.'+encodeURIComponent(registration.id),'PATCH',{payment_status:'paid',review_note:'Chương trình không thu phí',reviewed_at:new Date().toISOString()},service,service,{Prefer:'return=representation'});if(paid?.[0])registration={...registration,...paid[0]}}
   return send(200,{registration});
  }
  await admin();
  if(b.action==='admin_snapshot'){
   const c=await config();const rows=await http('/rest/v1/hnn_tatnien_registrations_v1?select=id,registration_code,full_name,phone,apartment_code,payment_txn,payment_status,checkin_at,created_at,review_note&order=created_at.desc&limit=1000');
   return send(200,{config:c.data,revision:c.revision,registrations:rows});
  }
  if(b.action==='admin_save_config'){
   const c=await config();if(!Number.isInteger(d.revision)||d.revision!==c.revision)throw fail('Cấu hình vừa được thay đổi. Hãy tải lại trước khi lưu.',409);
   const x=d.config||{},clean={registration_open:x.registration_open===true,event_date:String(x.event_date||'').slice(0,100),event_place:String(x.event_place||'Ecohome Nhơn Bình').slice(0,160),fee:Math.max(0,Math.min(100000000,Math.round(Number(x.fee)||0))),bank_id:String(x.bank_id||'').trim().slice(0,40),bank_name:String(x.bank_name||'').trim().slice(0,100),bank_account:String(x.bank_account||'').replace(/\s/g,'').slice(0,40),account_name:String(x.account_name||'').trim().slice(0,100),notice:String(x.notice||'').trim().slice(0,500)};
   if(clean.bank_account&&!/^[0-9]{6,30}$/.test(clean.bank_account))throw fail('Số tài khoản chỉ được chứa 6–30 chữ số');
   const updated=await http('/rest/v1/hnn_tatnien_config_v1?id=eq.1&revision=eq.'+c.revision,'PATCH',{data:clean,revision:c.revision+1,updated_at:new Date().toISOString()},service,service,{Prefer:'return=representation'});
   if(!updated?.[0])throw fail('Không lưu được cấu hình do xung đột phiên bản',409);return send(200,{config:updated[0].data,revision:updated[0].revision});
  }
  if(b.action==='admin_import_codes'){
   if(!Array.isArray(d.codes)||d.codes.length<1||d.codes.length>1000)throw fail('Nhập từ 1 đến 1.000 mã mỗi lần');
   const seen=new Set(),rows=[];for(const x of d.codes){const apartment=String(x.apartment||'').trim().toUpperCase(),code=String(x.code||'').trim();if(!/^[A-Z0-9.-]{2,24}$/.test(apartment)||code.length<4||code.length>40)throw fail('Dòng mã căn hộ hoặc mã xác thực không hợp lệ');if(seen.has(apartment))throw fail('Trùng mã căn hộ trong danh sách: '+apartment);seen.add(apartment);rows.push({apartment_code:apartment,code_hash:hash(code),active:true,used_at:null,updated_at:new Date().toISOString()})}
   await http('/rest/v1/hnn_tatnien_codes_v1?on_conflict=apartment_code','POST',rows,service,service,{Prefer:'resolution=merge-duplicates,return=minimal'});return send(200,{imported:rows.length});
  }
  if(b.action==='admin_review'){
   const id=String(d.id||'');if(!/^[0-9a-f-]{36}$/i.test(id)||!['pending','paid','rejected'].includes(d.payment_status))throw fail('Thông tin xác nhận không hợp lệ');
   const note=String(d.review_note||'').slice(0,300);const rows=await http('/rest/v1/hnn_tatnien_registrations_v1?id=eq.'+encodeURIComponent(id),'PATCH',{payment_status:d.payment_status,review_note:note,reviewed_at:new Date().toISOString()},service,service,{Prefer:'return=representation'});if(!rows?.[0])throw fail('Không tìm thấy đăng ký');return send(200,{registration:rows[0]});
  }
  if(b.action==='admin_checkin'){
   const code=String(d.registration_code||'').trim().toUpperCase();if(!/^TN27-[A-Z0-9]{6,12}$/.test(code))throw fail('Mã đăng ký không hợp lệ');const out=await http('/rest/v1/rpc/hnn_tatnien_checkin_v1','POST',{p_registration_code:code});return send(200,{registration:out});
  }
  throw fail('Thao tác không được hỗ trợ',404);
 }catch(e){return send(e.status||400,{error:e.message||'Có lỗi xảy ra'});}
}
