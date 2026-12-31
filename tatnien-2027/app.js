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
let allSponsors=[];

function normalizeSponsor(s){
  if(!s||typeof s!=='object')return null;
  const logo=String(s.logo||s.image||s.logo_url||'').trim();
  const name=String(s.name||s.title||'Nhà tài trợ').trim();
  const side=['left','right','auto'].includes(String(s.side||'auto').toLowerCase())?String(s.side||'auto').toLowerCase():'auto';
  const url=String(s.url||s.link||'').trim();
  const tier=String(s.tier||s.note||'').trim();
  if(!logo&&!name)return null;
  return {logo,name,side,url,tier};
}

function lanternItemHtml(s,isPlaceholder=false){
  const tag=(!isPlaceholder&&s.url)?'a':'div';
  const attrs=(!isPlaceholder&&s.url)?` href="${escapeHtml(s.url)}" target="_blank" rel="noopener"`:'';
  const inner=s.logo
    ?`<img src="${escapeHtml(s.logo)}" alt="${escapeHtml(s.name)}" loading="lazy">`
    :`<div class="lantern-placeholder"><span>🏮</span>${escapeHtml(s.name||'Tài trợ')}</div>`;
  const titleAttr=escapeHtml(s.tier?`${s.name} · ${s.tier}`:s.name);
  return `<${tag} class="sponsor-lantern"${attrs} title="${titleAttr}">
    <span class="lantern-cord" aria-hidden="true"></span>
    <span class="lantern-cap" aria-hidden="true"></span>
    <div class="lantern-orb">${inner}</div>
    <span class="lantern-cap lantern-cap-bot" aria-hidden="true"></span>
    <span class="lantern-tassel" aria-hidden="true"></span>
    ${!isPlaceholder&&s.name?`<span class="lantern-name">${escapeHtml(s.name)}</span>`:''}
    ${!isPlaceholder&&s.tier?`<span class="lantern-tier">${escapeHtml(s.tier)}</span>`:''}
  </${tag}>`;
}

function renderSponsors(){
  const leftRail=$('#sponsorRailLeft');
  const rightRail=$('#sponsorRailRight');
  const mobileSec=$('#sponsorMobileSection');
  const mobileRow=$('#sponsorMobileRow');
  if(!leftRail||!rightRail)return;

  if(!allSponsors.length){
    const ph=[{name:'Nhà tài trợ',logo:''},{name:'Đồng hành',logo:''}];
    leftRail.innerHTML=ph.map(x=>lanternItemHtml(x,true)).join('');
    rightRail.innerHTML=ph.map(x=>lanternItemHtml(x,true)).join('');
    if(mobileSec&&mobileRow){
      mobileRow.innerHTML=ph.map(x=>lanternItemHtml(x,true)).join('');
      mobileSec.hidden=false;
    }
    return;
  }

  const leftItems=[],rightItems=[];
  let autoToggle=0;
  for(const s of allSponsors){
    if(s.side==='left')leftItems.push(s);
    else if(s.side==='right')rightItems.push(s);
    else{
      if(autoToggle%2===0)leftItems.push(s);
      else rightItems.push(s);
      autoToggle++;
    }
  }
  leftRail.innerHTML=leftItems.map(x=>lanternItemHtml(x,false)).join('');
  rightRail.innerHTML=rightItems.map(x=>lanternItemHtml(x,false)).join('');
  if(mobileSec&&mobileRow){
    mobileRow.innerHTML=allSponsors.map(x=>lanternItemHtml(x,false)).join('');
    mobileSec.hidden=false;
  }
}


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
const stripVN=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();

function getPeopleCount(){
  const n=Math.floor(Number($('#memoPeople')?.value)||1);
  return Math.min(20,Math.max(1,n));
}

function buildMemo(){
  const raw=($('#memoApt')?.value||'').trim().toUpperCase().replace(/[^A-Z0-9-]/g,'');
  const people=getPeopleCount();
  return raw?`TATNIEN ${raw} ${people}N`:`TATNIEN [MA CAN HO] ${people}N`;
}

