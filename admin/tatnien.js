const $=s=>document.querySelector(s);
const LS_KEY='tatnien_2027_manual_data';
const TOKEN_KEY='tatnien_2027_admin_token';

const defaultState=()=>({
  updated_at:new Date().toISOString(),
  config:{
    event_date:'Thứ Bảy, 23/01/2027 (16 tháng Chạp)',
    event_place:'Nhà sinh hoạt cộng đồng Ecohome Nhơn Bình',
    fee:400000,
    bank_id:'',
    bank_name:'',
    bank_account:'',
    account_name:'',
    notice:'Mức đóng góp 400.000 đồng/người, cộng với tài trợ và đóng góp tự nguyện (thu – chi công khai minh bạch).'
  },
  participants:[],
  sponsors:[]
});

let state=defaultState();

const money=n=>new Intl.NumberFormat('vi-VN').format(Number(n)||0)+' đ';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stripVN=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
const uid=()=>'p_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6);
const feePerPerson=()=>Math.max(0,Number(state.config.fee)||400000);

function toast(msg){
  const el=$('#toast');
  el.textContent=msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t=setTimeout(()=>el.classList.remove('show'),3000);
}

function saveLocal(){
  state.updated_at=new Date().toISOString();
  localStorage.setItem(LS_KEY,JSON.stringify(state));
}

function normalizeRow(x){
  const adults=Math.max(0,Number(x.adults??0)||0);
  const children=Math.max(0,Number(x.children??0)||0);
  const attendees=Math.max(adults+children,Number(x.attendees??0)||0,1);
  const status='paid';
  const defaultAmt=attendees*feePerPerson();
  const hasAmt=x.amount!==undefined&&x.amount!==null&&String(x.amount).trim()!=='';
  const amount=hasAmt?Math.max(0,Number(String(x.amount).replace(/[^0-9]/g,''))||0):defaultAmt;
  return {
    id:x.id||uid(),
    apartment_code:String(x.apartment_code||x.apartment||'').trim().toUpperCase(),
    full_name:String(x.full_name||x.name||'').trim(),
    phone:String(x.phone||'').trim(),
    adults:adults||attendees,
    children,
    attendees,
    payment_status:status,
    amount,
    note:String(x.note||'').trim(),
    updated_at:x.updated_at||new Date().toISOString()
  };
}

function fillConfigForm(){
  const c=state.config;
  $('#cDate').value=c.event_date||'Thứ Bảy, 23/01/2027 (16 tháng Chạp)';
  $('#cPlace').value=c.event_place||'Nhà sinh hoạt cộng đồng Ecohome Nhơn Bình';
  $('#cFee').value=c.fee??400000;
  $('#cBankId').value=c.bank_id||'';
  $('#cBankName').value=c.bank_name||'';
  $('#cBankAcc').value=c.bank_account||'';
  $('#cAccName').value=c.account_name||'';
  $('#cNotice').value=c.notice||'';
  $('#cToken').value=localStorage.getItem(TOKEN_KEY)||'';
  $('#syncState').textContent=`${money(feePerPerson())} / người`;
}

function recalcFormAmount(){
  const adults=Math.max(0,Number($('#fAdults').value)||0);
  const children=Math.max(0,Number($('#fChildren').value)||0);
  const total=adults+children;
  const unit=feePerPerson();
  $('#fAutoHint').textContent=`(${total} người × ${money(unit)})`;
  $('#fAmount').value=String(total*unit);
}

function renderStats(){
  let adults=0,children=0,paid=0,totalMoney=0;
  for(const p of state.participants){
    adults+=Number(p.adults)||0;
    children+=Number(p.children)||0;
    paid++;
    totalMoney+=Number(p.amount)||0;
  }
  $('#stApts').textContent=String(state.participants.length);
  $('#stPeople').textContent=String(adults+children);
  $('#stSplit').textContent=`${adults} người lớn · ${children} trẻ em`;
  $('#stPaid').textContent=String(paid);
  $('#stMoney').textContent=money(totalMoney);
}

