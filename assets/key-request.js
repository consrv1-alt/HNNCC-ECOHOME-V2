const $=id=>document.getElementById(id);
let busy=false;
$('request').onsubmit=async e=>{
 e.preventDefault();if(busy)return;busy=true;$('submit').disabled=true;$('submit').textContent='Đang gửi…';$('message').textContent='';
 try{
  const data={room:$('room').value,owner:$('owner').value,phone:$('phone').value,email:$('email').value,consent:$('consent').checked};
  const res=await fetch('/api/key-request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'submit',data}),cache:'no-store'});
  const result=await res.json().catch(()=>({error:'API chưa sẵn sàng. Vui lòng liên hệ BQT.'}));
  if(!res.ok||!result.ok)throw Error(result.error||'Chưa gửi được yêu cầu.');
  $('request').reset();$('request').closest('section').hidden=true;$('success').hidden=false;$('success').focus();
 }catch(err){$('message').textContent=err.message||'Chưa gửi được yêu cầu. Vui lòng thử lại.'}
 finally{busy=false;$('submit').disabled=false;$('submit').textContent='Gửi yêu cầu cấp mã'}
};
$('another').onclick=()=>{$('success').hidden=true;$('request').closest('section').hidden=false;$('room').focus()};