function updateTransferQr(){
  const c=settings||{};
  const feePerPerson=Number(c.fee)||400000;
  const people=getPeopleCount();
  const totalAmount=feePerPerson*people;
  const memo=buildMemo();

  $('#calcFormula').textContent=`${people} người × ${money(feePerPerson)}`;
  $('#transferTotalAmount').textContent=money(totalAmount);
  $('#transferMemoText').textContent=memo;

  const img=$('#vietQrImg');
  const hint=$('#qrHint');
  if(totalAmount>0&&c.bank_id&&c.bank_account){
    const addInfo=memo.includes('[')?`TATNIEN ECOHOME ${people}N`:memo;
    const p=new URLSearchParams({amount:String(totalAmount),addInfo,accountName:c.account_name||''});
    img.src=`https://img.vietqr.io/image/${encodeURIComponent(c.bank_id)}-${encodeURIComponent(c.bank_account)}-compact2.png?${p}`;
    img.hidden=false;
    hint.textContent='Quét mã VietQR bằng ứng dụng ngân hàng để chuyển khoản nhanh (tự điền đúng tổng số tiền và nội dung).';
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
  $('#feeBadge').textContent=money(fee)+' / người';
  $('#feeValue').textContent=money(fee)+' / người';
  $('#bankName').textContent=settings.bank_name||'BQT sẽ cập nhật';
  $('#bankAccount').textContent=settings.bank_account||'BQT sẽ cập nhật';
  $('#accountName').textContent=settings.account_name||'BQT sẽ cập nhật';
  $('#copyAccBtn').hidden=!settings.bank_account;
  $('#eventNotice').textContent=settings.notice||'';
  $('#eventNotice').hidden=!settings.notice;
  updateTransferQr();
}

function parseCsvText(text){
  const clean=String(text||'').replace(/^\uFEFF/,'').trim();
  if(!clean)return [];
  const firstLine=clean.split(/\r?\n/)[0]||'';
  const delim=(firstLine.split(';').length>firstLine.split(',').length)?';':',';
  const rows=[];let cur=[],val='',inQ=false;
  for(let i=0;i<clean.length;i++){
    const ch=clean[i];
    if(inQ){
      if(ch==='"'&&clean[i+1]==='"'){val+='"';i++}
      else if(ch==='"')inQ=false;
      else val+=ch;
    }else{
      if(ch==='"')inQ=true;
      else if(ch===delim){cur.push(val.trim());val=''}
      else if(ch==='\n'){cur.push(val.trim());rows.push(cur);cur=[];val=''}
      else if(ch!=='\r')val+=ch;
    }
  }
  if(val.length||cur.length){cur.push(val.trim());rows.push(cur)}
  if(rows.length<2)return [];
  const headers=rows[0].map(stripVN);
  const idxOf=keys=>headers.findIndex(h=>keys.some(k=>h.includes(k)));
  const iApt=idxOf(['can ho','ma can','apartment','apt']);
  const iName=idxOf(['ho ten','ho va ten','dai dien','ten','full_name','name']);
  const iAdults=idxOf(['nguoi lon','adult']);
  const iChildren=idxOf(['tre em','child']);
  const iTotal=idxOf(['tong nguoi','so nguoi','attendee']);
  const iAmt=idxOf(['so tien','tien','amount','dong gop']);
  const iStatus=idxOf(['trang thai','status']);
  const iNote=idxOf(['ghi chu','note']);
  const out=[];
  for(let r=1;r<rows.length;r++){
    const cols=rows[r];
    if(!cols||cols.every(c=>!c))continue;
    const apt=iApt>=0?cols[iApt]:cols[1]||cols[0]||'';
    const name=iName>=0?cols[iName]:cols[2]||cols[1]||'';
    if(!apt&&!name)continue;
    const adults=iAdults>=0?Number(cols[iAdults])||0:0;
    const children=iChildren>=0?Number(cols[iChildren])||0:0;
    const total=iTotal>=0?Number(cols[iTotal])||0:(adults+children||1);
    const amtRaw=iAmt>=0?String(cols[iAmt]||'').replace(/[^0-9]/g,''):'';
    out.push({
      apartment_code:apt,
      full_name:name,
      adults:adults||total,
      children,
      attendees:Math.max(adults+children,total),
      payment_status:'paid',
      amount:amtRaw?Number(amtRaw):undefined,
      note:iNote>=0?cols[iNote]:''
    });
  }
  return out;
}

function normalizeItem(x){
  const feeUnit=Number(settings.fee)||400000;
  const apt=String(x.apartment_code||x.apartment||x.can_ho||'').trim().toUpperCase();
  const name=String(x.full_name||x.name||x.ho_ten||'Cư dân').trim();
  const adults=Math.max(0,Number(x.adults??x.nguoi_lon??0)||0);
  const children=Math.max(0,Number(x.children??x.tre_em??0)||0);
  const attendees=Math.max(adults+children,Number(x.attendees??x.so_nguoi??0)||0,1);
  const rawAmt=x.amount??x.so_tien;
  const amount=(rawAmt!==undefined&&rawAmt!==null&&rawAmt!=='')?Math.max(0,Number(rawAmt)||0):(attendees*feeUnit);
  return {apt,name,adults,children,attendees,paid:true,amount,note:String(x.note||x.ghi_chu||'').trim()};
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
      totalCollected+=p.amount>0?p.amount:(p.attendees*feeUnit);
    }
  }
  $('#statApts').textContent=String(allParticipants.length);
  $('#statPeople').textContent=String(totalPeople);
  $('#statBreakdown').textContent=`${totalAdults} NL · ${totalChildren} TE`;
  $('#statPaid').textContent=String(paidCount);
  $('#statTotalFee').textContent=money(totalCollected);

  const filtered=allParticipants.filter(p=>{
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
    const amtText=p.amount>0?`<b>${money(p.amount)}</b>`:'<span style="color:#8c746c">—</span>';
    const badge='<span class="status-pill status-paid">✓ Đã đóng</span>';
    return `<tr>
      <td>${idx+1}</td>
      <td><span class="apt-tag">${escapeHtml(p.apt||'—')}</span></td>
      <td><b>${escapeHtml(p.name)}</b>${p.note?`<div style="font-size:10px;color:#7c635c;margin-top:2px">${escapeHtml(p.note)}</div>`:''}</td>
      <td>${peopleText}</td>
      <td>${amtText}</td>
      <td>${badge}</td>
    </tr>`;
  }).join('');

  wrap.innerHTML=`<table class="p-table">
    <thead><tr><th>#</th><th>Căn hộ</th><th>Đại diện hộ gia đình</th><th>Số người</th><th>Số tiền</th><th>Trạng thái</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

async function fetchAllData(){
  const btn=$('#refreshListBtn');
  if(btn){btn.disabled=true;btn.textContent='Đang tải...'}
  try{
    let list=null;
    let cfg=null;
    let sponsors=null;
    let remoteTime=0;

    // 0. Ưu tiên đọc dữ liệu trực tiếp từ Supabase (/api/tatnien-sync)
    try{
      const r=await fetch('/api/tatnien-sync?t='+Date.now(),{cache:'no-store'});
      if(r.ok){
        const j=await r.json();
        if(j&&!j.error){
          if(j.updated_at)remoteTime=Date.parse(j.updated_at)||0;
          if(j.config)cfg=j.config;
          if(Array.isArray(j.sponsors))sponsors=j.sponsors;
          if(Array.isArray(j.participants))list=j.participants;
        }
      }
    }catch(_){}

    // 1. Dự phòng đọc từ file participants.json nếu Supabase chưa có dữ liệu
    if(!list&&!sponsors){
      try{
        const r=await fetch('./participants.json?t='+Date.now(),{cache:'no-store'});
        if(r.ok){
          const j=await r.json();
          if(j&&j.updated_at)remoteTime=Math.max(remoteTime,Date.parse(j.updated_at)||0);
          if(!cfg&&j&&j.config)cfg=j.config;
          if(j&&Array.isArray(j.sponsors)&&j.sponsors.length)sponsors=j.sponsors;
          const arr=Array.isArray(j)?j:(j.participants||j.list);
          if(Array.isArray(arr)&&arr.length)list=arr;
        }
      }catch(_){}
    }

    // 2. Nếu chưa có danh sách, thử đọc từ ./participants.csv
    if(!list){
      try{
        const r=await fetch('./participants.csv?t='+Date.now(),{cache:'no-store'});
        if(r.ok){
          const parsed=parseCsvText(await r.text());
          if(parsed.length)list=parsed;
        }
      }catch(_){}
    }

    // 3. Thử đồng bộ từ API /api/tatnien nếu có
    try{
      const apiCfg=await api('config');
      if(apiCfg){
        cfg=Object.assign({},cfg||{},apiCfg);
        if(Array.isArray(apiCfg.sponsors)&&apiCfg.sponsors.length)sponsors=apiCfg.sponsors;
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

    // 4. Ưu tiên dữ liệu mới hơn từ Admin trên cùng trình duyệt (hoặc dự phòng khi file JSON trống)
    try{
      const raw=localStorage.getItem(LS_KEY);
      if(raw){
        const saved=JSON.parse(raw);
        const localTime=Date.parse(saved?.updated_at||'')||0;
        const useLocal=localTime>remoteTime;
        if((useLocal||!cfg)&&saved?.config)cfg=Object.assign({},cfg||{},saved.config);
        if(Array.isArray(saved?.participants)&&(useLocal||!list))list=saved.participants;
        if(Array.isArray(saved?.sponsors)&&(useLocal||!sponsors))sponsors=saved.sponsors;
      }
    }catch(_){}

    paintConfig(cfg||settings);
    allParticipants=(list||[]).map(normalizeItem).filter(x=>x.apt||x.name);
    allSponsors=(sponsors||[]).map(normalizeSponsor).filter(Boolean);
    renderParticipants();
    renderSponsors();
    const now=new Date();
    $('#listUpdatedAt').textContent='Cập nhật lúc '+now.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})+' · '+now.toLocaleDateString('vi-VN');
  }finally{
    if(btn){btn.disabled=false;btn.textContent='🔄 Cập nhật'}
  }
}

$('#memoApt')?.addEventListener('input',updateTransferQr);
$('#memoPeople')?.addEventListener('input',updateTransferQr);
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
$('#refreshListBtn')?.addEventListener('click',fetchAllData);

renderSponsors();
fetchAllData();
addEventListener('storage',e=>{if(e.key===LS_KEY)fetchAllData()});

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

// ===== ĐĂNG NHẬP & QUẢN TRỊ TRỰC TIẾP TRÊN TRANG TẤT NIÊN 2027 =====
const PASS_KEY='tatnien_2027_admin_pass';
const SESSION_KEY='tatnien_2027_admin_logged';
const DEFAULT_PASS='ecohome2027';
const uid=()=>'p_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6);
let admPendingLogo='';

function admToast(msg){
  const el=$('#admToast');
  if(!el)return;
  el.textContent=msg;
  el.classList.add('show');
  clearTimeout(admToast._t);
  admToast._t=setTimeout(()=>el.classList.remove('show'),2800);
}

function getAdminPass(){
  return localStorage.getItem(PASS_KEY)||DEFAULT_PASS;
}

function isAdminLogged(){
  return sessionStorage.getItem(SESSION_KEY)==='1';
}

function updateAdminBtnState(){
  const btn=$('#openAdminBtn');
  if(!btn)return;
  if(isAdminLogged()){
    btn.classList.add('logged');
    btn.textContent='⚙️ Quản trị (Đã đăng nhập)';
  }else{
    btn.classList.remove('logged');
    btn.textContent='🔐 Quản trị';
  }
}

function buildFullPayload(){
  return {
    updated_at:new Date().toISOString(),
    config:{
      event_date:settings.event_date||'Thứ Bảy, 23/01/2027 (16 tháng Chạp)',
      event_place:settings.event_place||'Nhà sinh hoạt cộng đồng Ecohome Nhơn Bình',
      fee:Number(settings.fee)||400000,
      bank_id:settings.bank_id||'',
      bank_name:settings.bank_name||'',
      bank_account:settings.bank_account||'',
      account_name:settings.account_name||'',
      notice:settings.notice||''
    },
    sponsors:allSponsors.map(s=>({
      name:s.name,
      side:s.side||'auto',
      tier:s.tier||'',
      url:s.url||'',
      logo:s.logo||''
    })),
    participants:allParticipants.map(p=>({
      apartment_code:p.apt,
      full_name:p.name,
      adults:p.adults,
      children:p.children,
      attendees:p.attendees,
      payment_status:'paid',
      amount:p.amount,
      note:p.note||''
    }))
  };
}

function saveAndRefreshLive(){
  const payload=buildFullPayload();
  // Lưu thêm SĐT nội bộ vào localStorage nhưng không xuất ra file JSON công khai
  const localPayload=Object.assign({},payload,{
    participants:allParticipants.map(p=>({
      id:p.id||uid(),
      apartment_code:p.apt,
      full_name:p.name,
      phone:p.phone||'',
      adults:p.adults,
      children:p.children,
      attendees:p.attendees,
      payment_status:'paid',
      amount:p.amount,
      note:p.note||''
    }))
  });
  try{
    localStorage.setItem(LS_KEY,JSON.stringify(localPayload));
  }catch(err){
    admToast('Cảnh báo: Bộ nhớ trình duyệt đầy (hãy giảm bớt ảnh logo nặng hoặc đồng bộ GitHub ngay)');
  }
  paintConfig(settings);
  renderParticipants();
  renderSponsors();
  renderAdmTable();
  renderAdmSponsors();
  scheduleAutoSync();
}

function admRecalcAmount(){
  const a=Math.max(0,Number($('#admAdults').value)||0);
  const c=Math.max(0,Number($('#admChildren').value)||0);
  const total=a+c;
  const unit=Number(settings.fee)||400000;
  $('#admAutoHint').textContent=`(${total} × ${money(unit)})`;
  $('#admAmount').value=String(total*unit);
}

function resetAdmPartForm(){
  $('#admPartForm').reset();
  $('#admEditId').value='';
  $('#admAdults').value='1';
  $('#admChildren').value='0';
  admRecalcAmount();
  $('#admSavePartBtn').textContent='💾 Lưu căn hộ (Đã đóng)';
  $('#admCancelPartBtn').hidden=true;
}

function renderAdmTable(){
  const tb=$('#admPartTbody');
  if(!tb)return;
  if(!allParticipants.length){
    tb.innerHTML='<tr><td colspan="7" style="text-align:center;color:#8a7268;padding:18px">Chưa có căn hộ nào. Hãy nhập thủ công hoặc Up file CSV.</td></tr>';
    return;
  }
  tb.innerHTML=allParticipants.map((p,i)=>{
    if(!p.id)p.id=uid();
    return `<tr>
      <td>${i+1}</td>
      <td><b>${escapeHtml(p.apt)}</b></td>
      <td><b>${escapeHtml(p.name)}</b>${p.phone?`<div style="font-size:10px;color:#7a6760">${escapeHtml(p.phone)}</div>`:''}</td>
      <td>${p.attendees} (${p.adults} NL${p.children?`, ${p.children} TE`:''})</td>
      <td><b>${money(p.amount)}</b></td>
      <td><span class="status-pill status-paid">✓ Đã đóng</span></td>
      <td>
        <div class="adm-actions">
          <button class="adm-btn-sec adm-btn-sm" type="button" data-pact="edit" data-pid="${p.id}">Sửa</button>
          <button class="adm-btn-danger adm-btn-sm" type="button" data-pact="del" data-pid="${p.id}">Xóa</button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function renderAdmSponsors(){
  const grid=$('#admSponsorGrid');
  const cnt=$('#admSponsorCount');
  if(cnt)cnt.textContent=String(allSponsors.length);
  if(!grid)return;
  if(!allSponsors.length){
    grid.innerHTML='<p style="color:#8a7268;font-size:12px;margin:4px 0">Chưa có logo nhà tài trợ nào.</p>';
    return;
  }
  const sideMap={auto:'Tự động 2 bên',left:'Bên TRÁI',right:'Bên PHẢI'};
  grid.innerHTML=allSponsors.map((s,idx)=>`
    <div class="adm-s-card">
      <div class="adm-mini-orb">${s.logo?`<img src="${escapeHtml(s.logo)}" alt="${escapeHtml(s.name)}">`:'<span>🏮</span>'}</div>
      <div class="adm-s-meta">
        <strong>${escapeHtml(s.name)}</strong>
        <small>${sideMap[s.side||'auto']}${s.tier?' · '+escapeHtml(s.tier):''}</small>
        <div class="adm-actions">
          <button class="adm-btn-sec adm-btn-sm" type="button" data-sact="side" data-sidx="${idx}">⇄ Bên</button>
          <button class="adm-btn-sec adm-btn-sm" type="button" data-sact="edit" data-sidx="${idx}">Sửa</button>
          <button class="adm-btn-danger adm-btn-sm" type="button" data-sact="del" data-sidx="${idx}">Xóa</button>
        </div>
      </div>
    </div>
  `).join('');
}

