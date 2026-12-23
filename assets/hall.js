import {labelText} from './nameplate.js?v=4.9';
import {drawHallAvatar} from './map-game.js?v=4.9';
import {createSeating} from './hall-seats.js?v=4.9';
import {setHallMusicMode} from './bgm.js?v=4.9';
import {sfx,sfxOn} from './sfx.js?v=4.9';
import {settings,request,cloudStatus} from './cloud.js?v=4.9';

let hallEpoch=0,seating,box,ctx,timer,song,run=0,mediaKey="",musicWanted=false;
const AVATAR_STYLE={
 '👨':{hair:'#2f2623',robe:'#5a7fa8',female:0,hat:''},
 '👩':{hair:'#4a2f27',robe:'#6f9f90',female:1,hat:''},
 '👦':{hair:'#35271f',robe:'#e0a34e',female:0,hat:'cap'},
 '👧':{hair:'#4a2f27',robe:'#e58fa0',female:1,hat:'flower'},
 '👴':{hair:'#d5d5d2',robe:'#8a7258',female:0,hat:''},
 '👵':{hair:'#cfcfd0',robe:'#8e6c97',female:1,hat:'scarf'}
};
const OTHER_AVATARS=['👩','👨','👵','👴','👧','👦'];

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

// Tính tọa độ phối cảnh 3D của bồ đoàn (cột 0..4, hàng hiển thị 0..3) trên ảnh Chính điện 1672x941
function seatProjection(col,rowIdx){
 const t=rowIdx/3; // 0 = hàng gần bàn thờ (xa), 1 = hàng gần người xem
 const y=658+t*222;
 const halfW=285+t*235;
 const x=836+((col-2)/2)*halfW;
 const scale=0.72+t*0.42;
 return {x,y,scale};
}

// Vẽ bồ đoàn 3D ngay trên sàn ảnh Chính điện
function drawSceneCushion(g,x,y,scale,isOwn,isOccupied,isTarget,isSeatedMe,seatNum,t){
 g.save();g.translate(x,y);g.scale(scale,scale);
 // Bóng đổ mềm
 g.fillStyle='rgba(12,4,2,.45)';g.beginPath();g.ellipse(0,11,48,17,0,0,7);g.fill();
 // Sóng sen lan tỏa nếu đang ngồi
 if(isSeatedMe){
  const p=(t*0.65)%1;
  g.strokeStyle=`rgba(255,228,136,${(1-p)*0.8})`;g.lineWidth=3.5;
  g.beginPath();g.ellipse(0,4,52+p*44,19+p*16,0,0,7);g.stroke();
  const aura=g.createRadialGradient(0,2,8,0,2,66);
  aura.addColorStop(0,'rgba(255,224,130,.52)');aura.addColorStop(1,'rgba(255,180,60,0)');
  g.fillStyle=aura;g.beginPath();g.ellipse(0,2,66,24,0,0,7);g.fill();
 }
 // Thân đệm bồ đoàn
 const grad=g.createRadialGradient(-8,-5,6,0,0,46);
 if(isOwn){grad.addColorStop(0,'#e8be66');grad.addColorStop(.7,'#b07428');grad.addColorStop(1,'#6b3e10')}
 else if(isOccupied){grad.addColorStop(0,'#8d5739');grad.addColorStop(.75,'#542d1a');grad.addColorStop(1,'#2f160b')}
 else{grad.addColorStop(0,'#b56b40');grad.addColorStop(.75,'#72361c');grad.addColorStop(1,'#421a0c')}
 g.fillStyle=grad;
 g.beginPath();g.ellipse(0,4,44,16,0,0,7);g.fill();
 g.strokeStyle=isTarget?'#fff4b8':isOwn?'#ffd978':'#cfa058';
 g.lineWidth=isTarget?3:2;g.stroke();
 // Đường chỉ viền trên mặt đệm
 g.strokeStyle='rgba(255,232,165,.45)';g.lineWidth=1.2;
 g.beginPath();g.ellipse(0,2,32,10,0,0,7);g.stroke();
 // Số bồ đoàn nhỏ phía trước
 g.fillStyle=isOwn?'#fff6cc':'rgba(255,235,195,.75)';
 g.font='bold 12px system-ui';g.textAlign='center';g.textBaseline='middle';
 g.fillText('#'+seatNum,0,22);
 g.restore();
}

