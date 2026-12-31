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
    notice:''
  },
  participants:[]
});

let state=defaultState();

const money=n=>new Intl.NumberFormat('vi-VN').format(Number(n)||0)+' đ';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>'p_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6);

function toast(msg){
  const el=$('#toast');
  el.textContent=msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t=setTimeout(()=>el.classList.remove('show'),2600);
}

function saveLocal(){
  state.updated_at=new Date().toISOString();
  localStorage.setItem(LS_KEY,JSON.stringify(state));
}

function normalizeRow(x){
  const adults=Math.max(0,Number(x.adults??0)||0);
  const children=Math.max(0,Number(x.children??0)||0);
  const status=(String(x.payment_status||x.status||'paid').toLowerCase()==='pending')?'pending':'paid';
  const fee=Number(state.config.fee)||400000;
  const amount=x.amount!==undefined&&x.amount!==''?Math.max(0,Number(x.amount)||0):(status==='paid'?fee:0);
  return {
    id:x.id||uid(),
    apartment_code:String(x.apartment_code||x.apartment||'').trim().toUpperCase(),
    full_name:String(x.full_name||x.name||'').trim(),
    phone:String(x.phone||'').trim(),
    adults,
    children,
    attendees:adults+children,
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
}

function renderStats(){
  let adults=0,children=0,paid=0,pending=0,totalMoney=0;
  for(const p of state.participants){
    adults+=Number(p.adults)||0;
    children+=Number(p.children)||0;
    if(p.payment_status==='paid'){
      paid++;
      totalMoney+=Number(p.amount)||0;
    }else{
      pending++;
    }
  }
  $('#stApts').textContent=String(state.participants.length);
  $('#stPeople').textContent=String(adults+children);
  $('#stSplit').textContent=`${adults} người lớn · ${children} trẻ em`;
  $('#stPaid').textContent=String(paid);
  $('#stPending').textContent=`${pending} chờ đối soát`;
  $('#stMoney').textContent=money(totalMoney);
}

function renderTable(){
  renderStats();
  const q=($('#filterSearch').value||'').trim().toLowerCase();
  const st=$('#filterStatus').value;
  const rows=state.participants.filter(p=>{
    if(st!=='all'&&p.payment_status!==st)return false;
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
    const isPaid=p.payment_status==='paid';
    return `<tr>
      <td>${i+1}</td>
      <td><strong>${esc(p.apartment_code)}</strong></td>
      <td><strong>${esc(p.full_name)}</strong>${p.phone?`<small>${esc(p.phone)}</small>`:''}</td>
      <td><strong>${p.attendees} người</strong><small>${p.adults} NL · ${p.children} TE</small></td>
      <td><strong>${money(p.amount)}</strong></td>
      <td><span class="pill ${isPaid?'paid':'pending'}">${isPaid?'Đã đóng phí':'Chờ đối soát'}</span></td>
      <td>${esc(p.note||'—')}</td>
      <td>
        <div class="row-actions">
          <button class="secondary ${isPaid?'':'success'}" type="button" data-act="toggle" data-id="${p.id}">${isPaid?'Chuyển chờ':'✓ Đã đóng'}</button>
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
  $('#fAdults').value='2';
  $('#fChildren').value='0';
  $('#fStatus').value='paid';
  $('#fAmount').value=String(state.config.fee||400000);
  $('#formModeTitle').textContent='➕ Nhập thủ công căn hộ tham gia';
  $('#saveParticipantBtn').textContent='💾 Lưu căn hộ vào danh sách';
  $('#cancelEditBtn').hidden=true;
}

$('#fStatus').addEventListener('change',()=>{
  const fee=Number(state.config.fee)||400000;
  if($('#fStatus').value==='paid'&&Number($('#fAmount').value)===0){
    $('#fAmount').value=String(fee);
  }
});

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
    payment_status:$('#fStatus').value,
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
  }else if(act==='toggle'){
    const fee=Number(state.config.fee)||400000;
    if(p.payment_status==='paid'){
      p.payment_status='pending';
      p.amount=0;
    }else{
      p.payment_status='paid';
      p.amount=p.amount>0?p.amount:fee;
    }
    p.updated_at=new Date().toISOString();
    saveLocal();
    renderTable();
    toast(`Đã đổi trạng thái căn hộ ${p.apartment_code}`);
  }else if(act==='edit'){
    $('#editId').value=p.id;
    $('#fApt').value=p.apartment_code;
    $('#fName').value=p.full_name;
    $('#fPhone').value=p.phone||'';
    $('#fAdults').value=String(p.adults);
    $('#fChildren').value=String(p.children);
    $('#fStatus').value=p.payment_status;
    $('#fAmount').value=String(p.amount);
    $('#fNote').value=p.note||'';
    $('#formModeTitle').textContent=`✏️ Đang sửa căn hộ ${p.apartment_code}`;
    $('#saveParticipantBtn').textContent='💾 Cập nhật thông tin';
    $('#cancelEditBtn').hidden=false;
    $('#manualEntryCard').scrollIntoView({behavior:'smooth'});
  }
});

$('#bulkAddBtn').addEventListener('click',()=>{
  const raw=($('#bulkInput').value||'').trim();
  if(!raw){toast('Chưa có dữ liệu để thêm');return}
  const fee=Number(state.config.fee)||400000;
  let added=0;
  for(const line of raw.split(/\r?\n/)){
    const t=line.trim();
    if(!t)continue;
    const parts=t.split(/[|\t,;]+/).map(s=>s.trim());
    if(parts.length<2)continue;
    const apt=parts[0].toUpperCase();
    const name=parts[1];
    const adults=parts[2]!==undefined&&parts[2]!==''?Number(parts[2]):2;
    const children=parts[3]!==undefined&&parts[3]!==''?Number(parts[3]):0;
    const amt=parts[4]!==undefined&&parts[4]!==''?Number(parts[4].replace(/[^0-9]/g,'')):fee;
    const note=parts[5]||'';
    const item=normalizeRow({
      apartment_code:apt,
      full_name:name,
      adults,
      children,
      payment_status:amt>0?'paid':'pending',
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
  renderStats();
  toast('Đã lưu cấu hình chuyển khoản');
});

function buildPublicPayload(){
  return {
    updated_at:new Date().toISOString(),
    config:state.config,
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
    const arr=Array.isArray(j)?j:(j.participants||j.list||[]);
    state.participants=arr.map(normalizeRow).filter(x=>x.apartment_code||x.full_name);
    saveLocal();
    fillConfigForm();
    renderTable();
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
      p.payment_status==='paid'?'Da dong phi':'Cho doi soat',p.note||''
    ].map(v=>`"${String(v).replace(/"/g,'""')}"`);
    lines.push(row.join(','));
  });
  const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='danh-sach-tatnien-2027.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Đã xuất file Excel (CSV)');
});

