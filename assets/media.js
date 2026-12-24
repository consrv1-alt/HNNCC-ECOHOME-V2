export const isImageKind=kind=>['hall_url','church_hall_url'].includes(kind);
// Media is public; only a Super Admin can obtain a short-lived single-object upload URL.
export const MAX_MEDIA=20*1024*1024;
export function mediaType(bytes){
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
 if([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image/png';
 const ascii=(a,b)=>String.fromCharCode(...bytes.slice(a,b));
 if(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')return 'image/webp';
 if(ascii(0,3)==='ID3'||bytes[0]===255&&(bytes[1]&224)===224)return 'audio/mpeg';
 return '';
}
export async function inspectFile(file,kind){
 if(!file||file.size<1||file.size>MAX_MEDIA)throw Error('Chọn tệp hợp lệ, tối đa 20 MB.');
 const type=mediaType(new Uint8Array(await file.slice(0,16).arrayBuffer()));
 if(!type||(!isImageKind(kind)?type!=='audio/mpeg':!type.startsWith('image/')))throw Error(!isImageKind(kind)?'Hãy chọn tệp MP3 thật.':'Hãy chọn ảnh JPG, PNG hoặc WEBP.');
 return type;
}
export function directMediaUrl(value){
 let u;try{u=new URL(value.trim())}catch{throw Error('Link phải là HTTPS trực tiếp đến tệp.')}if(u.protocol!=='https:'||u.username||u.password)throw Error('Link phải là HTTPS trực tiếp đến tệp.');return u.href;
}
export async function testMedia(url,kind){
 const src=directMediaUrl(url);
 await new Promise((resolve,reject)=>{
  const audio=!isImageKind(kind),m=document.createElement(audio?'audio':'img');
  let timer=setTimeout(()=>finish(false),18000);
  function finish(ok){clearTimeout(timer);m.onload=m.onerror=m.onloadedmetadata=null;m.removeAttribute('src');if(audio)m.load();if(ok)resolve();else reject(Error(audio?'Không đọc được âm thanh. Dùng link MP3 trực tiếp hoặc tải tệp MP3; link trang nghe nhạc không phát được.':'Không đọc được ảnh. Dùng link ảnh trực tiếp hoặc tải tệp ảnh.'))}
  m.onerror=()=>finish(false);if(audio){m.preload='metadata';m.onloadedmetadata=()=>finish(true)}else m.onload=()=>finish(true);m.src=src;
 });
 return src;
}
export async function uploadMedia(file,kind,request,progress){
 const type=await inspectFile(file,kind),ticket=await request('upload_ticket',{type,size:file.size});
 if(!ticket.upload_url||!ticket.anon||!ticket.url)throw Error('API tải tệp chưa sẵn sàng. Cập nhật mã nguồn V3.8.');
 await new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();xhr.open('PUT',ticket.upload_url);xhr.setRequestHeader('apikey',ticket.anon);xhr.setRequestHeader('Authorization','Bearer '+ticket.anon);xhr.setRequestHeader('Content-Type',type);xhr.setRequestHeader('x-upsert','false');xhr.setRequestHeader('cache-control','max-age=3600');xhr.timeout=180000;
  xhr.upload.onprogress=e=>{if(e.lengthComputable)progress?.(Math.round(e.loaded/e.total*100))};
  xhr.onload=()=>xhr.status>=200&&xhr.status<300?resolve():reject(Error('Storage từ chối tệp (HTTP '+xhr.status+'). Kiểm tra giới hạn dung lượng và chạy SQL V3.8.'));
  xhr.onerror=()=>reject(Error('Mất kết nối khi tải tệp. Thử lại.'));xhr.ontimeout=()=>reject(Error('Tải tệp quá lâu. Thử lại hoặc dùng tệp nhỏ hơn.'));xhr.send(file);
 });
 return testMedia(ticket.url,kind);
}
// Three-way merge: preserve other admin changes; never silently override conflicting fields.
export function mergeSettings(base,draft,latest){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),merged={...latest},conflicts=[];
 for(const k of Object.keys(draft)){
  if(eq(base[k],draft[k]))continue;
  if(k==='features'){
   merged.features={...latest.features};
   for(const f of Object.keys(draft.features)){if(eq(base.features[f],draft.features[f]))continue;if(!eq(base.features[f],latest.features[f])&&!eq(draft.features[f],latest.features[f]))conflicts.push('features.'+f);else merged.features[f]=draft.features[f]}
  }else if(!eq(base[k],latest[k])&&!eq(draft[k],latest[k]))conflicts.push(k);else merged[k]=draft[k];
 }
 return {merged,conflicts};
}
