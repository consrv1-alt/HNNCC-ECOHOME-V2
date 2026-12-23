import {drawHallAvatar} from './map-game.js?v=4.0';
import {createSeating} from './hall-seats.js?v=4.0';
import {setHallMusicMode} from './bgm.js?v=4.0';
import {sfx,sfxOn} from './sfx.js?v=4.0';
import {settings,request,cloudStatus} from './cloud.js?v=4.0';
let hallEpoch=0,seating,box,ctx,timer,song,run=0,mediaKey="",musicWanted=false;
function tone(f,dur,vol,type='sine',at=0){const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+at;o.type=type;o.frequency.value=f;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+Math.min(.8,dur/4));v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+dur)}
const bowl=()=>{if(!ctx||!settings.features.sound||!sfxOn())return;tone(196,7,.12);tone(529,5,.04)};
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
function loadHallImage(){
 const img=box.querySelector('.hscene img'),fallback=box.querySelector('.hall-placeholder'),url=settings.hall_url;
 img.hidden=true;fallback.hidden=!url;
 if(url){
  fallback.querySelector('small').textContent='Đang tải ảnh chính điện…';
  img.onload=()=>{if(img.getAttribute('src')===url){img.hidden=false;fallback.hidden=true}};
  img.onerror=()=>{if(img.getAttribute('src')===url){img.hidden=true;fallback.hidden=true}};
  img.src=url;if(img.complete&&img.naturalWidth)img.onload();
 }else{img.removeAttribute('src')}
}
export function syncHall(){if(!box?.open)return;seating.refreshAccess();const next=JSON.stringify([settings.hall_url,settings.music_url,settings.features.music]);if(next===mediaKey)return;const old=mediaKey?JSON.parse(mediaKey):[];mediaKey=next;if(old[0]!==settings.hall_url)loadHallImage();if(old[1]!==settings.music_url||old[2]!==settings.features.music){const wanted=musicWanted;music(wanted&&settings.features.music)}}
function build(){box=document.createElement('dialog');box.id='hall';box.setAttribute('aria-label','Chính điện');
 box.innerHTML=`<div class="view"><div class="hscene"><img hidden alt="Chánh điện Chùa An Lạc: tượng Phật vàng trên đài sen, ban thờ, hàng cột gỗ và bồ đoàn"><div class="hall-placeholder" hidden><strong>Chính điện An Lạc</strong><small></small></div><canvas width="1672" height="941"></canvas></div><section class="hall-floor"></section></div><div class="bar"><p role="status"></p><span class="hall-media-status" role="status"></span><button data-k="offer">🪔 Dâng hương</button><button data-k="bell">🔔 Chuông</button><button data-k="mo">🪵 Gõ mõ</button><button data-k="music" aria-pressed="false">🎵 Bật nhạc</button><button data-k="out">Trở ra</button></div><i class="door l"></i><i class="door r"></i>`;
 document.body.append(box);seating=createSeating(box.querySelector('.hall-floor'),{request,approved:()=>cloudStatus()==='approved',drawAvatar:drawHallAvatar,onSit:()=>sfx('mo')});
 box.addEventListener('close',()=>{hallEpoch++;run++;music(false);seating.stop();setHallMusicMode(false);const chat=document.getElementById('community');document.getElementById('stage').append(chat);document.getElementById('chat-panel').hidden=true;document.getElementById('chat-toggle').setAttribute('aria-expanded','false')})}