function fillAdmConfigForm(){
  $('#admCDate').value=settings.event_date||'Thứ Bảy, 23/01/2027 (16 tháng Chạp)';
  $('#admCPlace').value=settings.event_place||'Nhà sinh hoạt cộng đồng Ecohome Nhơn Bình';
  $('#admCFee').value=String(Number(settings.fee)||400000);
  $('#admCBankId').value=settings.bank_id||'';
  $('#admCBankName').value=settings.bank_name||'';
  $('#admCBankAcc').value=settings.bank_account||'';
  $('#admCAccName').value=settings.account_name||'';
  $('#admCNotice').value=settings.notice||'';
  $('#admCNewPass').value='';
  fillGhConfigForm();
}

function openAdminPanel(){
  fillAdmConfigForm();
  resetAdmPartForm();
  renderAdmTable();
  renderAdmSponsors();
  $('#adminPanelModal').hidden=false;
}

$('#openAdminBtn')?.addEventListener('click',()=>{
  if(isAdminLogged()){
    openAdminPanel();
  }else{
    $('#adminLoginErr').hidden=true;
    $('#adminPassInput').value='';
    $('#adminLoginModal').hidden=false;
    setTimeout(()=>$('#adminPassInput').focus(),50);
  }
});

document.addEventListener('click',e=>{
  const closeBtn=e.target.closest('[data-close]');
  if(closeBtn){
    const id=closeBtn.dataset.close;
    const modal=document.getElementById(id);
    if(modal)modal.hidden=true;
  }
});

$('#adminLoginForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const pass=$('#adminPassInput').value.trim();
  if(pass===getAdminPass()){
    sessionStorage.setItem(SESSION_KEY,'1');
    $('#adminLoginModal').hidden=true;
    updateAdminBtnState();

function checkAdminHash(){
  if(location.hash==='#admin'){
    $('#openAdminBtn')?.click();
  }
}
addEventListener('hashchange',checkAdminHash);
setTimeout(checkAdminHash,150);

    openAdminPanel();
    admToast('Đăng nhập Quản trị thành công ✓');
  }else{
    $('#adminLoginErr').hidden=false;
  }
});

