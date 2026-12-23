import {connect,login,db,user} from './cloud.js?v=3.2';
const $=id=>document.getElementById(id),say=t=>$('status').textContent=t;
function row(cells,buttons){const tr=document.createElement('tr');for(const c of cells)tr.insertCell().textContent=c;const td=tr.insertCell();for(const [text,fn] of buttons){const b=document.createElement('button');b.textContent=text;b.onclick=fn;td.append(b)}return tr}
async function run(q){const {error}=await q;if(error)say('Lỗi: '+error.message);else{say('Đã lưu.');await load()}}
async function load(){const [r,a]=await Promise.all([db.from('anlac_residents').select('*').order('created_at',{ascending:false}),db.from('anlac_activities').select('*').order('sort').order('id')]);if(r.error||a.error)return say('Lỗi: '+(r.error||a.error).message);
 const res=(id,status)=>run(db.from('anlac_residents').update({status}).eq('user_id',id));
 $('residents').replaceChildren(...r.data.map(x=>row([x.full_name,x.email,x.apartment,{pending:'Chờ duyệt',approved:'Đã duyệt',blocked:'Đã khóa'}[x.status]],[['Duyệt',()=>res(x.user_id,'approved')],['Khóa',()=>res(x.user_id,'blocked')]])));
 $('activities').replaceChildren(...a.data.map(x=>row([x.emoji+' '+x.label,x.place,x.residents_only?'Cư dân':'Tất cả',x.enabled?'Đang hiện':'Đã ẩn'],[[x.enabled?'Ẩn':'Hiện',()=>run(db.from('anlac_activities').update({enabled:!x.enabled}).eq('id',x.id))],['Xóa',()=>confirm('Xóa hoạt động này?')&&run(db.from('anlac_activities').delete().eq('id',x.id))]])))}
$('form').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));f.residents_only=!!f.residents_only;run(db.from('anlac_activities').insert(f));e.target.reset()};
(async()=>{try{await connect();const c=await import('./cloud.js?v=3.2');if(!c.db)return say('Chưa cấu hình: điền assets/anlac/config.js theo HUONG-DAN-ADMIN.md.');
 $('auth').hidden=false;if(!c.user){say('Đăng nhập bằng Gmail quản trị.');$('auth').textContent='Đăng nhập Google';$('auth').onclick=login;return}
 $('auth').textContent='Đăng xuất';$('auth').onclick=async()=>{await c.db.auth.signOut();location.reload()};
 const {data,error}=await c.db.rpc('anlac_is_admin');if(error||!data)return say(c.user.email+' không có quyền quản trị.');say('Xin chào '+c.user.email);$('app').hidden=false;await load()}catch(e){say('Không kết nối được: '+e.message)}})();
