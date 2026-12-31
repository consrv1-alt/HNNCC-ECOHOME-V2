const $=s=>document.querySelector(s);
const LS_KEY='tatnien_2027_manual_data';
let settings={
  fee:400000,
  event_date:'Thứ Bảy, 23/01/2027 (16 tháng Chạp)',
  event_place:'Nhà sinh hoạt cộng đồng Ecohome Nhơn Bình',
  bank_name:'',
  bank_id:'',
  bank_account:'',
  account_name:'',
  notice:''
};
let allParticipants=[];
let activeFilter='all';

const api=async(action,data={})=>{
  const r=await fetch('/api/tatnien',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action,data}),
    cache:'no-store'
  });
  const j=await r.json().catch(()=>({error:'Máy chủ không trả dữ liệu hợp lệ'}));
  if(!r.ok)throw Error(j.error||'Không thể xử lý yêu cầu');
  return j;
};

const money=n=>new Intl.NumberFormat('vi-VN').format(Number(n)||0)+' đ';
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function buildMemo(){
  const raw=($('#memoApt')?.value||'').trim().toUpperCase().replace(/[^A-Z0-9-]/g,'');
  return raw?`TATNIEN ${raw}`:'TATNIEN [MA CAN HO]';
}

function updateTransferQr(){
  const c=settings||{};
  const fee=Number(c.fee)||400000;
  const memo=buildMemo();
  $('#transferMemoText').textContent=memo;
  const img=$('#vietQrImg');
  const hint=$('#qrHint');
  if(fee>0&&c.bank_id&&c.bank_account){
    const addInfo=memo.includes('[')?'TATNIEN ECOHOME':memo;
    const p=new URLSearchParams({amount:String(fee),addInfo,accountName:c.account_name||''});
    img.src=`https://img.vietqr.io/image/${encodeURIComponent(c.bank_id)}-${encodeURIComponent(c.bank_account)}-compact2.png?${p}`;
    img.hidden=false;
    hint.textContent='Quét mã VietQR bằng ứng dụng ngân hàng để chuyển khoản nhanh (tự điền số tiền và nội dung).';
  }else{
    img.hidden=true;
    hint.textContent='Mã VietQR sẽ tự động hiển thị ngay khi BQT cập nhật thông tin ngân hàng trong mục Quản trị.';
  }
}

function paintConfig(c){
  if(c&&typeof c==='object'){
    for(const k of ['event_date','event_place','bank_name','bank_id','bank_account','account_name','notice']){
      if(c[k]!==undefined&&c[k]!==null&&String(c[k]).trim()!=='')settings[k]=c[k];
    }
    if(c.fee!==undefined&&c.fee!==null&&Number(c.fee)>0)settings.fee=Number(c.fee);
  }
  const fee=Number(settings.fee)||400000;
  $('#eventDate').textContent=settings.event_date||'Thứ Bảy, 23/01/2027 (16 tháng Chạp)';
  $('#eventPlace').textContent=settings.event_place||'Nhà sinh hoạt cộng đồng Ecohome Nhơn Bình';
  $('#feeBadge').textContent=money(fee)+' / hộ';
  $('#feeValue').textContent=money(fee)+' / hộ';
  $('#bankName').textContent=settings.bank_name||'BQT sẽ cập nhật';
  $('#bankAccount').textContent=settings.bank_account||'BQT sẽ cập nhật';
  $('#accountName').textContent=settings.account_name||'BQT sẽ cập nhật';
  $('#copyAccBtn').hidden=!settings.bank_account;
  $('#eventNotice').textContent=settings.notice||'';
  $('#eventNotice').hidden=!settings.notice;
  updateTransferQr();
}

function normalizeItem(x){
  const apt=String(x.apartment_code||x.apartment||x.can_ho||'').trim().toUpperCase();
  const name=String(x.full_name||x.name||x.ho_ten||'Cư dân').trim();
  const adults=Math.max(0,Number(x.adults??x.nguoi_lon??0)||0);
  const children=Math.max(0,Number(x.children??x.tre_em??0)||0);
  const attendees=Math.max(adults+children,Number(x.attendees??x.so_nguoi??0)||0);
  const rawStatus=String(x.payment_status||x.status||x.trang_thai||'').toLowerCase();
  const paid=Boolean(x.paid===true||['paid','confirmed','approved','done','da_dong','đã đóng','đã xác nhận'].includes(rawStatus));
  const amount=Number(x.amount??x.so_tien??(paid?(settings.fee||400000):0))||0;
  return {apt,name,adults,children,attendees,paid,amount,note:String(x.note||x.ghi_chu||'').trim()};
}