$('#admLogoutBtn')?.addEventListener('click',()=>{
  sessionStorage.removeItem(SESSION_KEY);
  $('#adminPanelModal').hidden=true;
  updateAdminBtnState();

function checkAdminHash(){
  if(location.hash==='#admin'){
    $('#openAdminBtn')?.click();
  }
}
addEventListener('hashchange',checkAdminHash);
setTimeout(checkAdminHash,150);

  admToast('Đã đăng xuất Quản trị');
});

$('#admTabs')?.addEventListener('click',e=>{
  const tab=e.target.closest('.adm-tab');
  if(!tab)return;
  const target=tab.dataset.tab;
  document.querySelectorAll('.adm-tab').forEach(x=>x.classList.toggle('active',x===tab));
  document.querySelectorAll('.adm-pane').forEach(x=>x.classList.toggle('active',x.dataset.pane===target));
});

$('#admAdults')?.addEventListener('input',admRecalcAmount);
$('#admChildren')?.addEventListener('input',admRecalcAmount);

$('#admPartForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const id=$('#admEditId').value.trim();
  const apt=$('#admApt').value.trim().toUpperCase();
  const name=$('#admName').value.trim();
  const phone=$('#admPhone').value.trim();
  const adults=Math.max(0,Number($('#admAdults').value)||0);
  const children=Math.max(0,Number($('#admChildren').value)||0);
  const attendees=Math.max(1,adults+children);
  const amount=Math.max(0,Number($('#admAmount').value)||0);
  const note=$('#admNote').value.trim();
  if(!apt||!name){admToast('Vui lòng nhập Mã căn hộ và Họ tên');return}
  const item={id:id||uid(),apt,name,phone,adults,children,attendees,paid:true,amount,note};
  if(id){
    const idx=allParticipants.findIndex(x=>x.id===id);
    if(idx>-1)allParticipants[idx]=item;
    admToast(`Đã cập nhật căn hộ ${apt} ✓`);
  }else{
    const dup=allParticipants.findIndex(x=>x.apt===apt);
    if(dup>-1){
      if(!confirm(`Căn hộ ${apt} đã có. Cập nhật đè thông tin mới?`))return;
      item.id=allParticipants[dup].id||uid();
      allParticipants[dup]=item;
    }else{
      allParticipants.unshift(item);
    }
    admToast(`Đã thêm căn hộ ${apt} ✓`);
  }
  saveAndRefreshLive();
  resetAdmPartForm();
  $('#admApt').focus();
});

$('#admCancelPartBtn')?.addEventListener('click',resetAdmPartForm);

$('#admPartTbody')?.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-pact]');
  if(!btn)return;
  const {pact,pid}=btn.dataset;
  const idx=allParticipants.findIndex(x=>x.id===pid);
  if(idx<0)return;
  const p=allParticipants[idx];
  if(pact==='del'){
    if(!confirm(`Xóa căn hộ ${p.apt} (${p.name})?`))return;
    allParticipants.splice(idx,1);
    saveAndRefreshLive();
    admToast(`Đã xóa căn hộ ${p.apt}`);
  }else if(pact==='edit'){
    $('#admEditId').value=p.id;
    $('#admApt').value=p.apt;
    $('#admName').value=p.name;
    $('#admPhone').value=p.phone||'';
    $('#admAdults').value=String(p.adults);
    $('#admChildren').value=String(p.children);
    $('#admAmount').value=String(p.amount);
    $('#admNote').value=p.note||'';
    $('#admSavePartBtn').textContent='💾 Cập nhật căn hộ';
    $('#admCancelPartBtn').hidden=false;
  }
});

// CSV Import / Export / Sample
function handleAdmCsv(file){
  if(!file)return;
  file.text().then(text=>{
    const items=parseCsvText(text).map(x=>Object.assign(normalizeItem(x),{id:uid()}));
    if(!items.length){alert('Không đọc được dòng dữ liệu hợp lệ trong file CSV.');return}
    const mode=$('#admCsvMode').value;
    if(mode==='replace'){
      if(allParticipants.length&&!confirm(`Thay thế toàn bộ ${allParticipants.length} căn hộ bằng ${items.length} căn hộ từ CSV?`))return;
      allParticipants=items;
    }else{
      for(const it of items){
        const dup=allParticipants.findIndex(x=>x.apt&&x.apt===it.apt);
        if(dup>-1)allParticipants[dup]=Object.assign(allParticipants[dup],it,{id:allParticipants[dup].id||uid()});
        else allParticipants.push(it);
      }
    }
    saveAndRefreshLive();
    admToast(`Đã nạp ${items.length} căn hộ từ file CSV ✓`);
  }).catch(err=>alert('Lỗi đọc CSV: '+err.message));
}

$('#admUploadCsvBtn')?.addEventListener('click',()=>$('#admCsvFile').click());
$('#admCsvFile')?.addEventListener('change',e=>{handleAdmCsv(e.target.files?.[0]);e.target.value=''});
const admDrop=$('#admCsvDrop');
if(admDrop){
  ['dragenter','dragover'].forEach(ev=>admDrop.addEventListener(ev,e=>{e.preventDefault();admDrop.classList.add('drag')}));
  ['dragleave','drop'].forEach(ev=>admDrop.addEventListener(ev,e=>{e.preventDefault();admDrop.classList.remove('drag')}));
  admDrop.addEventListener('drop',e=>handleAdmCsv(e.dataTransfer?.files?.[0]));
}

$('#admSampleCsvBtn')?.addEventListener('click',()=>{
  const unit=Number(settings.fee)||400000;
  const csv=[
    ['STT','Can ho','Ho ten dai dien','So dien thoai','Nguoi lon','Tre em','Tong nguoi','So tien','Trang thai','Ghi chu'],
    [1,'B1-0716','Phạm Văn Còn','0901234567',2,0,2,unit*2,'Đã đóng','Đăng ký 1 tiết mục hát'],
    [2,'B1-0708','Vũ Tuấn Anh','0907654321',1,0,1,unit,'Đã đóng','']
  ].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mau-danh-sach-tatnien-2027.csv';a.click();
  URL.revokeObjectURL(a.href);
});

$('#admExportCsvBtn')?.addEventListener('click',()=>{
  const lines=[['STT','Can ho','Ho ten dai dien','So dien thoai','Nguoi lon','Tre em','Tong nguoi','So tien','Trang thai','Ghi chu'].join(',')];
  allParticipants.forEach((p,i)=>{
    lines.push([i+1,p.apt,p.name,p.phone||'',p.adults,p.children,p.attendees,p.amount,'Đã đóng',p.note||''].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','));
  });
  const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='danh-sach-tatnien-2027.csv';a.click();
  URL.revokeObjectURL(a.href);
  admToast('Đã xuất file CSV ✓');
});

$('#admCopyZaloBtn')?.addEventListener('click',async()=>{
  let totalPeople=0,totalMoney=0;
  const lines=allParticipants.map((p,i)=>{
    totalPeople+=p.attendees;totalMoney+=p.amount;
    return `${i+1}. ${p.apt} - ${p.name} (${p.attendees} người - ${money(p.amount)}) ✅ Đã đóng${p.note?' - '+p.note:''}`;
  });
  const txt=`🧧 DANH SÁCH THAM GIA TẤT NIÊN ECOHOME 2027\n📅 ${settings.event_date}\n📍 ${settings.event_place}\n💰 Mức đóng: ${money(settings.fee)}/người\n-------------------------\n${lines.join('\n')||'Chưa có căn hộ nào.'}\n-------------------------\n📊 Tổng: ${allParticipants.length} căn hộ | ${totalPeople} người | Tổng thu: ${money(totalMoney)}`;
  await navigator.clipboard.writeText(txt);
  admToast('Đã sao chép báo cáo Zalo ✓');
});

