'use strict';
import {createOceanLogin} from './ocean-login.js?v=2.9.19';
import {mountAnlac} from '../assets/anlac/manage.js?v=5.6';
import {defaultMenu,menuIcons,validateMenu} from '../assets/menu-v281.js?v=2.8.3';
const $=id=>document.getElementById(id);
const loginMotion=createOceanLogin($('login'));
const passwordToggle=$('loginShowPassword');
passwordToggle?.addEventListener('click',()=>{const input=$('password'),show=input.type==='password';input.type=show?'text':'password';passwordToggle.textContent=show?'Ẩn':'Hiện';passwordToggle.setAttribute('aria-pressed',String(show));passwordToggle.setAttribute('aria-label',show?'Ẩn mật khẩu':'Hiện mật khẩu')});
function resetPasswordVisibility(){const p=$('password');p.type='password';if(passwordToggle){passwordToggle.textContent='Hiện';passwordToggle.setAttribute('aria-pressed','false');passwordToggle.setAttribute('aria-label','Hiện mật khẩu')}}

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>Number(x||0).toLocaleString('vi-VN',{maximumFractionDigits:2});
const date=x=>x?new Date(x).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().trim();
const clone=x=>JSON.parse(JSON.stringify(x));
const idNew=prefix=>prefix+'_'+crypto.randomUUID().replaceAll('-','');
const localDate=x=>{if(!x)return '';const d=new Date(x);return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
const gateOpen=c=>c.votingOpen&&(!c.endsAt||new Date(c.endsAt)>new Date());
let token='',role='',model=null,tab='overview',busy=false,dialogHandler=null,statusTimer,bulkCloseGuard=null;
const filters={residents:{q:'',status:'all',page:1},candidates:{q:'',status:'all',page:1},eval:{q:'',status:'all',page:1},qa:{q:'',status:'all',page:1}};
const editable=()=>['super','bqt'].includes(role);
const isSuper=()=>role==='super';
const tabs=[['overview','▦','Tổng quan'],['meeting','▣','Thiết lập hội nghị'],['conference','▦','Check-in & tiện ích'],['residentmenu','☷','Menu cư dân'],['branding','◈','Nhận diện website'],['themes','◐','Chủ đề giao diện'],['questions','☷','Nội dung biểu quyết'],['regulations','▤','Soạn thảo quy chế'],['residents','▤','Danh sách căn hộ'],['keyrequests','◆','Yêu cầu cấp KEY'],['candidates','♙','Ứng cử / đề cử'],['incumbent','♚','BQT đương nhiệm'],['criteria','☆','Tiêu chí đánh giá'],['eval','◉','Kết quả đánh giá BQL'],['qa','◌','Hỏi đáp cư dân'],['anlac','☆','Quản trị An Lạc'],['tatnien','🧧','Tất niên 2027'],['backup','↓','Sao lưu & nhật ký']];
const roles={super:'Super Admin',bqt:'Ban quản trị',count:'Ban kiểm phiếu',monitor:'Giám sát'};
function toast(message,error=false){$('status').textContent=message;$('status').className=error?'error':'';clearTimeout(statusTimer);statusTimer=setTimeout(()=>{$('status').textContent=''},6400)}
async function api(action,data={},keepModalOn401=false){
 const response=await fetch('/api/hnncc',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action,data})});
 const result=await response.json().catch(()=>({error:'API chưa sẵn sàng'}));
 if(!response.ok){if(response.status===401&&token&&!keepModalOn401)logout();throw Error(result.error||'Không thể xử lý yêu cầu');}
 return result;
}
async function run(task){if(busy)return false;busy=true;try{await task();return true}catch(e){toast(e.message||'Có lỗi xảy ra',true);return false}finally{busy=false}}
function logout(){confReport=null;confData=null;confSelected='';confPage='sessions';confSeq++;keyFilters={status:'pending',q:'',page:1};keyLoadSeq++;token='';role='';model=null;tab='overview';$('dashboard').hidden=true;$('login').hidden=false;$('content').innerHTML='';$('password').value='';resetPasswordVisibility();loginMotion.reset();if($('dialog').open)$('dialog').close();closeMenu()}
function closeMenu(){$('sidebar').classList.remove('open');$('overlay').hidden=true;$('menuToggle').setAttribute('aria-expanded','false');$('adminMore')?.setAttribute('aria-expanded','false')}
$('menuToggle').onclick=()=>{const x=$('sidebar').classList.toggle('open');$('overlay').hidden=!x;$('menuToggle').setAttribute('aria-expanded',String(x));$('adminMore')?.setAttribute('aria-expanded',String(x))};
$('overlay').onclick=closeMenu;
$('logout').onclick=logout;
$('refresh').onclick=()=>run(async()=>{await load();toast('Dữ liệu đã được cập nhật')});
$('loginForm').onsubmit=e=>{e.preventDefault();if(busy)return;loginMotion.begin();run(async()=>{const r=await api('login',{email:$('email').value,password:$('password').value});token=r.token;role=r.role;if(role==='super'&&new URLSearchParams(location.search).get('tab')==='anlac')tab='anlac';$('password').value='';resetPasswordVisibility();await load();await loginMotion.success();$('login').hidden=true;$('dashboard').hidden=false;toast('Đăng nhập thành công')}).then(ok=>{if(!ok)loginMotion.reset()}).finally(()=>{$('loginBtn').disabled=false})};
async function load(){model=await api('summary');render()}
const button=(label,action,cls='secondary',disabled=false,id='')=>'<button type="button" class="'+cls+'" data-action="'+esc(action)+'" '+(id?'data-id="'+esc(id)+'" ':'')+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
const pill=(label,type='')=>'<span class="pill '+type+'">'+esc(label)+'</span>';
const field=(label,name,value='',type='text',attrs='',hint='')=>'<div class="field"><label for="'+name+'">'+esc(label)+'</label><input id="'+name+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'>'+ (hint?'<span class="hint">'+esc(hint)+'</span>':'')+'</div>';
const area=(label,name,value='',attrs='')=>'<div class="field"><label for="'+name+'">'+esc(label)+'</label><textarea id="'+name+'" name="'+name+'" '+attrs+'>'+esc(value)+'</textarea></div>';
const select=(label,name,values,current)=>'<div class="field"><label for="'+name+'">'+esc(label)+'</label><select id="'+name+'" name="'+name+'">'+values.map(([key,text])=>'<option value="'+esc(key)+'" '+(String(key)===String(current)?'selected':'')+'>'+esc(text)+'</option>').join('')+'</select></div>';
const panel=(title,subtitle,body,actions='')=>'<section class="panel"><header class="panel-head"><div><h2>'+esc(title)+'</h2>'+(subtitle?'<p>'+esc(subtitle)+'</p>':'')+'</div><div class="actions no-print">'+actions+'</div></header>'+body+'</section>';
const notice=(text,warn=false)=>'<div class="notice'+(warn?' warn':'')+'">'+esc(text)+'</div>';
const table=(headers,rows)=>'<div class="scroll"><table class="table"><thead><tr>'+headers.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.join(''):'<tr><td colspan="'+headers.length+'" class="empty">Chưa có dữ liệu phù hợp</td></tr>')+'</tbody></table></div>';
const val=id=>$(id).value;
const saveFile=(name,data,type='application/json')=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
const csvCell=x=>{let s=String(x??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
const csv=(name,rows)=>saveFile(name,'\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
const iconMap={overview:'chart',meeting:'calendar',conference:'checklist',residentmenu:'menu',branding:'picture',themes:'palette',questions:'vote',regulations:'document',residents:'building',keyrequests:'shield',candidates:'people',incumbent:'shield',criteria:'checklist',eval:'star',qa:'chat',anlac:'star',tatnien:'calendar',backup:'backup',menu:'menu'};
const icon3d=(name,cls='eco-admin-icon')=>'<img class="'+cls+'" src="/assets/icons3d/'+(iconMap[name]||name||'chart')+'.png" width="40" height="40" alt="" aria-hidden="true" decoding="async">';
function render(){
 window.applySiteBrand?.(model.config.siteBrand);
 const allowed=tabs.filter(x=>x[0]==='overview'||editable()&&(!['backup','branding','themes','keyrequests','conference','residentmenu','anlac','tatnien'].includes(x[0])||isSuper()));
 if(!allowed.some(x=>x[0]===tab))tab='overview';
 $('role').textContent=roles[role]||role;$('meetingName').textContent=model.config.meetingTitle;$('title').textContent=tabs.find(x=>x[0]===tab)?.[2]||'Tổng quan';
 $('gateBadge').className='pill '+(gateOpen(model.config)?'green':'amber');$('gateBadge').textContent=gateOpen(model.config)?'● Đang mở':'● Đang đóng';
 const groups=[['',['overview']],['Hội nghị',['meeting','conference','questions','regulations']],['Cư dân & nhân sự',['residents','keyrequests','candidates','incumbent']],['Vận hành',['criteria','eval','qa']],['Sự kiện',['tatnien']],['Hệ thống',['branding','themes','residentmenu','anlac','backup']]];
 const navItem=([id,icon,label])=>'<button type="button" class="nav-btn '+(id===tab?'active':'')+'" data-tab="'+id+'" '+(id===tab?'aria-current="page"':'')+'><span class="nav-icon" aria-hidden="true">'+icon3d(id)+'</span>'+esc(label)+'</button>';
 $('tabs').innerHTML=groups.map(([label,ids])=>{const items=ids.map(id=>allowed.find(x=>x[0]===id)).filter(Boolean);return items.length?'<div class="admin-nav-group">'+(label?'<div class="nav-label">'+label+'</div>':'')+items.map(navItem).join('')+'</div>':''}).join('');
 const selectTab=b=>{if(!allowed.some(x=>x[0]===b.dataset.tab))return;tab=b.dataset.tab;closeMenu();render();window.scrollTo({top:0})};
 $('tabs').querySelectorAll('button[data-tab]').forEach(b=>b.onclick=()=>selectTab(b));
 const bottom=$('adminBottomNav');
 if(bottom){
  const shorts={overview:'Tổng quan',residents:'Căn hộ',regulations:'Quy chế',qa:'Góp ý'};
  bottom.innerHTML=['overview','residents','regulations','qa'].map(id=>allowed.find(x=>x[0]===id)).filter(Boolean).map(([id,icon])=>'<button type="button" class="admin-bottom-item '+(id===tab?'active':'')+'" data-tab="'+id+'" '+(id===tab?'aria-current="page"':'')+'><span class="admin-bottom-icon" aria-hidden="true">'+icon3d(id)+'</span><span>'+shorts[id]+'</span></button>').join('')+'<button type="button" class="admin-bottom-item" id="adminMore" aria-label="Menu đầy đủ" aria-controls="sidebar" aria-expanded="false"><span class="admin-bottom-icon" aria-hidden="true">'+icon3d('menu')+'</span><span>Menu</span></button>';
  bottom.querySelectorAll('button[data-tab]').forEach(b=>b.onclick=()=>selectTab(b));
  const more=$('adminMore');if(more)more.onclick=()=>$('menuToggle').click();
 }
 renderContent();
}
function renderContent(){({overview,meeting,conference,residentmenu,branding,themes,questions,regulations,residents,keyrequests,candidates,incumbent,criteria,eval:evaluations,qa,backup,anlac,tatnien})[tab]()}
function metric(label,num,note,icon){return '<div class="metric-card"><div class="metric-label"><span>'+esc(label)+'</span>'+icon3d(icon||(tab==='candidates'?'people':tab==='eval'?'star':'chart'),'eco-metric-icon')+'</div><div class="metric-number">'+esc(num)+'</div><div class="metric-note">'+esc(note)+'</div></div>'}
function overview(){
 const {config:c,residentCount:r,ballotCount:b,eligibleWeight:w,results}=model;const rr=results||[];
 const metrics=metric('CĂN HỘ ĐỦ ĐIỀU KIỆN',fmt(r),'Danh sách đang hoạt động','building')+metric('PHIẾU HỢP LỆ',fmt(b),'Đã được máy chủ ghi nhận','vote')+metric('TỶ LỆ GỬI PHIẾU',r?Math.round(b/r*100)+'%':'0%','Theo số căn đủ điều kiện','chart')+metric('TỔNG TRỌNG SỐ',fmt(w),'Trọng số danh sách đủ điều kiện','checklist');
 const rows=rr.map((q,i)=>{const sum=Number(q.agree)+Number(q.disagree)+Number(q.other);return '<tr><td class="wrap"><strong>'+esc(q.title)+'</strong><span class="subtext">Mục '+(i+1)+'</span></td><td>'+fmt(q.agree)+'</td><td>'+fmt(q.disagree)+'</td><td>'+fmt(q.other)+'</td><td>'+[q.agreeWeight,q.disagreeWeight,q.otherWeight].map(fmt).join(' / ')+'</td><td><div class="bar">'+[q.agree,q.disagree,q.other].map(v=>'<i style="width:'+(sum?Number(v)/sum*100:0)+'%"></i>').join('')+'</div></td></tr>'});
 $('content').innerHTML='<div class="cards">'+metrics+'</div>'+panel('Trạng thái biểu quyết','Cổng biểu quyết chỉ mở sau khi danh sách và nội dung đã được chốt.','<div class="panel-inner gate-control"><div><strong>'+pill(gateOpen(c)?'Đang mở':'Đang đóng',gateOpen(c)?'green':'amber')+'</strong><small>Hạn đóng: '+esc(date(c.endsAt))+' · '+(c.locked?'Danh sách và nội dung đã khóa':'Chưa khóa danh sách và nội dung')+'</small></div>'+(editable()?button('Thiết lập hội nghị','go-meeting'):'')+'</div>')+panel('Kết quả biểu quyết','Số phiếu theo lựa chọn và trọng số, chưa tự kết luận nghị quyết thông qua.',table(['Nội dung','Tán thành','Không tán thành','Ý kiến khác','Trọng số T / K / Khác','Phân bố'],rows)+'<div class="panel-inner legend"><span><i class="dot" style="background:#16a477"></i>Tán thành</span><span><i class="dot" style="background:#e4676d"></i>Không tán thành</span><span><i class="dot" style="background:#e6b34e"></i>Ý kiến khác</span></div>',role!=='monitor'?button('↓ Xuất CSV / Excel','result-csv')+button('In / PDF','print'):'');
}
function configPayload(patch){const c=model.config;return {...clone(c),...patch,revision:c.revision}}
async function saveConfig(patch,msg='Đã lưu cấu hình'){await api('config',configPayload(patch));await load();toast(msg)}
function meeting(){
 const c=model.config,n=c.navConfig,year=c.meetingYear||Number(c.meetingTitle.match(/20\d{2}/)?.[0]||2026);
 $('content').innerHTML=panel('Thông tin hội nghị','Đổi tên, thời hạn và số căn tham dự. Không sửa trực tiếp JSON.','<form id="meetingForm" class="panel-inner">'+field('Tên hội nghị','meetingTitle',c.meetingTitle,'text','required maxlength="180" '+(c.locked?'disabled':''))+'<div class="grid3">'+field('Năm tổ chức','meetingYear',year,'number','required min="2000" max="2099" '+(c.locked?'disabled':''))+field('Nhiệm kỳ BQT ứng cử / đề cử','candidateTerm',c.candidateTerm||'2027 - 2030','text','required maxlength="20"')+field('Nhiệm kỳ BQT đương nhiệm','incumbentTerm',c.incumbentTerm||'2025 - 2027','text','required maxlength="20"')+'</div><div class="grid3">'+field('Tổng số căn hộ','totalUnits',c.attendance.totalUnits,'number','required min="1" step="1"')+field('Số căn tham dự (khai báo)','attended',c.attendance.attended,'number','required min="0" step="1"')+field('Hạn đóng biểu quyết','endsAt',localDate(c.endsAt),'datetime-local','','Giờ địa phương của thiết bị.')+'</div>'+(c.locked?notice('Tên hội nghị và nội dung biểu quyết đã khóa từ lần mở cổng đầu tiên.',true):notice('Cập nhật tên và năm hội nghị trước khi mở cổng. Tiêu chí biểu quyết và danh sách phải được BQT phê duyệt.'))+'<button class="primary" type="submit">Lưu thông tin</button></form>')+
 panel('Điều khiển cổng biểu quyết','Bật/tắt bằng nút riêng, có xác nhận trước khi mở.','<div class="panel-inner">'+notice('Mỗi lần mở cổng, nội dung và trọng số sẽ được khóa. Super Admin chỉ có thể mở khóa khi cổng đã đóng và chưa có phiếu chính thức. Chỉ mở khi danh sách và tờ trình đã chốt.',true)+'<div class="gate-control"><div>'+pill(gateOpen(c)?'Đang mở':'Đang đóng',gateOpen(c)?'green':'amber')+'<small>'+(c.locked?'Danh sách đã khóa':'Danh sách chưa khóa')+'</small></div>'+button(c.votingOpen?'Đóng cổng biểu quyết':'Mở cổng biểu quyết','gate',c.votingOpen?'danger':'primary')+'</div></div>')+
 panel('Hiển thị cổng cư dân','Chọn các mục cư dân được nhìn thấy trong menu.','<form id="navForm" class="panel-inner"><div class="grid2">'+[['showVoting','Nội dung & biểu quyết'],['showEval','Đánh giá BQL'],['showCandidates','Ứng cử / đề cử'],['showQA','Hỏi đáp']].map(([k,l])=>'<label class="checkline"><input id="'+k+'" type="checkbox" '+(n[k]!==false?'checked':'')+'> '+l+'</label>').join('')+'</div>'+select('Trang mở mặc định','defaultHome',[['home','Trang chủ'],['voting','Biểu quyết'],['evaluation','Đánh giá BQL'],['candidates','Ứng cử BQT'],['qa','Hỏi đáp']],n.defaultHome)+'<button type="submit" class="primary">Lưu hiển thị</button></form>');
 $('meetingForm').onsubmit=e=>{e.preventDefault();run(async()=>{const total=+val('totalUnits'),att=+val('attended');if(att>total)throw Error('Số căn tham dự không được lớn hơn tổng số căn');const y=c.locked?year:Number(val('meetingYear'));let title=val('meetingTitle').trim();if(!c.locked&&title===c.meetingTitle&&y!==year)title=title.replace(/20\d{2}/,String(y));if((c.candidateTerm||'2027 - 2030')!==val('candidateTerm').trim()&&!confirm('Đổi nhiệm kỳ đề cử? Danh sách đề cử của nhiệm kỳ cũ được giữ riêng.'))return;await saveConfig({meetingYear:y,candidateTerm:val('candidateTerm').trim(),incumbentTerm:val('incumbentTerm').trim(),meetingTitle:c.locked?c.meetingTitle:title,endsAt:val('endsAt')?new Date(val('endsAt')).toISOString():null,attendance:{attended:att,totalUnits:total}},'Đã lưu thông tin hội nghị')})};
 $('navForm').onsubmit=e=>{e.preventDefault();run(()=>saveConfig({navConfig:{defaultHome:val('defaultHome'),showVoting:$('showVoting').checked,showEval:$('showEval').checked,showCandidates:$('showCandidates').checked,showQA:$('showQA').checked}},'Đã lưu menu hiển thị'))};
}
const defaultBrandIcon='/assets/site-icon-default.png';
const brandValues=c=>({logo:typeof c?.logo==='string'?c.logo:'',icon:typeof c?.icon==='string'?c.icon:''});
async function uploadBrandImage(file,size){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||!file.size||file.size>10*1024*1024)throw Error('Chọn PNG, JPG hoặc WEBP tối đa 10 MB');
 let bitmap;
 try{bitmap=await createImageBitmap(file)}catch{throw Error('Ảnh không đọc được')}
 const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
 try{const ratio=Math.min(size/bitmap.width,size/bitmap.height),w=Math.max(1,Math.round(bitmap.width*ratio)),h=Math.max(1,Math.round(bitmap.height*ratio));
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,size,size);ctx.drawImage(bitmap,(size-w)/2,(size-h)/2,w,h)}finally{bitmap.close()}
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
 if(!blob||blob.size>1024*1024)throw Error('Không thể xử lý ảnh');
 return (await api('media_upload',{type:'image/png',base64:exactB64(new Uint8Array(await blob.arrayBuffer())),publicConfirmed:true})).url;
}
function branding(){
 if(!isSuper())return;
 const old=brandValues(model.config.siteBrand);
 $('content').innerHTML=panel('Nhận diện website','Thay logo và biểu tượng tab trình duyệt (favicon), độc lập với cấu hình biểu quyết.',
  '<form id="brandForm" class="panel-inner">'+notice('Logo và favicon sẽ hiển thị công khai cho cư dân. Chỉ sử dụng ảnh mà BQT được phép công bố.')+
  '<div class="grid2"><div><h3>Logo website</h3><div class="brand-preview"><img id="previewLogo" src="'+esc(old.logo||defaultBrandIcon)+'" alt="Logo"><div><strong>Logo trên cổng cư dân và Admin</strong><p class="muted">PNG nền trong suốt được khuyến nghị.</p></div></div>'+
  fileControl('logoFile','Tải ảnh logo','image/png,image/jpeg,image/webp','Tự thu nhỏ về 256 × 256 px, giữ nền trong suốt nếu có.')+
  '<label class="checkline"><input type="checkbox" id="clearLogo"> Khôi phục logo mặc định</label></div><div><h3>Icon tab trình duyệt</h3><div class="brand-preview"><img id="previewIcon" class="small-icon" src="'+esc(old.icon||old.logo||defaultBrandIcon)+'" alt="Favicon"><div><strong>HNNCC Ecohome</strong><p class="muted">Hiển thị trên tab trình duyệt.</p></div></div>'+
  fileControl('iconFile','Tải biểu tượng favicon','image/png,image/jpeg,image/webp','Tự thu nhỏ về 192 × 192 px.')+
  '<label class="checkline"><input type="checkbox" id="clearIcon"> Dùng logo làm icon (hoặc mặc định)</label></div></div>'+
  '<div class="actions"><button type="submit" id="brandSave" class="primary">Lưu nhận diện website</button><button type="button" id="brandReset" class="secondary">Khôi phục tất cả</button></div></form>');
 for(const [fileId,previewId,clearId] of [['logoFile','previewLogo','clearLogo'],['iconFile','previewIcon','clearIcon']]){
  $(fileId).onchange=()=>{const f=$(fileId).files[0];if(!f)return;$(clearId).checked=false;const u=URL.createObjectURL(f),img=$(previewId);img.onload=img.onerror=()=>URL.revokeObjectURL(u);img.src=u};
  $(clearId).onchange=()=>{if($(clearId).checked){$(fileId).value='';$(previewId).src=clearId==='clearLogo'?defaultBrandIcon:($('clearLogo').checked?defaultBrandIcon:old.logo||defaultBrandIcon)}};
 }
 $('brandForm').onsubmit=e=>{e.preventDefault();run(async()=>{
  const lf=$('logoFile').files[0],ic=$('iconFile').files[0],clearLogo=$('clearLogo').checked,clearIcon=$('clearIcon').checked;
  if(!lf&&!ic&&!clearLogo&&!clearIcon)return toast('Chọn ảnh mới hoặc khôi phục mặc định');
  if(!confirm('Xác nhận logo/icon được phép công bố?'))return;
  const btn=$('brandSave');btn.disabled=true;
  try{const logo=clearLogo?'':lf?await uploadBrandImage(lf,256):old.logo;
   const icon=clearIcon?'':ic?await uploadBrandImage(ic,192):old.icon;
   const r=await api('brand_update',{expected:old,brand:{logo,icon}});model.config.siteBrand=r.siteBrand;window.applySiteBrand?.(r.siteBrand);render();toast('Đã lưu nhận diện website');
  }finally{btn.disabled=false}
 })};
 $('brandReset').onclick=()=>run(async()=>{if(!confirm('Khôi phục logo và favicon mặc định?'))return;const r=await api('brand_update',{expected:old,brand:{logo:'',icon:''}});model.config.siteBrand=r.siteBrand;window.applySiteBrand?.(r.siteBrand);render();toast('Đã khôi phục nhận diện')});
}
function themes(){
 if(!isSuper())return;
 const T=window.EcoTheme;if(!T){$('content').textContent='Không tải được bộ chủ đề. Cập nhật lại trang.';return}
 const options=Object.entries(T.palettes).map(([id,p])=>[id,p[0]]);
 const old=T.normalize(model.config.siteTheme),revision=model.config.siteThemeRevision??0;
 const modeOptions=[['manual','Chọn chủ đề cố định'],['monthly','Tự đổi theo 12 tháng'],['seasonal','Tự đổi theo 4 mùa']];
 const months=Array.from({length:12},(_,i)=>[i+1,'Tháng '+(i+1)]);
 const seasons=['Xuân (tháng 3–5)','Hè (tháng 6–8)','Thu (tháng 9–11)','Đông (tháng 12–2)'];
 $('content').innerHTML=panel('Chủ đề giao diện cổng cư dân','Màu nền, banner và điều hướng. Không ảnh hưởng đến nội dung hội nghị hoặc phiếu đã ghi.', '<form id="themeForm" class="panel-inner theme-editor"><div class="theme-editor-layout"><div class="theme-settings">'+select('Chế độ hiển thị','themeMode',modeOptions,old.mode)+
 '<div id="themeManualWrap">'+select('Chủ đề','themeManual',options,old.manual)+'</div>'+
 '<div id="themeMonthsWrap" class="theme-schedule">'+months.map(([n,l],i)=>select(l,'themeMonth'+i,options,old.months[i])).join('')+'</div>'+
 '<div id="themeSeasonsWrap" class="theme-schedule">'+seasons.map((l,i)=>select(l,'themeSeason'+i,options,old.seasons[i])).join('')+'</div>'+
 field('Lời chào tùy chỉnh (không bắt buộc)','themeMessage',old.message,'text','maxlength="180"','Để trống dùng lời chào mặc định của chủ đề (nếu có).')+
 '<p class="muted theme-note">Lịch tự động sử dụng giờ Việt Nam. Tết âm lịch và Trung thu: chọn thủ công hoặc gán vào tháng phù hợp; không tự tính ngày âm lịch.</p></div>'+
 '<div class="theme-preview-col">'+select('Xem thử vào tháng','themePreviewMonth',months,T.currentMonth())+
 '<div id="themePreview" class="theme-preview"><div class="theme-preview-bar"><span class="theme-preview-logo"><img src="/assets/icons3d/building.png" width="32" height="32" alt="" aria-hidden="true"></span><strong>Ecohome Nhơn Bình</strong></div><div class="theme-preview-body"><div class="theme-preview-hero"><img class="theme-preview-art" src="/assets/icons3d/community.png" width="100" height="100" alt="" aria-hidden="true"><small id="themePreviewName"></small><h3 id="themePreviewTitle"></h3><p id="themePreviewGreeting" hidden></p></div><div class="theme-preview-links"><span>'+icon3d('home')+'Trang chủ</span><span>'+icon3d('vote')+'Biểu quyết</span><span>'+icon3d('chat')+'Góp ý</span></div><div class="theme-swatches" id="themeSwatches" aria-label="Bảng màu"></div></div></div><p class="muted" id="themeNow"></p></div></div>'+
 '<div class="actions"><button type="submit" class="primary">Lưu &amp; áp dụng</button><button type="button" id="themeReset" class="secondary">Khôi phục mặc định</button></div></form>');
 $('themePreviewTitle').textContent=model.config.meetingTitle;
 const read=()=>({mode:val('themeMode'),manual:val('themeManual'),months:months.map((_,i)=>val('themeMonth'+i)),seasons:seasons.map((_,i)=>val('themeSeason'+i)),message:val('themeMessage')});
 const preview=()=>{
  const v=read();$('themeManualWrap').hidden=v.mode!=='manual';$('themeMonthsWrap').hidden=v.mode!=='monthly';$('themeSeasonsWrap').hidden=v.mode!=='seasonal';
  const p=T.resolve(v,Number(val('themePreviewMonth'))),now=T.resolve(v);T.paint($('themePreview'),p);$('themePreviewName').textContent=p.name;
  $('themePreviewGreeting').textContent=p.message;$('themePreviewGreeting').hidden=!p.message;
  $('themeSwatches').replaceChildren(...['deep','end','accent','soft','surface'].map(k=>{const sw=document.createElement('span');sw.style.background=p[k];sw.title=p[k];return sw}));
  $('themeNow').textContent='Chủ đề đang chọn cho hôm nay: '+now.name;
 };
 $('themeForm').addEventListener('input',preview);$('themeForm').addEventListener('change',preview);
 $('themeReset').onclick=()=>{const d=T.defaults();$('themeMode').value=d.mode;$('themeManual').value=d.manual;$('themeMessage').value='';d.months.forEach((v,i)=>$('themeMonth'+i).value=v);d.seasons.forEach((v,i)=>$('themeSeason'+i).value=v);preview()};
 $('themeForm').onsubmit=e=>{e.preventDefault();run(async()=>{const theme=T.validate(read());const r=await api('theme_update',{theme,revision});model.config.siteTheme=r.siteTheme;model.config.siteThemeRevision=r.siteThemeRevision;render();toast('Đã lưu chủ đề. Cổng cư dân sẽ cập nhật tự động.')})};
 preview();
}
function questions(){
 const c=model.config,list=c.votingItems||[];
 const rows=list.map((q,i)=>'<tr><td>'+String(i+1).padStart(2,'0')+'</td><td class="wrap"><strong>'+esc(q.title)+'</strong><span class="subtext">'+esc((q.detail||'').slice(0,100))+'</span></td><td>'+ (q.attachmentUrl?pill(q.attachmentName||'Có tài liệu','green'):pill('Chưa đính kèm'))+'</td><td><div class="row-actions">'+button('↑','q-up','secondary',c.locked||i===0,q.id)+button('↓','q-down','secondary',c.locked||i===list.length-1,q.id)+button(c.locked?'Xem':'Sửa','q-edit','secondary',false,q.id)+button('Xóa','q-delete','danger',c.locked||list.length<=1,q.id)+'</div></td></tr>');
 $('content').innerHTML=(c.locked?notice('Nội dung biểu quyết đã khóa. '+(Number(model.ballotCount)>0?'Đã có phiếu chính thức, không thể mở khóa.':c.votingOpen?'Đóng cổng biểu quyết trước khi mở khóa.':'Chưa có phiếu chính thức. Super Admin có thể mở khóa để chỉnh sửa.'),true)+(isSuper()&&Number(model.ballotCount)===0?'<div class="row-actions" style="margin:0 0 14px">'+(c.votingOpen?button('Đóng cổng biểu quyết','gate','danger'):button('Mở khóa nội dung biểu quyết','unlock-voting','secondary'))+'</div>':''):notice('Mỗi nội dung có 3 lựa chọn: Tán thành, Không tán thành, Ý kiến khác. Bấm Thêm để tạo tờ trình mới.'))+panel('Danh sách nội dung biểu quyết',list.length+' nội dung · Sắp xếp theo thứ tự biểu quyết',table(['STT','Nội dung','Tài liệu','Thao tác'],rows),button('+ Thêm nội dung','q-add','primary',c.locked));
}
function showDialog(title,body,handler,saveText='Lưu thay đổi',readonly=false){
 bulkCloseGuard=null;
 $('dialogTitle').textContent=title;$('dialogBody').innerHTML=body;dialogHandler=handler;$('dialogSave').disabled=false;$('dialogSave').textContent=saveText;$('dialogSave').hidden=readonly;$('dialogCancel').textContent=readonly?'Đóng':'Hủy';$('dialog').showModal();
}
function shutDialog(){if(busy||bulkCloseGuard&&!bulkCloseGuard())return;$('dialog').close();dialogHandler=null}
$('dialogClose').onclick=shutDialog;$('dialogCancel').onclick=shutDialog;
$('dialog').addEventListener('cancel',e=>{if(busy||bulkCloseGuard&&!bulkCloseGuard())e.preventDefault()});
$('dialogForm').onsubmit=e=>{e.preventDefault();if(!dialogHandler||busy)return;$('dialogSave').disabled=true;run(dialogHandler).then(ok=>{if(ok&&$('dialog').open){$('dialog').close();dialogHandler=null}}).finally(()=>{$('dialogSave').disabled=false})};
async function uploadPublicFile(file,kind){
 const allowed=kind==='pdf'?['application/pdf']:['image/jpeg','image/png','image/webp'];
 if(!allowed.includes(file.type)||!file.size||file.size>(kind==='pdf'?3*1024*1024:10*1024*1024))throw Error(kind==='pdf'?'Chọn PDF tối đa 3 MB':'Chọn JPG, PNG hoặc WEBP tối đa 10 MB');
 if(!confirm('Tệp sẽ có đường dẫn công khai ngay sau khi tải lên. Xác nhận đã được phép công khai và không có dữ liệu riêng tư ngoài phạm vi cho phép?'))throw Error('Đã hủy tải tệp');
 let blob=file,type=file.type;
 if(kind==='image'){
  // Re-encode portrait, resize and strip metadata before publishing.
  let img;try{img=await createImageBitmap(file)}catch{throw Error('Không thể đọc ảnh. Chọn ảnh JPG/PNG/WEBP khác.')}
  const scale=Math.min(1,720/Math.max(img.width,img.height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();
  blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.82));type='image/jpeg';
  if(!blob||blob.size>1024*1024)throw Error('Không thể nén ảnh xuống 1 MB');
 }
 return api('media_upload',{type,base64:exactB64(new Uint8Array(await blob.arrayBuffer())),publicConfirmed:true});
}
function fileControl(id,label,accept,hint){return '<div class="field"><label for="'+id+'">'+esc(label)+'</label><input type="file" id="'+id+'" accept="'+accept+'"><span class="hint">'+esc(hint)+'</span></div>'}
function questionDialog(id){
 const c=model.config,q=c.votingItems.find(x=>x.id===id),ro=c.locked,dis=ro?'disabled':'';
 showDialog(q?(ro?'Xem nội dung':'Chỉnh sửa nội dung'):'Thêm nội dung biểu quyết',field('Tiêu đề tờ trình','qTitle',q?.title||'','text','required maxlength="500" '+dis)+area('Chi tiết tờ trình','qDetail',q?.detail||'','maxlength="5000" '+dis)+field('Tên tài liệu','qAttachName',q?.attachmentName||'','text','maxlength="200" '+dis)+field('Đường dẫn tài liệu HTTPS','qAttachUrl',q?.attachmentUrl||'','url','maxlength="2000" '+dis,'Để trống nếu không có. Chỉ đính kèm tài liệu được phép công khai.')+(ro?'':fileControl('qFile','Hoặc tải PDF trực tiếp','application/pdf,.pdf','PDF tối đa 3 MB. File tải lên ưu tiên hơn link. PDF lớn hơn dùng link HTTPS.')),async()=>{
  let link=val('qAttachUrl').trim(),name=val('qAttachName').trim(),type=q?.attachmentUrl===link?q.attachmentType||'':(/\.pdf(?:\?|$)/i.test(link)?'application/pdf':'');const f=$('qFile')?.files?.[0];if(f){const r=await uploadPublicFile(f,'pdf');link=r.url;name=name||f.name.slice(0,200);type=r.type}if(link&&new URL(link).protocol!=='https:')throw Error('Chỉ hỗ trợ đường dẫn HTTPS');
  const item={id:q?.id||idNew('q'),title:val('qTitle').trim(),detail:val('qDetail').trim(),attachmentName:link?name:'',attachmentUrl:link,attachmentType:link?type:''};
  const list=q?c.votingItems.map(x=>x.id===q.id?item:x):[...c.votingItems,item];await saveConfig({votingItems:list},'Đã lưu tờ trình')
 },'Lưu nội dung',ro);
}
function listControls(key,options,placeholder){
 const f=filters[key];return '<div class="table-tools no-print"><input aria-label="Tìm kiếm" id="search-'+key+'" value="'+esc(f.q)+'" placeholder="'+esc(placeholder)+'"><select aria-label="Lọc trạng thái" id="filter-'+key+'">'+options.map(([v,l])=>'<option value="'+esc(v)+'" '+(f.status===v?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select><span class="status-text" id="count-'+key+'"></span></div><div id="data-'+key+'"></div>'
}
function setupList(key,draw){const f=filters[key];const search=$('search-'+key),filter=$('filter-'+key);search.oninput=()=>{f.q=search.value;f.page=1;draw()};filter.onchange=()=>{f.status=filter.value;f.page=1;draw()};draw()}
function paged(key,list,headers,rowMaker){
 const f=filters[key],size=15,pages=Math.max(1,Math.ceil(list.length/size));f.page=Math.max(1,Math.min(f.page,pages));
 $('count-'+key).textContent=fmt(list.length)+' kết quả';
 $('data-'+key).innerHTML=table(headers,list.slice((f.page-1)*size,f.page*size).map(rowMaker))+'<div class="pager no-print"><span>Trang '+f.page+' / '+pages+'</span><div class="actions">'+button('← Trước','page-prev','secondary',f.page===1,key)+button('Tiếp →','page-next','secondary',f.page===pages,key)+'</div></div>';
}
function residents(){
 const c=model.config;const controls=button('↓ Danh sách CSV','resident-csv')+button('↓ File nhập mẫu','resident-template')+button('↑ Nhập CSV / JSON','resident-import','secondary',c.locked&&!isSuper())+(isSuper()?button('Hồ sơ nhập đã lưu','import-history'):'')+button('+ Thêm căn hộ','resident-add','primary',c.locked);
 $('content').innerHTML=(c.locked?notice('Danh sách đã khóa. Super Admin vẫn có thể cấp lại mã cho từng căn hoạt động.',true):notice('Khai báo đúng trọng số đã được phê duyệt. Khi thêm/cập nhật, hệ thống tạo mã xác thực mới và vô hiệu mã cũ.'))+panel('Danh sách căn hộ','Tìm kiếm, lọc, cấp mã riêng hoặc nhập hàng loạt.',listControls('residents',[['all','Tất cả'],['active','Hoạt động'],['inactive','Không đủ điều kiện']],'Tìm mã căn, chủ hộ...'),controls);
 setupList('residents',drawResidents);
}
function drawResidents(){const f=filters.residents;const list=model.residents.filter(r=>norm(r.room+' '+r.owner).includes(norm(f.q))&&(f.status==='all'||(f.status==='active'?r.active:!r.active)));paged('residents',list,['Mã căn','Chủ hộ','Diện tích (m²)','Trọng số','Trạng thái','Thao tác'],r=>'<tr><td><strong>'+esc(r.room)+'</strong></td><td>'+esc(r.owner)+'</td><td>'+fmt(r.area)+'</td><td>'+fmt(r.weight)+'</td><td>'+pill(r.active?'Hoạt động':'Không đủ điều kiện',r.active?'green':'amber')+'</td><td><div class="row-actions">'+button('Sửa / cấp mã','resident-edit','secondary',model.config.locked,r.room)+(isSuper()?button('Cấp lại mã','resident-rotate','secondary',!r.active,r.room):'')+'</div></td></tr>')}
function downloadCodes(codes){csv('Ma-xac-thuc.private.csv',[['Mã căn','Mã xác thực riêng'],...codes.map(c=>[c.room,c.code])])}
function showCodes(codes){
 // Do not render the secret codes in the application; download the private CSV only.
 toast('Đã cấp '+codes.length+' mã. File CSV đã được tải xuống. Giữ kín và gửi riêng từng căn.');
 downloadCodes(codes);
}
function residentDialog(room){
 const r=model.residents.find(x=>x.room===room);
 showDialog(r?'Cập nhật căn hộ và cấp mã mới':'Thêm căn hộ',field('Mã căn hộ','rRoom',r?.room||'','text','required maxlength="30" '+(r?'disabled':''))+field('Chủ hộ','rOwner',r?.owner||'','text','required maxlength="120"')+'<div class="grid2">'+field('Diện tích (m²)','rArea',r?.area??'','number','required min="0.01" step="0.01"')+field('Trọng số được phê duyệt','rWeight',r?.weight??'','number','required min="0.01" step="0.01"')+'</div><label class="checkline"><input type="checkbox" id="rActive" '+(r?.active!==false?'checked':'')+'> Đủ điều kiện biểu quyết</label>'+notice(r?'Lưu sẽ vô hiệu mã xác thực cũ của căn hộ.':'Sau khi lưu, mã xác thực riêng sẽ tải xuống dưới dạng CSV.',true),async()=>{
  if(r&&!confirm('Cập nhật và vô hiệu mã xác thực cũ?'))throw Error('Đã hủy thao tác');
  const row={room:r?.room||val('rRoom'),owner:val('rOwner'),area:+val('rArea'),weight:+val('rWeight'),active:$('rActive').checked};const result=await api('resident',{rows:[row]});showCodes(result.codes);await load();
 },'Lưu và cấp mã');
}
// Bulk import: one local file, sequential requests of at most 150 rows.
const BULK_LIMIT=5000, BATCH_SIZE=150;
const roomKey=x=>String(x??'').trim().toUpperCase().replace(/[ .-]/g,'');
function csvMatrix(text,delimiter){
 text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++}else if(ch==='"')quoted=false;else cell+=ch;}
 else if(ch==='"'&&cell==='')quoted=true;else if(ch===delimiter){row.push(cell.trim());cell=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell.trim());rows.push(row);row=[];cell=''}else cell+=ch;}
 if(quoted)throw Error('CSV có dấu ngoặc kép chưa đóng');if(cell||row.length){row.push(cell.trim());rows.push(row)}return rows;
}
function detectMatrix(text){
 const candidates=[',',';','\t'].map(d=>{try{const m=csvMatrix(text,d),freq=new Map();for(const r of m.slice(0,80)){if(r.length>1&&r.some(Boolean))freq.set(r.length,(freq.get(r.length)||0)+1)}return {m,score:Math.max(0,...[...freq].map(([n,c])=>n*c))}}catch{return {m:[],score:0}}});
 candidates.sort((a,b)=>b.score-a.score);if(!candidates[0].score)throw Error('Không nhận diện được CSV có nhiều cột. Hãy lưu dạng CSV UTF-8.');
 return candidates[0].m;
}
const alias={
 room:['room','ma can','ma can ho','can ho','so can ho','so can','ma ch','ma phong','apartment','can'],
 owner:['owner','chu ho','chu so huu','ho ten chu ho','ho ten chu so huu','ten chu ho','ten chu so huu','ho ten chu so huu','ho va ten','ho ten','ten khach hang','khach hang','chu can ho'],
 area:['area','dien tich','dien tich m2','dien tich can ho','dien tich thong thuy','dien tich thong thuy m2','dien tich so huu','dt','dt m2','dien tich su dung'],
 weight:['weight','trong so','trong so bieu quyet','quyen bieu quyet','so phieu','ty trong'],
 active:['active','hoat dong','du dieu kien','trang thai','du dieu kien bieu quyet']
};
const headerNorm=x=>norm(x).replace(/đ/g,'d').replace(/²/g,'2').replace(/[^a-z0-9]+/g,' ').trim();
function suggestColumns(h){const k=h.map(headerNorm);return Object.fromEntries(Object.entries(alias).map(([field,names])=>[field,k.findIndex(v=>names.includes(v))]))}
function suggestHeader(matrix){let best=0,score=-1;matrix.slice(0,30).forEach((r,i)=>{const s=Object.values(suggestColumns(r)).filter(x=>x>=0).length;if(s>score){best=i;score=s}});return best;}
function bulkNumber(v){
 if(typeof v==='number')return v;
 let s=String(v??'').trim();if(!s)return NaN;
 // Accept a simple decimal in Vietnamese or international notation. Reject thousands separators instead of guessing.
 if(!/^\d+(?:[.,]\d+)?$/.test(s))return NaN;
 if(/^[1-9]\d{0,2}[.,]\d{3}$/.test(s))return NaN;
 return Number(s.replace(',','.'));
}
function bulkActive(v){
 if(typeof v==='boolean')return v;
 const s=headerNorm(v);
 if(['true','1','yes','co','hoat dong','du dieu kien','active','x'].includes(s))return true;
 if(['false','0','no','khong','khong du dieu kien','inactive','khong hoat dong'].includes(s))return false;
 throw Error('Trạng thái phải là Có/Không, true/false hoặc 1/0');
}
function prepareBulk(matrix,start,map,weightMode,activeMode){
 if(!['column','area','one'].includes(weightMode)||!['column','all','none'].includes(activeMode))throw Error('Chọn cách xác định trọng số và điều kiện biểu quyết.');
 const fields=['room','owner','area',...(weightMode==='column'?['weight']:[]),...(activeMode==='column'?['active']:[])];
 if(fields.some(k=>!Number.isInteger(map[k])||map[k]<0))throw Error('Chọn đủ các cột cần thiết.');
 if(new Set(fields.map(k=>map[k])).size!==fields.length)throw Error('Các trường phải dùng cột khác nhau.');
 const rows=[],errors=[],seen=new Set();let total=0;
 matrix.slice(start+1).forEach((r,i)=>{
  if(!r.some(x=>String(x??'').trim()))return;
  total++;const line=start+i+2;
  try{
   const room=roomKey(r[map.room]),owner=String(r[map.owner]??'').trim(),area=bulkNumber(r[map.area]),weight=weightMode==='area'?area:weightMode==='one'?1:bulkNumber(r[map.weight]),active=activeMode==='all'?true:activeMode==='none'?false:bulkActive(r[map.active]);
   if(!/^[A-Z0-9]{2,30}$/.test(room)||!owner||owner.length>120||!Number.isFinite(area)||area<=0||!Number.isFinite(weight)||weight<=0)throw Error('Mã căn / chủ hộ / diện tích / trọng số không hợp lệ (kiểm tra cả dấu phân cách số)');
   if(seen.has(room))throw Error('Trùng mã căn '+room);seen.add(room);rows.push({room,owner,area,weight,active});
  }catch(e){errors.push({line,reason:e.message})}
 });
 if(total<1||total>BULK_LIMIT)throw Error('File cần từ 1 đến '+BULK_LIMIT+' căn hộ.');
 return {rows,errors,total};
}
function parseCSV(text){
 const matrix=detectMatrix(text),start=suggestHeader(matrix),map=suggestColumns(matrix[start]);
 const r=prepareBulk(matrix,start,map,'column',map.active>=0?'column':'all');if(r.errors.length)throw Error('Dòng '+r.errors[0].line+': '+r.errors[0].reason);return r.rows;
}
function validateRows(rows){
 if(!Array.isArray(rows)||rows.length<1||rows.length>BULK_LIMIT)throw Error('Mỗi file cần từ 1 đến '+BULK_LIMIT+' căn hộ');
 const matrix=[['room','owner','area','weight','active'],...rows.map(r=>[r.room,r.owner,r.area,r.weight,r.active===undefined?true:r.active])];
 const result=prepareBulk(matrix,0,{room:0,owner:1,area:2,weight:3,active:4},'column','column');if(result.errors.length)throw Error('Dòng '+result.errors[0].line+': '+result.errors[0].reason);return result.rows;
}
function splitBulk(rows,existing,overwrite=false){const old=new Set(existing.map(x=>roomKey(x.room)));return {send:rows.filter(r=>overwrite||!old.has(r.room)),skipped:rows.filter(r=>!overwrite&&old.has(r.room)),existing:rows.filter(r=>old.has(r.room)).length}}
async function sendBulk(rows,send,onProgress){
 const codes=[];let done=0;
 for(let i=0;i<rows.length;i+=BATCH_SIZE){
  const batch=rows.slice(i,i+BATCH_SIZE);
  onProgress({done,total:rows.length,batch:Math.floor(i/BATCH_SIZE)+1,codes});
  try{
   const result=await send(batch);const got=result?.codes;
   if(!Array.isArray(got)||got.length!==batch.length||new Set(got.map(c=>roomKey(c.room))).size!==batch.length||batch.some(r=>!got.some(c=>roomKey(c.room)===r.room&&typeof c.code==='string'&&c.code.length>0)))throw Error('Máy chủ không trả đủ mã xác thực.');
   codes.push(...got);done+=batch.length;
  }catch(e){return {done,codes,uncertain:batch,pending:rows.slice(i+batch.length),error:e.message||'Mất kết nối'}}
 }
 return {done,codes,uncertain:[],pending:[],error:''};
}
function groupOwnerRows(matrix,start){
 const h=matrix[start], cols=suggestColumns(h), rel=h.map(headerNorm).findIndex(v=>['qh voi ch','quan he voi ch','quan he voi can ho','quan he'].includes(v));
 if(rel<0||cols.room<0||cols.owner<0||cols.area<0)return null;
 const groups=new Map();let footers=0,other=0;
 matrix.slice(start+1).forEach((r,i)=>{
  if(!r.some(v=>String(v??'').trim()))return;
  const raw=String(r[cols.room]??'').trim();
  if(!raw){if(r.slice(1).some(v=>String(v??'').trim()))throw Error('Dòng thiếu mã căn: '+(start+i+2));footers++;return}
  const key=roomKey(raw);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);
 });
 const owners=[];
 for(const [room,rows] of groups){
  const primary=rows.filter(r=>headerNorm(r[rel])==='chu ho');
  if(primary.length!==1)throw Error('Căn '+room+' phải có đúng một dòng Chủ hộ. Đối chiếu file gốc.');
  const main=primary[0],a=bulkNumber(main[cols.area]);
  if(rows.some(r=>r!==main&&String(r[cols.area]??'').trim()&&bulkNumber(r[cols.area])!==a))throw Error('Diện tích không thống nhất ở căn '+room);
  owners.push(main);other+=rows.length-1;
 }
 return {matrix:[h,...owners],other,footers};
}
function exactB64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
function importDialog(){
 if(model.config.locked&&!isSuper())return toast('Danh sách đã khóa, không thể nhập.',true);
 let matrix=null,prepared=null,generation=0,started=false,rawB64='',filename='',draftId=null;
 const localButton=(id,label,cls='secondary')=>'<button type="button" id="'+id+'" class="'+cls+'">'+esc(label)+'</button>';
 showDialog('Nhập toàn bộ danh sách căn hộ',notice('Chọn file CSV UTF-8 hoặc JSON. Super Admin có thể lưu file gốc riêng tư và đồng bộ sau. Mặc định giữ nguyên căn đã có và mã cũ.')+'<div class="field"><label for="importFile">Tệp CSV / JSON</label><input id="importFile" type="file" accept=".csv,.json,text/csv,application/json"></div><div id="bulkMapping"></div><div id="bulkSummary"></div><div id="bulkControls" hidden>'+localButton('bulkCommit',isSuper()?'Lưu file gốc & bản nháp':'Nhập và cấp mã','primary')+'</div><div id="bulkProgress" aria-live="polite"></div>',null,'',true);
 const commit=$('bulkCommit');commit.disabled=true;
 const preview=()=>{
  if(started||!matrix)return;prepared=null;commit.disabled=true;$('bulkControls').hidden=true;
  try{
   const start=+val('bulkHeader'),map=Object.fromEntries(Object.keys(alias).map(k=>[k,Number(val('bulk_'+k))]));
   const weightMode=val('bulkWeightMode'),activeMode=val('bulkActiveMode');$('bulk_weight').disabled=weightMode!=='column';$('bulk_active').disabled=activeMode!=='column';
   let source=matrix,offset=start,groupInfo='';
   if($('bulkGroup').value==='owners'){const g=groupOwnerRows(matrix,start);if(!g)throw Error('Không nhận diện được cột quan hệ chủ hộ.');source=g.matrix;offset=0;groupInfo='Đã lọc '+g.other+' dòng thành viên/người thuê/ủy quyền và '+g.footers+' dòng cuối biểu mẫu; chỉ lấy một Chủ hộ mỗi căn. ';}
   const result=prepareBulk(source,offset,map,weightMode,activeMode),overwrite=val('bulkExisting')==='replace';
   const plan=splitBulk(result.rows,model.residents,overwrite);
   $('bulkSummary').innerHTML=notice(groupInfo+'Tổng '+result.total+' dòng • Hợp lệ '+result.rows.length+' • Lỗi '+result.errors.length+' • Đã có '+plan.existing+' • Bỏ qua '+plan.skipped.length+' • Sẽ nhập '+plan.send.length,result.errors.length>0||overwrite)+
   (result.errors.length?'<strong>Sửa lỗi trong file trước khi nhập</strong><div class="import-preview">'+table(['Dòng dữ liệu','Lỗi'],result.errors.map(e=>'<tr><td>'+e.line+'</td><td>'+esc(e.reason)+'</td></tr>'))+'</div>':'')+
   '<h3>Xem trước (tối đa 20 căn)</h3><div class="import-preview">'+table(['Mã căn','Chủ hộ','m²','Trọng số','Đủ điều kiện'],plan.send.slice(0,20).map(r=>'<tr><td>'+esc(r.room)+'</td><td>'+esc(r.owner)+'</td><td>'+fmt(r.area)+'</td><td>'+fmt(r.weight)+'</td><td>'+(r.active?'Có':'Không')+'</td></tr>'))+'</div>';
   if(result.errors.length||(!plan.send.length&&!isSuper()))return;prepared={...plan,overwrite,rows:result.rows};$('bulkControls').hidden=false;commit.disabled=false;
  }catch(e){$('bulkSummary').innerHTML=notice(e.message,true)}
 };
 const showMapping=(start)=>{
  const h=matrix[start],map=suggestColumns(h),options=[['-1','— Chọn cột —'],...h.map((v,i)=>[String(i),'Cột '+(i+1)+': '+String(v||'(trống)').slice(0,100)])];
  const hasRel=h.map(headerNorm).some(v=>['qh voi ch','quan he voi ch','quan he voi can ho','quan he'].includes(v));
  const headers=matrix.slice(0,30).map((r,i)=>[String(i),'Dòng '+(i+1)+': '+r.filter(Boolean).slice(0,5).join(' | ').slice(0,150)]);
  $('bulkMapping').innerHTML=select('Dòng chứa tiêu đề cột','bulkHeader',headers,String(start))+select('Cách xử lý danh sách','bulkGroup',[['rows','Mỗi dòng một căn'],['owners','Gộp theo căn — chỉ lấy dòng Chủ hộ']],hasRel?'owners':'rows')+'<div class="grid2">'+select('Mã căn hộ','bulk_room',options,map.room)+select('Tên chủ hộ','bulk_owner',options,map.owner)+select('Diện tích (m²)','bulk_area',options,map.area)+select('Trọng số từ cột','bulk_weight',options,map.weight)+select('Cách tính trọng số đã được duyệt','bulkWeightMode',[['','— Chọn —'],['column','Dùng cột trọng số'],['area','Bằng diện tích'],['one','Mỗi căn = 1']],map.weight>=0?'column':'')+select('Điều kiện biểu quyết','bulkActiveMode',[['','— Chọn —'],['column','Theo cột trạng thái'],['all','Tất cả đủ điều kiện (đã duyệt)'],['none','Tất cả chưa đủ điều kiện']],map.active>=0?'column':'')+select('Trạng thái từ cột','bulk_active',options,map.active)+select('Căn đã có trong hệ thống','bulkExisting',[['skip','Giữ nguyên, bỏ qua'],['replace','Cập nhật và cấp lại mã']], 'skip')+'</div>';
  $('bulkHeader').onchange=()=>showMapping(+val('bulkHeader'));
  for(const id of [...Object.keys(alias).map(k=>'bulk_'+k),'bulkWeightMode','bulkActiveMode','bulkExisting','bulkGroup'])$(id).onchange=preview;preview();
 };
 $('importFile').onchange=async()=>{
  const current=++generation;matrix=null;prepared=null;commit.disabled=true;$('bulkControls').hidden=true;$('bulkMapping').innerHTML='';$('bulkSummary').innerHTML='';
  try{
   const file=$('importFile').files[0];if(!file)return;if(file.size>(isSuper()?500*1024:5*1024*1024))throw Error(isSuper()?'File gốc vượt quá 500 KB':'File vượt quá 5 MB');
   const bytes=new Uint8Array(await file.arrayBuffer());const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);if(current!==generation||!$('dialog').open||started)return;filename=file.name;rawB64=isSuper()?exactB64(bytes):'';draftId=crypto.randomUUID();if(text.includes('\ufffd'))throw Error('File không phải UTF-8 hợp lệ, hãy xuất lại CSV UTF-8.');
   if(file.name.toLowerCase().endsWith('.json')){
    const data=JSON.parse(text);if(!Array.isArray(data)||!data.length||data.length>BULK_LIMIT||data.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('JSON phải là mảng đối tượng căn hộ, tối đa 5.000 dòng.');
    const keys=[...new Set(data.flatMap(r=>Object.keys(r)))];matrix=[keys,...data.map(r=>keys.map(k=>r[k]??''))];
   }else matrix=detectMatrix(text);
   showMapping(suggestHeader(matrix));
  }catch(e){if(current===generation)$('bulkSummary').innerHTML=notice(e.message,true)}
 };
 commit.onclick=()=>run(async()=>{
  if(!prepared||started)return;
  if(isSuper()){
   if(!confirm('Lưu bản gốc và '+prepared.rows.length+' căn đã đối chiếu vào kho riêng tư Supabase? File có thể chứa thông tin cá nhân. Chỉ lưu nếu được phép quản lý. Chưa thay đổi danh sách chính.'))return;
   const saved=await api('import_save',{id:draftId,filename,original_b64:rawB64,rows:prepared.rows,mode:prepared.overwrite?'replace':'skip'},true);
   rawB64='';matrix=null;prepared=null;started=true;commit.disabled=true;$('importFile').disabled=true;$('bulkMapping').querySelectorAll('select').forEach(e=>e.disabled=true);
   $('dialog').close();await openImportDraft(saved.id);return;
  }
  // Refresh roster before commit; do not silently change the confirmed set.
  const fresh=await api('summary',{},true);
  if(fresh.config.locked)throw Error('Danh sách đã khóa.');
  const plan=splitBulk(prepared.rows,fresh.residents,prepared.overwrite);
  if(plan.existing!==prepared.existing||plan.send.map(x=>x.room).join('|')!==prepared.send.map(x=>x.room).join('|')){model=fresh;render();preview();throw Error('Danh sách hiện tại đã thay đổi. Hãy kiểm tra lại trước khi nhập.')}
  if(!confirm('Nhập '+plan.send.length+' căn theo '+Math.ceil(plan.send.length/BATCH_SIZE)+' lô? '+(prepared.overwrite?'CẢNH BÁO: '+plan.existing+' căn đã có sẽ đổi mã và mã cũ mất hiệu lực.':'Giữ nguyên mã của các căn đã tồn tại.')+' Chỉ tiếp tục khi đã duyệt trọng số và điều kiện biểu quyết.'))return;
  started=true;commit.disabled=true;$('importFile').disabled=true;$('bulkMapping').querySelectorAll('select').forEach(e=>e.disabled=true);
  $('dialogClose').disabled=true;$('dialogCancel').disabled=true;
  let result;try{
   result=await sendBulk(plan.send,rows=>api('resident',{rows},true),p=>{$('bulkProgress').innerHTML='<h3>Đang nhập lô '+p.batch+'/'+Math.ceil(p.total/BATCH_SIZE)+'</h3><progress max="'+p.total+'" value="'+p.done+'" style="width:100%"></progress><p>'+p.done+' / '+p.total+' căn đã được xác nhận. Không đóng trang.</p>'});
  }finally{$('dialogClose').disabled=false;$('dialogCancel').disabled=false}
  $('bulkProgress').innerHTML=notice((result.error?'Đã dừng an toàn: ':'Đã nhập xong: ')+result.done+'/'+plan.send.length+' căn. '+(result.error?'Lô chưa xác định: '+result.uncertain.length+'; chưa gửi: '+result.pending.length+'. '+result.error:'Bỏ qua '+plan.skipped.length+' căn đã có.'),!!result.error)+
   (result.codes.length?localButton('bulkCodes','Tải '+result.codes.length+' mã xác thực riêng','primary'):'')+
   (result.uncertain.length?localButton('bulkUncertain','Tải danh sách lô cần đối chiếu'):'')+
   (result.pending.length?localButton('bulkPending','Tải dữ liệu chưa gửi'):'')+
   notice(result.error?'Không nhập lại toàn bộ. Đối chiếu danh sách lô chưa xác định trong Supabase/Admin; chỉ cấp lại mã sau khi xác minh. Sau đó nhập file chưa gửi.':'Lưu file mã riêng trước khi đóng. Không gửi công khai hoặc đưa lên GitHub.',true);
  let codesSaved=!result.codes.length;
  bulkCloseGuard=()=>codesSaved||confirm('Bạn chưa bấm tải file mã xác thực. Đóng cửa sổ sẽ mất bản mã vừa nhận. Vẫn đóng?');
  if(result.codes.length)$('bulkCodes').onclick=()=>{downloadCodes(result.codes);codesSaved=true};
  if(result.uncertain.length)$('bulkUncertain').onclick=()=>saveFile('Lo-can-doi-chieu.private.json',JSON.stringify(result.uncertain,null,2));
  if(result.pending.length)$('bulkPending').onclick=()=>saveFile('Can-ho-chua-gui.private.json',JSON.stringify(result.pending,null,2));
  try{model=await api('summary',{},true);render()}catch{toast('Không thể làm mới danh sách. Hãy tải các file kết quả trước khi đăng nhập lại.',true)}
 });
}
async function importHistory(){
 if(!isSuper())return;
 const list=await api('import_list',{},true);
 if($('dialog').open)$('dialog').close();
 showDialog('Kho file nhập riêng tư',notice('File gốc chỉ Super Admin truy cập. Xóa hồ sơ không xóa căn hộ hoặc phiếu đã đồng bộ.')+table(['File / ngày lưu','Số căn','Trạng thái','Thao tác'],list.map(x=>'<tr><td class="wrap">'+esc(x.filename)+'<span class="subtext">'+esc(date(x.created_at))+'</span></td><td>'+fmt(x.row_count)+'</td><td>'+pill(x.synced_at?'Đã đồng bộ':'Bản nháp',x.synced_at?'green':'amber')+'</td><td><div class="row-actions">'+button('Xem','import-open','secondary',false,x.id)+button('Tải gốc','import-download','secondary',false,x.id)+button('Xóa file','import-delete','danger',false,x.id)+'</div></td></tr>')),null,'',true);
}
async function openImportDraft(id){
 const draft=await api('import_preview',{id},true);
 const fresh=await api('summary',{},true);model=fresh;render();
 const plan=splitBulk(draft.rows,model.residents,draft.mode==='replace');
 if($('dialog').open)$('dialog').close();
 const done=!!draft.synced_at;
 showDialog('Hồ sơ nhập căn hộ',notice(draft.filename+' • '+draft.row_count+' căn • '+(done?'Đã đồng bộ '+date(draft.synced_at):'Bản nháp chưa đồng bộ'))+
  (done?notice('Thêm '+draft.result.added+' • Cập nhật '+draft.result.updated+' • Bỏ qua '+draft.result.skipped):notice('Sẽ nhập '+plan.send.length+' • Đã có '+plan.existing+' • Bỏ qua '+plan.skipped.length+' • '+(draft.mode==='replace'?'Cập nhật sẽ cấp mã mới':'Giữ nguyên căn đã có'),draft.mode==='replace'))+
  '<div class="import-preview">'+table(['Mã căn','Chủ hộ','Diện tích','Trọng số','Đủ điều kiện'],draft.rows.slice(0,20).map(r=>'<tr><td>'+esc(r.room)+'</td><td>'+esc(r.owner)+'</td><td>'+fmt(r.area)+'</td><td>'+fmt(r.weight)+'</td><td>'+(r.active?'Có':'Không')+'</td></tr>'))+'</div>'+
  (model.config.locked&&!done?notice('Hội nghị đã khóa danh sách. Chỉ lưu bản nháp, không thể đồng bộ.',true):'')+
  '<div class="actions">'+button('Tải file gốc','import-download','secondary',false,id)+button('Kho hồ sơ','import-history')+(!done&&!model.config.locked?'<button type="button" class="primary" id="draftSync">Đồng bộ hệ thống</button>':'')+'</div><div id="draftResult" aria-live="polite"></div>',null,'',true);
 if(done||model.config.locked)return;
 $('draftSync').onclick=()=>run(async()=>{
  if(!confirm('Đồng bộ '+draft.row_count+' căn? '+(draft.mode==='replace'?'Căn đã có sẽ được cấp mã mới.':'Căn đã có sẽ được giữ nguyên.')) )return;
  $('draftSync').disabled=true;$('dialogClose').disabled=true;$('dialogCancel').disabled=true;
  $('draftResult').innerHTML=notice('Đang đồng bộ giao dịch Supabase, không đóng trang.');
  try{
   const old=new Set(fresh.residents.map(r=>roomKey(r.room)));
   const expected_existing=draft.rows.filter(r=>old.has(r.room)).map(r=>r.room);
   const r=await api('import_sync',{id,expected_existing},true);
   $('draftResult').innerHTML=notice('Đã đồng bộ: thêm '+r.added+' • cập nhật '+r.updated+' • bỏ qua '+r.skipped)+(r.already?notice('Hồ sơ đã đồng bộ trước đó; không cấp mã lần nữa.',true):'')+(r.codes.length?'<button class="primary" type="button" id="draftCodes">Tải '+r.codes.length+' mã xác thực riêng</button>':'');
   let saved=!r.codes.length;bulkCloseGuard=()=>saved||confirm('Chưa tải mã xác thực. Vẫn đóng?');
   if(r.codes.length)$('draftCodes').onclick=()=>{downloadCodes(r.codes);saved=true};
   // Keep the result and codes until the user downloads them.
   $('dialogBody').querySelectorAll('button[data-action]').forEach(b=>b.disabled=true);
   try{model=await api('summary',{},true);render()}catch{toast('Đã đồng bộ nhưng chưa làm mới danh sách.',true)}
  }catch(e){$('draftResult').innerHTML=notice('Chưa xác nhận kết quả: '+e.message+'. Mở lại kho hồ sơ để kiểm tra trạng thái trước khi thử lại; không nhập lại cả file.',true)}
  finally{$('dialogClose').disabled=false;$('dialogCancel').disabled=false}
 });
}
async function downloadImportOriginal(id){
 const f=await api('import_get',{id},true);const bytes=Uint8Array.from(atob(f.original_b64),c=>c.charCodeAt(0));
 saveFile(f.filename,bytes,'application/octet-stream');
}
function criteria(){
 const list=model.config.evalCriteria||[];
 $('content').innerHTML=panel('Tiêu chí đánh giá BQL',list.length+' tiêu chí · Chấm điểm từ 1 đến 5 sao',table(['STT','Tiêu chí','Mô tả','Thao tác'],list.map((c,i)=>'<tr><td>'+(i+1)+'</td><td class="wrap"><strong>'+esc(c.title)+'</strong></td><td class="wrap">'+esc(c.desc)+'</td><td><div class="row-actions">'+button('↑','crit-up','secondary',i===0,c.id)+button('↓','crit-down','secondary',i===list.length-1,c.id)+button('Sửa','crit-edit','secondary',false,c.id)+button('Xóa','crit-delete','danger',list.length<=1,c.id)+'</div></td></tr>')),button('+ Thêm tiêu chí','crit-add','primary'));
}
function criterionDialog(id){
 const list=model.config.evalCriteria,x=list.find(v=>v.id===id);
 showDialog(x?'Sửa tiêu chí':'Thêm tiêu chí',field('Tên tiêu chí','critTitle',x?.title||'','text','required maxlength="500"')+area('Mô tả','critDesc',x?.desc||'','maxlength="1000"'),async()=>{const item={id:x?.id||idNew('crit'),title:val('critTitle').trim(),desc:val('critDesc').trim()};await saveConfig({evalCriteria:x?list.map(v=>v.id===id?item:v):[...list,item]},'Đã lưu tiêu chí')},'Lưu tiêu chí');
}
function incumbent(){
 const list=model.config.incumbentBQT||[];
 $('content').innerHTML=panel('Ban quản trị đương nhiệm','Quản lý hồ sơ, ảnh và mở đề cử từng thành viên.',table(['Họ tên / ảnh','Chức vụ','Căn hộ','Đề cử','Thao tác'],list.map(x=>'<tr><td><div class="person">'+(x.avatar?'<img class="avatar" src="'+esc(x.avatar)+'" alt="Ảnh thành viên">':'')+'<strong>'+esc(x.name)+'</strong></div></td><td>'+esc(x.position)+'</td><td>'+esc(x.room)+'</td><td>'+pill(x.nominationOpen?'Đang mở':'Đã đóng',x.nominationOpen?'green':'amber')+'</td><td><div class="row-actions">'+button('Sửa','inc-edit','secondary',false,x.id)+button(x.nominationOpen?'Đóng đề cử':'Mở đề cử','inc-toggle','secondary',false,x.id)+button('Xóa','inc-delete','danger',false,x.id)+'</div></td></tr>')),button('+ Thêm thành viên','inc-add','primary'))+panel('Đề cử của cư dân','Mỗi căn đã xác thực chỉ đề cử một lần cho mỗi thành viên trong nhiệm kỳ.','<div id="nominationCounts" class="panel-inner">Đang tải…</div>',button('Làm mới','nomination-refresh'));
 refreshNominationCounts();
}
async function refreshNominationCounts(){
 try{const d=await api('nomination_summary');const el=$('nominationCounts');if(!el)return;const list=model.config.incumbentBQT||[];
 el.innerHTML=notice('Nhiệm kỳ '+d.term+' · Lượt đề cử không phải phiếu biểu quyết.')+table(['Thành viên','Số căn đề cử','Thao tác'],list.map(m=>'<tr><td>'+esc(m.name)+'</td><td>'+fmt(d.counts[m.id]||0)+'</td><td>'+button('Tạo hồ sơ chờ duyệt','nomination-candidate','secondary',!(d.counts[m.id]>0),m.id)+'</td></tr>'));
 }catch(e){const el=$('nominationCounts');if(el)el.innerHTML=notice('Chưa tải được lượt đề cử. Kiểm tra SQL V2.4.',true)}
}
function incumbentDialog(id){
 const list=model.config.incumbentBQT||[],x=list.find(v=>v.id===id);
 showDialog(x?'Sửa thành viên BQT':'Thêm thành viên BQT',field('Họ tên','incName',x?.name||'','text','required maxlength="120"')+field('Chức vụ','incPosition',x?.position||'','text','required maxlength="120"')+field('Mã căn','incRoom',x?.room||'','text','maxlength="50"')+area('Giới thiệu','incBio',x?.bio||'','maxlength="2000"')+'<div class="person"><img id="incPreview" class="avatar" src="'+esc(x?.avatar||'/assets/avatar.svg')+'" alt="Ảnh xem trước"></div>'+field('Ảnh đại diện (URL HTTPS)','incAvatar',x?.avatar?.startsWith('https://')?x.avatar:'','url','maxlength="2000"')+fileControl('incFile','Hoặc tải ảnh chân dung trực tiếp','image/jpeg,image/png,image/webp','JPG, PNG, WEBP tối đa 10 MB; ảnh tự thu nhỏ trước khi tải. Chỉ dùng ảnh được phép công bố.')+'<label class="checkline"><input type="checkbox" id="incRemove"> Xóa ảnh hiện tại</label><label class="checkline"><input type="checkbox" id="incNomination" '+(x?.nominationOpen?'checked':'')+'> Cho phép cư dân đề cử thành viên này</label>',async()=>{
 let u=val('incAvatar').trim()||x?.avatar||'';const f=$('incFile').files[0];if($('incRemove').checked)u='';else if(f)u=(await uploadPublicFile(f,'image')).url;else if(val('incAvatar').trim()&&new URL(u).protocol!=='https:')throw Error('Chỉ cho phép URL HTTPS');
 const item={id:x?.id||idNew('inc'),name:val('incName').trim(),position:val('incPosition').trim(),room:val('incRoom').trim(),bio:val('incBio').trim(),avatar:u,nominationOpen:$('incNomination').checked};await saveConfig({incumbentBQT:x?list.map(v=>v.id===id?item:v):[...list,item]},'Đã lưu thành viên')
 },'Lưu thành viên');
 $('incFile').onchange=()=>{const f=$('incFile').files[0];if(f&&['image/jpeg','image/png','image/webp'].includes(f.type)){const u=URL.createObjectURL(f);$('incPreview').onload=()=>URL.revokeObjectURL(u);$('incPreview').src=u}};
}
const candStatus={approved:['Đã duyệt','green'],pending:['Chờ duyệt','amber'],rejected:['Đã từ chối','red']};
function candPill(s){return pill(...(candStatus[s]||['Chưa xác định','']))}
function candidates(){
 const list=model.candidates||[];const counts=[['Tất cả hồ sơ',list.length],['Chờ duyệt',list.filter(c=>c.status==='pending').length],['Đã duyệt',list.filter(c=>c.status==='approved').length],['Đã từ chối',list.filter(c=>c.status==='rejected').length]];
 $('content').innerHTML='<div class="cards">'+counts.map(([l,v])=>metric(l,fmt(v),'Hồ sơ ứng cử / đề cử')).join('')+'</div>'+panel('Danh sách ứng viên','Chỉ hồ sơ được duyệt mới hiển thị công khai. Tín nhiệm chỉ có tính tham khảo.',listControls('candidates',[['all','Tất cả'],['pending','Chờ duyệt'],['approved','Đã duyệt'],['rejected','Từ chối']],'Tìm họ tên, mã căn...'),button('↓ Xuất CSV','cand-csv'));
 setupList('candidates',drawCandidates);
}
function drawCandidates(){const f=filters.candidates;const list=model.candidates.filter(c=>norm(c.name+' '+c.room+' '+c.type).includes(norm(f.q))&&(f.status==='all'||c.status===f.status));paged('candidates',list,['Ứng viên','Hình thức','Trạng thái','Gửi lúc','Thao tác'],c=>'<tr><td><strong>'+esc(c.name)+'</strong><span class="subtext">Căn '+esc(c.room)+' · '+esc(c.role)+'</span></td><td>'+esc(c.type)+'</td><td>'+candPill(c.status)+'</td><td>'+esc(date(c.createdAt))+'</td><td><div class="row-actions">'+button('Xem hồ sơ','cand-view','secondary',false,c.id)+button('Duyệt','cand-approve','primary',c.status==='approved',c.id)+button('Ẩn','cand-reject','danger',c.status==='rejected',c.id)+'</div></td></tr>')}
function candidateDialog(id){
 const c=model.candidates.find(x=>x.id===id);if(!c)return;
 // Only display safe embedded raster images; do not send private candidate data to external image hosts.
 const photo=typeof c.avatar==='string'&&(/^(https:\/\/)/i.test(c.avatar)||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(c.avatar))?'<img class="avatar" src="'+esc(c.avatar)+'" alt="Ảnh hồ sơ">':'';
 showDialog('Hồ sơ ứng viên','<div class="person">'+photo+'<div><h2>'+esc(c.name)+'</h2><p class="muted">'+esc(c.type)+' · Căn '+esc(c.room)+'</p></div></div>'+notice('Trạng thái: '+(candStatus[c.status]?.[0]||c.status))+'<div class="field"><label>Điện thoại liên hệ</label><div>'+esc(c.phone||'—')+'</div></div><div class="field"><label>Vị trí / vai trò</label><div>'+esc(c.role||'—')+'</div></div><div class="field"><label>Giới thiệu</label><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(c.bio||'—')+'</div></div><div class="actions">'+button('Duyệt','cand-approve','primary',c.status==='approved',c.id)+button('Chờ duyệt','cand-pending','secondary',c.status==='pending',c.id)+button('Từ chối','cand-reject','danger',c.status==='rejected',c.id)+'</div>',null,'',true);
}
function evaluations(){
 const list=model.evaluations||[];const avg=list.length?list.reduce((s,x)=>s+Number(x.avg||0),0)/list.length:0;
 $('content').innerHTML='<div class="cards">'+metric('PHIẾU ĐÁNH GIÁ',fmt(list.length),'Theo căn và kỳ')+metric('ĐIỂM TRUNG BÌNH',fmt(avg)+' / 5','Trung bình các phiếu')+'</div>'+panel('Kết quả đánh giá BQL','Xem chi tiết từng tiêu chí; dữ liệu nhận xét chỉ dành cho quản trị.',listControls('eval',[['all','Tất cả các kỳ'],...[...new Set(list.map(x=>x.period))].map(p=>[p,p])],'Tìm căn hộ, chủ hộ...'),button('↓ Xuất CSV / Excel','eval-csv'));
 setupList('eval',drawEvaluations);
}
function drawEvaluations(){const f=filters.eval;const list=(model.evaluations||[]).map((x,i)=>({...x,_idx:i})).filter(e=>norm(e.room+' '+e.owner+' '+e.comment).includes(norm(f.q))&&(f.status==='all'||e.period===f.status));paged('eval',list,['Căn hộ','Kỳ đánh giá','Điểm TB','Nhận xét','Thao tác'],e=>'<tr><td><strong>'+esc(e.room)+'</strong><span class="subtext">'+esc(e.owner)+'</span></td><td>'+esc(e.period)+'</td><td>'+pill(fmt(e.avg)+' / 5','green')+'</td><td class="wrap">'+esc((e.comment||'').slice(0,110))+'</td><td>'+button('Chi tiết','eval-view','secondary',false,String(e._idx))+'</td></tr>')}
function evaluationDialog(id){
 const x=model.evaluations[Number(id)];if(!x)return;
 const names=Object.fromEntries(model.config.evalCriteria.map(c=>[c.id,c.title]));
 showDialog('Chi tiết đánh giá','<div class="grid2"><div><label>Căn hộ</label><p>'+esc(x.room)+'</p></div><div><label>Kỳ đánh giá</label><p>'+esc(x.period)+'</p></div></div>'+table(['Tiêu chí','Điểm'],Object.entries(x.scores||{}).map(([k,v])=>'<tr><td>'+esc(names[k]||k)+'</td><td>'+fmt(v)+' / 5</td></tr>'))+'<div class="field"><label>Nhận xét</label><p style="white-space:pre-wrap">'+esc(x.comment||'—')+'</p></div>',null,'',true);
}
function qa(){
 $('content').innerHTML=panel('Hỏi đáp / kiến nghị cư dân','Phản hồi của BQT sẽ được công khai ẩn danh sau khi lưu.',listControls('qa',[['all','Tất cả'],['pending','Chưa trả lời'],['answered','Đã trả lời']],'Tìm căn hộ hoặc nội dung...'));
 setupList('qa',drawQA);
}
function drawQA(){const f=filters.qa,list=model.qaList.filter(x=>norm(x.room+' '+x.content+' '+x.reply).includes(norm(f.q))&&(f.status==='all'||(f.status==='answered'?Boolean(x.reply):!x.reply)));paged('qa',list,['Căn hộ','Nội dung','Trạng thái','Thời gian','Thao tác'],x=>'<tr><td><strong>'+esc(x.room)+'</strong></td><td class="wrap">'+esc(x.content)+'</td><td>'+pill(x.reply?'Đã trả lời':'Chờ phản hồi',x.reply?'green':'amber')+'</td><td>'+esc(date(x.createdAt))+'</td><td>'+button(x.reply?'Sửa trả lời':'Trả lời','qa-reply','primary',false,x.id)+'</td></tr>')}
function qaDialog(id){const x=model.qaList.find(q=>q.id===id);if(!x)return;showDialog('Phản hồi kiến nghị','<p><strong>Căn '+esc(x.room)+'</strong></p>'+notice(x.content)+area('Nội dung phản hồi công khai','reply',x.reply||'','required maxlength="3000"')+notice('Không đưa thông tin cá nhân vào nội dung trả lời.',true),async()=>{await api('qa_reply',{id,reply:val('reply').trim()});await load();toast('Đã lưu phản hồi')},'Gửi phản hồi')}
function backup(){
 const logs=model.audit||[];
 $('content').innerHTML=panel('Sao lưu riêng tư','Dữ liệu đang lưu trong Supabase; JSON là bản xuất sao lưu.','<div class="panel-inner">'+notice('File chứa danh sách, hồ sơ, phiếu và nhật ký. Không đưa lên GitHub hoặc chia sẻ công khai.',true)+'<div class="actions">'+button('↓ Tải bản sao lưu JSON','download-backup','primary')+button('↑ Nạp lại cấu hình','restore-config')+'</div><p class="hint" style="margin-top:10px">Chỉ phục hồi cấu hình, không ghi đè hay nhập lại phiếu biểu quyết. Không chứa mã xác thực hoặc mật khẩu.</p></div>')+panel('Nhật ký quản trị','200 thao tác gần nhất',table(['Thời gian','Tài khoản (ID)','Thao tác'],logs.map(x=>'<tr><td>'+esc(date(x.created_at))+'</td><td>'+esc(x.actor)+'</td><td>'+esc(x.action)+'</td></tr>')),button('↓ Xuất CSV','audit-csv'));
}
function restoreDialog(){
 let config=null;
 showDialog('Nạp cấu hình từ JSON',notice('Chỉ Super Admin. Không phục hồi phiếu, hồ sơ hoặc quyền tài khoản. Khi nạp, cổng biểu quyết sẽ đóng. Nội dung đã khóa không bị ghi đè.',true)+'<div class="field"><label for="restoreFile">Chọn tệp JSON</label><input id="restoreFile" type="file" accept=".json"></div><div id="restorePreview"></div>',async()=>{
  if(!config)throw Error('Chọn tệp hợp lệ');if(!confirm('Nạp lại cấu hình và đóng cổng biểu quyết?'))throw Error('Đã hủy');
  const c=model.config,z=config;const patch={meetingTitle:c.locked?c.meetingTitle:z.meetingTitle,votingItems:c.locked?c.votingItems:z.votingItems,evalCriteria:z.evalCriteria,incumbentBQT:z.incumbentBQT,navConfig:z.navConfig,attendance:z.attendance,votingOpen:false,endsAt:null};
  await saveConfig(patch,'Đã phục hồi cấu hình');
 },'Phục hồi cấu hình');
 $('dialogSave').disabled=true;$('restoreFile').onchange=async()=>{config=null;$('dialogSave').disabled=true;try{const f=$('restoreFile').files[0];if(!f)return;if(f.size>10000000)throw Error('Tệp quá lớn');const x=JSON.parse(await f.text()),z=x.config||x;if(typeof z.meetingTitle!=='string'||!Array.isArray(z.votingItems)||!Array.isArray(z.evalCriteria)||!Array.isArray(z.incumbentBQT)||!z.navConfig||!z.attendance)throw Error('Tệp không đúng cấu trúc cấu hình V2.0');config=z;$('restorePreview').innerHTML=notice('Hội nghị: '+z.meetingTitle+' · '+z.votingItems.length+' nội dung · '+z.evalCriteria.length+' tiêu chí');$('dialogSave').disabled=false}catch(e){$('restorePreview').textContent=e.message}};
}
function move(arr,id,dir){const next=clone(arr),i=next.findIndex(x=>x.id===id),j=i+dir;if(i<0||j<0||j>=next.length)return next;[next[i],next[j]]=[next[j],next[i]];return next}
function exportResults(){const r=model.results||[];csv('Ket-qua-HNNCC.csv',[['Nội dung','Tán thành','Không tán thành','Ý kiến khác','Trọng số tán thành','Trọng số không tán thành','Trọng số khác'],...r.map(x=>[x.title,x.agree,x.disagree,x.other,x.agreeWeight,x.disagreeWeight,x.otherWeight])])}
const drawers={residents:drawResidents,candidates:drawCandidates,eval:drawEvaluations,qa:drawQA};

// Draft regulations, kept separate from official conference ballots.
let regRows=[],regDocId='',regLoadSeq=0;
async function regulations(){
 const seq=++regLoadSeq,session=token;
 $('content').innerHTML=panel('Soạn thảo quy chế','Dự thảo lấy ý kiến cư dân; không phải văn bản đã thông qua.',notice('Đang tải dự thảo...'));
 try{
  const result=await api('regulations_list');
  if(tab!=='regulations'||session!==token||seq!==regLoadSeq)return;
  if(!Array.isArray(result))throw Error('Dữ liệu dự thảo không hợp lệ');
  regRows=result.sort((a,b)=>a.data.order-b.data.order);
  if(!regRows.some(r=>r.id===regDocId))regDocId=regRows[0]?.id||'';
  drawRegulations();
 }catch(e){if(tab==='regulations'&&session===token&&seq===regLoadSeq)$('content').innerHTML=panel('Soạn thảo quy chế','Kiểm tra migration V2.5.',notice(e.message,true),button('Tải lại','reg-reload'));}
}
function drawRegulations(){
 const r=regRows.find(x=>x.id===regDocId),d=r?.data;
 if(!d){$('content').innerHTML=panel('Soạn thảo quy chế','Chưa có dự thảo.',notice('Chạy SQL V2.5 để khởi tạo 3 quy chế.'));return}
 const menu='<div class="panel-inner">'+select('Chọn bản dự thảo','regDoc',regRows.map(v=>[v.id,v.data.shortTitle]),regDocId)+notice('Dự thảo · Phiên bản '+r.revision+' · '+d.clauses.length+' mục. Lưu thay đổi sẽ đồng bộ ngay cho cư dân.')+'</div>';
 const rows=d.clauses.map(c=>'<tr><td class="wrap">'+esc(c.chapter)+'</td><td>'+esc(c.code)+'</td><td class="wrap"><strong>'+esc(c.title)+'</strong><span class="subtext">'+esc(c.content.slice(0,140))+'</span></td><td>'+button('Sửa / xem','reg-edit','secondary',false,c.id)+'</td></tr>');
 $('content').innerHTML=panel('Danh mục quy chế','BQT quản lý 3 bản dự thảo lấy ý kiến.',menu,button('Tải JSON','reg-export')+button('Tải lại','reg-reload'))+
 panel(d.shortTitle,d.title,table(['Chương','Điều','Nội dung','Thao tác'],rows),button('+ Thêm điều khoản','reg-add','primary')+button('Tên văn bản','reg-meta'))+
 panel('Góp ý từ cư dân','Các góp ý có tiền tố [GÓP Ý QUY CHẾ] được lưu trong Hỏi đáp / kiến nghị.',notice('Đọc góp ý, phản hồi và tự quyết định sửa bản dự thảo; không tự động áp dụng theo lượt ủng hộ.'),button('Xem góp ý','reg-go-qa'));
 $('regDoc').onchange=()=>{regDocId=$('regDoc').value;drawRegulations()};
}
function regDialog(id,meta=false){
 const row=regRows.find(x=>x.id===regDocId);if(!row)return;
 const doc=clone(row.data),old=doc.clauses.find(c=>c.id===id);
 const body=meta?field('Tên đầy đủ','regTitle',doc.title,'text','required maxlength="500"')+field('Tên ngắn','regShort',doc.shortTitle,'text','required maxlength="180"')+area('Thông tin văn bản','regSubtitle',doc.subtitle,'maxlength="500"'):
 field('Chương','regChapter',old?.chapter||'','text','maxlength="300"')+field('Số điều / mã hiển thị','regClauseCode',old?.code||'','text','required maxlength="80"')+field('Tiêu đề','regClauseTitle',old?.title||'','text','required maxlength="500"')+area('Nội dung (văn bản thuần)','regClauseText',old?.content||'','rows="12" required maxlength="20000"');
 showDialog(meta?'Sửa thông tin dự thảo':old?'Sửa điều khoản':'Thêm điều khoản',notice('Nội dung sẽ được công khai dưới dạng DỰ THẢO sau khi lưu. Kiểm tra kỹ dữ liệu cá nhân trước khi công khai.',true)+body,async()=>{
  if(meta){doc.title=$('regTitle').value;doc.shortTitle=$('regShort').value;doc.subtitle=$('regSubtitle').value}
  else {const clause={id:old?.id||idNew('qc'),chapter:$('regChapter').value,code:$('regClauseCode').value,title:$('regClauseTitle').value,content:$('regClauseText').value};
   if(old)doc.clauses=doc.clauses.map(c=>c.id===old.id?clause:c);else doc.clauses.push(clause);
  }
  if(!confirm('Lưu và công khai thay đổi của bản dự thảo cho cư dân?'))throw Error('Đã hủy lưu');
  await api('regulations_save',{id:row.id,revision:row.revision,document:doc});
  await regulations();toast('Đã lưu và đồng bộ dự thảo');
 },'Lưu & đồng bộ');
}

async function act(action,id){
 if(action==='page-prev'||action==='page-next'){filters[id].page+=action==='page-prev'?-1:1;drawers[id]();return}
 if(action==='go-meeting'){tab='meeting';render();return}
 if(action==='print'){window.print();return}
 if(action==='result-csv'){exportResults();return}
 if(!editable())return;
 if(action==='reg-reload'){await regulations();return}
 if(action==='reg-export'){saveFile('ECOHOME-du-thao-quy-che.json',JSON.stringify(regRows,null,2));return}
 if(action==='reg-add'||action==='reg-edit'){regDialog(id);return}
 if(action==='reg-meta'){regDialog('',true);return}
 if(action==='reg-go-qa'){tab='qa';filters.qa.q='[GÓP Ý QUY CHẾ]';render();return}
 const c=model.config;
 if(action==='gate'){if(!c.votingOpen&&!confirm('Mở cổng biểu quyết? Hệ thống sẽ khóa nội dung, danh sách và trọng số. Không mở trên dự án chính thức khi đang thử nghiệm.'))return;if(c.votingOpen&&!confirm('Đóng cổng biểu quyết?'))return;await saveConfig({votingOpen:!c.votingOpen},c.votingOpen?'Đã đóng cổng':'Đã mở cổng');return}
 if(action==='unlock-voting'){
  if(!isSuper()||!c.locked||c.votingOpen||Number(model.ballotCount)!==0)throw Error('Chỉ Super Admin được mở khóa khi cổng đóng và chưa có phiếu.');
  showDialog('Mở khóa chuẩn bị hội nghị',notice('Mở khóa cả tờ trình, tên/năm hội nghị và danh sách/trọng số căn hộ. Không xóa dữ liệu. Khi mở cổng trở lại, hệ thống tự khóa.',true)+field('Lý do mở khóa','unlockReason','','text','required maxlength="200"'),async()=>{
   const reason=val('unlockReason').trim();if(!reason)throw Error('Nhập lý do mở khóa');
   await api('unlock_voting',{revision:c.revision,reason});await load();toast('Đã mở khóa. Có thể chỉnh sửa tờ trình.');
  },'Xác nhận mở khóa');return;
 }
 if(action==='q-add'||action==='q-edit'){questionDialog(id);return}
 if(action==='q-delete'){if(!c.locked&&confirm('Xóa nội dung biểu quyết này?'))await saveConfig({votingItems:c.votingItems.filter(x=>x.id!==id)});return}
 if(action==='q-up'||action==='q-down'){if(!c.locked)await saveConfig({votingItems:move(c.votingItems,id,action==='q-up'?-1:1)});return}
 if(action==='resident-add'||action==='resident-edit'){residentDialog(id);return}
 if(action==='resident-import'){importDialog();return}
 if(action==='import-history'&&isSuper()){await importHistory();return}
 if(action==='import-open'&&isSuper()){await openImportDraft(id);return}
 if(action==='import-download'&&isSuper()){await downloadImportOriginal(id);return}
 if(action==='import-delete'&&isSuper()){if(confirm('Xóa riêng file lưu và bản nháp? Dữ liệu căn hộ đã đồng bộ không bị xóa.')){await api('import_delete',{id},true);await importHistory()}return}
 if(action==='resident-template'){csv('Mau-nhap-can-ho.csv',[['room','owner','area','weight','active'],['TEST01','Căn thử nghiệm',70,1,'true']]);return}
 if(action==='resident-csv'){csv('Danh-sach-can-ho.private.csv',[['Mã căn','Chủ hộ','Diện tích (m2)','Trọng số','Hoạt động'],...model.residents.map(x=>[x.room,x.owner,x.area,x.weight,x.active])]);return}
 if(action==='resident-rotate'){if(isSuper()&&confirm('Vô hiệu mã xác thực hiện tại và cấp mã mới cho căn '+id+'?')){const r=await api('rotate_code',{room:id});showCodes([r]);await load()}return}
 if(action==='crit-add'||action==='crit-edit'){criterionDialog(id);return}
 if(action==='crit-delete'){if(confirm('Xóa tiêu chí này? Các đánh giá cũ vẫn giữ dữ liệu đã ghi nhận.'))await saveConfig({evalCriteria:c.evalCriteria.filter(x=>x.id!==id)});return}
 if(action==='crit-up'||action==='crit-down'){await saveConfig({evalCriteria:move(c.evalCriteria,id,action==='crit-up'?-1:1)});return}
 if(action==='inc-add'||action==='inc-edit'){incumbentDialog(id);return}
 if(action==='inc-toggle'){const x=c.incumbentBQT.find(v=>v.id===id);if(x&&confirm((x.nominationOpen?'Đóng':'Mở')+' đề cử cho '+x.name+'?'))await saveConfig({incumbentBQT:c.incumbentBQT.map(v=>v.id===id?{...v,nominationOpen:!v.nominationOpen}:v)});return}
 if(action==='nomination-refresh'){await refreshNominationCounts();return}
 if(action==='nomination-candidate'){if(confirm('Xác nhận đã có sự đồng ý của thành viên và tạo hồ sơ ứng viên CHỜ DUYỆT?')){const r=await api('nomination_candidate',{id});toast(r.already?'Hồ sơ đã được tạo trước đó':'Đã tạo hồ sơ chờ duyệt');await load()}return}
 if(action==='inc-delete'){if(confirm('Xóa thành viên khỏi danh sách BQT đương nhiệm?'))await saveConfig({incumbentBQT:c.incumbentBQT.filter(x=>x.id!==id)});return}
 if(action==='cand-view'){candidateDialog(id);return}
 if(['cand-approve','cand-reject','cand-pending'].includes(action)){const s={'cand-approve':'approved','cand-reject':'rejected','cand-pending':'pending'}[action];if(!confirm(s==='approved'?'Duyệt và công khai hồ sơ?':'Cập nhật trạng thái hồ sơ?'))return;await api('candidate_status',{id,status:s});if($('dialog').open)$('dialog').close();await load();toast('Đã cập nhật hồ sơ');return}
 if(action==='cand-csv'){csv('Ung-cu-BQT.private.csv',[['Họ tên','Căn hộ','Hình thức','Vai trò','Điện thoại','Tiểu sử','Trạng thái'],...model.candidates.map(x=>[x.name,x.room,x.type,x.role,x.phone,x.bio,x.status])]);return}
 if(action==='eval-view'){evaluationDialog(id);return}
 if(action==='eval-csv'){csv('Danh-gia-BQL.private.csv',[['Căn hộ','Chủ hộ','Kỳ','Điểm TB','Nhận xét','Điểm chi tiết'],...model.evaluations.map(x=>[x.room,x.owner,x.period,x.avg,x.comment,JSON.stringify(x.scores)])]);return}
 if(action==='qa-reply'){qaDialog(id);return}
 if(!isSuper())return;
 if(action==='download-backup'){const r=await api('backup');saveFile('ECOHOME-'+new Date().toISOString().slice(0,10)+'.backup.json',JSON.stringify(r,null,2));await load();toast('Đã tải bản sao lưu JSON');return}
 if(action==='restore-config'){restoreDialog();return}
 if(action==='audit-csv'){csv('Nhat-ky-quan-tri.private.csv',[['Thời gian','Tài khoản','Thao tác'],...model.audit.map(x=>[x.created_at,x.actor,x.action])]);return}
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b||b.disabled)return;run(()=>act(b.dataset.action,b.dataset.id))});