function renderParticipants(){
  const q=($('#searchParticipant')?.value||'').trim().toLowerCase();
  const feeUnit=Number(settings.fee)||400000;

  let totalAdults=0,totalChildren=0,totalPeople=0,paidCount=0,totalCollected=0;
  for(const p of allParticipants){
    totalAdults+=p.adults;
    totalChildren+=p.children;
    totalPeople+=p.attendees;
    if(p.paid){
      paidCount++;
      totalCollected+=p.amount>0?p.amount:feeUnit;
    }
  }
  $('#statApts').textContent=String(allParticipants.length);
  $('#statPeople').textContent=String(totalPeople);
  $('#statBreakdown').textContent=`${totalAdults} NL · ${totalChildren} TE`;
  $('#statPaid').textContent=String(paidCount);
  $('#statTotalFee').textContent=money(totalCollected);

  const filtered=allParticipants.filter(p=>{
    if(activeFilter==='paid'&&!p.paid)return false;
    if(activeFilter==='pending'&&p.paid)return false;
    if(q&&!p.apt.toLowerCase().includes(q)&&!p.name.toLowerCase().includes(q))return false;
    return true;
  });

  const wrap=$('#participantsTableWrap');
  if(!allParticipants.length){
    wrap.innerHTML='<div class="empty-state">Chưa có căn hộ nào trong danh sách công khai.<br>BQT sẽ cập nhật ngay khi tiếp nhận chuyển khoản hoặc danh sách từ Trưởng tầng.</div>';
    return;
  }
  if(!filtered.length){
    wrap.innerHTML='<div class="empty-state">Không tìm thấy căn hộ hoặc cư dân phù hợp với bộ lọc hiện tại.</div>';
    return;
  }

  const rows=filtered.map((p,idx)=>{
    const peopleText=p.adults||p.children?`<b>${p.attendees}</b> <span style="color:#7c635c">(${p.adults} NL${p.children?`, ${p.children} TE`:''})</span>`:`<b>${p.attendees||1}</b>`;
    const badge=p.paid?'<span class="status-pill status-paid">✓ Đã đóng phí</span>':'<span class="status-pill status-pending">⏳ Chờ đối soát</span>';
    return `<tr>
      <td>${idx+1}</td>
      <td><span class="apt-tag">${escapeHtml(p.apt||'—')}</span></td>
      <td><b>${escapeHtml(p.name)}</b>${p.note?`<div style="font-size:10px;color:#7c635c;margin-top:2px">${escapeHtml(p.note)}</div>`:''}</td>
      <td>${peopleText}</td>
      <td>${badge}</td>
    </tr>`;
  }).join('');

  wrap.innerHTML=`<table class="p-table">
    <thead><tr><th>#</th><th>Căn hộ</th><th>Đại diện hộ gia đình</th><th>Số người</th><th>Trạng thái</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

async function fetchAllData(){
  const btn=$('#refreshListBtn');
  if(btn){btn.disabled=true;btn.textContent='Đang tải...'}
  try{
    let list=null;
    let cfg=null;

    // 1. Thử đọc từ file participants.json (Admin xuất/đẩy lên host)
    try{
      const r=await fetch('./participants.json?t='+Date.now(),{cache:'no-store'});
      if(r.ok){
        const j=await r.json();
        if(j&&j.config)cfg=j.config;
        const arr=Array.isArray(j)?j:(j.participants||j.list);
        if(Array.isArray(arr)&&arr.length)list=arr;
      }
    }catch(_){}

    // 2. Thử đồng bộ từ API /api/tatnien nếu có
    try{
      const apiCfg=await api('config');
      if(apiCfg){
        cfg=Object.assign({},cfg||{},apiCfg);
        const embedded=apiCfg.participants||apiCfg.registrations||apiCfg.list;
        if(Array.isArray(embedded)&&embedded.length)list=embedded;
      }
    }catch(_){}

    if(!list){
      for(const act of ['public_list','participants','list']){
        try{
          const res=await api(act);
          const arr=Array.isArray(res)?res:(res.participants||res.registrations||res.list||res.data);
          if(Array.isArray(arr)&&arr.length){list=arr;break}
        }catch(_){}
      }
    }

    // 3. Dự phòng đọc dữ liệu xem trước trên cùng trình duyệt (Admin nhập thủ công)
    if(!list){
      try{
        const raw=localStorage.getItem(LS_KEY);
        if(raw){
          const saved=JSON.parse(raw);
          if(saved?.config)cfg=Object.assign({},cfg||{},saved.config);
          if(Array.isArray(saved?.participants)&&saved.participants.length)list=saved.participants;
        }
      }catch(_){}
    }

    paintConfig(cfg||settings);
    allParticipants=(list||[]).map(normalizeItem).filter(x=>x.apt||x.name);
    renderParticipants();
    const now=new Date();
    $('#listUpdatedAt').textContent='Cập nhật lúc '+now.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})+' · '+now.toLocaleDateString('vi-VN');
  }finally{
    if(btn){btn.disabled=false;btn.textContent='🔄 Cập nhật'}
  }
}

$('#memoApt')?.addEventListener('input',updateTransferQr);
$('#copyMemoBtn')?.addEventListener('click',async()=>{
  const text=$('#transferMemoText').textContent;
  await navigator.clipboard.writeText(text);
  const b=$('#copyMemoBtn');b.textContent='Đã sao chép ✓';
  setTimeout(()=>b.textContent='Sao chép nội dung',1800);
});
$('#copyAccBtn')?.addEventListener('click',async()=>{
  if(!settings.bank_account)return;
  await navigator.clipboard.writeText(settings.bank_account);
  const b=$('#copyAccBtn');b.textContent='Đã sao chép ✓';
  setTimeout(()=>b.textContent='Sao chép STK',1800);
});
$('#searchParticipant')?.addEventListener('input',renderParticipants);
$('#filterPills')?.addEventListener('click',e=>{
  const btn=e.target.closest('.filter-pill');
  if(!btn)return;
  activeFilter=btn.dataset.filter||'all';
  document.querySelectorAll('.filter-pill').forEach(x=>x.classList.toggle('active',x===btn));
  renderParticipants();
});
$('#refreshListBtn')?.addEventListener('click',fetchAllData);

fetchAllData();

// Lightweight 3D-feel Tet ambience: parallax sparks and fireworks, no external animation library.
const canvas=$('#tetFx'),ctx=canvas.getContext('2d');let w=0,h=0,particles=[],last=0;
function resize(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)}
addEventListener('resize',resize,{passive:true});resize();
function burst(){const x=Math.random()*w,y=Math.random()*h*.55,n=32+Math.random()*25;for(let i=0;i<n;i++){const a=Math.PI*2*i/n+Math.random()*.1,s=1.1+Math.random()*3;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:55+Math.random()*35,max:90,r:1+Math.random()*2.3})}}
function frame(t){if(t-last>1800){burst();last=t}ctx.clearRect(0,0,w,h);particles=particles.filter(p=>p.life-->0);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.012;p.vx*=.994;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=Math.random()>.4?'#ffdf8a':'#ff8e5b';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;requestAnimationFrame(frame)}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(frame);

// Đếm ngược, hiệu ứng xuất hiện và hoa mai rơi.
const cd=$('#countdown'),target=Date.parse(cd.dataset.at);
function tick(){const s=Math.max(0,Math.floor((target-Date.now())/1000));[s/86400,s/3600%24,s/60%60,s%60].forEach((v,i)=>cd.children[i].firstElementChild.textContent=String(Math.floor(v)).padStart(2,'0'))}
tick();setInterval(tick,1000);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!calm&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('wait');io.unobserve(e.target)}}),{threshold:.15});document.querySelectorAll('.reveal').forEach(x=>{x.classList.add('wait');io.observe(x)})}
if(!calm)for(let i=0;i<(innerWidth<600?12:24);i++){const p=document.createElement('i');p.style.cssText=`left:${Math.random()*100}%;animation-duration:${8+Math.random()*9}s;animation-delay:${-Math.random()*15}s;scale:${.5+Math.random()*.7}`;$('#petals').appendChild(p)}
