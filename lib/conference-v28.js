import {roomKey,codeHash,txt} from './security.js';
export const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const id=x=>{if(!uuid(x))throw Error('ID không hợp lệ');return x};
const optionalId=x=>x?id(x):'';
const one=(x,values)=>{if(!values.includes(x))throw Error('Lựa chọn không hợp lệ');return x};
const str=(x,max=2000,required=false)=>txt(x??'',max,required);
const url=x=>{if(!x)return '';try{const u=new URL(x);if(u.protocol==='https:'&&!u.username&&!u.password&&x.length<=2000)return u.href}catch{}throw Error('Chỉ nhận link HTTPS hợp lệ')};
const date=x=>{if(typeof x!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(x)||!Number.isFinite(Date.parse(x)))throw Error('Ngày giờ không hợp lệ');return new Date(x).toISOString()};
const num=(x,min,max)=>{const n=Number(x);if(!Number.isFinite(n)||n<min||n>max)throw Error('Số liệu không hợp lệ');return n};
export function checkinInput(d,secret){
 const room=roomKey(d.room),code=String(d.code??'');
 if(!/^[A-Z0-9]{2,30}$/.test(room)||!/^\d{10}$/.test(code)||d.confirmed!==true)throw Error('Nhập mã căn và KEY 10 chữ số, xác nhận thông tin.');
 return {sessionId:id(d.sessionId),room,hash:codeHash(secret,room,code),participant:str(d.participant,120,true),capacity:one(d.capacity,['owner','authorized','lawful_user']),mode:one(d.mode,['direct','online'])};
}
export function sessionInput(d){
 const format=one(d.format,['direct','online','hybrid']),meetingUrl=url(d.meetingUrl),opensAt=date(d.opensAt),closesAt=date(d.closesAt),meetingAt=date(d.meetingAt);
 if(Date.parse(closesAt)<=Date.parse(opensAt))throw Error('Thời điểm đóng phải sau mở.');
 if(format!=='direct'){if(!meetingUrl)throw Error('Cần link Zoom/Meet');const h=new URL(meetingUrl).hostname;if(h!=='meet.google.com'&&h!=='zoom.us'&&!h.endsWith('.zoom.us'))throw Error('Chỉ hỗ trợ link họp Zoom hoặc Google Meet');}
 const officialUnits=num(d.officialUnits,1,100000);if(!Number.isInteger(officialUnits))throw Error('Tổng căn phải là số nguyên');
 return {id:optionalId(d.id),title:str(d.title,300,true),kind:one(d.kind,['annual','first','extraordinary']),format,opensAt,closesAt,meetingAt,venue:str(d.venue,300,format!=='online'),invitation:str(d.invitation,5000,true),invitationUrl:url(d.invitationUrl),meetingUrl:format==='direct'?'':meetingUrl,threshold:num(d.threshold,0.01,100),thresholdBasis:str(d.thresholdBasis,500,true),legalBasis:str(d.legalBasis,1000,format!=='direct'),officialUnits,officialArea:num(d.officialArea,.01,1e10)};
}
export function adminInput(a,d){
 if(a==='session_save')return sessionInput(d);
 if(['publish','close','session_report','doc_admin_open'].includes(a))return {id:id(d.id)};
 if(a==='review'){if(d.confirmed!==true)throw Error('Cần xác nhận đã kiểm tra tư cách và sự hiện diện');return {id:id(d.id),room:roomKey(d.room),state:one(d.state,['confirmed','rejected']),evidence:str(d.evidence,1000,true)}}
 if(a==='folder_save')return {id:optionalId(d.id),name:str(d.name,150,true)};
 if(a==='notice_save'){if(d.published===true&&d.publicConfirmed!==true)throw Error('Cần xác nhận nội dung được công khai');return {id:optionalId(d.id),title:str(d.title,300,true),body:str(d.body,8000,true),link:url(d.link),attachmentId:optionalId(d.attachmentId),published:d.published===true}}
 if(a==='document_save'){
  const kind=one(d.kind,['link','file']),link=kind==='link'?url(d.url):'',filePath=kind==='file'?str(d.filePath,100,true):'';
  if(kind==='link'&&!link||kind==='file'&&!/^docs\/[a-f0-9-]{36}\.(pdf|jpg|png|webp)$/.test(filePath))throw Error('Cần link hoặc tệp tải lên.');
  if(d.published===true&&d.publicConfirmed!==true)throw Error('Xác nhận tài liệu đã được phép công khai và đã che dữ liệu riêng tư');
  return {id:optionalId(d.id),folderId:id(d.folderId),title:str(d.title,300,true),description:str(d.description,3000),kind,url:link,filePath,published:d.published===true};
 }
 if(a==='dashboard')return {};
 throw Error('Chức năng không hợp lệ');
}
