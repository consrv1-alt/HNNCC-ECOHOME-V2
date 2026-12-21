import {randomBytes,randomInt,randomUUID,createHmac,createCipheriv,createDecipheriv} from 'node:crypto';
import {roomKey,codeHash} from './security.js';
const mac=(s,v)=>createHmac('sha256',s).update(v).digest('hex');
const encryptionKey=s=>createHmac('sha256',s).update('ecohome-key-encryption-v27').digest();
export function parseCommand(value){
 const m=String(value??'').trim().match(/^KEY\s+([A-Za-z0-9. -]{2,30}?)\s+(\+84\d{9}|0\d{9})\s+([^\r\n]{2,120})$/iu);
 if(!m||!/[\p{L}]/u.test(m[3]))throw Error('Nhập KEY MÃ_CĂN SĐT TÊN_CHỦ_HỘ (SĐT 10 số).');
 const room=roomKey(m[1]);if(!/^[A-Z0-9]{2,30}$/.test(room))throw Error('Mã căn không hợp lệ');
 return {room,phone:m[2].replace(/^\+84/,'0'),owner:m[3].trim()};
}
export const claimHash=(secret,token)=>mac(secret,'key-request-v27:'+token);
export function newRequest(secret){const token=randomBytes(32).toString('hex');return {id:randomUUID(),token,hash:claimHash(secret,token),challenge:String(randomInt(100000,1000000))}}
export function seal(secret,id,code){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',encryptionKey(secret),iv);c.setAAD(Buffer.from(id));return [iv,c.update(code,'utf8'),c.final(),c.getAuthTag()].map(x=>x.toString('base64url')).join('.')}
export function unseal(secret,id,value){const [iv,data,last,tag]=value.split('.').map(x=>Buffer.from(x,'base64url'));const c=createDecipheriv('aes-256-gcm',encryptionKey(secret),iv);c.setAAD(Buffer.from(id));c.setAuthTag(tag);return Buffer.concat([c.update(data),c.update(last),c.final()]).toString('utf8')}
export const isId=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
export function keyApproval(secret,d){const room=roomKey(d.room),code=String(d.code??'');if(!isId(d.id)||!/^\d{10}$/.test(code)||!/^\d{6}$/.test(d.challenge)||d.verified!==true||!['registered_phone','in_person'].includes(d.method))throw Error('Cần xác minh độc lập và nhập mã đối chiếu 6 số.');
 return {id:d.id,room,hash:codeHash(secret,room,code),cipher:seal(secret,d.id,code),challenge:d.challenge,method:d.method};
}