function renderTable(){
  renderStats();
  const q=($('#filterSearch').value||'').trim().toLowerCase();
  const rows=state.participants.filter(p=>{
    if(q){
      const hay=`${p.apartment_code} ${p.full_name} ${p.phone} ${p.note}`.toLowerCase();
      if(!hay.includes(q))return false;
    }
    return true;
  });

  const tb=$('#adminTableBody');
  if(!rows.length){
    tb.innerHTML='<tr><td colspan="8" style="text-align:center;color:#887d75;padding:24px">Không có căn hộ nào phù hợp.</td></tr>';
    return;
  }

  tb.innerHTML=rows.map((p,i)=>{
    return `<tr>
      <td>${i+1}</td>
      <td><strong>${esc(p.apartment_code)}</strong></td>
      <td><strong>${esc(p.full_name)}</strong>${p.phone?`<small>${esc(p.phone)}</small>`:''}</td>
      <td><strong>${p.attendees} người</strong><small>${p.adults} NL · ${p.children} TE</small></td>
      <td><strong>${money(p.amount)}</strong></td>
      <td><span class="pill paid">Đã đóng</span></td>
      <td>${esc(p.note||'—')}</td>
      <td>
        <div class="row-actions">
          <button class="secondary" type="button" data-act="edit" data-id="${p.id}">Sửa</button>
          <button class="secondary danger" type="button" data-act="del" data-id="${p.id}">Xóa</button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function resetForm(){
  $('#participantForm').reset();
  $('#editId').value='';
  $('#fAdults').value='1';
  $('#fChildren').value='0';
  $('#fStatus').value='Đã đóng';
  recalcFormAmount();
  $('#formModeTitle').textContent='➕ Nhập thủ công căn hộ tham gia';
  $('#saveParticipantBtn').textContent='💾 Lưu căn hộ vào danh sách';
  $('#cancelEditBtn').hidden=true;
}

$('#fAdults').addEventListener('input',recalcFormAmount);
$('#fChildren').addEventListener('input',recalcFormAmount);

$('#participantForm').addEventListener('submit',e=>{
  e.preventDefault();
  const id=$('#editId').value.trim();
  const item=normalizeRow({
    id:id||undefined,
    apartment_code:$('#fApt').value,
    full_name:$('#fName').value,
    phone:$('#fPhone').value,
    adults:$('#fAdults').value,
    children:$('#fChildren').value,
    payment_status:'paid',
    amount:$('#fAmount').value,
    note:$('#fNote').value
  });
  if(!item.apartment_code||!item.full_name){
    toast('Vui lòng nhập đầy đủ Mã căn hộ và Họ tên');
    return;
  }
  if(id){
    const idx=state.participants.findIndex(x=>x.id===id);
    if(idx>-1)state.participants[idx]=item;
    toast(`Đã cập nhật căn hộ ${item.apartment_code}`);
  }else{
    const dup=state.participants.findIndex(x=>x.apartment_code===item.apartment_code);
    if(dup>-1){
      if(!confirm(`Căn hộ ${item.apartment_code} đã có trong danh sách. Bạn muốn cập nhật đè thông tin mới không?`))return;
      item.id=state.participants[dup].id;
      state.participants[dup]=item;
      toast(`Đã cập nhật căn hộ ${item.apartment_code}`);
    }else{
      state.participants.unshift(item);
      toast(`Đã thêm căn hộ ${item.apartment_code}`);
    }
  }
  saveLocal();
  renderTable();
  resetForm();
  $('#fApt').focus();
});

$('#cancelEditBtn').addEventListener('click',resetForm);

$('#adminTableBody').addEventListener('click',e=>{
  const btn=e.target.closest('button[data-act]');
  if(!btn)return;
  const {act,id}=btn.dataset;
  const idx=state.participants.findIndex(x=>x.id===id);
  if(idx<0)return;
  const p=state.participants[idx];

  if(act==='del'){
    if(!confirm(`Xóa căn hộ ${p.apartment_code} (${p.full_name}) khỏi danh sách?`))return;
    state.participants.splice(idx,1);
    saveLocal();
    renderTable();
    toast(`Đã xóa căn hộ ${p.apartment_code}`);
  }else if(act==='edit'){
    $('#editId').value=p.id;
    $('#fApt').value=p.apartment_code;
    $('#fName').value=p.full_name;
    $('#fPhone').value=p.phone||'';
    $('#fAdults').value=String(p.adults);
    $('#fChildren').value=String(p.children);
    $('#fStatus').value='Đã đóng';
    $('#fAmount').value=String(p.amount);
    $('#fAutoHint').textContent=`(${p.attendees} người × ${money(feePerPerson())})`;
    $('#formModeTitle').textContent=`✏️ Đang sửa căn hộ ${p.apartment_code}`;
    $('#saveParticipantBtn').textContent='💾 Cập nhật thông tin';
    $('#cancelEditBtn').hidden=false;
    $('#manualEntryCard').scrollIntoView({behavior:'smooth'});
  }
});

// Bộ phân tích file CSV chuẩn (hỗ trợ dấu phẩy, chấm phẩy, tiếng Việt có dấu/không dấu, ngoặc kép)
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
  if(!rows.length)return [];

  const firstCols=rows[0].map(stripVN);
  const hasHeader=firstCols.some(h=>['can ho','ma can','ho ten','dai dien','nguoi lon','so tien','apartment','name'].some(k=>h.includes(k)));
  const startRow=hasHeader?1:0;

  const idxOf=keys=>hasHeader?firstCols.findIndex(h=>keys.some(k=>h.includes(k))):-1;
  const iApt=idxOf(['can ho','ma can','apartment','apt']);
  const iName=idxOf(['ho ten','ho va ten','dai dien','ten','full_name','name']);
  const iPhone=idxOf(['sdt','dien thoai','so dien thoai','phone']);
  const iAdults=idxOf(['nguoi lon','adult']);
  const iChildren=idxOf(['tre em','child']);
  const iTotal=idxOf(['tong nguoi','so nguoi','attendee']);
  const iAmt=idxOf(['so tien','tien','amount','dong gop']);
  const iStatus=idxOf(['trang thai','status']);
  const iNote=idxOf(['ghi chu','note']);

  const parsed=[];
  for(let r=startRow;r<rows.length;r++){
    const cols=rows[r];
    if(!cols||cols.every(c=>!c))continue;
    let apt,name,phone,adults,children,total,amt,status,note;
    if(hasHeader){
      apt=iApt>=0?cols[iApt]:'';
      name=iName>=0?cols[iName]:'';
      phone=iPhone>=0?cols[iPhone]:'';
      adults=iAdults>=0?Number(cols[iAdults])||0:0;
      children=iChildren>=0?Number(cols[iChildren])||0:0;
      total=iTotal>=0?Number(cols[iTotal])||0:(adults+children);
      if(!adults&&!children)adults=total||1;
      amt=iAmt>=0?cols[iAmt]:'';
      status=iStatus>=0?cols[iStatus]:'paid';
      note=iNote>=0?cols[iNote]:'';
    }else{
      apt=cols[0]||'';
      name=cols[1]||'';
      phone=cols[2]||'';
      adults=Number(cols[3])||1;
      children=Number(cols[4])||0;
      total=adults+children;
      amt=cols[5]??'';
      status=cols[6]||'paid';
      note=cols[7]||'';
    }
    if(!apt&&!name)continue;
    parsed.push(normalizeRow({
      apartment_code:apt,
      full_name:name,
      phone,
      adults,
      children,
      attendees:Math.max(adults+children,total,1),
      amount:amt,
      payment_status:status,
      note
    }));
  }
  return parsed;
}

function handleCsvFile(file){
  if(!file)return;
  file.text().then(text=>{
    const items=parseCsvText(text);
    if(!items.length){
      alert('Không đọc được dòng dữ liệu hợp lệ nào trong file CSV. Hãy tải file CSV mẫu để kiểm tra cấu trúc cột.');
      return;
    }
    const mode=$('#csvImportMode').value;
    if(mode==='replace'){
      if(state.participants.length&&!confirm(`Thay thế toàn bộ ${state.participants.length} căn hộ hiện tại bằng ${items.length} căn hộ từ file CSV?`))return;
      state.participants=items;
      toast(`Đã nạp mới ${items.length} căn hộ từ file CSV ✓`);
    }else{
      let added=0,updated=0;
      for(const item of items){
        const dup=state.participants.findIndex(x=>x.apartment_code&&x.apartment_code===item.apartment_code);
        if(dup>-1){
          state.participants[dup]=Object.assign(state.participants[dup],item,{id:state.participants[dup].id});
          updated++;
        }else{
          state.participants.push(item);
          added++;
        }
      }
      toast(`Đã nhập CSV: thêm mới ${added}, cập nhật ${updated} căn hộ ✓`);
    }
    saveLocal();
    renderTable();
  }).catch(err=>{
    alert('Lỗi đọc file CSV: '+err.message);
  });
}

$('#uploadCsvBtn').addEventListener('click',()=>$('#importCsvFile').click());
$('#importCsvFile').addEventListener('change',e=>{
  const file=e.target.files?.[0];
  handleCsvFile(file);
  e.target.value='';
});

const dropZone=$('#csvDropZone');
['dragenter','dragover'].forEach(ev=>dropZone.addEventListener(ev,e=>{e.preventDefault();dropZone.classList.add('drag')}));
['dragleave','drop'].forEach(ev=>dropZone.addEventListener(ev,e=>{e.preventDefault();dropZone.classList.remove('drag')}));
dropZone.addEventListener('drop',e=>{
  const file=e.dataTransfer?.files?.[0];
  if(file)handleCsvFile(file);
});

$('#downloadCsvSampleBtn').addEventListener('click',()=>{
  const unit=feePerPerson();
  const sample=[
    ['STT','Can ho','Ho ten dai dien','So dien thoai','Nguoi lon','Tre em','Tong nguoi','So tien','Trang thai','Ghi chu'],
    [1,'B1-0716','Phạm Văn Còn','0901234567',2,0,2,unit*2,'Đã đóng','Đăng ký 1 tiết mục hát'],
    [2,'B1-0708','Vũ Tuấn Anh','0907654321',1,0,1,unit,'Đã đóng','']
  ].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob=new Blob(['\ufeff'+sample],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='mau-danh-sach-tatnien-2027.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Đã tải file CSV mẫu ✓');
});

$('#bulkAddBtn').addEventListener('click',()=>{
  const raw=($('#bulkInput').value||'').trim();
  if(!raw){toast('Chưa có dữ liệu để thêm');return}
  const unit=feePerPerson();
  let added=0;
  for(const line of raw.split(/\r?\n/)){
    const t=line.trim();
    if(!t)continue;
    const parts=t.split(/[|\t,;]+/).map(s=>s.trim());
    if(parts.length<2)continue;
    const apt=parts[0].toUpperCase();
    const name=parts[1];
    const adults=parts[2]!==undefined&&parts[2]!==''?Number(parts[2]):1;
    const children=parts[3]!==undefined&&parts[3]!==''?Number(parts[3]):0;
    const total=Math.max(1,adults+children);
    const amt=parts[4]!==undefined&&parts[4]!==''?Number(parts[4].replace(/[^0-9]/g,'')):(total*unit);
    const note=parts[5]||'';
    const item=normalizeRow({
      apartment_code:apt,
      full_name:name,
      adults,
      children,
      attendees:total,
      payment_status:'paid',
      amount:amt,
      note
    });
    const dup=state.participants.findIndex(x=>x.apartment_code===apt);
    if(dup>-1)state.participants[dup]=Object.assign(state.participants[dup],item,{id:state.participants[dup].id});
    else state.participants.push(item);
    added++;
  }
  if(added>0){
    saveLocal();
    renderTable();
    $('#bulkInput').value='';
    toast(`Đã nhập thành công ${added} căn hộ`);
  }else{
    toast('Không đọc được dòng hợp lệ nào');
  }
});

$('#configForm').addEventListener('submit',e=>{
  e.preventDefault();
  state.config={
    event_date:$('#cDate').value.trim(),
    event_place:$('#cPlace').value.trim(),
    fee:Math.max(0,Number($('#cFee').value)||400000),
    bank_id:$('#cBankId').value.trim(),
    bank_name:$('#cBankName').value.trim(),
    bank_account:$('#cBankAcc').value.trim(),
    account_name:$('#cAccName').value.trim(),
    notice:$('#cNotice').value.trim()
  };
  const tk=$('#cToken').value.trim();
  if(tk)localStorage.setItem(TOKEN_KEY,tk);
  else localStorage.removeItem(TOKEN_KEY);
  saveLocal();
  fillConfigForm();
  recalcFormAmount();
  renderStats();
  toast('Đã lưu cấu hình chuyển khoản (400.000đ/người)');
});

function buildPublicPayload(){
  return {
    updated_at:new Date().toISOString(),
    config:state.config,
    sponsors:state.sponsors.map(s=>({
      name:s.name,
      side:s.side||'auto',
      tier:s.tier||'',
      url:s.url||'',
      logo:s.logo||''
    })),
    participants:state.participants.map(p=>({
      apartment_code:p.apartment_code,
      full_name:p.full_name,
      adults:p.adults,
      children:p.children,
      attendees:p.attendees,
      payment_status:p.payment_status,
      amount:p.amount,
      note:p.note
    }))
  };
}

$('#exportJsonBtn').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(buildPublicPayload(),null,2)],{type:'application/json;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='participants.json';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Đã xuất file participants.json (tải lên thư mục gốc web để công khai)');
});

$('#importJsonBtn').addEventListener('click',()=>$('#importJsonFile').click());
$('#importJsonFile').addEventListener('change',async e=>{
  const file=e.target.files?.[0];
  if(!file)return;
  try{
    const j=JSON.parse(await file.text());
    if(j.config)state.config=Object.assign(state.config,j.config);
    if(Array.isArray(j.sponsors))state.sponsors=j.sponsors.map(normalizeSponsor).filter(Boolean);
    const arr=Array.isArray(j)?j:(j.participants||j.list||[]);
    state.participants=arr.map(normalizeRow).filter(x=>x.apartment_code||x.full_name);
    saveLocal();
    fillConfigForm();
    renderTable();
    renderSponsorsAdmin();
    toast(`Đã nạp ${state.participants.length} căn hộ từ file JSON`);
  }catch(err){
    alert('File JSON không hợp lệ: '+err.message);
  }finally{
    e.target.value='';
  }
});

$('#exportCsvBtn').addEventListener('click',()=>{
  const headers=['STT','Can ho','Ho ten dai dien','So dien thoai','Nguoi lon','Tre em','Tong nguoi','So tien','Trang thai','Ghi chu'];
  const lines=[headers.join(',')];
  state.participants.forEach((p,i)=>{
    const row=[
      i+1,p.apartment_code,p.full_name,p.phone||'',p.adults,p.children,p.attendees,p.amount,
      'Đã đóng',p.note||''
    ].map(v=>`"${String(v).replace(/"/g,'""')}"`);
    lines.push(row.join(','));
  });
  const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='danh-sach-tatnien-2027.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Đã xuất file CSV ✓');
});

