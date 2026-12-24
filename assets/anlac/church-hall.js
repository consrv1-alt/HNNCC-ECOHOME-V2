import {settings} from './cloud.js?v=5.2';
import {setHallMusicMode} from './bgm.js?v=5.2';
import {sfxOn} from './sfx.js?v=5.2';
import {drawHallAvatar} from './map-game.js?v=5.2';
import {rankForLevel} from './merit.js?v=5.2';

export const CHURCH_SEATS=[{x:38,y:68},{x:62,y:68},{x:34,y:78},{x:66,y:78},{x:27,y:88},{x:73,y:88}];
export const CHURCH_IMAGE='/assets/anlac/church-interior.webp?v=5.2';
let box,player,audio,mediaEpoch=0,source='',wanted=false,wasHidden=false,actionTimer,seat=-1,signature='';
const $=id=>document.getElementById(id);
const status=t=>{if(box)box.querySelector('.church-status').textContent=t};
const musicButton=()=>box.querySelector('[data-church=music]');
function musicState(on){musicButton().setAttribute('aria-pressed',String(on));musicButton().textContent=on?'⏸ Tắt âm thanh':'♫ Bật âm thanh'}
function stopAudio(){mediaEpoch++;audio?.pause();if(audio){audio.removeAttribute('src');audio.load();audio=null}musicState(false)}
async function playAudio(on){
 wanted=!!on;stopAudio();
 if(!wanted||!box.open||document.hidden||!settings.features.church_music)return;
 const url=settings.church_music_url;
 if(!url){status('Nhà thờ chưa có tệp âm thanh.');return}
 const id=mediaEpoch,track=new Audio(url);audio=track;track.loop=true;track.volume=.55;track.preload='metadata';
 const fail=()=>{if(id!==mediaEpoch||!box.open)return;wanted=false;stopAudio();status('Chạm Bật âm thanh để thử lại. Nếu vẫn lỗi, Admin cần kiểm tra MP3.')};
 track.onerror=fail;
 try{await track.play();if(id!==mediaEpoch||!box.open){track.pause();return}musicState(true);status('Đang phát âm thanh nhà thờ.')}catch{fail()}
}
function chooseSeat(i){
 seat=i;const p=CHURCH_SEATS[i]||{x:50,y:91};
 const figure=box.querySelector('.church-character');figure.style.left=p.x+'%';figure.style.top=p.y+'%';figure.classList.toggle('sitting',i>=0);
 box.querySelectorAll('[data-seat]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.seat)===i)));
 drawHallAvatar(box.querySelector('canvas'),player.avatar,false,false,player.look);
 status(i>=0?'Đã chọn ghế '+(i+1)+'. Bạn có thể ngồi yên hoặc cầu nguyện.':'Bạn đang đứng ở lối đi giữa.');
}
function build(){
 box=document.createElement('dialog');box.id='church-hall';box.setAttribute('aria-label','Bên trong nhà thờ Ecohome');
 box.innerHTML=`<header class="church-top"><div><strong>Nhà thờ Ecohome</strong><small>Không gian cầu nguyện</small></div><button type="button" data-church="out">↩ Trở ra</button></header>
 <div class="church-world"><div class="church-scene">
 <img class="church-art" alt="Không gian nhà thờ với cung thánh, cửa kính màu, ghế gỗ và lối đi giữa">
 <div class="church-light" aria-hidden="true"></div><div class="church-candle" aria-hidden="true"><i></i><i></i><i></i></div>
 <div class="church-character"><span class="church-rank"></span><span class="church-name"></span><canvas width="120" height="140" aria-label="Nhân vật"></canvas></div>
 <div class="church-seats" aria-label="Chọn ghế ngồi"></div>
 </div></div>
 <section class="church-controls"><p class="church-status" role="status"></p><div class="church-actions"><button type="button" data-church="stand">🚶 Đứng dậy</button><button type="button" data-church="prayer">🙏 Cầu nguyện</button><button type="button" data-church="candle">🕯️ Thắp nến ảo</button><button type="button" data-church="music" aria-pressed="false">♫ Bật âm thanh</button></div><small>Chọn ghế trên cảnh. Hoạt động mô phỏng tự nguyện, chỗ ngồi chỉ hiển thị trên thiết bị này.</small></section>
 <div class="church-door left" aria-hidden="true"></div><div class="church-door right" aria-hidden="true"></div>`;
 document.body.append(box);
 const img=box.querySelector('.church-art');img.onerror=()=>{if(img.getAttribute('src')!==CHURCH_IMAGE){img.src=CHURCH_IMAGE}else status('Không tải được ảnh nhà thờ.')};
 CHURCH_SEATS.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.dataset.seat=i;b.style.left=p.x+'%';b.style.top=p.y+'%';b.textContent=i+1;b.setAttribute('aria-label','Chọn ghế '+(i+1));b.setAttribute('aria-pressed','false');box.querySelector('.church-seats').append(b)});
 box.addEventListener('click',e=>{
  const seatBtn=e.target.closest('[data-seat]');if(seatBtn){chooseSeat(Number(seatBtn.dataset.seat));return}
  const k=e.target.closest('[data-church]')?.dataset.church;
  if(k==='out'){box.close();return}if(k==='stand'){chooseSeat(-1);return}
  if(k==='music'){playAudio(musicButton().getAttribute('aria-pressed')!=='true');return}
  if(!['prayer','candle'].includes(k)||!settings.features[k])return;
  clearTimeout(actionTimer);const scene=box.querySelector('.church-scene');scene.classList.remove('praying','candle-lit');void scene.offsetWidth;scene.classList.add(k==='prayer'?'praying':'candle-lit');
  status(player.onAction(k,k==='prayer'?'🙏 Cầu nguyện bình an':'🕯️ Thắp nến ảo'));actionTimer=setTimeout(()=>scene.classList.remove('praying','candle-lit'),7000);
 });
 box.addEventListener('close',()=>{
  wanted=false;stopAudio();clearTimeout(actionTimer);box.querySelector('.church-scene').classList.remove('praying','candle-lit');
  setHallMusicMode(false);$('stage').append($('community'));$('chat-panel').hidden=true;$('chat-toggle').setAttribute('aria-expanded','false');player=null;
 });
 document.addEventListener('visibilitychange',()=>{if(!box.open)return;if(document.hidden){wasHidden=wanted;stopAudio()}else if(wasHidden){wasHidden=false;playAudio(true)}});
}
export function syncChurchHall(){
 if(!box?.open)return;
 if(!settings.features.church_hall){box.close();return}
 for(const k of ['prayer','candle','music'])box.querySelector('[data-church='+k+']').hidden=!settings.features[k==='music'?'church_music':k];
 const url=settings.church_hall_url||CHURCH_IMAGE;
 if(url!==source){source=url;box.querySelector('.church-art').src=url}
 const next=JSON.stringify([settings.church_music_url,settings.features.church_music]);if(signature!==next){signature=next;playAudio(wanted&&settings.features.church_music)}
}
export function openChurchHall(opts){
 if(!settings.features.church_hall||document.querySelector('dialog[open]'))return;
 if(!box)build();player=opts;
 box.querySelector('.church-name').textContent='LV.'+opts.level+' · '+opts.name;
 const rank=rankForLevel(opts.level);box.querySelector('.church-rank').textContent=rank?rank.icon+' '+rank.title:'';
 box.querySelectorAll('.church-door').forEach(d=>d.replaceWith(d.cloneNode()));
 box.showModal();setHallMusicMode(true);box.querySelector('.church-world').append($('community'));$('chat-panel').hidden=true;$('chat-toggle').setAttribute('aria-expanded','false');
 signature='';source='';wanted=sfxOn()&&settings.features.church_music;wasHidden=false;chooseSeat(-1);syncChurchHall();
}