// Sponsor Management
function compressAdmLogo(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Không đọc được ảnh'));
    reader.onload=()=>{
      const img=new Image();
      img.onerror=()=>reject(new Error('Ảnh không hợp lệ'));
      img.onload=()=>{
        const maxSide=240;
        const sc=Math.min(1,maxSide/Math.max(img.width||1,img.height||1));
        const cv=document.createElement('canvas');
        cv.width=Math.max(1,Math.round(img.width*sc));
        cv.height=Math.max(1,Math.round(img.height*sc));
        const ctx=cv.getContext('2d');
        ctx.clearRect(0,0,cv.width,cv.height);
        ctx.drawImage(img,0,0,cv.width,cv.height);
        let d=cv.toDataURL('image/webp',0.86);
        if(!d.startsWith('data:image/webp'))d=cv.toDataURL('image/png');
        resolve(d);
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function updateAdmSPreview(){
  const logo=admPendingLogo||$('#admSUrl').value.trim();
  const name=$('#admSName').value.trim()||'Xem trước lồng đèn nhà tài trợ';
  $('#admSPreviewOrb').innerHTML=logo?`<img src="${escapeHtml(logo)}" alt="${escapeHtml(name)}">`:'<span>🏮</span>';
  $('#admSPreviewName').textContent=name;
}

function resetAdmSForm(){
  $('#admSponsorForm').reset();
  $('#admSEditId').value='';
  admPendingLogo='';
  $('#admSaveSponsorBtn').textContent='🏮 Lưu logo nhà tài trợ';
  $('#admCancelSponsorBtn').hidden=true;
  updateAdmSPreview();
}

$('#admSFile')?.addEventListener('change',async e=>{
  const f=e.target.files?.[0];
  if(!f)return;
  try{
    admPendingLogo=await compressAdmLogo(f);
    $('#admSUrl').value='';
    updateAdmSPreview();
    admToast('Đã nạp & tối ưu logo ✓');
  }catch(err){alert(err.message)}
});
$('#admSUrl')?.addEventListener('input',()=>{admPendingLogo='';updateAdmSPreview()});
$('#admSName')?.addEventListener('input',updateAdmSPreview);
$('#admCancelSponsorBtn')?.addEventListener('click',resetAdmSForm);

$('#admSponsorForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const idxStr=$('#admSEditId').value.trim();
  const name=$('#admSName').value.trim();
  const logo=admPendingLogo||$('#admSUrl').value.trim();
  if(!name||!logo){admToast('Vui lòng nhập tên và chọn ảnh logo');return}
  const item={name,side:$('#admSSide').value,tier:$('#admSTier').value.trim(),url:$('#admSLink').value.trim(),logo};
  if(idxStr!==''){
    allSponsors[Number(idxStr)]=item;
    admToast(`Đã cập nhật logo ${name} ✓`);
  }else{
    allSponsors.push(item);
    admToast(`Đã thêm logo ${name} vào lồng đèn 2 bên ✓`);
  }
  saveAndRefreshLive();
  resetAdmSForm();
});

$('#admSponsorGrid')?.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-sact]');
  if(!btn)return;
  const {sact,sidx}=btn.dataset;
  const idx=Number(sidx);
  const s=allSponsors[idx];
  if(!s)return;
  if(sact==='del'){
    if(!confirm(`Xóa logo "${s.name}"?`))return;
    allSponsors.splice(idx,1);
    saveAndRefreshLive();
    admToast(`Đã xóa ${s.name}`);
  }else if(sact==='side'){
    const ord=['auto','left','right'];
    s.side=ord[(ord.indexOf(s.side||'auto')+1)%ord.length];
    saveAndRefreshLive();
    admToast(`Đã đổi vị trí ${s.name}`);
  }else if(sact==='edit'){
    $('#admSEditId').value=String(idx);
    $('#admSName').value=s.name;
    $('#admSSide').value=s.side||'auto';
    $('#admSTier').value=s.tier||'';
    $('#admSLink').value=s.url||'';
    if(s.logo.startsWith('data:')){admPendingLogo=s.logo;$('#admSUrl').value=''}
    else{admPendingLogo='';$('#admSUrl').value=s.logo}
    $('#admSaveSponsorBtn').textContent='💾 Cập nhật logo';
    $('#admCancelSponsorBtn').hidden=false;
    updateAdmSPreview();
  }
});

// Config & Export / Import JSON
$('#admConfigForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  settings.event_date=$('#admCDate').value.trim();
  settings.event_place=$('#admCPlace').value.trim();
  settings.fee=Math.max(0,Number($('#admCFee').value)||400000);
  settings.bank_id=$('#admCBankId').value.trim();
  settings.bank_name=$('#admCBankName').value.trim();
  settings.bank_account=$('#admCBankAcc').value.trim();
  settings.account_name=$('#admCAccName').value.trim();
  settings.notice=$('#admCNotice').value.trim();
  const newPass=$('#admCNewPass').value.trim();
  if(newPass){
    localStorage.setItem(PASS_KEY,newPass);
    $('#admCNewPass').value='';
  }
  saveGhConfigFromForm();
  saveAndRefreshLive();
  admToast('Đã lưu cấu hình chuyển khoản & đồng bộ ✓');
});

$('#admExportJsonTop')?.addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(buildFullPayload(),null,2)],{type:'application/json;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='participants.json';
  a.click();
  URL.revokeObjectURL(a.href);
  admToast('Đã xuất participants.json — tải lên thư mục tatnien-2027/ trên GitHub để công khai');
});

$('#admImportJsonBtn')?.addEventListener('click',()=>$('#admImportJsonFile').click());
$('#admImportJsonFile')?.addEventListener('change',async e=>{
  const f=e.target.files?.[0];
  if(!f)return;
  try{
    const j=JSON.parse(await f.text());
    if(j.config)settings=Object.assign(settings,j.config);
    if(Array.isArray(j.sponsors))allSponsors=j.sponsors.map(normalizeSponsor).filter(Boolean);
    const arr=Array.isArray(j)?j:(j.participants||j.list||[]);
    allParticipants=arr.map(x=>Object.assign(normalizeItem(x),{id:uid()})).filter(x=>x.apt||x.name);
    saveAndRefreshLive();
    fillAdmConfigForm();
    admToast(`Đã nạp ${allParticipants.length} căn hộ & ${allSponsors.length} logo ✓`);
  }catch(err){alert('File JSON không hợp lệ: '+err.message)}
  finally{e.target.value=''}
});

const SB_AUTO_KEY='tatnien_2027_sb_autosync';
let autoSyncTimer=null;

function isSbAutoSync(){
  return localStorage.getItem(SB_AUTO_KEY)!=='0';
}

function updateSbStatusBadge(msg,isWarn=false){
  const el=$('#admSyncStatus');
  if(!el)return;
  el.textContent=msg;
  el.classList.toggle('warn',isWarn);
}

function fillGhConfigForm(){
  if($('#admSbAutoSync'))$('#admSbAutoSync').checked=isSbAutoSync();
}

function saveGhConfigFromForm(){
  const on=Boolean($('#admSbAutoSync')?.checked);
  localStorage.setItem(SB_AUTO_KEY,on?'1':'0');
}