$('#copyZaloBtn').addEventListener('click',async()=>{
  let totalPeople=0,paidCount=0,totalMoney=0;
  const lines=state.participants.map((p,i)=>{
    totalPeople+=p.attendees;
    paidCount++;totalMoney+=p.amount;
    const tick='✅ Đã đóng';
    return `${i+1}. ${p.apartment_code} - ${p.full_name} (${p.attendees} người - ${money(p.amount)}) ${tick}${p.note?' - '+p.note:''}`;
  });
  const txt=`🧧 DANH SÁCH THAM GIA TẤT NIÊN ECOHOME 2027\n📅 ${state.config.event_date}\n📍 ${state.config.event_place}\n💰 Mức đóng: ${money(feePerPerson())}/người\n-------------------------\n${lines.join('\n')||'Chưa có căn hộ nào.'}\n-------------------------\n📊 Tổng: ${state.participants.length} căn hộ | ${totalPeople} người | Đã đóng: ${paidCount} hộ (${money(totalMoney)})`;
  await navigator.clipboard.writeText(txt);
  toast('Đã sao chép danh sách định dạng Zalo ✓');
});

$('#syncServerBtn').addEventListener('click',async()=>{
  const btn=$('#syncServerBtn');
  btn.disabled=true;
  try{
    const token=$('#cToken').value.trim();
    const r=await fetch('/api/tatnien',{
      method:'POST',
      headers:{'Content-Type':'application/json',...(token?{'Authorization':'Bearer '+token}:{})},
      body:JSON.stringify({action:'admin_sync_manual',data:buildPublicPayload()}),
      cache:'no-store'
    });
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw Error(j.error||'Máy chủ chưa hỗ trợ action admin_sync_manual — hãy dùng nút Xuất participants.json');
    $('#syncState').textContent='Đã đồng bộ máy chủ ✓';
    toast('Đồng bộ lên máy chủ thành công ✓');
  }catch(err){
    toast(err.message);
  }finally{
    btn.disabled=false;
  }
});

