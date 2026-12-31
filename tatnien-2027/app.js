const $=s=>document.querySelector(s);let settings=null;
const api=async(action,data={})=>{const r=await fetch('/api/tatnien',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,data}),cache:'no-store'});const j=await r.json().catch(()=>({error:'Máy chủ không trả dữ liệu hợp lệ'}));if(!r.ok)throw Error(j.error||'Không thể xử lý yêu cầu');return j};
const money=n=>new Intl.NumberFormat('vi-VN').format(Number(n)||0)+' đ';
function paintConfig(c){
  settings=c||{};
  const fee=c&&c.fee!==undefined&&c.fee!==null?Number(c.fee):400000;
  settings.fee=fee;
  $('#eventDate').textContent=c.event_date||'Thứ Bảy, 23/01/2027 (16 tháng Chạp)';
  $('#eventPlace').textContent=c.event_place||'Nhà sinh hoạt cộng đồng Ecohome Nhơn Bình';
  $('#feeLabel').textContent=fee>0?'Mức phí tham dự: '+money(fee)+' / hộ':'Mức phí tham dự: BQT sẽ cập nhật';
  $('#eventNotice').textContent=c.notice||'';
  $('#eventNotice').hidden=!c.notice;
  $('#closedNotice').hidden=!!c.registration_open;
  $('#registrationForm').querySelectorAll('input,button').forEach(x=>x.disabled=!c.registration_open);
  if(!c.registration_open)$('#closedNotice').hidden=false;
}
function paymentHtml(reg){const c=settings||{};const fee=Number(c.fee)||0;let qr='';if(fee>0&&c.bank_id&&c.bank_account){const p=new URLSearchParams({amount:String(fee),addInfo:reg.payment_memo,accountName:c.account_name||''});qr=`https://img.vietqr.io/image/${encodeURIComponent(c.bank_id)}-${encodeURIComponent(c.bank_account)}-compact2.png?${p}`}
return `<h3>🎉 Đăng ký đã được tiếp nhận</h3><p>Vui lòng lưu mã đăng ký. Trạng thái hiện tại: <b>${fee>0?'Chờ BQT đối soát thanh toán':'Đã ghi nhận – không yêu cầu thanh toán'}</b>.</p><div class="reg-code">${reg.registration_code}</div><img class="payment-qr" src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(reg.registration_code)}" alt="Mã QR vé đăng ký – chỉ hợp lệ sau khi thanh toán được xác nhận"><p style="text-align:center"><b>Mã QR vé check-in</b> · Chỉ sử dụng sau khi BQT xác nhận thanh toán</p><p><b>Người đăng ký:</b> ${escapeHtml(reg.full_name)}<br><b>Căn hộ:</b> ${escapeHtml(reg.apartment_code)}<br><b>Số tiền:</b> ${fee>0?money(fee)+' / hộ':'Không thu phí'}<br><b>Ngân hàng:</b> ${escapeHtml(c.bank_name||'BQT sẽ cập nhật')}<br><b>Số tài khoản:</b> ${escapeHtml(c.bank_account||'BQT sẽ cập nhật')}<br><b>Chủ tài khoản:</b> ${escapeHtml(c.account_name||'BQT sẽ cập nhật')}<br><b>Nội dung chuyển khoản:</b> <strong>${reg.payment_memo}</strong></p>${qr?`<img class="payment-qr" src="${qr}" alt="QR thanh toán VietQR"><p style="text-align:center">Quét mã QR để chuyển khoản</p>`:''}<button class="copy-btn" id="copyMemo" type="button">Sao chép nội dung chuyển khoản</button><p>${fee>0?'Vé QR check-in sẽ có hiệu lực sau khi BQT xác nhận thanh toán.':'Vé QR check-in sẽ có hiệu lực sau khi BQT duyệt đăng ký.'} Vui lòng giữ lại mã đăng ký để tra cứu.</p>`}
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
$('#registrationForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;const b=$('#submitBtn');b.disabled=true;b.querySelector('span').textContent='ĐANG GỬI...';try{const fd=new FormData(f),data=Object.fromEntries(fd.entries());data.agree=fd.has('agree');Object.assign(data,headcount(f));if(data.attendees<1)throw Error('Vui lòng nhập ít nhất 1 người tham gia');const r=await api('register',data);$('#resultPanel').innerHTML=paymentHtml(r.registration)+`<p class="party">Căn hộ ${escapeHtml(r.registration.apartment_code)}: ${data.attendees} người (${data.adults} người lớn, ${data.children} trẻ em)</p>`;$('#resultPanel').hidden=false;f.hidden=true;$('#resultPanel').scrollIntoView({behavior:'smooth',block:'center'});$('#copyMemo')?.addEventListener('click',async()=>{await navigator.clipboard.writeText(r.registration.payment_memo);$('#copyMemo').textContent='Đã sao chép ✓'});}catch(err){alert(err.message)}finally{b.disabled=false;b.querySelector('span').textContent='GỬI ĐĂNG KÝ'}});
(async()=>{try{paintConfig(await api('config'))}catch(e){$('#closedNotice').hidden=false;$('#closedNotice').textContent='Không tải được cấu hình đăng ký: '+e.message}})();
// Lightweight 3D-feel Tet ambience: parallax sparks and fireworks, no external animation library.
const canvas=$('#tetFx'),ctx=canvas.getContext('2d');let w=0,h=0,particles=[],bursts=[],last=0;function resize(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)}addEventListener('resize',resize,{passive:true});resize();function burst(){const x=Math.random()*w,y=Math.random()*h*.55,n=32+Math.random()*25;for(let i=0;i<n;i++){const a=Math.PI*2*i/n+Math.random()*.1,s=1.1+Math.random()*3;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:55+Math.random()*35,max:90,r:1+Math.random()*2.3})}}function frame(t){if(t-last>1800){burst();last=t}ctx.clearRect(0,0,w,h);particles=particles.filter(p=>p.life-->0);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.012;p.vx*=.994;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=Math.random()>.4?'#ffdf8a':'#ff8e5b';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;requestAnimationFrame(frame)}if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(frame);

// Đếm ngược, hiệu ứng xuất hiện và hoa mai rơi.
const cd=$('#countdown'),target=Date.parse(cd.dataset.at);
function tick(){const s=Math.max(0,Math.floor((target-Date.now())/1000));[s/86400,s/3600%24,s/60%60,s%60].forEach((v,i)=>cd.children[i].firstElementChild.textContent=String(Math.floor(v)).padStart(2,'0'))}
tick();setInterval(tick,1000);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!calm&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('wait');io.unobserve(e.target)}}),{threshold:.15});document.querySelectorAll('.reveal').forEach(x=>{x.classList.add('wait');io.observe(x)})}
if(!calm)for(let i=0;i<(innerWidth<600?12:24);i++){const p=document.createElement('i');p.style.cssText=`left:${Math.random()*100}%;animation-duration:${8+Math.random()*9}s;animation-delay:${-Math.random()*15}s;scale:${.5+Math.random()*.7}`;$('#petals').appendChild(p)}

// Số người tham gia của căn hộ.
function headcount(f){const n=k=>Math.min(20,Math.max(0,Math.floor(Number(f.elements[k].value)||0))),adults=n('adults'),children=n('children');return {adults,children,attendees:adults+children}}
const regForm=$('#registrationForm'),showParty=()=>{const h=headcount(regForm),apt=regForm.elements.apartment.value.trim().toUpperCase();$('#partyTotal').textContent=`${apt?'Căn hộ '+apt:'Gia đình bạn'}: ${h.attendees} người tham gia`};
regForm.addEventListener('input',showParty);showParty();