// Public branding appears on the login page without a privileged request.
api('branding_public').then(r=>{if(!model)window.applySiteBrand?.(r.siteBrand)}).catch(()=>{});

function decorateResponsiveTables(root){
 if(!root)return;
 root.querySelectorAll('table.table').forEach(table=>{
  if(table.closest('.import-preview'))return;
  const head=table.tHead?.rows[0];if(!head||head.cells.length<2)return;
  const labels=Array.from(head.cells,c=>c.textContent.trim());
  for(const section of table.tBodies)for(const row of section.rows){
   if(row.cells.length===1&&row.cells[0].colSpan>1){row.classList.add('mobile-empty');continue}
   if(row.cells.length!==labels.length)continue;
   Array.from(row.cells).forEach((cell,i)=>cell.dataset.label=labels[i]);
  }
  table.classList.add('responsive-table');
 });
}
if(typeof MutationObserver!=='undefined'){
 const observer=new MutationObserver(()=>{decorateResponsiveTables($('content'));decorateResponsiveTables($('dialogBody'))});
 for(const id of ['content','dialogBody'])if($(id))observer.observe($(id),{childList:true,subtree:true});
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open)closeMenu()});

let keyFilters={status:'pending',q:'',page:1},keyLoadSeq=0;
const noticeStates={not_requested:'Hồ sơ cũ',pending:'Chờ gửi thông báo',sending:'Đang gửi / chưa xác nhận',accepted:'Dịch vụ đã nhận gửi',failed:'Gửi thông báo lỗi'};
const keyStates={pending:'Chờ xác minh',verified:'Đã xác minh',sent:'Đã gửi mã',rejected:'Từ chối'};
async function manualKeyApi(action,data={}){
 const response=await fetch('/api/key-request',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,data}),cache:'no-store'});
 const result=await response.json().catch(()=>({error:'API V2.7.1 chưa sẵn sàng.'}));
 if(!response.ok){if(response.status===401&&token)logout();throw Error(result.error||'Không xử lý được yêu cầu')}
 return result;
}
async function keyrequests(){
 const seq=++keyLoadSeq,content=$('content');
 content.innerHTML='<section class="panel key-panel"><h2>Yêu cầu cấp mã xác nhận</h2><p>Đang tải danh sách...</p></section>';
 try{
  const result=await manualKeyApi('list',keyFilters);if(tab!=='keyrequests'||!isSuper()||seq!==keyLoadSeq)return;
  const rows=result.rows||[],counts=result.counts||{},total=Number(result.total)||0;
  content.innerHTML='<section class="panel key-panel"><h2>Quản lý yêu cầu cấp KEY</h2><p>Cư dân gửi thông tin. Admin đối chiếu hồ sơ, tự gửi mã qua kênh riêng đã xác minh, sau đó đánh dấu đã gửi. Không nhập KEY vào hệ thống này.</p><div class="key-metrics key-manual-metrics">'+Object.entries(keyStates).map(([id,name])=>'<button type="button" class="key-stat '+(keyFilters.status===id?'selected':'')+'" data-key-status="'+id+'"><strong>'+Number(counts[id]||0)+'</strong><span>'+esc(name)+'</span></button>').join('')+'</div><form id="keySearchForm" class="key-toolbar"><label>Trạng thái<select id="keyFilter"><option value="all">Tất cả</option>'+Object.entries(keyStates).map(([id,l])=>'<option value="'+id+'" '+(keyFilters.status===id?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label><label>Tìm kiếm<input id="keySearch" type="search" value="'+esc(keyFilters.q)+'" placeholder="Mã căn, họ tên, SĐT, email"></label><button type="submit" class="primary">Tìm kiếm</button></form><div class="key-list-caption">'+total+' yêu cầu phù hợp · Trang '+keyFilters.page+'</div><div id="keyRows">'+(rows.length?rows.map(r=>'<article class="key-card"><div class="key-card-head"><strong>'+esc(r.room)+'</strong>'+pill(keyStates[r.state],r.state==='sent'?'green':'amber')+'</div><dl><dt>Chủ hộ khai báo</dt><dd>'+esc(r.owner_claim)+'</dd><dt>Điện thoại</dt><dd>'+esc(r.phone_claim)+'</dd><dt>Email</dt><dd>'+esc(r.email_claim)+'</dd><dt>Chủ hộ trong hồ sơ</dt><dd>'+esc(r.registry_owner||'Chưa tìm thấy')+'</dd><dt>Ngày yêu cầu</dt><dd>'+esc(date(r.created_at))+'</dd>'+(r.sent_at?'<dt>Đã gửi lúc</dt><dd>'+esc(date(r.sent_at))+'</dd>':'')+ '<dt>Thông báo Admin</dt><dd>'+esc(noticeStates[r.email_notice_state]||'Chưa cấu hình')+'</dd>'+'</dl><div class="key-actions"><button type="button" class="secondary" data-copy="'+esc(r.id)+'">Sao chép liên hệ</button>'+(r.state==='pending'?'<button type="button" class="primary" data-verify="'+esc(r.id)+'">Xác minh</button>':'')+(r.state==='verified'?'<button type="button" class="primary" data-sent="'+esc(r.id)+'">Đánh dấu đã gửi</button>':'')+(['pending','verified'].includes(r.state)&&['pending','sending','failed'].includes(r.email_notice_state)?'<button type="button" class="secondary" data-notice="'+esc(r.id)+'">Thử lại email</button>':'')+(['pending','verified'].includes(r.state)?'<button type="button" class="secondary" data-reject="'+esc(r.id)+'">Từ chối</button>':'')+'</div></article>').join(''):'<p>Chưa có yêu cầu phù hợp.</p>')+'</div><div class="key-pages"><button id="keyPrev" type="button" class="secondary" '+(keyFilters.page<=1?'disabled':'')+'>← Trước</button><button id="keyNext" type="button" class="secondary" '+(keyFilters.page*100>=total?'disabled':'')+'>Sau →</button></div></section>';
  $('keySearchForm').onsubmit=e=>{e.preventDefault();keyFilters={status:$('keyFilter').value,q:$('keySearch').value.trim(),page:1};keyrequests()};
  $('keyFilter').onchange=()=>{$('keySearchForm').requestSubmit()};
  content.querySelectorAll('[data-key-status]').forEach(b=>b.onclick=()=>{keyFilters={...keyFilters,status:b.dataset.keyStatus,page:1};keyrequests()});
  $('keyPrev').onclick=()=>{keyFilters.page--;keyrequests()};$('keyNext').onclick=()=>{keyFilters.page++;keyrequests()};
  content.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>run(async()=>{const r=rows.find(x=>x.id===b.dataset.copy);await navigator.clipboard.writeText('Căn: '+r.room+'\nChủ hộ: '+r.owner_claim+'\nSĐT: '+r.phone_claim+'\nEmail: '+r.email_claim);toast('Đã sao chép thông tin liên hệ')}));
  content.querySelectorAll('[data-verify]').forEach(b=>b.onclick=()=>keyManualDialog(rows.find(x=>x.id===b.dataset.verify),'verified'));
  content.querySelectorAll('[data-sent]').forEach(b=>b.onclick=()=>keyManualDialog(rows.find(x=>x.id===b.dataset.sent),'sent'));
  content.querySelectorAll('[data-notice]').forEach(b=>b.onclick=()=>run(async()=>{const r=await manualKeyApi('notify_retry',{id:b.dataset.notice});toast(r.status==='accepted'?'Dịch vụ email đã nhận gửi':r.status==='skipped'?'Chưa thể thử lại (đợi 60 giây, trong 23 giờ, tối đa 5 lần).':'Chưa xác nhận gửi email. Kiểm tra cấu hình và Logs.',r.status!=='accepted');await keyrequests()}));
  content.querySelectorAll('[data-reject]').forEach(b=>b.onclick=()=>{if(confirm('Từ chối yêu cầu cấp KEY này?'))run(async()=>{await manualKeyApi('update',{id:b.dataset.reject,state:'rejected'});toast('Đã từ chối yêu cầu');await keyrequests()})});
 }catch(e){if(tab==='keyrequests'&&isSuper()&&seq===keyLoadSeq)content.innerHTML='<section class="panel key-panel"><h2>Không tải được yêu cầu</h2><p>'+esc(e.message)+'</p><p>Kiểm tra file api/key-request.js, migration V2.7.1 và Deployment mới nhất.</p></section>'}
}
function keyManualDialog(r,state){
 const verification=state==='verified';
 const body='<p>Căn <strong>'+esc(r.room)+'</strong> · '+esc(r.owner_claim)+'</p>'+(verification?'<p>Đối chiếu hồ sơ chủ hộ bằng kênh liên hệ đăng ký độc lập hoặc trực tiếp. Không dựa riêng vào thông tin tự khai và không gửi KEY nếu chưa xác minh.</p><label>Phương thức xác minh<select id="keyMethod" required><option value="registered_phone">Số điện thoại đã đăng ký</option><option value="registered_email">Email đã đăng ký</option><option value="in_person">Xác minh trực tiếp</option></select></label>':'<p>Chỉ đánh dấu sau khi thực sự gửi mã KEY qua kênh riêng đã xác minh. Hệ thống không gửi tin nhắn hoặc email tự động.</p><label>Kênh đã gửi<select id="keyChannel" required><option value="zalo">Zalo riêng</option><option value="email">Email riêng</option><option value="sms">SMS</option><option value="in_person">Trực tiếp</option></select></label>')+'<label class="key-check"><input id="keyConfirmed" type="checkbox" required> '+(verification?'Tôi đã xác minh độc lập quyền nhận KEY.':'Tôi xác nhận đã gửi mã riêng đúng người nhận.')+'</label>';
 showDialog(verification?'Xác minh chủ hộ':'Xác nhận đã gửi KEY',body,async()=>{if(!$('keyConfirmed').checked)throw Error('Vui lòng xác nhận');await manualKeyApi('update',{id:r.id,state,confirmed:true,method:verification?$('keyMethod').value:null,channel:verification?null:$('keyChannel').value});toast(verification?'Đã xác minh. Hãy gửi mã thủ công qua kênh riêng.':'Đã ghi nhận gửi mã thành công');keyFilters.status=state;await keyrequests()},verification?'Xác nhận đã xác minh':'Ghi nhận đã gửi');
}

let confPage='sessions',confSelected='',confReport=null,confData=null,confSeq=0;
async function confApi(action,data={}){
 const r=await fetch('/api/conference',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,data}),cache:'no-store'});const j=await r.json().catch(()=>({error:'API V2.8 chưa sẵn sàng'}));if(!r.ok){if(r.status===401)logout();throw Error(j.error||'Không xử lý được yêu cầu')}return j;
}
const confState={draft:'Bản nháp',published:'Đã công bố',closed:'Đã đóng',pending:'Chờ xác minh',confirmed:'Đã xác minh',rejected:'Từ chối'};
const confKind={annual:'Thường niên',first:'Lần đầu',extraordinary:'Bất thường'};
const confMode={direct:'Trực tiếp',online:'Trực tuyến',hybrid:'Kết hợp'};
const confCapacity={owner:'Chủ sở hữu',authorized:'Được ủy quyền',lawful_user:'Người sử dụng hợp pháp'};
const confText=(label,id,value='')=>'<div class="field"><label for="'+id+'">'+esc(label)+'</label><textarea id="'+id+'" rows="3">'+esc(value)+'</textarea></div>';
const confCheck=(id,label,checked=false)=>'<label class="key-check"><input id="'+id+'" type="checkbox" '+(checked?'checked':'')+'> '+esc(label)+'</label>';
const vnLocal=d=>d?new Date(Date.parse(d)+7*3600000).toISOString().slice(0,16):'';
const fromVN=x=>x?x+':00+07:00':'';
const cfButton=(label,id,cls='secondary')=>'<button type="button" class="'+cls+'" id="'+id+'">'+esc(label)+'</button>';
function confPanel(title,inner){return '<section class="panel key-panel"><h2>'+esc(title)+'</h2>'+inner+'</section>'}
async function conference(){
 const seq=++confSeq,root=$('content');root.innerHTML=confPanel('Check-in & tiện ích','<p>Đang tải...</p>');
 try{const data=await confApi('dashboard');if(tab!=='conference'||!isSuper()||seq!==confSeq)return;confData=data;
 root.innerHTML='<div class="conf-tabs">'+[['sessions','Phiên hội nghị'],['attendance','Điểm danh & báo cáo'],['docs','Thư viện tài liệu'],['notices','Thông báo']].map(([x,l])=>'<button class="'+(confPage===x?'primary':'secondary')+'" data-conf-page="'+x+'">'+l+'</button>').join('')+'</div><div id="confContent"></div>';
 root.querySelectorAll('[data-conf-page]').forEach(b=>b.onclick=()=>{confPage=b.dataset.confPage;confDraw()});await confDraw();
 }catch(e){if(tab==='conference'&&seq===confSeq)root.innerHTML=confPanel('Không tải được tiện ích','<p>'+esc(e.message)+'</p><p>Kiểm tra SQL V2.8 và API conference.js.</p>')}
}
async function confDraw(){
 const el=$('confContent');if(!el)return;const data=confData;
 if(confPage==='sessions'){
  el.innerHTML=confPanel('Thiết lập hội nghị','<p>Chốt danh sách căn hộ khi công bố. Điểm danh chưa xác minh không được tính vào tỷ lệ. Hình thức trực tuyến phải có căn cứ phù hợp; hệ thống không tự xác nhận giá trị pháp lý.</p><div class="conf-actions">'+cfButton('+ Tạo phiên mới','confNew','primary')+'</div><p>Danh sách đang hoạt động: <b>'+fmt(data.activeUnits)+'</b> căn · <b>'+fmt(data.activeArea)+'</b> m²</p>'+data.sessions.map(s=>'<article class="conf-item"><div class="key-card-head"><strong>'+esc(s.title)+'</strong>'+pill(confState[s.state],s.state==='published'?'green':'amber')+'</div><p>'+esc(confKind[s.kind])+' · '+esc(confMode[s.format])+'</p><p>Check-in: '+esc(date(s.opens_at))+' — '+esc(date(s.closes_at))+'</p><div class="conf-actions">'+(s.state==='draft'?'<button data-edit-session="'+s.id+'" class="secondary">Sửa</button><button data-publish="'+s.id+'" class="primary">Chốt & công bố</button>':'')+(s.state==='published'?'<button data-close="'+s.id+'" class="secondary">Đóng check-in</button>':'')+'<button data-report="'+s.id+'" class="secondary">Điểm danh / báo cáo</button></div></article>').join(''));
  $('confNew').onclick=()=>confSessionDialog(null);el.querySelectorAll('[data-edit-session]').forEach(b=>b.onclick=()=>confSessionDialog(data.sessions.find(s=>s.id===b.dataset.editSession)));
  el.querySelectorAll('[data-publish]').forEach(b=>b.onclick=()=>{if(confirm('Công bố sẽ chốt danh sách, thời gian, mẫu số và thông báo. Không thể sửa phiên đã công bố. Xác nhận đã kiểm tra đầy đủ?'))run(async()=>{await confApi('publish',{id:b.dataset.publish});toast('Đã công bố phiên');await conference()})});
  el.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{if(confirm('Đóng phiên ngay và không mở lại?'))run(async()=>{await confApi('close',{id:b.dataset.close});toast('Đã đóng phiên');await conference()})});
  el.querySelectorAll('[data-report]').forEach(b=>b.onclick=()=>{confSelected=b.dataset.report;confPage='attendance';conference()});return;
 }
 if(confPage==='attendance'){
  if(!data.sessions.some(x=>x.id===confSelected))confSelected=data.sessions[0]?.id||'';
  el.innerHTML=confPanel('Điểm danh & hồ sơ',select('Chọn phiên','confSelect',data.sessions.map(s=>[s.id,s.title]),confSelected)+'<div id="confReport">Đang tải...</div>');
  $('confSelect').onchange=()=>{confSelected=$('confSelect').value;confDraw()};if(!confSelected){$('confReport').textContent='Chưa có phiên.';return}
  const id=confSelected;try{const r=await confApi('session_report',{id});if(tab!=='conference'||confPage!=='attendance'||confSelected!==id||!$('confReport'))return;confReport=r;drawAttendance(r)}catch(e){if($('confReport'))$('confReport').textContent=e.message}return;
 }
 if(confPage==='docs'){
  el.innerHTML=confPanel('Thư viện hồ sơ','<p>Tài liệu mặc định là bản nháp. Chỉ công khai sao kê đã che thông tin riêng tư và đã được phép chia sẻ. PDF/ảnh tối đa 3 MB hoặc link HTTPS.</p><div class="conf-actions">'+cfButton('+ Tạo thư mục','confFolder','primary')+cfButton('+ Thêm tài liệu','confDoc')+'</div>'+data.folders.map(f=>'<article class="conf-item"><div class="key-card-head"><b>📁 '+esc(f.name)+'</b><button type="button" class="secondary" data-folder="'+f.id+'">Đổi tên</button></div>'+data.documents.filter(d=>d.folder_id===f.id).map(d=>'<div class="conf-doc"><div><b>'+esc(d.title)+'</b><p>'+esc(d.description)+'</p>'+pill(d.published?'Công khai':'Bản nháp',d.published?'green':'amber')+'</div><div class="conf-actions"><button data-doc-open="'+d.id+'" class="secondary">Mở</button><button data-doc-edit="'+d.id+'" class="secondary">Sửa / ẩn</button></div></div>').join('')+'</article>').join(''));
  $('confFolder').onclick=()=>confFolderDialog(null);$('confDoc').onclick=()=>confDocumentDialog(null);el.querySelectorAll('[data-folder]').forEach(b=>b.onclick=()=>confFolderDialog(data.folders.find(f=>f.id===b.dataset.folder)));
  el.querySelectorAll('[data-doc-edit]').forEach(b=>b.onclick=()=>confDocumentDialog(data.documents.find(d=>d.id===b.dataset.docEdit)));
  el.querySelectorAll('[data-doc-open]').forEach(b=>b.onclick=async()=>{const w=window.open('about:blank','_blank');if(w)w.opener=null;try{const r=await confApi('doc_admin_open',{id:b.dataset.docOpen});if(w)w.location=r.url;else location.href=r.url}catch(e){w?.close();toast(e.message,true)}});return;
 }
 el.innerHTML=confPanel('Thông báo BQT','<div class="conf-actions">'+cfButton('+ Thêm thông báo','confNotice','primary')+'</div>'+data.notices.map(n=>'<article class="conf-item"><div class="key-card-head"><strong>'+esc(n.title)+'</strong>'+pill(n.published?'Công khai':'Bản nháp',n.published?'green':'amber')+'</div><p style="white-space:pre-wrap">'+esc(n.body)+'</p><button data-notice-edit="'+n.id+'" class="secondary">Sửa / ẩn</button></article>').join(''));
 $('confNotice').onclick=()=>confNoticeDialog(null);el.querySelectorAll('[data-notice-edit]').forEach(b=>b.onclick=()=>confNoticeDialog(data.notices.find(n=>n.id===b.dataset.noticeEdit)));
}
function confSessionDialog(s){
 const x=s||{},d=confData;
 showDialog(s?'Sửa phiên hội nghị':'Tạo phiên hội nghị',
 field('Tên hội nghị','cfTitle',x.title||model.config.meetingTitle)+select('Loại hội nghị','cfKind',Object.entries(confKind),x.kind||'annual')+select('Hình thức','cfMode',Object.entries(confMode),x.format||'direct')+
 field('Giờ họp (Việt Nam)','cfMeeting',vnLocal(x.meeting_at),'datetime-local')+field('Mở check-in (Việt Nam)','cfOpen',vnLocal(x.opens_at),'datetime-local')+field('Đóng check-in (Việt Nam)','cfClose',vnLocal(x.closes_at),'datetime-local')+
 field('Địa điểm trực tiếp','cfVenue',x.venue||'')+field('Link Zoom / Google Meet (HTTPS)','cfLink',x.meeting_url||'','url')+confText('Nội dung mời họp, hướng dẫn tham dự & biểu quyết','cfInvite',x.invitation)+field('Link thông báo mời họp (nếu có)','cfInviteURL',x.invitation_url||'','url')+
 field('Tổng số căn / đại diện chính thức theo hồ sơ','cfUnits',x.official_units||d.activeUnits,'number')+field('Tổng diện tích chính thức (m²)','cfArea',x.official_area||d.activeArea,'number','step="any"')+
 field('Tỷ lệ tham dự tham chiếu theo số đại diện (%)','cfThreshold',x.threshold||'','number','step="any"')+confText('Căn cứ tỷ lệ (văn bản/quy chế/loại hội nghị)','cfBasis',x.threshold_basis)+confText('Căn cứ tổ chức trực tuyến / kết hợp, nếu áp dụng','cfLegal',x.legal_basis),
 async()=>{await confApi('session_save',{id:x.id||'',title:val('cfTitle'),kind:val('cfKind'),format:val('cfMode'),meetingAt:fromVN(val('cfMeeting')),opensAt:fromVN(val('cfOpen')),closesAt:fromVN(val('cfClose')),venue:val('cfVenue'),meetingUrl:val('cfLink'),invitation:val('cfInvite'),invitationUrl:val('cfInviteURL'),officialUnits:val('cfUnits'),officialArea:val('cfArea'),threshold:val('cfThreshold'),thresholdBasis:val('cfBasis'),legalBasis:val('cfLegal')});toast('Đã lưu bản nháp');await conference()},'Lưu bản nháp');
}
function drawAttendance(r){
 const s=r.session,t=r.stats,pr=Number(t.confirmed)/Number(s.official_units)*100,pa=Number(t.area)/Number(s.official_area)*100,rows=r.rows;
 $('confReport').innerHTML='<div class="conf-metrics">'+[['Đã xác minh',t.confirmed+' / '+s.official_units],['Tỷ lệ theo số đại diện',fmt(pr)+'%'],['Diện tích tham dự',fmt(t.area)+' m² · '+fmt(pa)+'%'],['Trực tiếp / Online',t.direct+' / '+t.online],['Chờ xác minh',t.pending],['Ngưỡng tham chiếu',fmt(s.threshold)+'%']].map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div><p>Căn cứ tỷ lệ: '+esc(s.threshold_basis)+'. Danh sách chốt: '+fmt(t.roster)+' căn. Hệ thống không xác nhận tính hợp pháp của hội nghị.</p><div class="conf-actions">'+cfButton('Xuất CSV (Excel)','confCSV')+cfButton('In báo cáo / PDF','confPrint')+cfButton('Tải hồ sơ JSON','confJSON')+'</div><p>Hồ sơ riêng tư, không đăng lên GitHub hoặc group công khai. Phiếu biểu quyết xuất riêng từ mục Sao lưu & nhật ký hiện hữu.</p><label for="cfSearch">Tìm căn hộ / người tham dự</label><input id="cfSearch" type="search" placeholder="Tìm kiếm"><div id="cfRows"></div>';
 const draw=()=>{const q=norm(val('cfSearch'));$('cfRows').innerHTML=rows.filter(a=>norm([a.room,a.owner,a.participant,a.state].join(' ')).includes(q)).map(a=>'<article class="conf-item"><div class="key-card-head"><b>'+esc(a.room)+' · '+esc(a.participant)+'</b>'+pill(confState[a.state],a.state==='confirmed'?'green':'amber')+'</div><p>Hồ sơ: '+esc(a.owner)+' · '+esc(confCapacity[a.capacity])+' · '+esc(confMode[a.mode])+' · '+fmt(a.area)+' m²</p><p>Đăng ký: '+esc(date(a.submitted_at))+' · '+esc(a.receipt)+'</p>'+(a.evidence?'<p>Ghi nhận: '+esc(a.evidence)+'</p>':'')+(a.state==='pending'?'<div class="conf-actions"><button data-confirm="'+esc(a.room)+'" class="primary">Xác minh tham dự</button><button data-decline="'+esc(a.room)+'" class="secondary">Từ chối</button></div>':'')+'</article>').join('')||'<p>Chưa có điểm danh phù hợp.</p>';document.querySelectorAll('[data-confirm]').forEach(b=>b.onclick=()=>confReview(r,b.dataset.confirm,'confirmed'));document.querySelectorAll('[data-decline]').forEach(b=>b.onclick=()=>confReview(r,b.dataset.decline,'rejected'))};
 $('cfSearch').oninput=draw;draw();
 const columns=['Mã căn','Chủ hộ','Người tham dự','Tư cách','Hình thức','Diện tích','Trọng số','Trạng thái','Giờ gửi','Giờ xác minh','Biên nhận','Người xử lý','Căn cứ xác minh'];
 const values=rows.map(a=>[a.room,a.owner,a.participant,confCapacity[a.capacity],confMode[a.mode],a.area,a.weight,confState[a.state],date(a.submitted_at),date(a.reviewed_at),a.receipt,a.reviewed_by||'',a.evidence||'']);
 $('confCSV').onclick=()=>csv('Diem-danh-'+s.id+'.private.csv',[columns,...values]);
 $('confJSON').onclick=()=>saveFile('Ho-so-diem-danh-'+s.id+'.private.json',JSON.stringify({exportedAt:new Date().toISOString(),...r},null,2));
 $('confPrint').onclick=()=>{const w=window.open('','_blank');if(!w)return toast('Cho phép cửa sổ in',true);w.document.write('<!doctype html><meta charset="utf-8"><title>Báo cáo điểm danh</title><style>body{font-family:Arial;font-size:12px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #aaa;padding:5px;overflow-wrap:anywhere}h1{font-size:20px}@page{size:A4 landscape} .sign{display:flex;justify-content:space-around;margin-top:36px}</style><h1>'+esc(s.title)+' — BÁO CÁO ĐIỂM DANH</h1><p>Thời gian check-in: '+esc(date(s.opens_at))+' — '+esc(date(s.closes_at))+'</p><p>Đã xác minh: '+esc(t.confirmed)+'/'+esc(s.official_units)+' · '+esc(fmt(pr))+'% · diện tích '+esc(fmt(t.area))+' m² ('+esc(fmt(pa))+'%) · trực tiếp '+esc(t.direct)+' · online '+esc(t.online)+' · ngưỡng tham chiếu: '+esc(s.threshold)+'%</p><p>'+esc(s.threshold_basis)+' · Báo cáo phục vụ đối chiếu, chưa phải biên bản đã ký.</p><table><thead><tr>'+columns.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+values.map(v=>'<tr>'+v.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table><div class="sign"><b>CHỦ TỌA</b><b>THƯ KÝ</b><b>TỔ KIỂM PHIẾU</b></div>');w.document.close();w.focus();w.print()};
}
function confReview(r,room,state){showDialog('Xử lý điểm danh · '+room,confText('Căn cứ kiểm tra tư cách, hiện diện / hồ sơ ủy quyền hoặc lý do từ chối','cfEvidence')+confCheck('cfVerified','Tôi đã kiểm tra độc lập thông tin, tư cách và sự có mặt trước khi quyết định.'),async()=>{await confApi('review',{id:r.session.id,room,state,evidence:val('cfEvidence'),confirmed:$('cfVerified').checked});toast('Đã cập nhật điểm danh');await confDraw()},'Ghi nhận')}
function confFolderDialog(f){showDialog('Thư mục tài liệu',field('Tên thư mục','cfFolderName',f?.name||''),async()=>{await confApi('folder_save',{id:f?.id||'',name:val('cfFolderName')});toast('Đã lưu thư mục');await conference()})}
function confDocumentDialog(d){
 if(!confData.folders.length)return toast('Tạo thư mục trước khi thêm tài liệu',true);
 const x=d||{},body=select('Thư mục','cfFolderId',confData.folders.map(f=>[f.id,f.name]),x.folder_id||confData.folders[0].id)+field('Tên tài liệu','cfDocTitle',x.title||'')+confText('Mô tả','cfDocDesc',x.description)+select('Loại','cfDocType',[['link','Liên kết HTTPS'],['file','File PDF / ảnh']],x.kind||'link')+field('Link HTTPS','cfDocURL',x.url||'','url')+'<div class="field"><label>Chọn PDF/JPG/PNG/WEBP tối đa 3 MB</label><input type="file" id="cfDocFile" accept="application/pdf,image/jpeg,image/png,image/webp"><small>'+(x.file_path?'Giữ tệp cũ nếu không chọn tệp mới.':'')+'</small></div>'+confCheck('cfPublishDoc','Hiển thị trên cổng cư dân',x.published)+confCheck('cfDocConsent','Đã được phép công khai; đã che thông tin cá nhân, tài khoản và dữ liệu nhạy cảm.');
 showDialog('Tài liệu',body,async()=>{const kind=val('cfDocType');let filePath=x.file_path||'';const published=$('cfPublishDoc').checked,confirmed=$('cfDocConsent').checked;if(published&&!confirmed)throw Error('Xác nhận quyền công khai trước khi lưu');if(kind==='file'&&$('cfDocFile').files.length){const f=$('cfDocFile').files[0];if(f.size>3145728)throw Error('Tệp tối đa 3 MB');const base64=await new Promise((resolve,reject)=>{const rd=new FileReader();rd.onload=()=>resolve(String(rd.result).split(',')[1]);rd.onerror=reject;rd.readAsDataURL(f)});filePath=(await confApi('upload',{type:f.type,base64})).path}await confApi('document_save',{id:x.id||'',folderId:val('cfFolderId'),title:val('cfDocTitle'),description:val('cfDocDesc'),kind,url:val('cfDocURL'),filePath,published,publicConfirmed:confirmed});toast('Đã lưu tài liệu');await conference()})
}
function confNoticeDialog(n){
 const x=n||{},docOptions=[['','Không đính kèm'],...confData.documents.map(d=>[d.id,d.title+(d.published?' (công khai)':' (bản nháp)')])];
 showDialog('Thông báo BQT',field('Tiêu đề','cfNTitle',x.title||'')+confText('Nội dung thông báo','cfNBody',x.body)+field('Link tài liệu / thông báo HTTPS','cfNLink',x.link||'','url')+select('Tài liệu đính kèm trong thư viện','cfNAttach',docOptions,x.attachment_id||'')+'<div class="field"><label>Hoặc tải file mới (PDF/ảnh tối đa 3 MB)</label><input type="file" id="cfNFile" accept="application/pdf,image/jpeg,image/png,image/webp"></div>'+select('Thư mục chứa file mới','cfNFolder',[['','Chọn thư mục'],...confData.folders.map(f=>[f.id,f.name])],'')+confCheck('cfNPublish','Hiển thị trên cổng cư dân',x.published)+confCheck('cfNConsent','Nội dung và tài liệu được phép công khai, đã che dữ liệu nhạy cảm.'),async()=>{
  const published=$('cfNPublish').checked,confirmed=$('cfNConsent').checked,title=val('cfNTitle');if(published&&!confirmed)throw Error('Cần xác nhận được phép công khai');if(!title.trim()||!val('cfNBody').trim())throw Error('Điền tiêu đề và nội dung');
  let attachmentId=val('cfNAttach'),f=$('cfNFile').files[0];if(f){const folderId=val('cfNFolder');if(!folderId)throw Error('Chọn thư mục lưu file hoặc tạo thư mục trong Thư viện');if(f.size>3145728)throw Error('Tệp tối đa 3 MB');const base64=await new Promise((resolve,reject)=>{const rd=new FileReader();rd.onload=()=>resolve(String(rd.result).split(',')[1]);rd.onerror=reject;rd.readAsDataURL(f)});const {path}=await confApi('upload',{type:f.type,base64});const d=await confApi('document_save',{folderId,title:'Tài liệu · '+title,description:'Đính kèm thông báo',kind:'file',filePath:path,published,publicConfirmed:confirmed});attachmentId=d.id}
  if(published&&attachmentId&&!f&&!confData.documents.find(d=>d.id===attachmentId)?.published)throw Error('Hãy công khai tài liệu đính kèm trong Thư viện trước.');
  await confApi('notice_save',{id:x.id||'',title,body:val('cfNBody'),link:val('cfNLink'),attachmentId,published,publicConfirmed:confirmed});toast('Đã lưu thông báo');await conference()
 })
}

// V2.8.1 – editable public desktop rail and mobile drawer.
let residentMenuSequence=0;
async function residentmenu(){
 const seq=++residentMenuSequence,root=$('content');root.innerHTML=panel('Menu cư dân','Tùy chỉnh thanh điều hướng bên trái và menu điện thoại.','<p class="panel-inner">Đang tải...</p>');
 try{
  const res=await confApi('menu_get');if(tab!=='residentmenu'||!isSuper()||seq!==residentMenuSequence)return;
  const rev=res.revision;
  let list=res.items===null?defaultMenu():validateMenu(res.items);
  const baseIds=new Set(defaultMenu().map(i=>i.id));
  const saved=JSON.stringify(list);
  const flags={voting:'showVoting',evaluation:'showEval',candidates:'showCandidates',qa:'showQA'};
  root.innerHTML=panel('Tùy chỉnh menu cư dân','Thứ tự dưới đây dùng chung cho thanh bên trái, menu đầy đủ điện thoại và tiện ích trang chủ. Thanh dưới điện thoại vẫn giữ thiết lập cũ.',
   '<div class="panel-inner eco-menu-editor"><div class="notice">Các mục hệ thống không xóa được; tắt hiển thị nếu không dùng. Trang chủ luôn hiện. Các mục bị tắt tại Thiết lập hội nghị vẫn bị ẩn. Không đăng link phòng họp riêng, KEY hoặc hồ sơ nội bộ.</div><div class="conf-actions"><button id="menuAdd" type="button" class="primary">+ Thêm liên kết</button><button id="menuReset" type="button" class="secondary">Khôi phục mặc định</button><a href="/" target="_blank" rel="noopener">Mở cổng cư dân ↗</a></div><div class="eco-menu-columns"><div id="menuRows"></div><aside class="eco-menu-preview"><h3>Xem trước thanh menu</h3><div id="menuPreview"></div></aside></div><div id="menuMessage" role="status" class="muted"></div><button id="menuSave" type="button" class="primary wide">Lưu & áp dụng menu</button></div>');
  const active=i=>i.enabled&&(!flags[i.id]||model.config.navConfig?.[flags[i.id]]!==false);
  function preview(){
   $('menuPreview').innerHTML=list.filter(active).map(i=>'<div class="eco-menu-preview-item">'+icon3d(i.icon)+'<span>'+esc(i.label)+'</span></div>').join('');
   $('menuMessage').textContent=JSON.stringify(list)===saved?'Chưa có thay đổi.':'Có thay đổi chưa lưu.';
  }
  function drawRows(){
   $('menuRows').innerHTML=list.map((i,n)=>'<article class="eco-menu-row" data-index="'+n+'"><div class="eco-menu-order"><span>'+(n+1)+'</span>'+icon3d(i.icon)+'<div class="eco-menu-order-buttons"><button type="button" class="secondary" data-step="-1" aria-label="Di chuyển lên" '+(n===0?'disabled':'')+'>↑</button><button type="button" class="secondary" data-step="1" aria-label="Di chuyển xuống" '+(n===list.length-1?'disabled':'')+'>↓</button></div></div><div class="eco-menu-fields"><label>Tên mục<input data-field="label" maxlength="80" value="'+esc(i.label)+'"></label><label>Icon<select data-field="icon">'+Object.entries(menuIcons).map(([k,l])=>'<option value="'+k+'" '+(i.icon===k?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>'+(baseIds.has(i.id)?'<small>Đích: '+esc(i.target)+'</small>':'<label>Đường link HTTPS<input data-field="target" type="url" maxlength="1500" value="'+esc(i.target)+'"></label>')+'<label class="checkline"><input type="checkbox" data-field="enabled" '+(i.enabled?'checked':'')+' '+(i.id==='home'?'disabled':'')+'> Hiển thị</label>'+(flags[i.id]&&model.config.navConfig?.[flags[i.id]]===false?'<small>Đang bị ẩn trong Thiết lập hội nghị.</small>':'')+(!baseIds.has(i.id)?'<button type="button" class="danger" data-delete>Xóa liên kết</button>':'')+'</div></article>').join('');
   $('menuRows').querySelectorAll('[data-index]').forEach(row=>{
    const n=Number(row.dataset.index);
    row.querySelectorAll('[data-field]').forEach(el=>el.addEventListener('input',()=>{list[n][el.dataset.field]=el.type==='checkbox'?el.checked:el.value;if(el.dataset.field==='icon')row.querySelector('.eco-admin-icon').src='/assets/icons3d/'+el.value+'.png';preview()}));
    row.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{const k=n+Number(b.dataset.step);if(k<0||k>=list.length)return;[list[n],list[k]]=[list[k],list[n]];drawRows()});
    row.querySelector('[data-delete]')?.addEventListener('click',()=>{list.splice(n,1);drawRows()});
   });preview();
  }
  $('menuAdd').onclick=()=>{if(list.length>=36)return toast('Tối đa 36 mục',true);list.push({id:idNew('custom'),label:'Liên kết mới',icon:'document',target:'',enabled:true});drawRows();$('menuRows').lastElementChild.scrollIntoView({block:'center'})};
  $('menuReset').onclick=()=>{if(confirm('Khôi phục thứ tự, tên và liên kết mặc định? Thay đổi chỉ áp dụng sau khi lưu.')){list=defaultMenu();drawRows()}};
  $('menuSave').onclick=()=>run(async()=>{const checked=validateMenu(list);await confApi('menu_save',{items:checked,revision:rev});toast('Đã lưu menu cư dân');if(tab==='residentmenu'&&isSuper())await residentmenu()});
  drawRows();
 }catch(e){if(tab==='residentmenu'&&seq===residentMenuSequence)root.innerHTML=panel('Không tải được menu','Kiểm tra SQL V2.8.1 trước khi lưu.','<p class="panel-inner">'+esc(e.message)+'</p>')}
}

function anlac(){const session=token;mountAnlac($('content'),async(action,data={})=>{if(!session||session!==token||role!=='super')throw Error('Phiên quản trị đã hết');const r=await fetch('/api/anlac',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session},body:JSON.stringify({action,data})});const j=await r.json().catch(()=>({error:'API An Lạc chưa sẵn sàng'}));if(!r.ok)throw Object.assign(Error(j.error||'Không xử lý được yêu cầu'),{status:r.status});return j})}
function tatnien(){if(!isSuper()){$('content').innerHTML=notice('Chỉ Super Admin BQT được quản lý đăng ký tất niên.',true);return}$('content').innerHTML=panel('Quản trị Tất niên Ecohome Nhơn Bình 2027','Đăng ký cư dân, mã xác thực căn hộ, đối soát thanh toán và check-in QR.','<div class="panel-inner">'+notice('Trang quản trị sự kiện sử dụng xác thực Google và kiểm tra lại quyền Super Admin ở máy chủ. Phiên quản trị hiện tại không tự động cấp quyền cho trang sự kiện.')+'<p>Quản lý ngày tổ chức, mức phí, thông tin tài khoản nhận tiền, tạo mã xác thực riêng cho từng căn hộ, duyệt giao dịch và quét QR check-in.</p><a class="primary" href="/admin/tatnien.html">Mở quản trị Tất niên 2027 ↗</a></div>')}
