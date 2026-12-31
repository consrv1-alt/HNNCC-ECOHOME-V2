const $=s=>document.querySelector(s);let cfg=null,qrTimer;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const apt=$('#apt'),qty=$('#qty'),box=$('#bankBox');
const code=()=>apt.value.toUpperCase().replace(/[^A-Z0-9-]/g,'');
const memo=()=>`${code()}_${Math.min(20,Math.max(1,Math.floor(Number(qty.value)||1)))}_UNG HO TATNIEN2027`;
function paint(){if(!cfg)return;if(!cfg.bank_id||!cfg.bank_account){box.textContent='BQT chưa cập nhật tài khoản nhận. Vui lòng chưa chuyển khoản.';return}
const ready=!!code(),p=new URLSearchParams({accountName:cfg.account_name||''});if(ready)p.set('addInfo',memo());
box.innerHTML=`<img class="payment-qr" src="https://img.vietqr.io/image/${encodeURIComponent(cfg.bank_id)}-${encodeURIComponent(cfg.bank_account)}-compact2.png?${p}" alt="Mã QR chuyển khoản"><p>Ngân hàng: <b>${esc(cfg.bank_name||cfg.bank_id)}</b><br>Số tài khoản: <b>${esc(cfg.bank_account)}</b><br>Chủ tài khoản: <b>${esc(cfg.account_name)}</b><br>Nội dung: <b>${ready?esc(memo()):'Nhập mã căn hộ để tạo nội dung'}</b></p><button type="button" class="copy-btn" data-copy="${esc(cfg.bank_account)}">Sao chép số tài khoản</button> ${ready?`<button type="button" class="copy-btn" data-copy="${esc(memo())}">Sao chép nội dung</button>`:''}`}
box.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Đã sao chép ✓'}catch{b.textContent='Hãy nhấn giữ để sao chép'}});
for(const i of [apt,qty])i.addEventListener('input',()=>{clearTimeout(qrTimer);qrTimer=setTimeout(paint,400)});
(async()=>{try{const r=await fetch('/api/tatnien',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'config',data:{}}),cache:'no-store'});if(!r.ok)throw Error();cfg=await r.json();if(cfg.event_place)$('#eventPlace').textContent=cfg.event_place;paint()}catch{box.textContent='Không tải được thông tin tài khoản. Vui lòng tải lại trang.'}})();
// Lightweight 3D-feel Tet ambience: parallax sparks and fireworks, no external animation library.
const canvas=$('#tetFx'),ctx=canvas.getContext('2d');let w=0,h=0,particles=[],bursts=[],last=0;function resize(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)}addEventListener('resize',resize,{passive:true});resize();function burst(){const x=Math.random()*w,y=Math.random()*h*.55,n=32+Math.random()*25;for(let i=0;i<n;i++){const a=Math.PI*2*i/n+Math.random()*.1,s=1.1+Math.random()*3;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:55+Math.random()*35,max:90,r:1+Math.random()*2.3})}}function frame(t){if(t-last>1800){burst();last=t}ctx.clearRect(0,0,w,h);particles=particles.filter(p=>p.life-->0);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.012;p.vx*=.994;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=Math.random()>.4?'#ffdf8a':'#ff8e5b';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;requestAnimationFrame(frame)}if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(frame);

// Đếm ngược, hiệu ứng xuất hiện và hoa mai rơi.
const cd=$('#countdown'),target=Date.parse(cd.dataset.at);
function tick(){const s=Math.max(0,Math.floor((target-Date.now())/1000));[s/86400,s/3600%24,s/60%60,s%60].forEach((v,i)=>cd.children[i].firstElementChild.textContent=String(Math.floor(v)).padStart(2,'0'))}
tick();setInterval(tick,1000);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!calm&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('wait');io.unobserve(e.target)}}),{threshold:.15});document.querySelectorAll('.reveal').forEach(x=>{x.classList.add('wait');io.observe(x)})}
if(!calm)for(let i=0;i<(innerWidth<600?12:24);i++){const p=document.createElement('i');p.style.cssText=`left:${Math.random()*100}%;animation-duration:${8+Math.random()*9}s;animation-delay:${-Math.random()*15}s;scale:${.5+Math.random()*.7}`;$('#petals').appendChild(p)}


// Bảng công khai: chỉ mã căn và số người, đọc từ danh-sach.csv.
(async()=>{const body=$('#listBody'),total=$('#listTotal'),find=$('#listFind');try{const r=await fetch('./danh-sach.csv',{cache:'no-store'});if(!r.ok)throw Error();
const rows=(await r.text()).replace(/^\ufeff/,'').split(/\r?\n/).slice(1).map(l=>l.split(/[,;]/)).filter(x=>x[0]&&Number(x[1])>0);
const show=()=>{const q=find.value.trim().toUpperCase();body.innerHTML=rows.filter(x=>x[0].toUpperCase().includes(q)).map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x[0])}</td><td>${Number(x[1])}</td></tr>`).join('')};
total.textContent=rows.length?`${rows.length} căn hộ · ${rows.reduce((s,x)=>s+Number(x[1]),0)} người tham gia`:'Chưa có căn hộ nào trong danh sách';find.oninput=show;show()}catch{total.textContent='Chưa tải được danh sách'}})();
