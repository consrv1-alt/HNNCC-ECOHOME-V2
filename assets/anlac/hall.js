import {drawHallAvatar} from './map-game.js?v=3.9';
import {createSeating} from './hall-seats.js?v=3.9';
import {setHallMusicMode} from './bgm.js?v=3.9';
// Chính điện: mở cửa, khói hương, ánh nến, nhạc.
import {sfx,sfxOn} from './sfx.js?v=3.9';
import {settings,request,cloudStatus} from './cloud.js?v=3.9';
let hallEpoch=0,seating,box,ctx,timer,song,run=0,mediaKey="",musicWanted=false;
function tone(f,dur,vol,type='sine',at=0){const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+at;o.type=type;o.frequency.value=f;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+Math.min(.8,dur/4));v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+dur)}
const bowl=()=>{if(!ctx||!settings.features.sound||!sfxOn())return;tone(196,7,.12);tone(529,5,.04)};
// Nhạc thiền tự tạo, dùng khi chưa có file nhạc.
function synth(){stopSynth();let i=0;const scale=[261.6,293.7,349.2,392,440,392,349.2,293.7];const play=()=>{if(i%8===0)bowl();tone(scale[i%8],3.5,.05,'triangle');tone(130.8,3,.035);i++};play();timer=setInterval(play,2400)}
const stopSynth=()=>clearInterval(timer);
function musicStatus(text,on){if(!box)return;const b=box.querySelector('[data-k=music]');b.textContent=on?'🎵 Tắt nhạc':'🎵 Bật nhạc';b.setAttribute('aria-pressed',String(on));box.querySelector('.hall-media-status').textContent=text}
function music(on){
 const id=++run;stopSynth();song?.pause();musicWanted=on&&settings.features.music;
 if(!musicWanted){ctx?.suspend();musicStatus('',false);return;}
 const fail=(text)=>{if(id!==run||!box.open)return;musicWanted=false;stopSynth();song?.pause();musicStatus(text,false)};
 if(settings.music_url){
  if(song?.dataset.src!==settings.music_url){song=Object.assign(new Audio(settings.music_url),{loop:true,volume:.6,preload:'metadata'});song.dataset.src=settings.music_url}
  song.onerror=()=>fail('Không phát được tệp MP3. Admin cần kiểm tra link hoặc tải lại tệp.');
  musicStatus('Đang mở nhạc…',true);
  song.play().then(()=>{if(id===run&&box.open)musicStatus('',true)}).catch(()=>fail('Chạm Bật nhạc để phát. Nếu vẫn lỗi, kiểm tra link MP3.'));
 }else{
  try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().then(()=>{if(id===run&&box.open){synth();musicStatus('Nhạc thiền nền',true)}}).catch(()=>fail('Chạm Bật nhạc để phát.'))}catch{fail('Thiết bị không hỗ trợ âm thanh.')}
 }
}
function loadHallImage(){const img=box.querySelector('.hscene img'),fallback=box.querySelector('.hall-placeholder'),url=settings.hall_url;
 img.hidden=true;fallback.hidden=false;fallback.querySelector('small').textContent=url?'Đang tải ảnh chính điện…':'Admin có thể bổ sung ảnh chính điện.';
 img.onload=()=>{if(img.getAttribute('src')===url){img.hidden=false;fallback.hidden=true}};
 img.onerror=()=>{if(img.getAttribute('src')===url){img.hidden=true;fallback.hidden=false;fallback.querySelector('small').textContent='Không tải được ảnh chính điện. Admin cần kiểm tra link.'}};
 if(url){img.src=url;if(img.complete&&img.naturalWidth)img.onload()}else img.removeAttribute('src');
}
export function syncHall(){if(!box?.open)return;seating.refreshAccess();const next=JSON.stringify([settings.hall_url,settings.music_url,settings.features.music]);if(next===mediaKey)return;const old=mediaKey?JSON.parse(mediaKey):[];mediaKey=next;if(old[0]!==settings.hall_url)loadHallImage();if(old[1]!==settings.music_url||old[2]!==settings.features.music){const wanted=musicWanted;music(wanted&&settings.features.music)}}
function build(){box=document.createElement('dialog');box.id='hall';box.setAttribute('aria-label','Chính điện');
 box.innerHTML=`<div class="view"><div class="hscene"><img hidden alt="Chánh điện Chùa An Lạc: tượng Phật vàng trên đài sen, ban thờ, hàng cột gỗ và bồ đoàn"><div class="hall-placeholder"><strong>Chính điện An Lạc</strong><small>Không gian tĩnh tâm · Admin có thể bổ sung ảnh chính điện.</small></div><canvas width="1672" height="941"></canvas></div><section class="hall-floor"></section></div><div class="bar"><p role="status"></p><span class="hall-media-status" role="status"></span><button data-k="offer">🪔 Dâng hương</button><button data-k="bell">🔔 Chuông</button><button data-k="mo">🪵 Gõ mõ</button><button data-k="music" aria-pressed="false">🎵 Bật nhạc</button><button data-k="out">Trở ra</button></div><i class="door l"></i><i class="door r"></i>`;
 document.body.append(box);seating=createSeating(box.querySelector('.hall-floor'),{request,approved:()=>cloudStatus()==='approved',drawAvatar:drawHallAvatar});
 box.addEventListener('close',()=>{hallEpoch++;run++;music(false);seating.stop();setHallMusicMode(false);const chat=document.getElementById('community');document.getElementById('stage').append(chat);document.getElementById('chat-panel').hidden=true;document.getElementById('chat-toggle').setAttribute('aria-expanded','false')})}
