import {createHmac,timingSafeEqual,randomInt} from 'node:crypto';
export const roomKey=v=>String(v??'').trim().toUpperCase().replace(/[ .-]/g,'');
export const mac=(s,v)=>createHmac('sha256',s).update(v).digest('hex');
export const codeHash=(s,room,code)=>mac(s,'code:'+room+':'+code);
export const makeCode=()=>String(randomInt(1000000000,9999999999));
export function signResident(s,room,hash,now=Date.now()){
 const p=Buffer.from(JSON.stringify({room,hash,exp:now+2*3600000})).toString('base64url');
 return p+'.'+mac(s,'token:'+p);
}
export function readResident(s,t,now=Date.now()){
 try{const [p,h,...rest]=String(t).split('.');if(rest.length||!p||!h||h.length!==64)return null;
 const expected=mac(s,'token:'+p); if(!timingSafeEqual(Buffer.from(h),Buffer.from(expected)))return null;
 const d=JSON.parse(Buffer.from(p,'base64url').toString());return d.exp>now?d:null;
 }catch{return null}
}
export function txt(v,max=1000,required=true){if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw Error('Dữ liệu không hợp lệ');return v.trim()}
export function ident(v){if(typeof v!=='string'||!/^[-a-zA-Z0-9_]{1,80}$/.test(v))throw Error('ID không hợp lệ');return v}
export function safeUrl(v,images=false){if(!v)return ''; const x=String(v);if(x.length<1000000&&images&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x))return x;try{if(new URL(x).protocol==='https:'&&x.length<2000)return x}catch{} throw Error('Chỉ hỗ trợ URL HTTPS hoặc ảnh hợp lệ')}
export function configInput(d){
 const arr=(v,max)=>{if(!Array.isArray(v)||v.length>max)throw Error('Danh sách không hợp lệ');return v};
 const questions=arr(d.votingItems,100).map(q=>({id:ident(q.id),title:txt(q.title,500),detail:txt(q.detail??'',5000,false),attachmentName:txt(q.attachmentName??'',200,false),attachmentUrl:safeUrl(q.attachmentUrl),attachmentType:txt(q.attachmentType??'',100,false)}));
 const criteria=arr(d.evalCriteria,30).map(q=>({id:ident(q.id),title:txt(q.title,500),desc:txt(q.desc??'',1000,false)}));
 for(const a of [questions,criteria])if(!a.length||new Set(a.map(q=>q.id)).size!==a.length)throw Error('Cần ít nhất một mục; ID không được trùng');
 const inc=arr(d.incumbentBQT??[],50).map(q=>({id:ident(q.id),name:txt(q.name,120),position:txt(q.position,120),room:txt(q.room??'',50,false),bio:txt(q.bio??'',2000,false),avatar:safeUrl(q.avatar,true),nominationOpen:q.nominationOpen===true}));
 const att=Number(d.attendance?.attended),tot=Number(d.attendance?.totalUnits);
 if(!Number.isSafeInteger(att)||!Number.isSafeInteger(tot)||tot<1||att<0||att>tot||!Number.isSafeInteger(d.revision)||typeof d.votingOpen!=='boolean')throw Error('Cấu hình không hợp lệ');
 const end=d.endsAt?new Date(d.endsAt):null;if(end&&(!Number.isFinite(+end)||(d.votingOpen&&+end<=Date.now())))throw Error('Thời hạn không hợp lệ');
 const n=d.navConfig||{};
 const meetingYear=Number(d.meetingYear??String(d.meetingTitle||'').match(/20\d{2}/)?.[0]??2026);
 if(!Number.isInteger(meetingYear)||meetingYear<2000||meetingYear>2099)throw Error('Năm hội nghị không hợp lệ');
 const term=(v,fallback)=>{const x=String(v??fallback).trim().match(/^(20\d{2})\s*[-–]\s*(20\d{2})$/);if(!x||+x[2]<=+x[1])throw Error('Nhiệm kỳ không hợp lệ (ví dụ 2027 - 2030)');return x[1]+' - '+x[2]};
 const candidateTerm=term(d.candidateTerm,'2027 - 2030'),incumbentTerm=term(d.incumbentTerm,'2025 - 2027');
 if(new Set(inc.map(x=>x.id)).size!==inc.length)throw Error('ID thành viên BQT bị trùng');
 return {meetingYear,candidateTerm,incumbentTerm,meetingTitle:txt(d.meetingTitle,180),revision:d.revision,votingOpen:d.votingOpen,endsAt:end?end.toISOString():null,votingItems:questions,evalCriteria:criteria,incumbentBQT:inc,attendance:{attended:att,totalUnits:tot,pct:Math.round(att/tot*100)},navConfig:{defaultHome:['home','voting','evaluation','candidates','qa'].includes(n.defaultHome)?n.defaultHome:'home',showVoting:n.showVoting!==false,showEval:n.showEval!==false,showCandidates:n.showCandidates!==false,showQA:n.showQA!==false}};
}