// Vẽ nhân vật chibi quay mặt về hướng Tượng Phật (góc nhìn từ sau lưng) với hoạt ảnh ngồi & lạy 3 vái chân thực
function drawHallWorshipper(g,x,y,scale,avatarEmoji,t,opts){
 const {isMe=false,sitting=true,bowAmt=0,label='',look=null}=opts;
 const baseSt=AVATAR_STYLE[avatarEmoji]||AVATAR_STYLE['👨'];
 const st={
  hair:(look?.hairColor&&look.hairColor!=='auto')?look.hairColor:baseSt.hair,
  robe:(look?.robeColor&&look.robeColor!=='auto')?look.robeColor:baseSt.robe,
  female:look?.hairStyle&&look.hairStyle!=='default'?(look.hairStyle==='bun'||look.hairStyle==='long'||look.hairStyle==='bob'):baseSt.female,
  hat:look?.accessory==='hat'?'scarf':look?.accessory==='lotus'?'flower':baseSt.hat
 };
 const breathe=Math.sin(t*2.2)*(sitting?1.4:0.8);
 // bowAmt: 0 (ngồi thẳng/chắp tay) -> 1 (cúi lạy sâu xuống bồ đoàn)
 const leanY=bowAmt*34;
 const headDrop=bowAmt*42;
 const bodySquash=1-bowAmt*0.26;

 g.save();g.translate(x,y);g.scale(scale,scale);

 // Vầng hào quang thiền định sau lưng khi hành lễ hoặc đang ngồi
 if(isMe&&(sitting||bowAmt>0)){
  const r=68+bowAmt*32+Math.sin(t*3)*4;
  const halo=g.createRadialGradient(0,-54+headDrop*0.5,8,0,-54+headDrop*0.5,r);
  halo.addColorStop(0,`rgba(255,236,158,${0.42+bowAmt*0.35})`);
  halo.addColorStop(.55,`rgba(255,204,92,${0.18+bowAmt*0.2})`);
  halo.addColorStop(1,'rgba(255,180,60,0)');
  g.fillStyle=halo;g.beginPath();g.arc(0,-54+headDrop*0.5,r,0,7);g.fill();
 }

 // Bóng nhân vật trên bồ đoàn
 g.fillStyle='rgba(10,4,2,.32)';
 g.beginPath();g.ellipse(0,2,28+bowAmt*8,10+bowAmt*3,0,0,7);g.fill();

 // Chân xếp bằng (ngồi kiết già) hoặc đứng
 if(sitting){
  g.fillStyle=st.robe;g.strokeStyle='#3d231b';g.lineWidth=2;
  g.beginPath();g.ellipse(-18,-2,16,8,-.18,0,7);g.fill();g.stroke();
  g.beginPath();g.ellipse(18,-2,16,8,.18,0,7);g.fill();g.stroke();
 }else{
  g.fillStyle='#5c3a2d';
  g.beginPath();g.ellipse(-9,0,7,4.5,0,0,7);g.fill();
  g.beginPath();g.ellipse(9,0,7,4.5,0,0,7);g.fill();
 }

 // Thân áo tràng / trang phục (quay lưng về người xem)
 g.save();
 g.translate(0,(sitting?-6:-10)+breathe+leanY*0.45);
 g.scale(1+bowAmt*0.1,bodySquash);
 g.fillStyle=st.robe;g.strokeStyle='#3d231b';g.lineWidth=2;
 g.beginPath();
 g.moveTo(-26,4);
 g.quadraticCurveTo(-28,-42,0,-48);
 g.quadraticCurveTo(28,-42,26,4);
 g.quadraticCurveTo(0,12,-26,4);
 g.closePath();g.fill();g.stroke();
 // Cổ áo & dải lưng thanh lịch
 g.strokeStyle='rgba(255,244,218,.7)';g.lineWidth=3;
 g.beginPath();g.moveTo(-12,-43);g.quadraticCurveTo(0,-34,12,-43);g.stroke();
 g.strokeStyle='rgba(255,212,118,.75)';g.lineWidth=3;
 g.beginPath();g.moveTo(-22,-10);g.quadraticCurveTo(0,-4,22,-10);g.stroke();
 g.restore();

 // Hai tay chắp / đưa xuống chạm bồ đoàn khi lạy
 const handY=(sitting?-34:-40)+breathe+leanY*0.95;
 const handSpread=bowAmt>0.25?18+bowAmt*12:20-bowAmt*6;
 g.fillStyle=st.robe;g.strokeStyle='#3d231b';g.lineWidth=1.8;
 for(const dir of [-1,1]){
  g.beginPath();g.ellipse(dir*handSpread,handY,9,6,dir*(0.45+bowAmt*0.5),0,7);g.fill();g.stroke();
  g.fillStyle='#ffdcc2';
  g.beginPath();g.arc(dir*(handSpread-2),handY+4+bowAmt*4,4.2,0,7);g.fill();
  g.fillStyle=st.robe;
 }

 // Đầu & tóc (hạ thấp tự nhiên khi cúi lạy)
 const hy=(sitting?-66:-74)+breathe+headDrop;
 g.fillStyle='#ffdcc2';g.strokeStyle='#3d231b';g.lineWidth=1.8;
 g.beginPath();g.arc(0,hy,24,0,7);g.fill();g.stroke();
 // Mái tóc nhìn từ phía sau
 g.fillStyle=st.hair;
 g.beginPath();g.arc(0,hy-2,25,0,7);g.fill();g.stroke();
 // Ánh sáng hắt từ tượng Phật lên đỉnh đầu
 g.strokeStyle='rgba(255,232,165,.42)';g.lineWidth=2.8;
 g.beginPath();g.arc(0,hy-4,19,3.6,5.8);g.stroke();

 // Phụ kiện đặc trưng từng nhân vật
 if(st.female){
  g.fillStyle=st.hair;g.beginPath();g.arc(0,hy-24,10,0,7);g.fill();g.stroke();
  g.strokeStyle='#f3c862';g.lineWidth=3;g.beginPath();g.arc(0,hy-19,10,0.2,2.9);g.stroke();
 }
 if(st.hat==='flower'){
  g.fillStyle='#ff8fb8';g.beginPath();g.arc(14,hy-18,5.5,0,7);g.fill();
  g.fillStyle='#ffe27a';g.beginPath();g.arc(14,hy-18,2.4,0,7);g.fill();
 }else if(st.hat==='cap'){
  g.fillStyle='#e8574a';g.beginPath();g.ellipse(0,hy-16,22,10,0,Math.PI,Math.PI*2);g.fill();
 }else if(st.hat==='scarf'){
  g.fillStyle='#f2d99a';g.beginPath();g.moveTo(-26,hy-8);g.lineTo(0,hy-30);g.lineTo(26,hy-8);g.closePath();g.fill();g.stroke();
 }

 // Nhãn tên nổi gọn phía trên nhân vật của bạn
 if(label){
  g.font='bold 14px system-ui';g.textAlign='center';g.textBaseline='middle';
  const name=labelText(label,t=>g.measureText(t).width,190);
  const w=g.measureText(name).width+18,ly=hy-42;
  g.fillStyle='rgba(20,58,46,.88)';g.beginPath();g.roundRect(-w/2,ly-12,w,24,12);g.fill();
  g.strokeStyle='rgba(255,226,142,.85)';g.lineWidth=1.5;g.stroke();
  g.fillStyle='#fff6d4';g.fillText(name,0,ly);
 }

 g.restore();
}

