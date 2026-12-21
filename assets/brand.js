/* Public presentation only. No secret or cached personal data. */
(function(){
 const fallback='/assets/site-icon-default.png';
 function https(v){try{return typeof v==='string'&&new URL(v).protocol==='https:'?v:''}catch{return ''}}
 window.applySiteBrand=function(value){
  const logo=https(value?.logo),icon=https(value?.icon)||logo||fallback;
  document.querySelectorAll('[data-brand-logo]').forEach(el=>{
   let img=el.querySelector('img[data-brand-image]');
   if(!logo){if(img)img.remove();el.classList.remove('has-brand-logo');return}
   if(!img){img=document.createElement('img');img.dataset.brandImage='';img.alt='Logo Ecohome';img.referrerPolicy='no-referrer';img.onerror=()=>{img.remove();el.classList.remove('has-brand-logo')};el.appendChild(img)}
   if(img.getAttribute('src')!==logo)img.src=logo;
   el.classList.add('has-brand-logo');
  });
  const favicon=document.getElementById('siteFavicon');
  if(favicon&&favicon.getAttribute('href')!==icon)favicon.href=icon;
  const apple=document.getElementById('siteAppleIcon');
  if(apple&&apple.getAttribute('href')!==icon)apple.href=icon;
 };
})();
