// Điện thoại: tự vào toàn màn hình ở lần chạm đầu; iPhone thì hướng dẫn thêm vào Màn hình chính.
const touch=matchMedia('(pointer: coarse)').matches;
const installed=matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches||navigator.standalone===true;
if(touch&&!installed){
 const root=document.documentElement,button=document.getElementById('full');
 const supported=!!root.requestFullscreen&&document.fullscreenEnabled;
 const onTap=e=>{
  if(e.pointerType==='mouse'||e.target.closest?.('input,textarea,a,dialog,#full'))return;
  removeEventListener('pointerup',onTap);
  if(supported){
   // chạy sau khi game đã xử lý cú chạm, vẫn trong thời hạn cho phép của trình duyệt
   setTimeout(()=>{if(!document.fullscreenElement&&button.getAttribute('aria-pressed')!=='true')button.click()},0);
  }else{
   const msg=document.getElementById('msg');
   if(msg)msg.textContent='Để full màn hình: bấm Chia sẻ → Thêm vào MH chính, rồi mở từ biểu tượng.';
  }
 };
 addEventListener('pointerup',onTap);
}
