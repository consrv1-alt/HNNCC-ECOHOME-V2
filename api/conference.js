import {randomUUID} from 'node:crypto';
import {checkinInput,adminInput,uuid} from '../lib/conference-v28.js';
import {validateMenu} from '../assets/menu-v281.js';
const messages={V281_MENU_CONFLICT:'Menu đã được thay đổi ở thiết bị khác. Tải lại trước khi lưu.',V28_CLOSED:'Cổng check-in chưa mở hoặc đã đóng.',V28_VERIFY:'Mã căn hoặc KEY không hợp lệ, hoặc căn chưa có trong danh sách hội nghị.',V28_FORBIDDEN:'Không có quyền thực hiện.',V28_NOT_FOUND:'Không tìm thấy hồ sơ.',V28_LOCKED:'Hội nghị đã công bố hoặc kết thúc; không được sửa nội dung đã chốt.',V28_ACTIVE:'Đóng phiên hội nghị trước khi công bố phiên mới.',V28_DENOMINATOR:'Danh sách căn hộ đang hoạt động trống hoặc lớn hơn số liệu chính thức. Kiểm tra lại.',V28_REVIEW:'Yêu cầu không còn chờ xử lý.',V28_INVALID:'Thông tin không hợp lệ.'};
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
 const send=(s,b)=>res.status(s).json(b);
 if(req.method!=='POST')return send(405,{error:'Chỉ hỗ trợ POST'});
 const {SUPABASE_URL, SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:service,SESSION_SECRET:secret,APP_ORIGIN:origin}=process.env;
 if(!SUPABASE_URL||!anon||!service||!secret||secret.length<32||!origin)return send(503,{error:'Chưa cấu hình hệ thống'});
 if(req.headers.origin!==origin)return send(403,{error:'Nguồn truy cập không hợp lệ'});
 const base=SUPABASE_URL.replace(/\/$/,'');
 async function http(path,body,key=service,bearer=key){
  const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{apikey:key,Authorization:'Bearer '+bearer,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const j=await r.json().catch(()=>null);if(!r.ok){const m=j?.message,e=Error(messages[m]||'API chưa xử lý được. Kiểm tra migration V2.8 và Logs.');e.status=m==='V28_FORBIDDEN'?403:messages[m]?409:r.status===401?401:503;throw e}return j;
 }
 const rpc=(a,actor,data)=>http('/rest/v1/rpc/hnn_conference_rpc_v28',{p_action:a,p_actor:actor,p_data:data});
 async function openDoc(doc){if(doc.kind==='link')return {url:doc.url};if(!/^docs\/[a-f0-9-]{36}\.(pdf|jpg|png|webp)$/.test(doc.path))throw Error('Tệp không hợp lệ');
  const r=await http('/storage/v1/object/sign/hnn-library-v28/'+doc.path,{expiresIn:90});
  const signed=r.signedURL||r.signedUrl;if(typeof signed!=='string'||!signed.startsWith('/object/sign/'))throw Error('Không tạo được link tải file');
  return {url:base+'/storage/v1'+signed};
 }
 try{
  const b=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!b||JSON.stringify(b).length>4300000)return send(400,{error:'Yêu cầu không hợp lệ'});
  const d=b.data||{};
  if(b.action==='menu_get')return send(200,await http('/rest/v1/rpc/hnn_menu_rpc_v281',{p_action:'get',p_actor:null,p_data:{}}));
  if(b.action==='public')return send(200,await rpc('public',null,{}));
  if(b.action==='doc_open'){if(!uuid(d.id))throw Error('ID không hợp lệ');return send(200,await openDoc(await rpc('doc_open',null,{id:d.id})))}
  if(b.action==='checkin'){
   const data=checkinInput(d,secret);if(!await http('/rest/v1/rpc/hnn_attempt',{p_key:'checkin:'+data.room}))return send(429,{error:'Quá nhiều lần thử. Đợi 15 phút.'});
   return send(200,await rpc('checkin',null,data));
  }
  const token=String(req.headers.authorization||'').match(/^Bearer (\S+)$/)?.[1];if(!token)return send(401,{error:'Cần đăng nhập quản trị'});
  const user=await http('/auth/v1/user',undefined,anon,token),roles=await http('/rest/v1/hnn_admins?user_id=eq.'+encodeURIComponent(user.id)+'&select=role');
  if(roles[0]?.role!=='super')return send(403,{error:'Chỉ Super Admin được quản trị hội nghị và tài liệu'});
  if(b.action==='menu_save'){
   if(!Number.isInteger(d.revision)||d.revision<0)throw Error('Phiên bản menu không hợp lệ');
   return send(200,await http('/rest/v1/rpc/hnn_menu_rpc_v281',{p_action:'save',p_actor:user.id,p_data:{revision:d.revision,items:validateMenu(d.items)}}));
  }
  if(b.action==='upload'){
   const types={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'},ext=types[d.type];if(!ext||typeof d.base64!=='string'||d.base64.length>4194304||! /^[A-Za-z0-9+/]+={0,2}$/.test(d.base64))throw Error('Chỉ nhận PDF/JPG/PNG/WEBP tối đa 3 MB');
   const bytes=Buffer.from(d.base64,'base64'),signature=ext==='pdf'?bytes.subarray(0,5).toString()==='%PDF-':ext==='jpg'?bytes.subarray(0,3).equals(Buffer.from([255,216,255])):ext==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP';
   if(!signature||!bytes.length||bytes.length>3145728)throw Error('File không hợp lệ hoặc quá 3 MB');
   const path='docs/'+randomUUID()+'.'+ext;
   const response=await fetch(base+'/storage/v1/object/hnn-library-v28/'+path,{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':d.type,'x-upsert':'false'},body:bytes});if(!response.ok)return send(503,{error:'Không tải lên được. Kiểm tra bucket riêng hnn-library-v28.'});return send(200,{path});
  }
  const data=adminInput(b.action,d),result=await rpc(b.action,user.id,data);
  if(b.action==='doc_admin_open')return send(200,await openDoc(result));
  return send(200,result);
 }catch(e){return send(e.status||400,{error:e.message||'Không xử lý được yêu cầu'})}
}