export function openHall(offer,avatar){if(!box)build();
 box.querySelectorAll('.door').forEach(d=>d.replaceWith(d.cloneNode()));box.showModal();setHallMusicMode(true);box.append(document.getElementById('community'));seating.start(avatar);box.querySelector('.view').scrollTop=0;loadHallImage();mediaKey=JSON.stringify([settings.hall_url,settings.music_url,settings.features.music]);box.querySelector('p').className='';const v=box.querySelector('.view');v.scrollLeft=(v.scrollWidth-v.clientWidth)/2;
 const say=t=>box.querySelector('p').textContent=t,mb=box.querySelector('[data-k=music]');say('Xin giữ tâm thanh tịnh.');music(settings.features.music&&sfxOn());bowl();for(const [key,feature] of [['offer','incense'],['bell','bell'],['mo','mo'],['music','music']])box.querySelector('[data-k='+key+']').hidden=!settings.features[feature];
 let lit=0,rang=-1e4;box.querySelector('.bar').onclick=e=>{const k=e.target.dataset.k;if(k==='out')box.close();if(k==='bell'){ctx?.resume();sfx('bell');rang=performance.now()}
  if(k==='mo')sfx('mo');
  if(k==='music'){const on=mb.getAttribute('aria-pressed')!=='true';mb.setAttribute('aria-pressed',on);mb.textContent=on?'🎵 Tắt nhạc':'🔇 Bật nhạc';music(on)}
  if(k==='offer'){const r=offer();say(r.text);box.querySelector('p').className=r.ok?'wish':'';if(r.ok)lit=performance.now()+12000}};
 const drawing=++hallEpoch;const g=box.querySelector('canvas').getContext('2d');
 const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 const glow=(x,y,r,a)=>{const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,`rgba(255,220,130,${a})`);l.addColorStop(1,'rgba(255,170,50,0)');dot(x,y,r,l)};
 (function draw(ms=performance.now()){if(!box.open||drawing!==hallEpoch)return;if(!settings.features.music&&musicWanted)music(false);for(const [key,feature] of [['offer','incense'],['bell','bell'],['mo','mo'],['music','music']])box.querySelector('[data-k='+key+']').hidden=!settings.features[feature];const t=ms/1000,on=ms<lit;g.clearRect(0,0,1672,941);g.globalCompositeOperation='lighter';
  glow(835,272,150+Math.sin(t*1.2)*8,on?.3:.13);
  for(const [x,y] of [[325,160],[260,283],[1350,165],[1411,283]])glow(x,y,70,.22+Math.sin(t*2+x)*.06);
  for(const [x,y] of [[771,524],[898,524],[372,527],[445,531],[1234,531],[1309,531]])glow(x+Math.sin(t*13+x),y,22+Math.sin(t*11+x)*3,.75);
  for(const x of [690,975])glow(x,512,55,.3+Math.sin(t*3+x)*.07);
  g.globalCompositeOperation='source-over';
  for(let j=0,n=on?70:26;j<n;j++){const a=(t*.16+j/n)%1;dot(835+Math.sin(a*11+t+j%3*2)*a*38,540-a*260,2+a*13,`rgba(245,240,232,${(on?.2:.14)*(1-a)})`)}
  for(let i=0;i<40;i++){const x=(i*173)%520+(i%2?190:960)+Math.sin(t*.4+i)*20,y=(i*97+t*9)%360+300;dot(x,y,1.6,'rgba(255,240,190,.55)')}
  const r=(ms-rang)/1000;if(r>=0&&r<2.5){g.strokeStyle=`rgba(255,220,130,${1-r/2.5})`;g.lineWidth=4;for(const k of [0,90,180]){g.beginPath();g.arc(835,330,k+r*170,0,7);g.stroke()}}
  if(on){for(let i=0;i<26;i++){const y=(i*83+t*70)%760+80;g.fillStyle='rgba(255,170,200,.9)';g.beginPath();g.ellipse(520+(i*131)%640+Math.sin(t+i)*30,y,9,5,t+i,0,7);g.fill()}
   const b=Math.max(0,Math.sin(t*1.6))*14;g.save();g.translate(835,815);dot(0,42,0,'#000');g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(0,52,92,18,0,0,7);g.fill();
   g.fillStyle='#8a8f86';g.beginPath();g.moveTo(-78,50);g.quadraticCurveTo(-60,-60+b,0,-66+b);g.quadraticCurveTo(60,-60+b,78,50);g.quadraticCurveTo(0,72,-78,50);g.fill();
   dot(-33,-88+b*1.7,8,'#e8b894');dot(33,-88+b*1.7,8,'#e8b894');g.strokeStyle='#6f746b';g.lineWidth=4;g.beginPath();g.moveTo(-50,30);g.quadraticCurveTo(-34,-30+b,0,-20+b);g.quadraticCurveTo(34,-30+b,50,30);g.moveTo(-24,-58+b);g.quadraticCurveTo(0,-42+b,24,-58+b);g.stroke();dot(0,-92+b*1.7,37,'#2f211c');glow(-10,-108+b*1.7,24,.25);dot(0,-130+b*2,18,'#2f211c');g.restore()}
  requestAnimationFrame(draw)})()}