let seatState={active:false,seat:1,cursor:1,area:0,cap:10,occupied:[1],avatar:'👨',playerName:'Cư dân',seated:true,praying:false},hallLook=null;
let prayStart=-1e9;
let walkerPos=null;

function build(){
 box=document.createElement('dialog');box.id='hall';box.setAttribute('aria-label','Chính điện');
 box.innerHTML=`<div class="view"><div class="hscene"><img hidden alt="Chánh điện Chùa An Lạc: tượng Phật vàng trên đài sen, ban thờ, hàng cột gỗ và bồ đoàn"><div class="hall-placeholder" hidden><strong>Chính điện An Lạc</strong><small></small></div><canvas width="1672" height="941"></canvas></div><section class="hall-floor"></section></div><div class="bar"><p role="status"></p><span class="hall-media-status" role="status"></span><button data-k="offer">🪔 Dâng hương</button><button data-k="bell">🔔 Chuông</button><button data-k="mo">🪵 Gõ mõ</button><button data-k="music" aria-pressed="false">🎵 Bật nhạc</button><button data-k="out">Trở ra</button></div><i class="door l"></i><i class="door r"></i>`;
 document.body.append(box);
 seating=createSeating(box.querySelector('.hall-floor'),{
  request,
  approved:()=>cloudStatus()==='approved',
  drawAvatar:drawHallAvatar,
  onSit:()=>sfx('mo'),
  onPray:()=>{
   prayStart=performance.now();
   ctx?.resume();
   sfx('bell');
   setTimeout(()=>{if(box?.open)sfx('mo')},650);
  },
  onChange:st=>{seatState=st}
 });
 box.addEventListener('close',()=>{hallEpoch++;run++;music(false);seating.stop();setHallMusicMode(false);const chat=document.getElementById('community');document.getElementById('stage').append(chat);document.getElementById('chat-panel').hidden=true;document.getElementById('chat-toggle').setAttribute('aria-expanded','false')});
}

