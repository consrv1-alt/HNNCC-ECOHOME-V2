import {connect,login,db,user} from './cloud.js?v=3.3';
const $=id=>document.getElementById(id),say=t=>$('status').textContent=t;
function row(cells,buttons){const tr=document.createElement('tr');for(const c of cells)tr.insertCell().textContent=c;const td=tr.insertCell();for(const [text,fn] of buttons){const b=document.createElement('button');b.textContent=text;b.onclick=fn;td.append(b)}return tr}
async function run(q){const {error}=await q;if(error)say('Lỗi: '+error.message);else{say('Đã lưu.');await load()}}
let cfg={};
async function loadConfig(){const {data,error}=await db.from('anlac_settings').select('data').eq('id',1).maybeSingle();if(error)return say('Lỗi: '+error.message);cfg=data?.data||{};const f=$('config').elements;f.title.value=cfg.title||'';f.notice.value=cfg.notice||'';f.daily_limit.value=cfg.daily_limit||10;f.wishes.value=(cfg.wishes||[]).join('\n');f.show_journal.checked=!!cfg.show_journal;$('preview').hidden=!cfg.music_url;if(cfg.music_url)$('preview').src=cfg.music_url}
async function upload(file,max){if(file.size>max*1048576)throw Error(file.name+' vượt quá '+max+' MB');const path=Date.now()+'.'+file.name.split('.').pop().toLowerCase(),r=await db.storage.from('anlac').upload(path,file,{contentType:file.type});if(r.error)throw r.error;return db.storage.from('anlac').getPublicUrl(path).data.publicUrl}
$('config').onsubmit=async e=>{e.preventDefault();const f=e.target.elements;say('Đang lưu…');try{const next={...cfg,title:f.title.value.trim(),notice:f.notice.value.trim(),daily_limit:Number(f.daily_limit.value),wishes:f.wishes.value.split('\n').map(x=>x.trim()).filter(Boolean),show_journal:f.show_journal.checked};
 if(f.reset_music.checked)delete next.music_url;else if(f.music.files[0])next.music_url=await upload(f.music.files[0],15);
 if(f.reset_hall.checked)delete next.hall_url;else if(f.hall.files[0])next.hall_url=await upload(f.hall.files[0],5);
 const {error}=await db.from('anlac_settings').upsert({id:1,data:next});if(error)throw error;e.target.reset();await loadConfig();say('Đã lưu. Cư dân tải lại trang sẽ thấy.')}catch(err){say('Lỗi: '+err.message)}};
async function load(){await loadConfig();const [r,a]=await Promise.all([db.from('anlac_residents').select('*').order('created_at',{ascending:false}),db.from('anlac_activities').select('*').order('sort').order('id')]);if(r.error||a.error)return say('Lỗi: '+(r.error||a.error).message);
 const res=(id,status)=>run(db.from('anlac_residents').update({status}).eq('user_id',id));
 $('residents').replaceChildren(...r.data.map(x=>row([x.full_name,x.email,x.apartment,{pending:'Chờ duyệt',approved:'Đã duyệt',blocked:'Đã khóa'}[x.status]],[['Duyệt',()=>res(x.user_id,'approved')],['Khóa',()=>res(x.user_id,'blocked')]])));
 $('activities').replaceChildren(...a.data.map(x=>row([x.emoji+' '+x.label,x.place,x.residents_only?'Cư dân':'Tất cả',x.enabled?'Đang hiện':'Đã ẩn'],[[x.enabled?'Ẩn':'Hiện',()=>run(db.from('anlac_activities').update({enabled:!x.enabled}).eq('id',x.id))],['Xóa',()=>confirm('Xóa hoạt động này?')&&run(db.from('anlac_activities').delete().eq('id',x.id))]])))}
$('form').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));f.residents_only=!!f.residents_only;run(db.from('anlac_activities').insert(f));e.target.reset()};
(async()=>{try{await connect();const c=await import('./cloud.js?v=3.3');if(!c.db)return say('Chưa cấu hình: điền assets/anlac/config.js theo HUONG-DAN-ADMIN.md.');
 $('auth').hidden=false;if(!c.user){say('Đăng nhập bằng Gmail quản trị.');$('auth').textContent='Đăng nhập Google';$('auth').onclick=login;return}
 $('auth').textContent='Đăng xuất';$('auth').onclick=async()=>{await c.db.auth.signOut();location.reload()};
 const {data,error}=await c.db.rpc('anlac_is_admin');if(error||!data)return say(c.user.email+' không có quyền quản trị.');say('Xin chào '+c.user.email);$('app').hidden=false;await load()}catch(e){say('Không kết nối được: '+e.message)}})();
