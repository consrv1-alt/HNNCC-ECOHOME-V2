import {roomKey} from './security.js';
export function requestInput(d){
 const raw=String(d?.room??'').trim(),room=roomKey(raw),phone=String(d?.phone??'').trim().replace(/[ .()-]/g,'').replace(/^\+84/,'0'),owner=String(d?.owner??'').trim().replace(/\s+/g,' '),email=String(d?.email??'').trim().toLowerCase();
 if(raw.length>40||! /^[A-Z0-9]{2,30}$/.test(room))throw Error('Mã căn hộ không hợp lệ.');
 if(!/^0[0-9]{9}$/.test(phone))throw Error('Nhập số điện thoại Việt Nam 10 chữ số.');
 if(owner.length<2||owner.length>120||! /\p{L}/u.test(owner)||! /^[\p{L}\p{M} .'-]+$/u.test(owner))throw Error('Nhập họ tên chủ hộ hợp lệ.');
 if(email.length>254||! /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/.test(email))throw Error('Địa chỉ email không hợp lệ.');
 if(d.consent!==true)throw Error('Vui lòng đồng ý cho BQT xử lý thông tin yêu cầu.');
 return {room,phone,owner,email};
}
export const isId=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
export const states=['pending','verified','sent','rejected'];
export function updateInput(d){
 if(!isId(d.id)||!states.includes(d.state)||!['verified','sent','rejected'].includes(d.state))throw Error('Yêu cầu không hợp lệ.');
 if(d.state==='verified'&&(!['registered_phone','in_person','registered_email'].includes(d.method)||d.confirmed!==true))throw Error('Cần xác minh độc lập quyền nhận KEY.');
 if(d.state==='sent'&&(!['zalo','email','sms','in_person'].includes(d.channel)||d.confirmed!==true))throw Error('Chỉ đánh dấu đã gửi sau khi thực sự gửi KEY riêng.');
 return {id:d.id,state:d.state,method:d.state==='verified'?d.method:null,channel:d.state==='sent'?d.channel:null};
}