async function syncToSupabase(silent=false){
  const btns=[$('#admSyncSbTop'),$('#admSyncSbBtn')].filter(Boolean);
  btns.forEach(b=>{b.disabled=true;b.dataset.oldText=b.textContent;b.textContent='⏳ Đang đồng bộ...'});
  updateSbStatusBadge('Đang lưu lên Supabase...',true);

  try{
    const r=await fetch('/api/tatnien-sync',{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'X-Admin-Pass':getAdminPass()
      },
      body:JSON.stringify({payload:buildFullPayload()}),
      cache:'no-store'
    });
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||`Lỗi máy chủ (${r.status})`);
    const timeStr=new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
    updateSbStatusBadge(`Đã đồng bộ Supabase lúc ${timeStr} ✓`,false);
    admToast('⚡ Đã đồng bộ Supabase thành công ✓ (Mọi máy thấy ngay lập tức)');
    return true;
  }catch(err){
    updateSbStatusBadge('Lỗi đồng bộ Supabase',true);
    if(!silent)alert('Không thể đồng bộ Supabase: '+err.message+'\n\nKiểm tra đã chạy file SQL tạo bảng tatnien_2027_state trên Supabase và đã tải file api/tatnien-sync.js lên GitHub chưa.');
    else admToast('Lỗi đồng bộ Supabase: '+err.message);
    return false;
  }finally{
    btns.forEach(b=>{b.disabled=false;b.textContent=b.dataset.oldText||'☁️ Đồng bộ Supabase'});
  }
}

function scheduleAutoSync(){
  if(!isSbAutoSync())return;
  clearTimeout(autoSyncTimer);
  autoSyncTimer=setTimeout(()=>syncToSupabase(true),600);
}

$('#admSyncSbTop')?.addEventListener('click',()=>syncToSupabase(false));
$('#admSyncSbBtn')?.addEventListener('click',()=>{saveGhConfigFromForm();syncToSupabase(false)});
$('#admSbAutoSync')?.addEventListener('change',saveGhConfigFromForm);

updateAdminBtnState();

function checkAdminHash(){
  if(location.hash==='#admin'){
    $('#openAdminBtn')?.click();
  }
}
addEventListener('hashchange',checkAdminHash);
setTimeout(checkAdminHash,150);

    openAdminPanel();
    admToast('Đăng nhập Quản trị thành công ✓');
  }else{
    $('#adminLoginErr').hidden=false;
  }
});

$('#admLogoutBtn')?.addEventListener('click',()=>{
  sessionStorage.removeItem(SESSION_KEY);
  $('#adminPanelModal').hidden=true;
  updateAdminBtnState();

function checkAdminHash(){
  if(location.hash==='#admin'){
    $('#openAdminBtn')?.click();
  }
}
addEventListener('hashchange',checkAdminHash);
setTimeout(checkAdminHash,150);

  admToast('Đã đăng xuất Quản trị');
});

$('#admTabs')?.addEventListener('click',e=>{
  const tab=e.target.closest('.adm-tab');
  if(!tab)return;
  const target=tab.dataset.tab;
  document.querySelectorAll('.adm-tab').forEach(x=>x.classList.toggle('active',x===tab));
  document.querySelectorAll('.adm-pane').forEach(x=>x.classList.toggle('active',x.dataset.pane===target));
});

$('#admAdults')?.addEventListener('input',admRecalcAmount);
$('#admChildren')?.addEventListener('input',admRecalcAmount);

$('#admPartForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const id=$('#admEditId').value.trim();
  const apt=$('#admApt').value.trim().toUpperCase();
  const name=$('#admName').value.trim();
  const phone=$('#admPhone').value.trim();
  const adults=Math.max(0,Number($('#admAdults').value)||0);
  const children=Math.max(0,Number($('#admChildren').value)||0);
  const attendees=Math.max(1,adults+children);
  const amount=Math.max(0,Number($('#admAmount').value)||0);
  const note=$('#admNote').value.trim();
  if(!apt||!name){admToast('Vui lòng nhập Mã căn hộ và Họ tên');return}
  const item={id:id||uid(),apt,name,phone,adults,children,attendees,paid:true,amount,note};
  if(id){
    const idx=allParticipants.findIndex(x=>x.id===id);
    if(idx>-1)allParticipants[idx]=item;
    admToast(`Đã cập nhật căn hộ ${apt} ✓`);
  }else{
    const dup=allParticipants.findIndex(x=>x.apt===apt);
    if(dup>-1){
      if(!confirm(`Căn hộ ${apt} đã có. Cập nhật đè thông tin mới?`))return;
      item.id=allParticipants[dup].id||uid();
      allParticipants[dup]=item;
    }else{
      allParticipants.unshift(item);
    }
    admToast(`Đã thêm căn hộ ${apt} ✓`);
  }
  saveAndRefreshLive();
  resetAdmPartForm();
  $('#admApt').focus();
});

$('#admCancelPartBtn')?.addEventListener('click',resetAdmPartForm);

$('#admPartTbody')?.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-pact]');
  if(!btn)return;
  const {pact,pid}=btn.dataset;
  const idx=allParticipants.findIndex(x=>x.id===pid);
  if(idx<0)return;
  const p=allParticipants[idx];
  if(pact==='del'){
    if(!confirm(`Xóa căn hộ ${p.apt} (${p.name})?`))return;
    allParticipants.splice(idx,1);
    saveAndRefreshLive();
    admToast(`Đã xóa căn hộ ${p.apt}`);
  }else if(pact==='edit'){
    $('#admEditId').value=p.id;
    $('#admApt').value=p.apt;
    $('#admName').value=p.name;
    $('#admPhone').value=p.phone||'';
    $('#admAdults').value=String(p.adults);
    $('#admChildren').value=String(p.children);
    $('#admAmount').value=String(p.amount);
    $('#admNote').value=p.note||'';
    $('#admSavePartBtn').textContent='💾 Cập nhật căn hộ';
    $('#admCancelPartBtn').hidden=false;
  }
});

// CSV Import / Export / Sample
function handleAdmCsv(file){
  if(!file)return;
  file.text().then(text=>{
    const items=parseCsvText(text).map(x=>Object.assign(normalizeItem(x),{id:uid()}));
    if(!items.length){alert('Không đọc được dòng dữ liệu hợp lệ trong file CSV.');return}
    const mode=$('#admCsvMode').value;
    if(mode==='replace'){
      if(allParticipants.length&&!confirm(`Thay thế toàn bộ ${allParticipants.length} căn hộ bằng ${items.length} căn hộ từ CSV?`))return;
      allParticipants=items;
    }else{
      for(const it of items){
        const dup=allParticipants.findIndex(x=>x.apt&&x.apt===it.apt);
        if(dup>-1)allParticipants[dup]=Object.assign(allParticipants[dup],it,{id:allParticipants[dup].id||uid()});
        else allParticipants.push(it);
      }
    }
    saveAndRefreshLive();
    admToast(`Đã nạp ${items.length} căn hộ từ file CSV ✓`);
  }).catch(err=>alert('Lỗi đọc CSV: '+err.message));
}

$('#admUploadCsvBtn')?.addEventListener('click',()=>$('#admCsvFile').click());
$('#admCsvFile')?.addEventListener('change',e=>{handleAdmCsv(e.target.files?.[0]);e.target.value=''});
const admDrop=$('#admCsvDrop');
if(admDrop){
  ['dragenter','dragover'].forEach(ev=>admDrop.addEventListener(ev,e=>{e.preventDefault();admDrop.classList.add('drag')}));
  ['dragleave','drop'].forEach(ev=>admDrop.addEventListener(ev,e=>{e.preventDefault();admDrop.classList.remove('drag')}));
  admDrop.addEventListener('drop',e=>handleAdmCsv(e.dataTransfer?.files?.[0]));
}