function drawProceduralHall(g,t){
 // Không gian Chánh Điện gỗ trầm ấm & ánh sáng trung tâm
 const bg=g.createRadialGradient(836,340,40,836,470,960);
 bg.addColorStop(0,'#693317');bg.addColorStop(.52,'#341409');bg.addColorStop(1,'#140603');
 g.fillStyle=bg;g.fillRect(0,0,1672,941);
 // Hoành phi vàng trên cao
 g.fillStyle='#4a140a';g.strokeStyle='#d4a348';g.lineWidth=6;
 g.fillRect(616,32,440,68);g.strokeRect(616,32,440,68);
 g.fillStyle='#ffe294';g.font='bold 30px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
 g.fillText('CHÁNH ĐIỆN AN LẠC',836,66);
 // 4 cột sơn son thếp vàng đối xứng
 for(const px of [170,415,1257,1502]){
  const col=g.createLinearGradient(px-28,0,px+28,0);
  col.addColorStop(0,'#3b0e06');col.addColorStop(.4,'#932613');col.addColorStop(1,'#290804');
  g.fillStyle=col;g.fillRect(px-28,0,56,941);
  g.fillStyle='#d8a74a';g.fillRect(px-34,92,68,14);g.fillRect(px-34,740,68,18);
 }
 // Đèn lồng đỏ treo đối xứng
 for(const [lx,ly] of [[325,160],[260,283],[1350,165],[1411,283]]){
  g.strokeStyle='#d8a74a';g.lineWidth=3;g.beginPath();g.moveTo(lx,0);g.lineTo(lx,ly-26);g.stroke();
  g.fillStyle='#c4281b';g.beginPath();g.ellipse(lx,ly,24,30,0,0,7);g.fill();
  g.fillStyle='#f3c862';g.fillRect(lx-14,ly-32,28,6);g.fillRect(lx-12,ly+27,24,5);
 }
 // Hào quang Phật & Tượng Phật vàng trên đài sen
 g.save();g.translate(836,275);
 const halo=g.createRadialGradient(0,0,18,0,0,185+Math.sin(t*1.4)*10);
 halo.addColorStop(0,'rgba(255,236,155,.78)');halo.addColorStop(.5,'rgba(240,182,62,.28)');halo.addColorStop(1,'rgba(240,160,40,0)');
 g.fillStyle=halo;g.beginPath();g.arc(0,0,195,0,7);g.fill();
 g.strokeStyle='rgba(255,226,138,.45)';g.lineWidth=2.5;
 for(let i=0;i<16;i++){const a=i*Math.PI/8+t*.12;g.beginPath();g.moveTo(Math.cos(a)*85,Math.sin(a)*85);g.lineTo(Math.cos(a)*155,Math.sin(a)*155);g.stroke()}
 const gold=g.createLinearGradient(-70,-90,70,95);gold.addColorStop(0,'#ffe799');gold.addColorStop(.5,'#e3ae42');gold.addColorStop(1,'#a77119');
 g.fillStyle=gold;
 g.beginPath();g.arc(0,-58,36,0,7);g.fill();
 g.beginPath();g.arc(0,-98,15,0,7);g.fill();
 g.beginPath();g.moveTo(-84,88);g.quadraticCurveTo(-60,-18,0,-24);g.quadraticCurveTo(60,-18,84,88);g.closePath();g.fill();
 // Đài sen nở
 for(let i=-3;i<=3;i++){
  g.fillStyle=i%2?'#f4a7bc':'#e2839d';
  g.beginPath();g.ellipse(i*26,108+Math.abs(i)*4,25,14,i*.16,0,7);g.fill();
 }
 g.restore();
 // Ban thờ gỗ chạm, lư hương đồng & chân nến
 g.fillStyle='#4a1b0d';g.fillRect(520,542,632,46);
 g.fillStyle='#d4a145';g.fillRect(514,536,644,8);
 g.fillStyle='#c48e36';g.beginPath();g.ellipse(836,532,48,22,0,0,7);g.fill();
 g.fillStyle='#8c5c18';g.fillRect(806,532,60,12);
 // Thảm đỏ trải sàn chính điện
 g.fillStyle='rgba(154,28,20,.65)';g.beginPath();g.moveTo(680,620);g.lineTo(992,620);g.lineTo(1140,941);g.lineTo(532,941);g.closePath();g.fill();
 g.strokeStyle='rgba(242,202,102,.6)';g.lineWidth=4;g.stroke();
}
export function openHall(offer,avatar){if(!box)build();
 box.querySelectorAll('.door').forEach(d=>d.replaceWith(d.cloneNode()));box.showModal();setHallMusicMode(true);box.append(document.getElementById('community'));seating.start(avatar);box.querySelector('.view').scrollTop=0;loadHallImage();mediaKey=JSON.stringify([settings.hall_url,settings.music_url,settings.features.music]);box.querySelector('p').className='';const v=box.querySelector('.view');v.scrollLeft=(v.scrollWidth-v.clientWidth)/2;
 const say=t=>box.querySelector('p').textContent=t,mb=box.querySelector('[data-k=music]');say('Xin giữ tâm thanh tịnh. Chọn một bồ đoàn trống để tọa thiền.');music(settings.features.music&&sfxOn());bowl();for(const [key,feature] of [['offer','incense'],['bell','bell'],['mo','mo'],['music','music']])box.querySelector('[data-k='+key+']').hidden=!settings.features[feature];
 let lit=0,rang=-1e4;box.querySelector('.bar').onclick=e=>{const k=e.target.dataset.k;if(k==='out')box.close();if(k==='bell'){ctx?.resume();sfx('bell');rang=performance.now()}
  if(k==='mo')sfx('mo');
  if(k==='music'){const on=mb.getAttribute('aria-pressed')!=='true';mb.setAttribute('aria-pressed',on);mb.textContent=on?'🎵 Tắt nhạc':'🔇 Bật nhạc';music(on)}
  if(k==='offer'){const r=offer();say(r.text);box.querySelector('p').className=r.ok?'wish':'';if(r.ok)lit=performance.now()+12000}};
 const drawing=++hallEpoch;const g=box.querySelector('canvas').getContext('2d');
 const imgEl=box.querySelector('.hscene img');
 const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 const glow=(x,y,r,a)=>{const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,`rgba(255,220,130,${a})`);l.addColorStop(1,'rgba(255,170,50,0)');dot(x,y,r,l)};
 (function draw(ms=performance.now()){if(!box.open||drawing!==hallEpoch)return;if(!settings.features.music&&musicWanted)music(false);for(const [key,feature] of [['offer','incense'],['bell','bell'],['mo','mo'],['music','music']])box.querySelector('[data-k='+key+']').hidden=!settings.features[feature];const t=ms/1000,on=ms<lit;g.clearRect(0,0,1672,941);
  if(imgEl.hidden)drawProceduralHall(g,t);
  g.globalCompositeOperation='lighter';
  glow(835,272,155+Math.sin(t*1.2)*10,on?.32:.14);
  for(const [x,y] of [[325,160],[260,283],[1350,165],[1411,283]])glow(x,y,75,.24+Math.sin(t*2+x)*.06);
  for(const [x,y] of [[771,524],[898,524],[372,527],[445,531],[1234,531],[1309,531]])glow(x+Math.sin(t*13+x),y,22+Math.sin(t*11+x)*3,.75);
  for(const x of [690,975])glow(x,512,55,.3+Math.sin(t*3+x)*.07);
  g.globalCompositeOperation='source-over';
  for(let j=0,n=on?70:28;j<n;j++){const a=(t*.16+j/n)%1;dot(835+Math.sin(a*11+t+j%3*2)*a*38,530-a*260,2+a*13,`rgba(245,240,232,${(on?.22:.14)*(1-a)})`)}
  for(let i=0;i<42;i++){const x=(i*173)%520+(i%2?190:960)+Math.sin(t*.4+i)*20,y=(i*97+t*9)%360+300;dot(x,y,1.6,'rgba(255,240,190,.55)')}
  const r=(ms-rang)/1000;if(r>=0&&r<2.5){g.strokeStyle=`rgba(255,220,130,${1-r/2.5})`;g.lineWidth=4;for(const k of [0,90,180]){g.beginPath();g.arc(835,330,k+r*170,0,7);g.stroke()}}
  if(on){for(let i=0;i<26;i++){const y=(i*83+t*70)%760+80;g.fillStyle='rgba(255,170,200,.9)';g.beginPath();g.ellipse(520+(i*131)%640+Math.sin(t+i)*30,y,9,5,t+i,0,7);g.fill()}
   const b=Math.max(0,Math.sin(t*1.6))*14;g.save();g.translate(835,815);dot(0,42,0,'#000');g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(0,52,92,18,0,0,7);g.fill();
   g.fillStyle='#8a8f86';g.beginPath();g.moveTo(-78,50);g.quadraticCurveTo(-60,-60+b,0,-66+b);g.quadraticCurveTo(60,-60+b,78,50);g.quadraticCurveTo(0,72,-78,50);g.fill();
   dot(-33,-88+b*1.7,8,'#e8b894');dot(33,-88+b*1.7,8,'#e8b894');g.strokeStyle='#6f746b';g.lineWidth=4;g.beginPath();g.moveTo(-50,30);g.quadraticCurveTo(-34,-30+b,0,-20+b);g.quadraticCurveTo(34,-30+b,50,30);g.moveTo(-24,-58+b);g.quadraticCurveTo(0,-42+b,24,-58+b);g.stroke();dot(0,-92+b*1.7,37,'#2f211c');glow(-10,-108+b*1.7,24,.25);dot(0,-130+b*2,18,'#2f211c');g.restore()}
  requestAnimationFrame(draw)})()}