$('#copyZaloBtn').addEventListener('click',async()=>{
  let totalPeople=0,paidCount=0,totalMoney=0;
  const lines=state.participants.map((p,i)=>{
    totalPeople+=p.attendees;
    if(p.payment_status==='paid'){paidCount++;totalMoney+=p.amount}
    const tick=p.payment_status==='paid'?'✅':'⏳';
    return `${i+1}. ${p.apartment_code} - ${p.full_name} (${p.attendees} người) ${tick}${p.note?' - '+p.note:''}`;
  });
  const txt=`🧧 DANH SÁCH THAM GIA TẤT NIÊN ECOHOME 2027\n📅 ${state.config.event_date}\n📍 ${state.config.event_place}\n-------------------------\n${lines.join('\n')||'Chưa có căn hộ nào.'}\n-------------------------\n📊 Tổng: ${state.participants.length} căn hộ | ${totalPeople} người | Đã đóng: ${paidCount} hộ (${money(totalMoney)})`;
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
$('#filterStatus').addEventListener('change',renderTable);

// Khởi tạo: ưu tiên localStorage, nếu trống thì nạp từ ../participants.json
(async()=>{
  try{
    const saved=localStorage.getItem(LS_KEY);
    if(saved){
      const parsed=JSON.parse(saved);
      if(parsed?.config)state.config=Object.assign(state.config,parsed.config);
      if(Array.isArray(parsed?.participants))state.participants=parsed.participants.map(normalizeRow);
    }
  }catch(_){}

  if(!state.participants.length){
    try{
      const r=await fetch('../participants.json?t='+Date.now(),{cache:'no-store'});
      if(r.ok){
        const j=await r.json();
        if(j?.config)state.config=Object.assign(state.config,j.config);
        const arr=Array.isArray(j)?j:(j.participants||[]);
        if(arr.length)state.participants=arr.map(normalizeRow);
      }
    }catch(_){}
  }

  fillConfigForm();
  resetForm();
  renderTable();
})();