$('#admSampleCsvBtn')?.addEventListener('click',()=>{
  const unit=Number(settings.fee)||400000;
  const csv=[
    ['STT','Can ho','Ho ten dai dien','So dien thoai','Nguoi lon','Tre em','Tong nguoi','So tien','Trang thai','Ghi chu'],
    [1,'B1-0716','Phạm Văn Còn','0901234567',2,0,2,unit*2,'Đã đóng','Đăng ký 1 tiết mục hát'],
    [2,'B1-0708','Vũ Tuấn Anh','0907654321',1,0,1,unit,'Đã đóng','']
  ].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mau-danh-sach-tatnien-2027.csv';a.click();
  URL.revokeObjectURL(a.href);
});

$('#admExportCsvBtn')?.addEventListener('click',()=>{
  const lines=[['STT','Can ho','Ho ten dai dien','So dien thoai','Nguoi lon','Tre em','Tong nguoi','So tien','Trang thai','Ghi chu'].join(',')];
  allParticipants.forEach((p,i)=>{
    lines.push([i+1,p.apt,p.name,p.phone||'',p.adults,p.children,p.attendees,p.amount,'Đã đóng',p.note||''].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','));
  });
  const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='danh-sach-tatnien-2027.csv';a.click();
  URL.revokeObjectURL(a.href);
  admToast('Đã xuất file CSV ✓');
});

$('#admCopyZaloBtn')?.addEventListener('click',async()=>{
  let totalPeople=0,totalMoney=0;
  const lines=allParticipants.map((p,i)=>{
    totalPeople+=p.attendees;totalMoney+=p.amount;
    return `${i+1}. ${p.apt} - ${p.name} (${p.attendees} người - ${money(p.amount)}) ✅ Đã đóng${p.note?' - '+p.note:''}`;
  });
  const txt=`🧧 DANH SÁCH THAM GIA TẤT NIÊN ECOHOME 2027\n📅 ${settings.event_date}\n📍 ${settings.event_place}\n💰 Mức đóng: ${money(settings.fee)}/người\n-------------------------\n${lines.join('\n')||'Chưa có căn hộ nào.'}\n-------------------------\n📊 Tổng: ${allParticipants.length} căn hộ | ${totalPeople} người | Tổng thu: ${money(totalMoney)}`;
  await navigator.clipboard.writeText(txt);
  admToast('Đã sao chép báo cáo Zalo ✓');
});

// Sponsor Management
function compressAdmLogo(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Không đọc được ảnh'));
    reader.onload=()=>{
      const img=new Image();
      img.onerror=()=>reject(new Error('Ảnh không hợp lệ'));
      img.onload=()=>{
        const maxSide=240;
        const sc=Math.min(1,maxSide/Math.max(img.width||1,img.height||1));
        const cv=document.createElement('canvas');
        cv.width=Math.max(1,Math.round(img.width*sc));
        cv.height=Math.max(1,Math.round(img.height*sc));
        const ctx=cv.getContext('2d');
        ctx.clearRect(0,0,cv.width,cv.height);
        ctx.drawImage(img,0,0,cv.width,cv.height);
        let d=cv.toDataURL('image/webp',0.86);
        if(!d.startsWith('data:image/webp'))d=cv.toDataURL('image/png');
        resolve(d);
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function updateAdmSPreview(){
  const logo=admPendingLogo||$('#admSUrl').value.trim();
  const name=$('#admSName').value.trim()||'Xem trước lồng đèn nhà tài trợ';
  $('#admSPreviewOrb').innerHTML=logo?`<img src="${escapeHtml(logo)}" alt="${escapeHtml(name)}">`:'<span>🏮</span>';
  $('#admSPreviewName').textContent=name;
}

function resetAdmSForm(){
  $('#admSponsorForm').reset();
  $('#admSEditId').value='';
  admPendingLogo='';
  $('#admSaveSponsorBtn').textContent='🏮 Lưu logo nhà tài trợ';
  $('#admCancelSponsorBtn').hidden=true;
  updateAdmSPreview();
}

$('#admSFile')?.addEventListener('change',async e=>{
  const f=e.target.files?.[0];
  if(!f)return;
  try{
    admPendingLogo=await compressAdmLogo(f);
    $('#admSUrl').value='';
    updateAdmSPreview();
    admToast('Đã nạp & tối ưu logo ✓');
  }catch(err){alert(err.message)}
});
$('#admSUrl')?.addEventListener('input',()=>{admPendingLogo='';updateAdmSPreview()});
$('#admSName')?.addEventListener('input',updateAdmSPreview);
$('#admCancelSponsorBtn')?.addEventListener('click',resetAdmSForm);

$('#admSponsorForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const idxStr=$('#admSEditId').value.trim();
  const name=$('#admSName').value.trim();
  const logo=admPendingLogo||$('#admSUrl').value.trim();
  if(!name||!logo){admToast('Vui lòng nhập tên và chọn ảnh logo');return}
  const item={name,side:$('#admSSide').value,tier:$('#admSTier').value.trim(),url:$('#admSLink').value.trim(),logo};
  if(idxStr!==''){
    allSponsors[Number(idxStr)]=item;
    admToast(`Đã cập nhật logo ${name} ✓`);
  }else{
    allSponsors.push(item);
    admToast(`Đã thêm logo ${name} vào lồng đèn 2 bên ✓`);
  }
  saveAndRefreshLive();
  resetAdmSForm();
});

$('#admSponsorGrid')?.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-sact]');
  if(!btn)return;
  const {sact,sidx}=btn.dataset;
  const idx=Number(sidx);
  const s=allSponsors[idx];
  if(!s)return;
  if(sact==='del'){
    if(!confirm(`Xóa logo "${s.name}"?`))return;
    allSponsors.splice(idx,1);
    saveAndRefreshLive();
    admToast(`Đã xóa ${s.name}`);
  }else if(sact==='side'){
    const ord=['auto','left','right'];
    s.side=ord[(ord.indexOf(s.side||'auto')+1)%ord.length];
    saveAndRefreshLive();
    admToast(`Đã đổi vị trí ${s.name}`);
  }else if(sact==='edit'){
    $('#admSEditId').value=String(idx);
    $('#admSName').value=s.name;
    $('#admSSide').value=s.side||'auto';
    $('#admSTier').value=s.tier||'';
    $('#admSLink').value=s.url||'';
    if(s.logo.startsWith('data:')){admPendingLogo=s.logo;$('#admSUrl').value=''}
    else{admPendingLogo='';$('#admSUrl').value=s.logo}
    $('#admSaveSponsorBtn').textContent='💾 Cập nhật logo';
    $('#admCancelSponsorBtn').hidden=false;
    updateAdmSPreview();
  }
});

// Config & Export / Import JSON
$('#admConfigForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  settings.event_date=$('#admCDate').value.trim();
  settings.event_place=$('#admCPlace').value.trim();
  settings.fee=Math.max(0,Number($('#admCFee').value)||400000);
  settings.bank_id=$('#admCBankId').value.trim();
  settings.bank_name=$('#admCBankName').value.trim();
  settings.bank_account=$('#admCBankAcc').value.trim();
  settings.account_name=$('#admCAccName').value.trim();
  settings.notice=$('#admCNotice').value.trim();
  const newPass=$('#admCNewPass').value.trim();
  if(newPass){
    localStorage.setItem(PASS_KEY,newPass);
    $('#admCNewPass').value='';
  }
  saveGhConfigFromForm();
  saveAndRefreshLive();
  admToast('Đã lưu cấu hình chuyển khoản & đồng bộ ✓');
});

$('#admExportJsonTop')?.addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(buildFullPayload(),null,2)],{type:'application/json;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='participants.json';
  a.click();
  URL.revokeObjectURL(a.href);
  admToast('Đã xuất participants.json — tải lên thư mục tatnien-2027/ trên GitHub để công khai');
});