$('#filterSearch').addEventListener('input',renderTable);

// Khởi tạo: ưu tiên localStorage, nếu trống thì nạp từ ../participants.json hoặc ../participants.csv
(async()=>{
  try{
    const saved=localStorage.getItem(LS_KEY);
    if(saved){
      const parsed=JSON.parse(saved);
      if(parsed?.config)state.config=Object.assign(state.config,parsed.config);
      if(Array.isArray(parsed?.participants))state.participants=parsed.participants.map(normalizeRow);
      if(Array.isArray(parsed?.sponsors))state.sponsors=parsed.sponsors.map(normalizeSponsor).filter(Boolean);
    }
  }catch(_){}

  if(!state.participants.length){
    try{
      const r=await fetch('../participants.json?t='+Date.now(),{cache:'no-store'});
      if(r.ok){
        const j=await r.json();
        if(j?.config)state.config=Object.assign(state.config,j.config);
        if(!state.sponsors.length&&Array.isArray(j?.sponsors))state.sponsors=j.sponsors.map(normalizeSponsor).filter(Boolean);
        const arr=Array.isArray(j)?j:(j.participants||[]);
        if(arr.length)state.participants=arr.map(normalizeRow);
      }
    }catch(_){}
  }

  if(!state.participants.length){
    try{
      const r=await fetch('../participants.csv?t='+Date.now(),{cache:'no-store'});
      if(r.ok){
        const arr=parseCsvText(await r.text());
        if(arr.length)state.participants=arr;
      }
    }catch(_){}
  }

  fillConfigForm();
  resetForm();
  renderTable();
  renderSponsorsAdmin();
})();

