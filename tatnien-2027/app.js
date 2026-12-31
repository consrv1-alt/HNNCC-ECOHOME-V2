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

    // 1. Đọc từ file participants.json
    try{
      const r=await fetch('./participants.json?t='+Date.now(),{cache:'no-store'});
      if(r.ok){
        const j=await r.json();
        if(j&&j.updated_at)remoteTime=Date.parse(j.updated_at)||0;
        if(j&&j.config)cfg=j.config;
        if(j&&Array.isArray(j.sponsors)&&j.sponsors.length)sponsors=j.sponsors;
        const arr=Array.isArray(j)?j:(j.participants||j.list);
        if(Array.isArray(arr)&&arr.length)list=arr;
      }
    }catch(_){}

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
        if((useLocal||!list)&&Array.isArray(saved?.participants)&&saved.participants.length)list=saved.participants;
        if((useLocal||!sponsors)&&Array.isArray(saved?.sponsors)&&saved.sponsors.length)sponsors=saved.sponsors;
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