$('#admImportJsonBtn')?.addEventListener('click',()=>$('#admImportJsonFile').click());
$('#admImportJsonFile')?.addEventListener('change',async e=>{
  const f=e.target.files?.[0];
  if(!f)return;
  try{
    const j=JSON.parse(await f.text());
    if(j.config)settings=Object.assign(settings,j.config);
    if(Array.isArray(j.sponsors))allSponsors=j.sponsors.map(normalizeSponsor).filter(Boolean);
    const arr=Array.isArray(j)?j:(j.participants||j.list||[]);
    allParticipants=arr.map(x=>Object.assign(normalizeItem(x),{id:uid()})).filter(x=>x.apt||x.name);
    saveAndRefreshLive();
    fillAdmConfigForm();
    admToast(`Đã nạp ${allParticipants.length} căn hộ & ${allSponsors.length} logo ✓`);
  }catch(err){alert('File JSON không hợp lệ: '+err.message)}
  finally{e.target.value=''}
});

const GH_KEY='tatnien_2027_gh_cfg';
let autoSyncTimer=null;

function getGhConfig(){
  try{
    const raw=localStorage.getItem(GH_KEY);
    if(raw)return Object.assign({repo:'consrv1-alt/HNNCC-ECOHOME-V2',branch:'main',path:'tatnien-2027/participants.json',token:'',autoSync:true},JSON.parse(raw));
  }catch(_){}
  return {repo:'consrv1-alt/HNNCC-ECOHOME-V2',branch:'main',path:'tatnien-2027/participants.json',token:'',autoSync:true};
}

function updateGhStatusBadge(customMsg,isWarn=false){
  const el=$('#admSyncStatus');
  if(!el)return;
  if(customMsg){
    el.textContent=customMsg;
    el.classList.toggle('warn',isWarn);
    return;
  }
  const gh=getGhConfig();
  if(gh.token){
    el.textContent='Sẵn sàng đồng bộ 1 chạm ✓';
    el.classList.remove('warn');
  }else{
    el.textContent='Chưa dán GitHub Token';
    el.classList.add('warn');
  }
}

function fillGhConfigForm(){
  const gh=getGhConfig();
  if($('#admGhRepo'))$('#admGhRepo').value=gh.repo||'consrv1-alt/HNNCC-ECOHOME-V2';
  if($('#admGhBranch'))$('#admGhBranch').value=gh.branch||'main';
  if($('#admGhPath'))$('#admGhPath').value=gh.path||'tatnien-2027/participants.json';
  if($('#admGhToken'))$('#admGhToken').value=gh.token||'';
  if($('#admGhAutoSync'))$('#admGhAutoSync').checked=gh.autoSync!==false;
  updateGhStatusBadge();
}

function saveGhConfigFromForm(){
  const gh={
    repo:($('#admGhRepo')?.value||'consrv1-alt/HNNCC-ECOHOME-V2').trim(),
    branch:($('#admGhBranch')?.value||'main').trim(),
    path:($('#admGhPath')?.value||'tatnien-2027/participants.json').trim().replace(/^\//,''),
    token:($('#admGhToken')?.value||'').trim(),
    autoSync:Boolean($('#admGhAutoSync')?.checked)
  };
  localStorage.setItem(GH_KEY,JSON.stringify(gh));
  updateGhStatusBadge();
  return gh;
}

function toBase64Utf8(str){
  const bytes=new TextEncoder().encode(str);
  let bin='';
  for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);
  return btoa(bin);
}

async function syncToGithub(silent=false){
  const gh=getGhConfig();
  if(!gh.token){
    if(!silent){
      // Mở thẳng Tab Cài đặt để dán Token
      document.querySelectorAll('.adm-tab').forEach(x=>x.classList.toggle('active',x.dataset.tab==='config'));
      document.querySelectorAll('.adm-pane').forEach(x=>x.classList.toggle('active',x.dataset.pane==='config'));
      $('#admGhToken')?.focus();
      admToast('Vui lòng dán GitHub Token 1 lần trong tab Cài đặt để bật đồng bộ 1 chạm');
    }
    return false;
  }

  const btns=[$('#admSyncGithubTop'),$('#admSyncGithubBtn')].filter(Boolean);
  btns.forEach(b=>{b.disabled=true;b.dataset.oldText=b.textContent;b.textContent='⏳ Đang đồng bộ...'});
  updateGhStatusBadge('Đang đẩy dữ liệu lên GitHub...',true);

  try{
    const apiUrl=`https://api.github.com/repos/${gh.repo}/contents/${gh.path}`;
    const headers={
      'Authorization':`Bearer ${gh.token}`,
      'Accept':'application/vnd.github+json',
      'X-GitHub-Api-Version':'2022-11-28'
    };

    // 1. Lấy SHA hiện tại của file (nếu đã tồn tại)
    let sha=undefined;
    const getRes=await fetch(`${apiUrl}?ref=${encodeURIComponent(gh.branch)}&t=${Date.now()}`,{headers,cache:'no-store'});
    if(getRes.ok){
      const cur=await getRes.json();
      sha=cur.sha;
    }else if(getRes.status!==404){
      const errJ=await getRes.json().catch(()=>({}));
      throw new Error(errJ.message||`Lỗi đọc GitHub (${getRes.status})`);
    }

    // 2. Ghi đè file participants.json
    const jsonStr=JSON.stringify(buildFullPayload(),null,2);
    const putBody={
      message:`Cap nhat du lieu Tat Nien 2027 (${new Date().toLocaleString('vi-VN')})`,
      content:toBase64Utf8(jsonStr),
      branch:gh.branch
    };
    if(sha)putBody.sha=sha;

    const putRes=await fetch(apiUrl,{
      method:'PUT',
      headers:Object.assign({},headers,{'Content-Type':'application/json'}),
      body:JSON.stringify(putBody)
    });
    if(!putRes.ok){
      const errJ=await putRes.json().catch(()=>({}));
      throw new Error(errJ.message||`Lỗi ghi GitHub (${putRes.status})`);
    }

    const timeStr=new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
    updateGhStatusBadge(`Đã đồng bộ lúc ${timeStr} ✓`,false);
    admToast('☁️ Đồng bộ 1 chạm lên GitHub thành công ✓ (Web tự cập nhật sau ~30 giây)');
    return true;
  }catch(err){
    updateGhStatusBadge('Lỗi đồng bộ — kiểm tra lại Token',true);
    if(!silent)alert('Không thể đồng bộ lên GitHub: '+err.message+'\n\nKiểm tra lại GitHub Token (cần quyền Contents: Read & Write) hoặc bấm Tải JSON để tải thủ công.');
    else admToast('Lỗi tự động đồng bộ: '+err.message);
    return false;
  }finally{
    btns.forEach(b=>{b.disabled=false;b.textContent=b.dataset.oldText||'☁️ Đồng bộ 1 chạm'});
  }
}

function scheduleAutoSync(){
  const gh=getGhConfig();
  if(!gh.token||!gh.autoSync)return;
  clearTimeout(autoSyncTimer);
  autoSyncTimer=setTimeout(()=>syncToGithub(true),900);
}

$('#admSyncGithubTop')?.addEventListener('click',()=>syncToGithub(false));
$('#admSyncGithubBtn')?.addEventListener('click',()=>{saveGhConfigFromForm();syncToGithub(false)});

updateAdminBtnState();

function checkAdminHash(){
  if(location.hash==='#admin'){
    $('#openAdminBtn')?.click();
  }
}
addEventListener('hashchange',checkAdminHash);
setTimeout(checkAdminHash,150);