// ===== QUẢN LÝ LOGO NHÀ TÀI TRỢ (LỒNG ĐÈN TRÒN 2 BÊN) =====
let pendingLogoData='';

function normalizeSponsor(s){
  if(!s||typeof s!=='object')return null;
  return {
    id:s.id||uid(),
    name:String(s.name||'').trim(),
    side:['left','right','auto'].includes(s.side)?s.side:'auto',
    tier:String(s.tier||'').trim(),
    url:String(s.url||'').trim(),
    logo:String(s.logo||'').trim()
  };
}

function compressLogoFile(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Không đọc được file ảnh'));
    reader.onload=()=>{
      const img=new Image();
      img.onerror=()=>reject(new Error('File ảnh không hợp lệ'));
      img.onload=()=>{
        const maxSide=240;
        const scale=Math.min(1,maxSide/Math.max(img.width||1,img.height||1));
        const cw=Math.max(1,Math.round(img.width*scale));
        const ch=Math.max(1,Math.round(img.height*scale));
        const cv=document.createElement('canvas');
        cv.width=cw;cv.height=ch;
        const ctx=cv.getContext('2d');
        ctx.clearRect(0,0,cw,ch);
        ctx.drawImage(img,0,0,cw,ch);
        let dataUrl=cv.toDataURL('image/webp',0.86);
        if(!dataUrl.startsWith('data:image/webp'))dataUrl=cv.toDataURL('image/png');
        resolve(dataUrl);
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function updateSponsorPreview(){
  const logo=pendingLogoData||$('#sLogoUrl').value.trim();
  const name=$('#sName').value.trim()||'Xem trước lồng đèn nhà tài trợ';
  const orb=$('#sPreviewOrb');
  orb.innerHTML=logo?`<img src="${esc(logo)}" alt="${esc(name)}">`:'<span>🏮</span>';
  $('#sPreviewName').textContent=name;
}

function resetSponsorForm(){
  $('#sponsorForm').reset();
  $('#sEditId').value='';
  pendingLogoData='';
  $('#saveSponsorBtn').textContent='🏮 Lưu logo nhà tài trợ';
  $('#cancelSponsorEditBtn').hidden=true;
  updateSponsorPreview();
}

function renderSponsorsAdmin(){
  const grid=$('#sponsorListGrid');
  const badge=$('#sponsorCountBadge');
  if(!grid)return;
  badge.textContent=`${state.sponsors.length} nhà tài trợ`;
  if(!state.sponsors.length){
    grid.innerHTML='<p class="muted" style="grid-column:1/-1;margin:4px 0">Chưa có logo nhà tài trợ nào. Hãy tải logo ở form phía trên để hiển thị vào lồng đèn tròn 2 bên web.</p>';
    return;
  }
  const sideLabel={auto:'Tự động 2 bên',left:'Bên TRÁI',right:'Bên PHẢI'};
  grid.innerHTML=state.sponsors.map(s=>`
    <div class="sponsor-card-item">
      <div class="mini-lantern">${s.logo?`<img src="${esc(s.logo)}" alt="${esc(s.name)}">`:'<span>🏮</span>'}</div>
      <div class="sponsor-card-meta">
        <strong>${esc(s.name)}</strong>
        <small>${sideLabel[s.side]||'Tự động 2 bên'}${s.tier?' · '+esc(s.tier):''}</small>
        <div class="sponsor-card-actions">
          <button class="secondary" type="button" data-sact="side" data-sid="${s.id}">⇄ Đổi bên</button>
          <button class="secondary" type="button" data-sact="edit" data-sid="${s.id}">Sửa</button>
          <button class="secondary danger" type="button" data-sact="del" data-sid="${s.id}">Xóa</button>
        </div>
      </div>
    </div>
  `).join('');
}

$('#sLogoFile')?.addEventListener('change',async e=>{
  const file=e.target.files?.[0];
  if(!file)return;
  try{
    pendingLogoData=await compressLogoFile(file);
    $('#sLogoUrl').value='';
    updateSponsorPreview();
    toast('Đã nạp & tối ưu logo nhà tài trợ ✓');
  }catch(err){
    alert(err.message);
  }
});
$('#sLogoUrl')?.addEventListener('input',()=>{pendingLogoData='';updateSponsorPreview()});
$('#sName')?.addEventListener('input',updateSponsorPreview);
$('#cancelSponsorEditBtn')?.addEventListener('click',resetSponsorForm);

$('#sponsorForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const id=$('#sEditId').value.trim();
  const name=$('#sName').value.trim();
  const logo=pendingLogoData||$('#sLogoUrl').value.trim();
  if(!name){toast('Vui lòng nhập tên nhà tài trợ');return}
  if(!logo){toast('Vui lòng chọn file ảnh logo hoặc dán đường dẫn ảnh');return}
  const item=normalizeSponsor({
    id:id||undefined,
    name,
    side:$('#sSide').value,
    tier:$('#sTier').value,
    url:$('#sLink').value,
    logo
  });
  if(id){
    const idx=state.sponsors.findIndex(x=>x.id===id);
    if(idx>-1)state.sponsors[idx]=item;
    toast(`Đã cập nhật nhà tài trợ ${item.name}`);
  }else{
    state.sponsors.push(item);
    toast(`Đã thêm logo ${item.name} vào lồng đèn 2 bên ✓`);
  }
  saveLocal();
  renderSponsorsAdmin();
  resetSponsorForm();
});

$('#sponsorListGrid')?.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-sact]');
  if(!btn)return;
  const {sact,sid}=btn.dataset;
  const idx=state.sponsors.findIndex(x=>x.id===sid);
  if(idx<0)return;
  const s=state.sponsors[idx];
  if(sact==='del'){
    if(!confirm(`Xóa logo nhà tài trợ "${s.name}"?`))return;
    state.sponsors.splice(idx,1);
    saveLocal();
    renderSponsorsAdmin();
    toast(`Đã xóa ${s.name}`);
  }else if(sact==='side'){
    const order=['auto','left','right'];
    s.side=order[(order.indexOf(s.side||'auto')+1)%order.length];
    saveLocal();
    renderSponsorsAdmin();
    toast(`Đã chuyển vị trí ${s.name}`);
  }else if(sact==='edit'){
    $('#sEditId').value=s.id;
    $('#sName').value=s.name;
    $('#sSide').value=s.side||'auto';
    $('#sTier').value=s.tier||'';
    $('#sLink').value=s.url||'';
    if(s.logo.startsWith('data:')){pendingLogoData=s.logo;$('#sLogoUrl').value=''}
    else{pendingLogoData='';$('#sLogoUrl').value=s.logo}
    $('#saveSponsorBtn').textContent='💾 Cập nhật logo';
    $('#cancelSponsorEditBtn').hidden=false;
    updateSponsorPreview();
    $('#sponsorsCard').scrollIntoView({behavior:'smooth'});
  }
});