function drawProceduralHall(g,t){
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
 // Hào quang & Tượng Phật vàng trên đài sen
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
 for(let i=-3;i<=3;i++){
  g.fillStyle=i%2?'#f4a7bc':'#e2839d';
  g.beginPath();g.ellipse(i*26,108+Math.abs(i)*4,25,14,i*.16,0,7);g.fill();
 }
 g.restore();
 // Ban thờ gỗ chạm & Lư hương đồng
 g.fillStyle='#4a1b0d';g.fillRect(520,542,632,46);
 g.fillStyle='#d4a145';g.fillRect(514,536,644,8);
 g.fillStyle='#c48e36';g.beginPath();g.ellipse(836,532,48,22,0,0,7);g.fill();
 g.fillStyle='#8c5c18';g.fillRect(806,532,60,12);
 // Thảm đỏ trải sàn chính điện
 g.fillStyle='rgba(154,28,20,.65)';g.beginPath();g.moveTo(680,610);g.lineTo(992,610);g.lineTo(1160,941);g.lineTo(512,941);g.closePath();g.fill();
 g.strokeStyle='rgba(242,202,102,.6)';g.lineWidth=4;g.stroke();
}

export function openHall(offer,avatar,playerName='Cư dân',look=null){hallLook=look;if(!box)build();
 walkerPos=null;prayStart=-1e9;
 box.querySelectorAll('.door').forEach(d=>d.replaceWith(d.cloneNode()));box.showModal();setHallMusicMode(true);box.append(document.getElementById('community'));seating.start(avatar,playerName);box.querySelector('.view').scrollTop=0;loadHallImage();mediaKey=JSON.stringify([settings.hall_url,settings.music_url,settings.features.music]);box.querySelector('p').className='';const v=box.querySelector('.view');v.scrollLeft=(v.scrollWidth-v.clientWidth)/2;
 const say=t=>box.querySelector('p').textContent=t,mb=box.querySelector('[data-k=music]');say('Chọn bồ đoàn bên dưới để hiện nhân vật trên Chính điện và bấm 🙏 Lễ Phật.');music(settings.features.music&&sfxOn());bowl();for(const [key,feature] of [['offer','incense'],['bell','bell'],['mo','mo'],['music','music']])box.querySelector('[data-k='+key+']').hidden=!settings.features[feature];
 let lit=0,rang=-1e4;
 box.querySelector('.bar').onclick=e=>{const k=e.target.dataset.k;if(k==='out')box.close();if(k==='bell'){ctx?.resume();sfx('bell');rang=performance.now()}
  if(k==='mo')sfx('mo');
  if(k==='music'){const on=mb.getAttribute('aria-pressed')!=='true';mb.setAttribute('aria-pressed',on);mb.textContent=on?'🎵 Tắt nhạc':'🔇 Bật nhạc';music(on)}
  if(k==='offer'){const r=offer();say(r.text);box.querySelector('p').className=r.ok?'wish':'';if(r.ok){lit=performance.now()+12000;prayStart=performance.now()}}};
 const drawing=++hallEpoch;const g=box.querySelector('canvas').getContext('2d');
 const imgEl=box.querySelector('.hscene img');
 const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 const glow=(x,y,r,a)=>{const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,`rgba(255,220,130,${a})`);l.addColorStop(1,'rgba(255,170,50,0)');dot(x,y,r,l)};

 let prevMs=performance.now();
 (function draw(ms=performance.now()){
  if(!box.open||drawing!==hallEpoch)return;
  const dt=Math.min(0.05,(ms-prevMs)/1000||0);prevMs=ms;
  if(!settings.features.music&&musicWanted)music(false);
  for(const [key,feature] of [['offer','incense'],['bell','bell'],['mo','mo'],['music','music']])box.querySelector('[data-k='+key+']').hidden=!settings.features[feature];

  const t=ms/1000;
  const prayElapsed=(ms-prayStart)/1000;
  const worshipActive=prayElapsed>=0&&prayElapsed<5.4;
  const on=ms<lit||worshipActive;
  // 3 nhịp cúi lạy khoan thai (mỗi vái 1.8 giây)
  let bowAmt=0;
  if(worshipActive){
   const cycle=(prayElapsed%1.8)/1.8;
   // Lên chậm -> giữ nhẹ ở đáy -> ngẩng lên mượt
   bowAmt=Math.pow(Math.sin(cycle*Math.PI),1.35);
  }

  g.clearRect(0,0,1672,941);
  if(imgEl.hidden)drawProceduralHall(g,t);

  // Ánh sáng hào quang, đèn lồng & nến
  g.globalCompositeOperation='lighter';
  glow(835,272,165+Math.sin(t*1.2)*10+(worshipActive?45:0),on?.38:.15);
  for(const [x,y] of [[325,160],[260,283],[1350,165],[1411,283]])glow(x,y,75,.24+Math.sin(t*2+x)*.06);
  for(const [x,y] of [[771,524],[898,524],[372,527],[445,531],[1234,531],[1309,531]])glow(x+Math.sin(t*13+x),y,22+Math.sin(t*11+x)*3,.75);
  for(const x of [690,975])glow(x,512,55,.3+Math.sin(t*3+x)*.07);
  g.globalCompositeOperation='source-over';

  // Khói hương từ lư đồng
  for(let j=0,n=on?74:28;j<n;j++){const a=(t*.16+j/n)%1;dot(835+Math.sin(a*11+t+j%3*2)*a*40,530-a*270,2+a*13,`rgba(245,240,232,${(on?.25:.14)*(1-a)})`)}

  // Hạt bụi vàng thiền định
  for(let i=0,cnt=on?68:40;i<cnt;i++){
   const x=(i*173)%960+356+Math.sin(t*.45+i)*24,y=(i*97+t*(on?16:9))%460+240;
   dot(x,y,on?2.2:1.6,`rgba(255,240,190,${on?.75:.5})`);
  }

  // Sóng chuông
  const r=(ms-rang)/1000;
  if(r>=0&&r<2.5){g.strokeStyle=`rgba(255,220,130,${1-r/2.5})`;g.lineWidth=4;for(const k of [0,90,180]){g.beginPath();g.arc(835,330,k+r*170,0,7);g.stroke()}}

  // Vẽ dãy bồ đoàn & nhân vật trực tiếp trên ảnh Chính điện theo đúng ghế đã chọn bên dưới!
  const firstInZone=seatState.area*50+1;
  const lastInZone=Math.min(seatState.cap,(seatState.area+1)*50);
  const focusSeat=seatState.cursor||seatState.seat||firstInZone;
  const focusRow=Math.floor((focusSeat-firstInZone)/5);
  const totalRows=Math.ceil((lastInZone-firstInZone+1)/5);
  // Hiển thị 4 hàng liên tiếp quanh hàng người chơi đang chọn để giữ phối cảnh sâu rõ nét
  const startRow=Math.max(0,Math.min(Math.max(0,totalRows-4),focusRow-1));
  const endRow=Math.min(totalRows-1,startRow+3);
  const occSet=new Set(seatState.occupied||[]);

  // Tính vị trí mục tiêu của nhân vật của bạn trên ảnh Chính điện (di chuyển mượt bằng Lerp)
  const myCol=(focusSeat-firstInZone)%5;
  const myRowIdx=Math.max(0,Math.min(3,focusRow-startRow));
  const myTarget=seatProjection(myCol,myRowIdx);
  if(!walkerPos)walkerPos={x:myTarget.x,y:myTarget.y,scale:myTarget.scale};
  const lerp=Math.min(1,dt*8);
  walkerPos.x+=(myTarget.x-walkerPos.x)*lerp;
  walkerPos.y+=(myTarget.y-walkerPos.y)*lerp;
  walkerPos.scale+=(myTarget.scale-walkerPos.scale)*lerp;

  // Vẽ theo thứ tự từ hàng xa -> hàng gần để chiều sâu 3D tự nhiên
  for(let row=startRow;row<=endRow;row++){
   const rowIdx=row-startRow;
   // 1. Vẽ bồ đoàn của hàng này
   for(let col=0;col<5;col++){
    const num=firstInZone+row*5+col;
    if(num>lastInZone)continue;
    const p=seatProjection(col,rowIdx);
    const isOwn=num===seatState.seat;
    const isTarget=num===focusSeat;
    const isOther=occSet.has(num)&&!isOwn;
    const isSeatedMe=isOwn&&seatState.seated&&focusSeat===seatState.seat;
    drawSceneCushion(g,p.x,p.y,p.scale,isOwn,isOther,isTarget,isSeatedMe,num,t);
   }
   // 2. Vẽ người chơi khác đang ngồi ở hàng này
   for(let col=0;col<5;col++){
    const num=firstInZone+row*5+col;
    if(num>lastInZone)continue;
    if(occSet.has(num)&&num!==seatState.seat){
     const p=seatProjection(col,rowIdx);
     const av=OTHER_AVATARS[num%OTHER_AVATARS.length];
     drawHallWorshipper(g,p.x,p.y-2,p.scale*0.92,av,t+num,{isMe:false,sitting:true,bowAmt:0});
    }
   }
   // 3. Vẽ nhân vật của bạn đúng tầng chiều sâu của hàng đang đứng/ngồi
   if(row===focusRow){
    const isSeatedNow=seatState.seated&&focusSeat===seatState.seat;
    const tag=(seatState.playerName||'Bạn')+' · #'+focusSeat;
    drawHallWorshipper(g,walkerPos.x,walkerPos.y-2,walkerPos.scale*1.04,seatState.avatar||'👨',t,{
     isMe:true,
     sitting:isSeatedNow,
     bowAmt:isSeatedNow?bowAmt:0,
     label:tag,
     look:hallLook
    });
   }
  }

  // Hiệu ứng cánh hoa sen rơi & câu niệm khi đang Lễ Phật / Dâng hương
  if(on){
   for(let i=0;i<30;i++){
    const py=(i*83+t*68)%780+60;
    const px=420+(i*137)%830+Math.sin(t*1.2+i)*34;
    g.fillStyle=i%3?'rgba(255,182,208,.92)':'rgba(255,232,155,.88)';
    g.beginPath();g.ellipse(px,py,10,5.2,t*1.1+i,0,7);g.fill();
   }
  }
  if(worshipActive){
   const alpha=Math.min(1,prayElapsed*2,Math.max(0,(5.4-prayElapsed)*2));
   const bowNum=Math.min(3,Math.floor(prayElapsed/1.8)+1);
   g.save();g.globalAlpha=alpha;
   g.font='600 28px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
   const chant=`🪷 Nam mô A Di Đà Phật · Vái thứ ${bowNum}/3 🪷`;
   const tw=g.measureText(chant).width+44;
   g.fillStyle='rgba(46,16,8,.76)';
   g.beginPath();g.roundRect(836-tw/2,120,tw,52,26);g.fill();
   g.strokeStyle='rgba(255,222,130,.85)';g.lineWidth=2;g.stroke();
   g.fillStyle='#fff2c2';g.fillText(chant,836,146);
   g.restore();
  }

  requestAnimationFrame(draw);
 })();
}
