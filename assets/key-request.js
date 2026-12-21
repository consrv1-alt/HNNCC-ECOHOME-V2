const $=id=>document.getElementById(id);
let busy=false;
const states={pending:'Đang chờ BQT xác minh và phê duyệt.',approved:'Đã duyệt. Hãy nhận KEY riêng; hiệu lực tối đa 24 giờ kể từ khi duyệt.',claimed:'KEY đã được nhận; nếu bị mất, liên hệ BQT.',rejected:'Yêu cầu không được phê duyệt. Liên hệ BQT nếu cần.',expired:'Yêu cầu đã hết hiệu lực. Vui lòng gửi lại.'};
async function api(action,data){const r=await fetch('/api/hnncc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,data}),cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.error||'Không xử lý được yêu cầu');return j}
async function run(fn){if(busy)return;busy=true;$('message').textContent='';const buttons=[...document.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{await fn()}catch(e){$('message').textContent=e.message||'Có lỗi xảy ra.'}finally{busy=false;buttons.forEach(b=>b.disabled=false)}}
function credential(){const [id,token,...rest]=$('lookupCode').value.trim().split(':');if(rest.length||!id||!token)throw Error('Dán đầy đủ mã tra cứu.');return {id,token}}
function clearKey(){$('key').textContent='';$('keyBox').hidden=true}
function showState(r){$('result').textContent=(states[r.state]||'Không rõ trạng thái.')+(r.challenge?' Mã đối chiếu với BQT: '+r.challenge:'');$('claim').hidden=r.state!=='approved'}
$('request').onsubmit=e=>{e.preventDefault();run(async()=>{const r=await api('key_submit',{command:$('command').value});const receipt=r.id+':'+r.token;$('receipt').value=receipt;$('lookupCode').value=receipt;$('challenge').textContent=r.challenge;$('ticket').hidden=false;$('command').value='';clearKey();showState(r);$('ticket').scrollIntoView({behavior:'smooth'})})};
$('lookupCode').oninput=()=>{$('claim').hidden=true;$('result').textContent='';clearKey()};
$('lookup').onsubmit=e=>{e.preventDefault();run(async()=>{clearKey();showState(await api('key_status',credential()))})};
$('claim').onclick=()=>run(async()=>{if(!confirm('KEY chỉ được giao một lần. Bạn đã sẵn sàng lưu lại riêng tư?'))return;const r=await api('key_claim',credential());showState(r);if(r.code){$('key').textContent=r.code;$('keyBox').hidden=false;$('result').textContent='Đã giao KEY. Hãy lưu riêng ngay.'}});
$('copy').onclick=()=>run(async()=>{await navigator.clipboard.writeText($('receipt').value);$('message').textContent='Đã sao chép mã tra cứu.'});
$('copyKey').onclick=()=>run(async()=>{await navigator.clipboard.writeText($('key').textContent);$('message').textContent='Đã sao chép KEY.'});
