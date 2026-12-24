import {uploadMedia,testMedia,mergeSettings} from './media.js?v=5.0';
import {FEATURES,PLACES,SOUNDS,validate} from './settings.js?v=5.0';
const el=(tag,props={},...children)=>Object.assign(document.createElement(tag),props), add=(parent,...children)=>{parent.append(...children);return parent};
export async function mountAnlac(root,request,initialNotice=''){
 const panel=el('section',{className:'panel anlac-admin'});root.replaceChildren(panel);
 const status=el('p',{className:'notice',textContent:'Đang tải cấu hình…'});status.setAttribute('role','status');panel.append(status);
 try{
 let {settings:s,revision}=await request('get');if(!panel.isConnected)return;
 const heading=el('h2',{textContent:'Quản trị An Lạc mỗi ngày'}),link=el('a',{href:'/anlac',target:'_blank',rel:'noopener',textContent:'Mở game ↗'});panel.prepend(add(el('div',{className:'al-head'}),heading,link));
 const form=el('form',{className:'al-form'});panel.append(form);
 const field=(label,value,type='text',attrs={})=>{const i=el(type==='textarea'?'textarea':'input',{value:String(value??''),...attrs});if(type!=='textarea')i.type=type;return [add(el('label',{className:'al-field'}),el('span',{textContent:label}),i),i]};
 const check=(label,checked)=>{const i=el('input',{type:'checkbox',checked});return [add(el('label',{className:'al-check'}),i,document.createTextNode(label)),i]};
 const select=(label,opts,value)=>{const i=el('select');for(const [k,v] of Object.entries(opts))i.add(el('option',{value:k,textContent:v}));i.value=value;return [add(el('label',{className:'al-field'}),el('span',{textContent:label}),i),i]};
 const section=(title)=>{const x=el('section',{className:'al-section'});x.append(el('h3',{textContent:title}));form.append(x);return x};
 const general=section('Thông tin & trải nghiệm'),[titleF,title]=field('Tên game',s.title,'text',{maxLength:120,required:true}),[noticeF,notice]=field('Thông báo cư dân',s.notice,'textarea',{maxLength:1000,rows:3}),[limitF,limit]=field('Lượt thắp hương / thả cá mỗi ngày',s.daily_limit,'number',{min:1,max:100,required:true}),[wishF,wishes]=field('Lời chúc (mỗi dòng một câu)',s.wishes.join('\n'),'textarea',{rows:5}),[googleF,google]=check('Cho phép đăng nhập Google và đăng ký cư dân',s.google_login);
 const [autoF,auto]=check('Tự động duyệt thành viên Google (không xác minh sở hữu căn hộ)',s.auto_approve),[chatF,chat]=check('Mở phòng chat và danh sách online',s.chat_enabled);
 general.append(titleF,noticeF,limitF,wishF,googleF,autoF,chatF,el('small',{textContent:'Lượt và nhật ký lưu trên thiết bị; bật Google không đồng nghĩa xác thực quyền biểu quyết HNNCC.'}));
 const features=section('Bật / tắt tính năng'),flags={};const grid=el('div',{className:'al-grid'});features.append(grid);for(const [k,v] of Object.entries(FEATURES)){const [f,i]=check(v,s.features[k]);flags[k]=i;grid.append(f)}
 const media=section('Hình ảnh chính điện & nhạc nền'),urls={};
 let uploading=0;
 for(const [k,label,accept] of [['hall_url','Ảnh chính điện','image/png,image/jpeg,image/webp'],['music_url','Nhạc thiền MP3','audio/mpeg,.mp3'],['bgm_url','Nhạc nền game MP3','audio/mpeg,.mp3']]){
  const [f,i]=field(label+' – link tệp HTTPS trực tiếp',s[k],'url');urls[k]=i;const file=el('input',{type:'file',accept});
  const upload=el('button',{type:'button',className:'secondary',textContent:'Tải tệp lên'}),check=el('button',{type:'button',className:'secondary',textContent:'Kiểm tra link'}),clear=el('button',{type:'button',className:'secondary',textContent:'Xóa link'});
  const feedback=el('p',{className:'notice',textContent:'Chọn file hoặc dán link trực tiếp.'});feedback.setAttribute('role','status');
  const preview=el(k==='hall_url'?'img':'audio',{hidden:true});if(k==='hall_url'){preview.alt='Xem trước chính điện';preview.style.cssText='max-width:100%;max-height:300px;object-fit:contain;border-radius:12px'}else{preview.controls=true;preview.preload='none';preview.style.width='100%'}
  function show(url){preview.hidden=!url;if(!url){preview.removeAttribute('src');if(k!=='hall_url')preview.load();return}preview.src=url}
  if(s[k])show(s[k]);preview.onerror=()=>{preview.hidden=true;feedback.textContent='Link hiện tại không đọc được. Kiểm tra link hoặc tải tệp mới.'};
  i.addEventListener('input',()=>{show('');feedback.textContent='Bấm Kiểm tra link để xem trước.'});
  clear.onclick=()=>{i.value='';show('');feedback.textContent='Đã bỏ link trong bản nháp. Bấm Lưu & áp dụng.'};
  check.onclick=async()=>{if(!i.value.trim())return;check.disabled=true;feedback.textContent='Đang kiểm tra…';try{const url=await testMedia(i.value,k);show(url);feedback.textContent='Link đọc được. Có thể xem hoặc phát thử.'}catch(e){feedback.textContent=e.message}finally{check.disabled=false}};
  upload.onclick=async()=>{if(!file.files[0]){feedback.textContent='Chọn tệp trước.';return}upload.disabled=true;clear.disabled=true;check.disabled=true;i.disabled=true;uploading++;
   try{feedback.textContent='Đang tạo phiên tải tệp…';const url=await uploadMedia(file.files[0],k,request,n=>feedback.textContent='Đang tải '+n+'%…');i.value=url;show(url);feedback.textContent='Tải thành công. Bấm Lưu & áp dụng để dùng trong game.';status.textContent='Đã tải tệp, chưa công bố.'}catch(e){feedback.textContent=e.message;status.textContent='Tải tệp thất bại: '+e.message}finally{uploading--;upload.disabled=false;clear.disabled=false;check.disabled=false;i.disabled=false}};
  media.append(f,add(el('div',{className:'al-upload'}),file,upload,check,clear),feedback,preview);
 }
 media.append(el('p',{textContent:'Nhạc nền game và nhạc chính điện độc lập. Để trống dùng giai điệu tự tạo; cư dân có thể tự tắt nhạc.'}),el('small',{textContent:'JPG/PNG/WEBP/MP3 tối đa 20 MB/tệp (chạy SQL V3.8). Tải tệp công khai mà anh có quyền sử dụng. Link trang NhacCuaTui/YouTube không phải link MP3 trực tiếp.'}));
 const ledSec=section('LED viền chung cư (Căn chỉnh chính xác)');
 const [ledF,ledInput]=field('Cấu hình tọa độ dải LED (JSON — để trống dùng mặc định)',s.led_map_version==='church-v5'&&s.led_strips?.length?JSON.stringify(s.led_strips):'','textarea',{rows:4,placeholder:'Dán mã LED đã sao chép từ công cụ căn chỉnh trên bản đồ…'});
 const ledOpen=el('a',{href:'/anlac?led_edit=1',target:'_blank',rel:'noopener',className:'secondary',textContent:'✨ Mở công cụ căn chỉnh LED trên bản đồ ↗',style:'display:inline-flex;align-items:center;padding:8px 12px;border-radius:10px;text-decoration:none;border:1px solid #c9d8d0;font-weight:700'});
 const ledClear=el('button',{type:'button',className:'secondary',textContent:'↺ Dùng LED mặc định'});
 ledClear.onclick=()=>{ledInput.value='';status.textContent='Đã đặt lại LED mặc định trong bản nháp. Bấm Lưu & áp dụng.'};
 ledSec.append(el('p',{textContent:'Mở công cụ căn chỉnh trực tiếp trên ảnh bản đồ, chấm đúng các góc mái & mép tường chung cư, bấm Sao chép mã LED rồi dán vào ô dưới và Lưu & áp dụng.'}),add(el('div',{className:'al-upload'}),ledOpen,ledClear),ledF);
 const acts=section('Hoạt động bổ sung'),list=el('div',{className:'al-activities'}),rows=[];acts.append(list);
 function row(x){const card=el('div',{className:'al-activity'}),[lf,l]=field('Tên hoạt động',x.label,'text',{required:true,maxLength:100}),[ef,e]=field('Biểu tượng',x.emoji,'text',{maxLength:12}),[pf,p]=select('Địa điểm',PLACES,x.place),[mf,m]=field('Lời nhắn sau thao tác',x.message,'textarea',{maxLength:500,rows:2}),[sf,so]=select('Âm thanh',Object.fromEntries(SOUNDS.map(k=>[k,k])),x.sound),[of,o]=field('Thứ tự',x.sort,'number',{min:0,max:9999}),[vf,v]=check('Đang hiển thị',x.enabled),[rf,r]=check('Chỉ cư dân đã duyệt Google',x.residents_only),del=el('button',{type:'button',className:'secondary',textContent:'Xóa hoạt động'});const item={read:()=>({id:x.id,label:l.value,emoji:e.value,place:p.value,message:m.value,sound:so.value,sort:Number(o.value),enabled:v.checked,residents_only:r.checked})};rows.push(item);del.onclick=()=>{if(confirm('Xóa hoạt động khỏi bản nháp?')){rows.splice(rows.indexOf(item),1);card.remove()}};card.append(add(el('div',{className:'al-grid'}),lf,ef,pf,sf,of),mf,vf,rf,del);list.append(card)}
 s.activities.forEach(row);const newBtn=el('button',{type:'button',className:'secondary',textContent:'+ Thêm hoạt động'});newBtn.onclick=()=>{if(rows.length>=60)return;row({id:crypto.randomUUID(),label:'',emoji:'🪷',place:'temple',message:'',sound:'wish',sort:rows.length,enabled:true,residents_only:false})};acts.append(newBtn);
 const save=el('button',{type:'submit',className:'primary',textContent:'Lưu & áp dụng'}),reloadConfig=el('button',{type:'button',className:'secondary',textContent:'Tải lại cấu hình',hidden:true});form.append(add(el('div',{className:'al-upload'}),save,reloadConfig));
 reloadConfig.onclick=()=>{if(uploading)return;if(confirm('Bỏ bản nháp chưa lưu và tải cấu hình mới?'))mountAnlac(root,request)};
 form.onsubmit=async e=>{e.preventDefault();if(uploading){status.textContent='Đợi tải tệp hoàn thành trước khi lưu.';return}save.disabled=true;reloadConfig.disabled=true;form.inert=true;
 try{
  const draft=validate({...s,title:title.value,notice:notice.value,daily_limit:Number(limit.value),wishes:wishes.value.split('\n'),show_journal:false,google_login:google.checked,auto_approve:auto.checked,chat_enabled:chat.checked,hall_url:urls.hall_url.value,music_url:urls.music_url.value,bgm_url:urls.bgm_url.value,led_map_version:'church-v5',led_strips:ledInput.value.trim()?JSON.parse(ledInput.value.trim()):[],features:Object.fromEntries(Object.entries(flags).map(([k,i])=>[k,i.checked])),activities:rows.map(r=>r.read())});
  for(const k of ['hall_url','music_url','bgm_url'])if(draft[k]&&draft[k]!==s[k]){status.textContent='Đang kiểm tra '+(k==='hall_url'?'ảnh':'âm thanh')+' trước khi lưu…';await testMedia(draft[k],k)}
  let result,rebased=false;
  try{result=await request('save',{revision,settings:draft})}catch(err){
   if(err.status!==409)throw err;
   const latest=await request('get'),{merged,conflicts}=mergeSettings(s,draft,latest.settings);
   if(conflicts.length){reloadConfig.hidden=false;throw Error('Mục bị thay đổi ở phiên Admin khác: '+conflicts.join(', ')+'. Bản nháp vẫn giữ nguyên; sao chép nội dung muốn giữ, tải lại cấu hình rồi nhập lại.')}
   result=await request('save',{revision:latest.revision,settings:merged});rebased=true;
  }
  if(!panel.isConnected)return;
  revision=result.revision;s=result.settings;reloadConfig.hidden=true;const message='Đã lưu phiên bản '+revision+'. Cổng cư dân tự cập nhật trong khoảng 30 giây.';
  if(rebased){mountAnlac(root,request,message);return}status.textContent=message;
 }catch(e){status.textContent=e.message;if(e.status===409)reloadConfig.hidden=false}finally{save.disabled=false;reloadConfig.disabled=false;form.inert=false}};
 status.textContent=initialNotice||'Phiên bản '+revision+' · Thay đổi chỉ công bố khi bấm Lưu & áp dụng.';
 const hallInfo=section('Chính điện cộng đồng');hallInfo.append(el('p',{textContent:'Bồ đoàn tự mở rộng 10 → 50 → 100 → 200 → mỗi 100 chỗ (tối đa 10.000). Chỉ tài khoản Google đã duyệt được giữ chỗ chung. Chạy SQL V3.9 để đồng bộ.'}));
 const residents=el('section',{className:'al-section'});panel.append(residents);residents.append(el('h3',{textContent:'Duyệt tài khoản cư dân An Lạc'}),el('p',{textContent:'Chế độ tự động dành cho tài khoản Google xác thực; không xác minh chủ hộ. Không cấp KEY và không thay đổi quyền biểu quyết.'}));const results=el('div'),nav=el('div',{className:'al-upload'}),prev=el('button',{type:'button',className:'secondary',textContent:'← Trước'}),next=el('button',{type:'button',className:'secondary',textContent:'Sau →'});let page=0;residents.append(results,add(nav,prev,next));
 async function load(){try{const data=await request('residents',{page});results.replaceChildren();if(!data.length)results.textContent='Chưa có tài khoản ở trang này.';for(const x of data){const card=el('div',{className:'al-activity'});card.append(el('strong',{textContent:(x.apartment||'Không khai căn')+' · '+(x.nickname||x.full_name||'Bạn An Lạc')}),el('p',{textContent:x.email+' · '+({approved:'Đã duyệt',pending:'Chờ duyệt',blocked:'Đã khóa'}[x.status]||x.status)}));for(const [k,v] of [['approved','Duyệt'],['blocked','Khóa'],['pending','Chờ duyệt']]){const b=el('button',{type:'button',className:'secondary',textContent:v,disabled:x.status===k});b.onclick=async()=>{try{await request('review',{id:x.user_id,status:k});await load()}catch(e){status.textContent=e.message}};card.append(b)}results.append(card)}prev.disabled=page===0;next.disabled=data.length<50}catch(e){results.textContent=e.message}}
 prev.onclick=()=>{page--;load()};next.onclick=()=>{page++;load()};load();
 const moder=el('section',{className:'al-section'});panel.append(moder);const feed=el('div'),reload=el('button',{type:'button',className:'secondary',textContent:'Cập nhật tin nhắn'});moder.append(el('h3',{textContent:'Quản lý trò chuyện cộng đồng'}),el('p',{textContent:'100 tin gần nhất. Ẩn tin khỏi phòng chat hoặc khóa tài khoản vi phạm.'}),reload,feed);
 async function loadChat(){reload.disabled=true;try{const rows=await request('chat_admin');feed.replaceChildren();if(!rows.length)feed.textContent='Chưa có tin nhắn.';for(const x of rows){const card=el('div',{className:'al-activity'});card.append(el('strong',{textContent:x.avatar+' '+x.nickname+' · '+new Date(x.created_at).toLocaleString('vi-VN')}),el('p',{textContent:x.body}),el('small',{textContent:x.deleted_at?'Đã ẩn':x.status==='blocked'?'Tài khoản bị khóa':'Đang lưu'}));const hide=el('button',{type:'button',className:'secondary',textContent:'Ẩn tin nhắn',disabled:!!x.deleted_at}),block=el('button',{type:'button',className:'secondary',textContent:'Khóa thành viên',disabled:x.status==='blocked'});hide.onclick=async()=>{if(!confirm('Ẩn tin nhắn này?'))return;try{await request('chat_delete',{id:x.id});await loadChat()}catch(e){status.textContent=e.message}};block.onclick=async()=>{if(!confirm('Khóa thành viên khỏi cộng đồng An Lạc?'))return;try{await request('review',{id:x.user_id,status:'blocked'});await loadChat();await load()}catch(e){status.textContent=e.message}};card.append(hide,block);feed.append(card)}}catch(e){feed.textContent=e.message}finally{reload.disabled=false}}
 reload.onclick=loadChat;loadChat();

 }catch(e){status.textContent='Không tải được cấu hình: '+e.message}
}
