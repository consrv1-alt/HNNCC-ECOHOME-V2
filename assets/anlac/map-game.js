import {installViewport} from './viewport.js?v=5.5';
import {createPlaces,legendHit} from './places.js?v=1';
import {createChickens} from './chickens.js?v=1';
import {createGlobe} from './globe.js?v=2';
import {createFireworks} from './fireworks.js?v=5.5';
import {N,E,WORLD_W,WORLD_H,MAP_GUARDS,POND,fishingPoint,cameraCenter,packMapPose,unpackMapPose,at,IS_PORTRAIT,MAP_IMAGE,toPresence,fromPresence} from './map-layout.js?v=5.5';
import {rankForLevel} from './merit.js?v=5.5';
import {nameplateAnchor,drawNameplate} from './nameplate.js?v=5.5';
import {PREVIEW_MS,effectiveMode,tourRoute,TOUR_NODES,TOUR_STOPS,tourSpeed,wheelPhase,createReleaseBatch,sampleFish,RELEASE_LIFETIME} from './world-effects.js?v=5.5';
import {guardEncounter} from './guard.js?v=3.8';
import {walkDirection,activeDirections} from './controls.js?v=5.5';
import {wrapAngle,vectorHeading,rotateTowards,legacyHeading,facingFor,directionName,compassDegrees,joystickVector,viewPoint,mapPoint,panCenter,smooth,pinchZoom,createMapGesture,clamp} from './navigation.js?v=5.5';
import {sfxOn,sfx} from './sfx.js?v=5.5';
import {settings} from './cloud.js?v=5.5';
import {vnDay} from './logic.js?v=5.5';
import {LIGHTING_MODES,resolveLighting,drawStreetPosts,drawAtmosphereAndLights} from './lighting.js?v=5.5';
import {createLedEditor,getActiveLedStrips} from './led-editor.js?v=5.5';
// V5: Tọa độ được căn theo bản đồ mới có nhà thờ.
const $=s=>document.querySelector(s),cv=$('#cv');let g=cv.getContext('2d');
const syncViewport=installViewport();
const map=new Image();map.src='/assets/anlac/'+MAP_IMAGE+'?v=5.8';
const SITES={church:{n:'⛪ Nhà thờ',act:'⛪ Hoạt động nhà thờ',type:'church',done:'Chúc bạn bình an.'},temple:{n:'🛕 Chùa',act:'Thắp hương',type:'incense',paid:1,done:'Nén hương thơm đã dâng. Chúc nhà mình bình an.'},dock:{n:'🐟 Hồ cá',act:'Thả cá',type:'fish',paid:1,done:'Đàn cá tung tăng xuống hồ.'},
bell:{n:'🔔 Gác chuông',act:'Thỉnh chuông',type:'bell',done:'Tiếng chuông ngân xa.'},lotus:{n:'🪷 Hồ sen',act:'Ngắm sen',type:'petal',done:'Sen nở, lòng nhẹ.'},br:{n:'🌉 Cầu đá',act:'Chúc bình an',type:'petal',done:'Gió hồ mát rượi.'},
garden:{n:'🌳 Vườn hoa',act:'Trồng cây',type:'petal',done:'Hoa lá xanh tươi.'},plaza:{n:'🏠 Quảng trường',act:'Ghé thăm',type:'heart',done:'Chào hàng xóm!'}};
const PEOPLE={'Bảo vệ':['#303737','#30618b',0,1],'Thiếu nữ':['#4a2f27','#6f9f90',1,1],'Chàng trai':['#2f2623','#5a7fa8',0,1],'Bé gái':['#4a2f27','#e58fa0',1,.84],'Bé trai':['#35271f','#e0a34e',0,.82],'Ông':['#d5d5d2','#8a7258',0,.97],'Bà':['#cfcfd0','#8e6c97',1,.93]};
const WHO={'👨':'Chàng trai','👩':'Thiếu nữ','👦':'Bé trai','👧':'Bé gái','👴':'Ông','👵':'Bà'};
let save={day:'',got:[]},me_who='Chàng trai',host={},nick='',myAvatarEmoji='👨';
try{const x=JSON.parse(localStorage.getItem('anlac-lotus-v1'));if(Array.isArray(x?.got))save=x}catch{}
const store=()=>{try{localStorage.setItem('anlac-lotus-v1',JSON.stringify(save))}catch{}};
function quota(){if(save.day!==vnDay()){save.day=vnDay();save.got=[]}}
let lightMode='auto',lightState=resolveLighting('auto'),lightTarget=lightState,lastLightCheck=0,previewUntil=0;
function syncTimePill(){
 const b=$('#time-mode');if(!b)return;
 b.textContent=lightMode==='auto'?`${lightTarget.icon} ${lightTarget.hhmm} · Auto`:`${lightTarget.icon} ${lightTarget.label}`;
 b.title=lightMode==='auto'?'Tự động theo giờ Việt Nam. Chạm để xem thử các cảnh.':'Xem thử 90 giây, tự trở về giờ thực. Chạm để chuyển cảnh.';
 b.classList.toggle('is-night',lightTarget.lights>0.25);
}
function setLightMode(mode){
 lightMode=mode;previewUntil=Date.now()+PREVIEW_MS;lightTarget=resolveLighting(mode);syncTimePill();
}
$('#time-mode')?.addEventListener('click',()=>{
 setLightMode(LIGHTING_MODES[(LIGHTING_MODES.indexOf(lightMode)+1)%LIGHTING_MODES.length]);
 say(lightMode==='auto'?'Ánh sáng tự động theo giờ Việt Nam.':`Xem thử: ${lightTarget.label} · tự trở về sau 90 giây.`);
});
syncTimePill();

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function snap(p){let best;for(const [u,v] of E){const a=N[u],b=N[v],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy))),q=[a[0]+dx*t,a[1]+dy*t],d=dist(p,q);if(!best||d<best.d)best={q,d,u,v}}return best}
function route(from,to){const s=snap(from),t=snap(to);if(s.u===t.u&&s.v===t.v)return[t.q];
 const P={...N,S:s.q,T:t.q},adj={};const link=(a,b)=>{(adj[a]??=[]).push(b);(adj[b]??=[]).push(a)};
 E.forEach(e=>link(...e));link('S',s.u);link('S',s.v);link('T',t.u);link('T',t.v);
 const cost={S:0},prev={},open=new Set(['S']);
 while(open.size){let k=[...open].reduce((a,b)=>cost[a]<cost[b]?a:b);open.delete(k);if(k==='T')break;for(const n of adj[k]){const c=cost[k]+dist(P[k],P[n]);if(c<(cost[n]??1e9)){cost[n]=c;prev[n]=k;open.add(n)}}}
 const out=[];for(let k='T';k&&k!=='S';k=prev[k])out.unshift(P[k]);return out}
let actorSeq=0;
const actor=(at,who,speed)=>({p:[...N[at]],path:[],who,speed,face:'front',flip:1,heading:0,targetHeading:0,step:0,pose:'',until:0,wait:0,blinkSeed:(++actorSeq)*1.37});
const me={...actor('plaza',me_who,135),look:null};
let ridingBike=false, touring=false,tourLabel='', releasedFish=[], meritFloats=[],meritHook=null;
function syncTour(){
 const b=$('#bike-tour');if(!b)return;b.hidden=!ridingBike;b.setAttribute('aria-pressed',String(touring));b.textContent=touring?'■ Dừng vòng dạo':'🚲 Dạo một vòng';
}
function stopTour(clear=true){if(!touring)return;touring=false;if(clear)me.path=[];syncTour()}
$('#bike-tour')?.addEventListener('click',()=>{
 if(!ridingBike)return;if(touring){stopTour();say('Đã dừng chuyến dạo.');return}
 resetInput();setOverview(false);pending='';me.pose='';const lead=route(me.p,N.plaza);me.path=[...lead,...tourRoute(N)];tourLabel='';touring=true;syncTour();say('🚲 Đang đạp xe dạo quanh khu An Lạc. Dùng joystick để tự lái.');
});
export function isRidingBike(){return ridingBike}
export function setMeritHandler(fn){meritHook=fn}
export function showMeritFloat(text,isLevelUp=false){
 meritFloats.push({text,x:me.p[0],y:me.p[1]-155,age:0,dur:isLevelUp?3.0:2.1,isLevelUp});
}
export function toggleBike(force){
 const next=typeof force==='boolean'?force:!ridingBike;
 if(next===ridingBike)return ridingBike;
 ridingBike=next;
 me.speed=ridingBike?155:135;
 if(!ridingBike)stopTour();syncTour();
 if(ridingBike){
  chime([880,1175]);
  for(let i=0;i<10;i++)fx.push({type:'petal',x:me.p[0]+(Math.random()-.5)*40,y:me.p[1]-20,age:-i*.05,v:(Math.random()-.5)});
  say('🚲 Đã thuê xe đạp An Lạc! Tốc độ di chuyển tăng nhanh hơn.');
 }else{
  say('Đã trả xe đạp về điểm gửi xe.');
 }
 return ridingBike;
}
function drawBike(a,t,walking,lightsOn){
 const side=a.face==='side',flip=side?a.flip:1,spin=wheelPhase(a.travel??0);
 g.save();
 g.translate(0,4);
 // Bánh sau & bánh trước
 const wheel=(wx,wy)=>{
  g.save();g.translate(wx,wy);
  g.strokeStyle='#243130';g.lineWidth=3.2;g.beginPath();g.arc(0,0,11,0,7);g.stroke();
  g.strokeStyle='#cfd9d4';g.lineWidth=1.2;
  for(let i=0;i<4;i++){const ang=spin+i*Math.PI/4;g.beginPath();g.moveTo(Math.cos(ang)*-9,Math.sin(ang)*-9);g.lineTo(Math.cos(ang)*9,Math.sin(ang)*9);g.stroke()}
  g.fillStyle='#e5b85c';g.beginPath();g.arc(0,0,2.5,0,7);g.fill();
  g.restore();
 };
 if(side){
  wheel(-15,-8);wheel(15,-8);
  // Khung xe màu xanh ngọc Ecohome
  g.strokeStyle='#208a6e';g.lineWidth=3.2;g.lineCap='round';g.lineJoin='round';
  g.beginPath();g.moveTo(-15,-8);g.lineTo(-2,-8);g.lineTo(9,-20);g.lineTo(-9,-20);g.closePath();g.stroke();
  g.beginPath();g.moveTo(15,-8);g.lineTo(9,-24);g.lineTo(13,-27);g.stroke();
  // Yên xe & giỏ hoa sen phía trước
  g.strokeStyle='#5a352b';g.lineWidth=4;g.beginPath();g.moveTo(-13,-22);g.lineTo(-5,-22);g.stroke();
  g.fillStyle='#d89c52';g.strokeStyle='#5a352b';g.lineWidth=1.3;g.beginPath();g.roundRect(11,-24,10,9,2);g.fill();g.stroke();
  oval(16,-26,3.5,3,'#ff8fbe');
  // Đèn pha xe đạp tự bật khi chiều tối!
  if(lightsOn>0.15){
   const beam=g.createLinearGradient(19,-22,85,-12);
   beam.addColorStop(0,`rgba(255,244,180,${lightsOn*0.65})`);beam.addColorStop(1,'rgba(255,230,130,0)');
   g.fillStyle=beam;g.beginPath();g.moveTo(19,-23);g.lineTo(85,-34);g.lineTo(85,4);g.lineTo(19,-19);g.closePath();g.fill();
   oval(19,-21,3,3,'#fff8c8');
  }
 }else{
  wheel(0,-6);
  g.strokeStyle='#208a6e';g.lineWidth=3.2;g.beginPath();g.moveTo(-14,-24);g.lineTo(14,-24);g.moveTo(0,-24);g.lineTo(0,-8);g.stroke();
  g.fillStyle='#d89c52';g.beginPath();g.roundRect(-7,-23,14,8,2);g.fill();
  if(lightsOn>0.15&&a.face==='front'){
   const beam=g.createRadialGradient(0,-18,2,0,-10,36);
   beam.addColorStop(0,`rgba(255,244,180,${lightsOn*0.6})`);beam.addColorStop(1,'rgba(255,230,130,0)');
   g.fillStyle=beam;g.beginPath();g.arc(0,-14,36,0,7);g.fill();
  }
 }
 g.restore();
}

const guardState={inside:null,last:{}},guards=MAP_GUARDS.map(x=>({...actor('plaza','Bảo vệ',0),p:[x.p[0]+24,x.p[1]-12],guard:x}));
let guardTimer,guardTalk=null,guardTalkUntil=0;
function showGuard(item){const notice=$('#guard-notice');$('#guard-title').textContent=settings.characters.guard.name+' · '+item.name;notice.hidden=false;guardTalk=item.id;const body=notice.querySelector?.('p'),link=settings.characters.guard.link;if(body){body.textContent=settings.guard_notice;if(link){const a=document.createElement('a');Object.assign(a,{href:link,target:'_blank',rel:'noopener noreferrer',textContent:' Xem chi tiết ↗'});body.appendChild(a)}}guardTalkUntil=performance.now()/1000+5;clearTimeout(guardTimer);guardTimer=setTimeout(()=>{notice.hidden=true},10000)}
$('#guard-close').onclick=()=>{$('#guard-notice').hidden=true;clearTimeout(guardTimer)};
const npcs=['a','e','r3','court','s1'].map((k,i)=>actor(k,Object.keys(PEOPLE).filter(k=>k!=='Bảo vệ')[i+1],38+i*4));

const hosts=['pickle','cafe'].filter(k=>N[k]).map(k=>({...actor(k,k==='cafe'?'Thiếu nữ':'Chàng trai',0),role:k}));
function goPlace(k){if(!N[k])return;chase=null;stopTour();resetInput();setOverview(false);walkTo(N[k],{k,arrival:()=>{if(k==='pickle'||k==='cafe')places.card(settings.characters[k])}});say('Đang dẫn đường…')}
const flock=createChickens({N,E});let chase=null,chaseAge=0,chaseTick=0;
const tuyen=N.garden?{...actor('garden','Thiếu nữ',0),role:'tuyen'}:null;if(tuyen){tuyen.p=[N.garden[0]-26,N.garden[1]-8];hosts.push(tuyen)}
function runFlock(dt){flock.update(dt,chase);if(!chase)return;chaseAge+=dt;chaseTick-=dt;
 if(dist(me.p,chase.p)<34){flock.catch(chase);chase=null;me.path=[];chime([880,1175,1568]);say('🐔 Bắt được gà giúp Bà Tuyền rồi!');meritHook?.('chicken')}else if(chaseAge>15)chase=null;else if(chaseTick<=0){chaseTick=.4;walkTo([...chase.p])}}
function nameTag(n,text){g.save();g.font='bold 13px system-ui';g.textAlign='center';g.lineWidth=4;g.lineJoin='round';g.strokeStyle='#0d3328';g.strokeText(text,n.p[0],n.p[1]-100);g.fillStyle='#fff';g.fillText(text,n.p[0],n.p[1]-100);g.restore()}
for(const id of ['#joystick','#cv-none'])$(id)?.addEventListener?.('pointerdown',()=>{chase=null});
const places=createPlaces($('#stage'),goPlace);
function roleFx(n,c,t){if(c.effect==='none')return;g.save();g.textAlign='center';g.font='15px system-ui';if(c.effect==='ring'){g.strokeStyle='#ffe58a';g.lineWidth=3;g.beginPath();g.ellipse(n.p[0],n.p[1],22+Math.sin(t*4)*4,9,0,0,7);g.stroke()}else for(let i=0;i<4;i++){const q=(t*.5+i/4)%1;g.globalAlpha=1-q;g.fillText(c.effect==='hearts'?'💗':'✨',n.p[0]+Math.sin(i*2.4+t)*20,n.p[1]-45-q*45)}g.restore()}
// V4.0: Đồng bộ tối đa 50 người chơi thật ngẫu nhiên khi đã đăng nhập Google & được duyệt
const remotePlayers=new Map();
let presenceApi=null,presenceOn=false,presenceCb=null,presenceBusy=false,presenceTimer=null;
export function setPresence(apiFn,enabled,onCount){
 presenceApi=apiFn;presenceCb=onCount;
 if(presenceOn===enabled)return;
 presenceOn=enabled;clearInterval(presenceTimer);
 if(!enabled){remotePlayers.clear();return}
 syncPresence();
 presenceTimer=setInterval(()=>{if(!document.hidden)syncPresence()},3000);
}
async function syncPresence(){
 if(!presenceOn||!presenceApi||presenceBusy)return;
 presenceBusy=true;
 try{
  const j=await presenceApi('presence_sync',{
   name:nick||'Cư dân An Lạc',
   avatar:myAvatarEmoji,
   x:Math.round(toPresence(me.p)[0]),
   y:Math.round(toPresence(me.p)[1]),
   face:me.face,
   flip:me.flip,
   pose:packMapPose(ridingBike&&!me.pose?'bike':me.pose,me.level||1),
   zone:'map'
  });
  const activeIds=new Set();
  for(const p of (j.players||[]).slice(0,50)){
   const decoded=unpackMapPose(p.pose);if(!decoded)continue;
   activeIds.add(p.id);
   const cur=remotePlayers.get(p.id),who=WHO[p.avatar]||'Chàng trai';
   if(cur){
    cur.target=fromPresence([p.x,p.y],decoded.layout);cur.who=who;cur.name=p.name;cur.pose=decoded.pose;cur.level=decoded.level;
    cur.targetFace=p.face||'front';cur.targetFlip=p.flip||1;
   }else{
    remotePlayers.set(p.id,{id:p.id,name:p.name,who,p:fromPresence([p.x,p.y],decoded.layout),target:fromPresence([p.x,p.y],decoded.layout),face:p.face||'front',flip:p.flip||1,step:0,pose:decoded.pose,level:decoded.level,isRemote:true,hi:0,blinkSeed:((p.id||'').charCodeAt(0)||1)*0.73});
   }
  }
  for(const id of remotePlayers.keys())if(!activeIds.has(id))remotePlayers.delete(id);
  presenceCb?.(j.total_online||1);
 }catch{/* giữ nguyên trạng thái cũ khi mạng chập chờn */}
 finally{presenceBusy=false}
}
addEventListener('pagehide',()=>{if(presenceOn&&presenceApi)presenceApi('presence_leave').catch(()=>{})});

function aim(a,dx,dy){
 if(Math.hypot(dx,dy)<1e-6)return;
 a.targetHeading=vectorHeading(dx,dy,a.targetHeading||0);
 const f=facingFor(a.targetHeading);a.face=f.face;a.flip=f.flip;
}
function turn(a,dt){a.heading=rotateTowards(a.heading??legacyHeading(a.face,a.flip),a.targetHeading??legacyHeading(a.face,a.flip),Math.PI*5,dt)}
function move(a,dt){let left=a.speed*dt,walked=0;
 while(a.path.length&&left>1e-6){const t=a.path[0],dx=t[0]-a.p[0],dy=t[1]-a.p[1],d=Math.hypot(dx,dy);
  if(d<1e-6){a.p=[...t];a.path.shift();continue;}
  aim(a,dx,dy);
  const step=Math.min(d,left);if(step===d){a.p=[...t];a.path.shift()}else{a.p[0]+=dx/d*step;a.p[1]+=dy/d*step}left-=step;walked+=step;
 }a.travel=(a.travel||0)+walked;a.step+=walked/Math.max(1,a.speed)*(6+a.speed/22);return walked>0}
function oval(x,y,rx,ry,c,r=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,r,0,7);g.fill()}
function line(c,w,...p){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(p[0],p[1]);p.length>4?g.quadraticCurveTo(p[2],p[3],p[4],p[5]):g.lineTo(p[2],p[3]);g.stroke()}
const INK='#5a352b';
function blob(x,y,rx,ry,c,r=0){oval(x,y,rx,ry,c,r);g.strokeStyle=INK;g.lineWidth=1.4;g.stroke()}
function chibi(a,t,walking,isMe){
 const [baseHair,baseRobe,baseFemale,size]=PEOPLE[a.who]||PEOPLE['Chàng trai'];
 const lk=a.look||{};
 const hair=(lk.hairColor&&lk.hairColor!=='auto')?lk.hairColor:baseHair;
 const robe=(lk.robeColor&&lk.robeColor!=='auto')?lk.robeColor:baseRobe;
 const hStyle=lk.hairStyle||'default';
 const female=hStyle==='default'?baseFemale:(hStyle==='bun'||hStyle==='long'||hStyle==='bob');
 const acc=lk.accessory||'none';
 const view=facingFor(a.heading??legacyHeading(a.face,a.flip)),side=view.side,back=view.back,turnAmt=view.turn,faceShift=turnAmt*13,pray=a.pose==='incense'||a.pose==='bell'||a.pose==='prayer'||a.pose==='candle',joy=a.pose==='heart'||a.pose==='petal'||a.pose==='fish';
 const biker=(isMe&&ridingBike&&!a.pose)||a.pose==='bike';
 const sw=walking?Math.sin(a.step):0,bob=biker?Math.sin(wheelPhase(a.travel||0))*0.7:walking?Math.abs(sw)*3.6:joy?Math.abs(Math.sin(t*9))*8.5:Math.sin(t*2.4)*.85,skin='#ffe1c8';
 g.save();g.translate(...a.p);const k=size*(isMe?1.04:a.isRemote?.95:.82)*(.78+a.p[1]/2400);g.scale(k*view.flip,k);
 oval(0,0,19,6,'rgba(16,32,26,.24)');
 if(isMe){g.strokeStyle='#ffe27a';g.lineWidth=2.4;g.beginPath();g.ellipse(0,0,23+Math.sin(t*4)*1.8,9,0,0,7);g.stroke()}
 else if(a.isRemote){g.strokeStyle='#7ee8b7cc';g.lineWidth=1.8;g.beginPath();g.ellipse(0,0,21,8,0,0,7);g.stroke()}
 const onBike=(isMe&&ridingBike&&!a.pose)||a.pose==='bike';
 if(isMe||a.isRemote)a.nameplate=nameplateAnchor(a,k,onBike);
 if(onBike){
  drawBike({...a,face:side?'side':back?'back':'front',flip:view.flip},t,walking,lightState.lights);
  const phase=wheelPhase(a.travel||0);
  for(const d of [-1,1]){const u=phase+(d>0?Math.PI:0),x=side?Math.cos(u)*7:d*6,y=-5+Math.sin(u)*5;
    line(robe,6,d*5,-18,x+3,-13,x,y);blob(x,y,4.8,2.8,'#754839');}
  g.translate(0,-14);
 }
 else{
  blob(-6.5+sw*5.5,-3-Math.max(0,sw)*4.5,6.2,4.4,'#7a4a3a');
  blob(6.5-sw*5.5,-3-Math.max(0,-sw)*4.5,6.2,4.4,'#7a4a3a');
 }
 g.translate(0,-bob);g.rotate(sw*.045);g.scale(1-.13*turnAmt,1);
 // Lớp tóc sau mềm mại
 if(female&&!back)blob(0,-48,28,25,hair);
 // Thân áo chibi gọn xinh có cổ áo & đai lưng vàng
 g.fillStyle=robe;g.strokeStyle=INK;g.lineWidth=1.45;g.beginPath();
 g.moveTo(-9,-29);g.quadraticCurveTo(-19,-13,-17,-5);g.quadraticCurveTo(0,1.5,17,-5);g.quadraticCurveTo(19,-13,9,-29);g.fill();g.stroke();
 if(!back){
  line('#fff8ea',3,-7,-29,1,-19,5,-17);
  line('#fff8ea',3,7,-29,0,-21);
  line('#ffd878',3,-13,-13,0,-10,13,-13);
 }
 // Tay áo & bàn tay nhỏ nhắn
 if(onBike){
  for(const d of [-1,1]){const x=side?13+d*2:d*13;line(robe,8,d*9,-27,x,-16,x,-10);blob(x,-10,3.6,3.6,skin)}
 }else if(pray&&!back){
  line(robe,9,-12,-26,-10,-14,-2,-20);line(robe,9,12,-26,10,-14,2,-20);
  blob(-2,-24,2.8,5.8,skin,.25);blob(2,-24,2.8,5.8,skin,-.25);
 }else for(const d of [-1,1]){
  const up=(a.pose==='heart'&&d>0)||joy&&a.pose!=='heart',x=d*(up?22:18.5)-sw*d*(side?9:2.8),y=up?-40+Math.sin(t*12)*4:-14;
  line(robe,8,d*9.5,-27,x,y);blob(x,y+(up?-2.8:2.8),3.7,3.7,skin);
 }
 // Đầu chibi tròn đầy đáng yêu + bóng cổ nhẹ
 const hy=-53.5+(walking?0:Math.sin(t*2.4-.8)*.75);
 oval(0,-30,11,3.5,'rgba(90,53,43,.14)');
 // Đôi tai nhỏ xinh
 if(!back){
  if(!side){blob(-25+turnAmt*5,hy+3,4.2,5.2,skin);if(turnAmt<.55)blob(25,hy+3,4.2,5.2,skin)}
  else blob(-15,hy+4,4.2,5.2,skin);
 }
 // Khuôn mặt bầu bĩnh
 blob(turnAmt*2.4,hy,26.5,23.5,skin);
 // Mái tóc bồng bềnh + vầng sáng tóc (angel ring)
 g.fillStyle=hair;g.strokeStyle=INK;g.lineWidth=1.4;g.beginPath();
 if(back){g.ellipse(0,hy-2,27.5,24.5,0,0,7)}
 else{
  g.moveTo(-26.5,hy+4);
  g.bezierCurveTo(-34,hy-35,34,hy-35,26.5,hy+4);
  g.quadraticCurveTo(21,hy-11,12,hy-12);
  g.quadraticCurveTo(8,hy-5,4,hy-12.5);
  g.quadraticCurveTo(-2,hy-4,-8,hy-12);
  g.quadraticCurveTo(-17,hy-5,-26.5,hy+4);
 }
 g.fill();g.stroke();
 // Ánh bóng mượt trên mái tóc
 g.strokeStyle='rgba(255,255,255,.42)';g.lineWidth=2.6;g.lineCap='round';
 g.beginPath();g.arc(0,hy-5,18,3.8,4.65);g.stroke();
 g.beginPath();g.arc(0,hy-5,18,4.9,5.25);g.stroke();

 // Búi tóc / chỏm tóc
 if(female){
  blob(side?-10:0,hy-29.5,11.5,10,hair);
  line(robe,4.5,side?-20:-10,hy-22.5,side?-10:0,hy-18.5,side?0:10,hy-22.5);
  line(robe,4,side?-20:9,hy-22.5,side?-30:21,hy-16,side?-27:19,hy-2+Math.sin(t*3)*3);
 }else{
  line(hair,4.8,2,hy-24,5,hy-35,13+Math.sin(t*3)*2,hy-30.5);
 }
 if(a.who==='Bảo vệ'){blob(0,hy-22,24,10,'#174060');blob(side?12:0,hy-14,22,4,'#102e47');if(!back)blob(side?6:0,hy-23,4,4,'#f3cd62')}
 if(a.who==='Bé gái'){for(let i=0;i<5;i++)oval(18+Math.cos(i*1.26)*4,hy-18+Math.sin(i*1.26)*4,3.4,3.4,'#ff8fb8');oval(18,hy-18,2.6,2.6,'#ffe27a')}
 if(a.who==='Bé trai'){blob(0,hy-21,20,9,'#e8574a');blob(side?20:0,hy-15,14,4,'#c8403a')}

 // Vẽ đôi mắt chibi long lanh — dùng blinkSeed cố định theo nhân vật (tuyệt đối KHÔNG lỗi chớp mắt khi di chuyển!)
 if(!back){
  const blinkSeed=a.blinkSeed??1.1;
  const blinkCycle=(t+blinkSeed)%3.9;
  const blink=blinkCycle<0.13;
  const eyePositions=side?[12.5]:[-10.5+faceShift,10.5+faceShift*.55];
  const eyeY=hy+4.8;
  for(const ex of eyePositions){
   const rx=side?4.8:Math.max(2.3,5.8-(ex>faceShift?turnAmt*3.3:turnAmt*1.4)),ry=7.2;
   if(pray||joy||blink){
    // Mắt cười cong dịu / nhắm mắt thanh tịnh
    g.strokeStyle=INK;g.lineWidth=2.5;g.lineCap='round';
    g.beginPath();g.moveTo(ex-rx+0.5,eyeY+1.2);g.quadraticCurveTo(ex,eyeY-4.6,ex+rx-0.5,eyeY+1.2);g.stroke();
   }else{
    // Tròng mắt chibi to tròn long lanh nhiều lớp
    const iris=g.createLinearGradient(ex,eyeY-ry,ex,eyeY+ry);
    iris.addColorStop(0,'#2b1815');iris.addColorStop(0.62,'#4a2820');iris.addColorStop(1,'#824b3a');
    oval(ex,eyeY,rx,ry,iris);
    // Viền mi trên cong nhẹ đáng yêu
    g.strokeStyle='#241310';g.lineWidth=2.2;g.lineCap='round';
    g.beginPath();g.arc(ex,eyeY+0.5,rx+0.5,Math.PI*1.12,Math.PI*1.88);g.stroke();
    // Lông mi nhỏ xíu bên ngoài cho nữ / trẻ em
    if(female||a.who==='Bé gái'){
     const dir=ex>=0?1:-1;
     line('#241310',1.6,ex+dir*(rx-0.4),eyeY-3.2,ex+dir*(rx+2.4),eyeY-4.8);
    }
    // Ánh sáng phản chiếu long lanh (2 hạt sáng trắng + vầng sáng đáy mắt)
    oval(ex-rx*0.32,eyeY-ry*0.36,rx*0.42,ry*0.34,'#ffffff');
    oval(ex+rx*0.34,eyeY+ry*0.34,rx*0.2,ry*0.18,'#ffffff');
    oval(ex,eyeY+ry*0.56,rx*0.45,ry*0.14,'rgba(255,214,180,.55)');
   }
   // Má hồng ửng tự nhiên + chấm sáng cute
   const bx=side?ex+2.5:ex+(ex<0?-3.5:3.5);
   oval(bx,eyeY+8.8,5.6,3.1,'rgba(255,134,142,.46)');
   oval(bx-1.5,eyeY+8.2,1.2,0.8,'rgba(255,255,255,.55)');
  }
  // Miệng cười nhỏ xinh
  const mx=side?10:faceShift*.7;
  if(joy){
   blob(mx,hy+15.2,4.4,3.8,'#e06270');
   oval(mx,hy+16.6,2.8,1.5,'#ff9aa4');
  }else{
   g.strokeStyle=INK;g.lineWidth=1.8;g.lineCap='round';
   g.beginPath();g.moveTo(mx-3.6,hy+13.8);g.quadraticCurveTo(mx,hy+17.2,mx+3.6,hy+13.8);g.stroke();
  }
  // Kính & râu của Ông (hỗ trợ chuẩn cả góc nhìn ngang)
  if(a.who==='Ông'){
   g.strokeStyle=INK;g.lineWidth=1.35;
   for(const gx of eyePositions){g.beginPath();g.arc(gx,eyeY,7.8,0,7);g.stroke()}
   if(!side){g.beginPath();g.moveTo(-2.7,eyeY);g.lineTo(2.7,eyeY);g.stroke()}
   line('#eee',4,mx-6,hy+19.5,mx,hy+26.5,mx+6,hy+19.5);
  }
 }

 if(a.who==='Bà'&&acc!=='hat'){g.fillStyle='#f2d99a';g.beginPath();g.moveTo(-30,hy-13);g.lineTo(0,hy-38);g.lineTo(30,hy-13);g.quadraticCurveTo(0,hy-7,-30,hy-13);g.fill();g.strokeStyle=INK;g.stroke()}
 if(hStyle==='long'&&!back){blob(-21,hy+18,7,18,hair);blob(21,hy+18,7,18,hair)}
 else if(hStyle==='curly'){for(const [cx,cy] of [[-24,hy-2],[24,hy-2],[-22,hy+10],[22,hy+10]])blob(cx,cy,6.5,6.5,hair)}
 else if(hStyle==='bob'&&!back){blob(-22,hy+8,6.5,11,hair);blob(22,hy+8,6.5,11,hair)}
 if(acc==='lotus'){for(let i=0;i<5;i++)oval(17+Math.cos(i*1.26)*4.5,hy-18+Math.sin(i*1.26)*4.5,3.8,3.8,'#ff94be');oval(17,hy-18,2.8,2.8,'#ffe37d')}
 else if(acc==='hat'){g.fillStyle='#f2d99a';g.beginPath();g.moveTo(-33,hy-12);g.lineTo(0,hy-40);g.lineTo(33,hy-12);g.quadraticCurveTo(0,hy-5,-33,hy-12);g.fill();g.strokeStyle=INK;g.lineWidth=1.4;g.stroke()}
 else if(acc==='glasses'&&!back){
  const gxList=side?[12.5]:[-10.5+faceShift,10.5+faceShift*.55];
  g.strokeStyle='#2b201c';g.lineWidth=1.7;
  for(const gx of gxList){g.beginPath();g.arc(gx,hy+4.8,8,0,7);g.stroke()}
  if(!side){g.beginPath();g.moveTo(-2.5,hy+4.8);g.lineTo(2.5,hy+4.8);g.stroke()}
 }
 else if(acc==='beads'&&!back){for(let i=-3;i<=3;i++)blob(i*4.2,-24+Math.abs(i)*1.2,2.2,2.2,'#8d4c24')}
 else if(acc==='scarf'){g.fillStyle='#e86f68';g.strokeStyle=INK;g.lineWidth=1.2;g.beginPath();g.roundRect(-14,-31,28,8,4);g.fill();g.stroke();if(!back){g.beginPath();g.roundRect(6,-25,6,14,3);g.fill();g.stroke()}}
 g.restore();
}
function bubble(a,text,anchor=null){g.font='bold 14px system-ui';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(text).width+16,x=a.p[0],y=anchor?anchor[1]:a.p[1]-112;g.fillStyle='#fffffff0';g.beginPath();g.roundRect(x-w/2,y-13,w,26,13);g.moveTo(x-5,y+12);g.lineTo(x,y+20);g.lineTo(x+5,y+12);g.fill();g.fillStyle='#3a2a22';g.fillText(text,x,y)}
const cat={p:[N.plaza[0]-32,N.plaza[1]+24],flip:1};
function pet(t,dt){const dx=me.p[0]-cat.p[0],dy=me.p[1]-cat.p[1],d=Math.hypot(dx,dy),run=d>42;
 if(run){const q=Math.min(d-42,Math.max(90,d*1.6)*dt);cat.p=[cat.p[0]+dx/d*q,cat.p[1]+dy/d*q];cat.flip=Math.sign(dx)||1}
 g.save();g.translate(...cat.p);g.scale(cat.flip,1);const y=run?-Math.abs(Math.sin(t*14))*4:0;oval(0,0,14,4,'#0003');g.translate(0,y);
 line('#e89a45',5,-10,-9,-22,-12,-18,-24+Math.sin(t*4)*4);blob(-2,-9,12,8,'#f4ad55');
 for(const e of [2,14]){g.fillStyle='#f4ad55';g.beginPath();g.moveTo(e,-23);g.lineTo(e+3,-34);g.lineTo(e+8,-24);g.fill();g.stroke()}
 blob(9,-19,11,9,'#ffbd68');oval(6,-20,1.8,2.4,INK);oval(14,-20,1.8,2.4,INK);oval(10,-16,1.6,1.2,'#e96f7a');g.restore()}
// Đàn cá Koi Nhật Bản nhiều dòng (Kohaku, Sanke, Showa, Yamabuki Ogon, Tancho, Orenji) bơi uốn lượn mềm mại
const KOI_PALETTES=[
 {base:'#fff7ec',hi:'#e83f25',sumi:'',fin:'#fff5e8'},        // Kohaku (trắng đỏ)
 {base:'#fff7ec',hi:'#e84326',sumi:'#232325',fin:'#fff4e6'}, // Taisho Sanke (trắng đỏ đen)
 {base:'#f6b93b',hi:'#ffdf78',sumi:'',fin:'#ffeaa7'},        // Yamabuki Ogon (vàng kim)
 {base:'#fffaf2',hi:'#e63222',sumi:'',fin:'#ffffff',tancho:1},// Tancho (trắng chấm đỏ đỉnh đầu)
 {base:'#ff6b2b',hi:'#ff9f43',sumi:'#232325',fin:'#ffd3a5'}, // Orenji / Hi Utsuri
 {base:'#26262a',hi:'#eb4326',sumi:'#fff6ea',fin:'#f4e7d8'}  // Showa
];
const KOI_SCHOOL=Array.from({length:11},(_,i)=>({
 cx:POND.center[0]+((i%3)-1)*12,
 cy:POND.center[1]+((i%2)?-8:8),
 rx:POND.rx*(.37+(i%5)*.09),
 ry:POND.ry*(.34+(i%4)*.12),
 dir:i%2?1:-1,
 speed:0.15+(i%4)*0.032,
 phase:i*1.95,
 scale:0.84+(i%4)*0.15,
 palette:KOI_PALETTES[i%KOI_PALETTES.length]
}));

function drawKoi(x,y,angle,scale,t,phase,pal,depthShadow=true){
 g.save();
 g.translate(x,y);
 g.rotate(angle);
 g.scale(scale,scale);
 const w1=Math.sin(t*7.2+phase);
 const w2=Math.sin(t*7.2+phase-1.15);
 const w3=Math.sin(t*7.2+phase-2.3);

 // Bóng cá chìm dưới làn nước giúp tạo chiều sâu chân thực
 if(depthShadow){
  g.save();
  g.translate(3,8);
  g.fillStyle='rgba(8,36,42,.22)';
  g.beginPath();
  g.moveTo(15,0);
  g.quadraticCurveTo(4,-6.5+w1*1.2,-12,w2*2.8);
  g.lineTo(-22,w3*5.5);
  g.lineTo(-12,w2*2.8);
  g.quadraticCurveTo(4,6.5+w1*1.2,15,0);
  g.fill();
  g.restore();
 }

 // Đôi vây ngực trong suốt quạt nhẹ theo nhịp bơi
 g.fillStyle=pal.fin;
 g.globalAlpha=0.78;
 const finSweep=w1*0.24;
 g.save();g.translate(3,-4);g.rotate(-0.55+finSweep);
 g.beginPath();g.ellipse(-2,-4.5,6.8,2.9,-0.35,0,7);g.fill();g.restore();
 g.save();g.translate(3,4);g.rotate(0.55-finSweep);
 g.beginPath();g.ellipse(-2,4.5,6.8,2.9,0.35,0,7);g.fill();g.restore();

 // Đuôi voan xẻ thùy mềm mại uốn theo sóng thân
 const tx=-13.5,ty=w2*2.8,tipY=w3*6.2;
 g.beginPath();
 g.moveTo(tx,ty);
 g.quadraticCurveTo(-18.5,ty-5.8+tipY*0.4,-24.5,tipY-5.2);
 g.quadraticCurveTo(-20.2,tipY*0.85,-19.2,tipY*0.75);
 g.quadraticCurveTo(-20.2,tipY*0.85,-24.5,tipY+5.2);
 g.quadraticCurveTo(-18.5,ty+5.8+tipY*0.4,tx,ty);
 g.closePath();
 g.fill();
 g.globalAlpha=1;

 // Thân cá Koi thuôn tròn đầy đặn uốn cong chữ S
 g.fillStyle=pal.base;
 g.beginPath();
 g.moveTo(15.5,0);
 g.bezierCurveTo(11,-6.8,2,-6.6,-6,-3.6+w1*1.4);
 g.quadraticCurveTo(-11.5,-2+w2*2.5,tx,ty-1.1);
 g.lineTo(tx,ty+1.1);
 g.quadraticCurveTo(-11.5,2+w2*2.5,-6,3.6+w1*1.4);
 g.bezierCurveTo(2,6.6,11,6.8,15.5,0);
 g.closePath();
 g.fill();

 // Hoa văn mảng màu đặc trưng của cá Koi (Hi đỏ / Sumi đen)
 g.save();
 g.clip();
 if(pal.tancho){
  oval(9.5,0,3.4,3.1,pal.hi);
 }else{
  oval(5.2,-1.6+w1*0.4,5.4,3.6,pal.hi,0.2);
  oval(-4.2,1.3+w1*1.1,5.2,3.1,pal.hi,-0.25);
  if(pal.sumi){
   oval(0.5,2.4+w1*0.6,2.8,2.0,pal.sumi,0.3);
   oval(-8.5,-1.1+w2*1.8,2.6,1.8,pal.sumi,-0.2);
  }
 }
 // Đường ánh sáng dọc sống lưng & vây lưng mảnh
 g.strokeStyle='rgba(255,255,255,.52)';g.lineWidth=1.5;g.lineCap='round';
 g.beginPath();g.moveTo(11,0);g.quadraticCurveTo(0,w1*1.2,-11,w2*2.4);g.stroke();
 g.restore();

 // Râu cá Koi nhỏ xíu ở đầu mũi & đôi mắt đen
 g.strokeStyle='rgba(255,245,230,.82)';g.lineWidth=0.9;
 g.beginPath();
 g.moveTo(14.5,-1.6);g.quadraticCurveTo(17,-3.6,18.2,-4.4);
 g.moveTo(14.5,1.6);g.quadraticCurveTo(17,3.6,18.2,4.4);
 g.stroke();
 oval(11.6,-2.6,1.1,0.95,'#1d1716');
 oval(11.6,2.6,1.1,0.95,'#1d1716');
 g.restore();
}

function life(t){
 // Đàn cá Koi bơi uốn lượn tự nhiên kèm gợn sóng nước nhẹ
 for(let i=0;i<KOI_SCHOOL.length;i++){
  const k=KOI_SCHOOL[i];
  const u=t*k.speed*k.dir+k.phase;
  const x=k.cx+Math.cos(u)*k.rx+Math.sin(u*2)*14;
  const y=k.cy+Math.sin(u)*k.ry+Math.cos(u*2)*6;
  const dx=(-Math.sin(u)*k.rx+Math.cos(u*2)*28)*k.speed*k.dir;
  const dy=(Math.cos(u)*k.ry-Math.sin(u*2)*12)*k.speed*k.dir;
  const ang=Math.atan2(dy,dx);
  // Vòng sóng nước lăn tăn định kỳ quanh cá Koi
  const rip=(t*0.55+i*0.37)%1;
  if(rip<0.65){
   g.strokeStyle=`rgba(255,255,255,${(0.65-rip)*0.32})`;
   g.lineWidth=1.1;
   g.beginPath();g.ellipse(x,y+2,10+rip*26,4+rip*10,0,0,7);g.stroke();
  }
  drawKoi(x,y,ang,k.scale,t,k.phase,k.palette,true);
 }
 // Bướm bay & cánh hoa rơi trong vườn
 for(let i=0;i<6;i++){const x=280+i*230+Math.sin(t*.7+i)*90,y=640-(i%3)*150+Math.cos(t*.9+i*2)*60,w=2+Math.abs(Math.sin(t*13+i))*6,c=['#ffd23f','#ff7eb6','#8fd3ff'][i%3];oval(x-w/2-1,y,w,5,c,-.4);oval(x+w/2+1,y,w,5,c,.4);line(INK,2,x,y-4,x,y+4)}
 for(let i=0;i<22;i++)oval((i*197+t*(14+i%5*4))%1700-10,(i*89+t*(20+i%4*6))%960-10,4,2.4,'#ffabc8cc',t+i);
}
const LOTUS=['b','e','r3','s1','bell1'];
function lotus(t){for(const k of LOTUS){if(save.got.includes(k))continue;const [x,y]=N[k],yy=y-14+Math.sin(t*3+x)*4;oval(x,y,11,4,'#0003');for(const [dx,r] of [[-8,-.8],[8,.8],[-4,-.3],[4,.3],[0,0]])oval(x+dx,yy,5,11,'#ff8fbe',r);oval(x,yy+4,5,3,'#ffe27a');
  if(dist(me.p,N[k])<22){save.got.push(k);store();chime([660,880]);for(let i=0;i<8;i++)fx.push({type:'heart',x:x+(Math.random()-.5)*40,y:y-40,age:-i*.08,v:0});meritHook?.(save.got.length===5?'lotus_all':'lotus');say(save.got.length===5?'Bạn đã gom đủ 5 đóa sen hôm nay! 🎉':`Nhặt được một đóa sen (${save.got.length}/5).`)}}}
let audio;
function chime(notes){if(!settings.features.sound||!sfxOn())return;try{audio??=new AudioContext();audio.resume();notes.forEach((f,i)=>{const o=audio.createOscillator(),v=audio.createGain(),at=audio.currentTime+i*.14;o.frequency.value=f;v.gain.setValueAtTime(.16,at);v.gain.exponentialRampToValueAtTime(.001,at+1.8);o.connect(v).connect(audio.destination);o.start(at);o.stop(at+1.8)})}catch{}}
const TALK=['A Di Đà Phật 🙏','Trời mát ghê!','Sen nở đẹp quá 🪷','Đi dạo không nè?','Chào hàng xóm 👋','Meo meo~'];
let W=0,H=0,dpr=1,zoom=0,overview=false,cam=[...N.plaza],freeCenter=null,renderZoom=0,fx=[],pending='',keys=new Map(),base=1,nearest=null;
function size(){dpr=Math.min(devicePixelRatio||1,2);W=Math.max(1,cv.clientWidth);H=Math.max(1,cv.clientHeight);cv.width=W*dpr;cv.height=H*dpr;base=Math.max(W/WORLD_W,H/WORLD_H);zoom=clamp(zoom||Math.max(base*1.04,IS_PORTRAIT?.62:.85),Math.min(W/WORLD_W,H/WORLD_H),Math.max(2.4,base))}
if(globalThis.ResizeObserver)new ResizeObserver(size).observe(cv);
addEventListener('resize',()=>{syncViewport();size()});
globalThis.visualViewport?.addEventListener?.('resize',()=>{syncViewport();size()});
const PLACE={church:'church',plaza:'home',temple:'temple',dock:'fish',garden:'garden',br:'bridge',bell:'bell'};
const say=t=>$('#msg').textContent=t;
const ledEditor=createLedEditor({canvas:cv,onNightPreview:()=>setLightMode('night'),onStatus:say});
function drawReleasedFish(t){
 releasedFish=releasedFish.filter(f=>t-f.start<RELEASE_LIFETIME);
 for(const f of releasedFish){const p=sampleFish(f,t);if(!p)continue;g.save();g.globalAlpha=p.alpha;
  drawKoi(p.x,p.y,p.angle,f.scale,t,f.phase,KOI_PALETTES[f.palette],p.water);
  if(p.water&&p.swim<1.6){const [x,y]=p.impact;
   for(let j=0;j<3;j++){const a=p.swim-j*.18;if(a<0)continue;g.globalAlpha=Math.max(0,1-a/1.6)*.8;
    g.strokeStyle='#d5fffa';g.lineWidth=1.8;g.beginPath();g.ellipse(x,y,5+a*36,2+a*14,0,0,7);g.stroke()}
   if(p.swim<.65){for(let i=0;i<8;i++){const a=i*Math.PI/4,age=p.swim;g.globalAlpha=1-age/.65;oval(x+Math.cos(a)*age*38,y+Math.sin(a)*age*14-65*age*(1-age/.65),2,3,'#dcfff9')}}
  }g.restore();
 }
}
const sitePin=k=>[N[k][0],N[k][1]-42];
function near(){return Object.keys(SITES).find(k=>dist(me.p,N[k])<34)}
function walkTo(p,site=''){stopTour();pending=site;me.pose='';me.path=route(me.p,p)}
function animate(type,k){stopTour();me.pose=type;me.face='front';me.targetHeading=0;me.path=[];me.until=performance.now()/1000+2.6;
 if(type==='fish'){sfx('fish');releasedFish=[...releasedFish,...createReleaseBatch(performance.now()/1000)].slice(-35);return}
 const [x,y]=N[k],o={incense:[x,y-20],fish:[x+70,y+40],bell:[N.bell[0],N.bell[1]-33],church:[x,y-65],prayer:[x,y-65],candle:[x,y-35],petal:[x,y-30],heart:[x,y-80]}[type];
 for(let i=0;i<14;i++)fx.push({type,x:o[0]+(Math.random()-.5)*50,y:o[1],age:-i*.12,v:Math.random()-.5})}
const canAct=k=>k&&(k==='church'?['church','prayer','candle','church_hall'].some(kind=>settings.features[kind]!==false):(!PLACE[k]||settings.features[SITES[k].type==='heart'?'visit':SITES[k].type==='petal'?(k==='garden'?'tree':'wish'):SITES[k].type]));
function act(){const k=near();if(!canAct(k)||me.pose)return;if(PLACE[k])host.act(PLACE[k]);else{animate('petal',k);say(SITES[k].done)}}
function effects(dt,t){fx=fx.filter(f=>(f.age+=dt)<2.2);for(const f of fx){if(f.age<0)continue;const a=f.age;g.globalAlpha=1-a/2.2;
 if(f.type==='incense')oval(f.x+Math.sin(a*4+f.v*9)*8,f.y-a*40,4+a*5,4+a*5,'#f4efe6');
 
 else if(f.type==='bell'){g.strokeStyle='#ffe27a';g.lineWidth=3;g.beginPath();g.arc(f.x,f.y,12+a*60,0,7);g.stroke()}
 else if(f.type==='candle'||f.type==='prayer'||f.type==='church'){g.fillStyle=f.type==='candle'?'#ffdf83':'#fff4c9';g.beginPath();g.arc(f.x+Math.sin(a*4+f.v*6)*6,f.y-a*22,3+Math.sin(a*3),0,7);g.fill()}
 else if(f.type==='heart'){g.font='20px sans-serif';g.fillText('💗',f.x+Math.sin(a*5)*9,f.y-a*35)}
 else oval(f.x+f.v*140*a,f.y+a*30+Math.sin(a*6)*6,6,3.5,'#ff9fc0',a*4)}g.globalAlpha=1;
 meritFloats=meritFloats.filter(m=>(m.age+=dt)<m.dur);
 for(const m of meritFloats){
  const p=m.age/m.dur,alpha=p<0.15?p/0.15:p>0.7?(1-p)/0.3:1;
  g.save();g.globalAlpha=Math.max(0,Math.min(1,alpha));
  g.font=m.isLevelUp?'bold 17px system-ui':'bold 14px system-ui';
  g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(m.text).width+20,y=m.y-p*46;
  g.fillStyle=m.isLevelUp?'rgba(228,172,56,0.95)':'rgba(18,74,58,0.92)';
  g.beginPath();g.roundRect(m.x-w/2,y-14,w,28,14);g.fill();
  g.strokeStyle='#ffe79e';g.lineWidth=1.5;g.stroke();
  g.fillStyle=m.isLevelUp?'#2f1505':'#fff8d6';
  g.fillText(m.text,m.x,y);
  g.restore();
 }}

// V4.0: Vòng tròn cảm ứng điều hướng 360° (Virtual Joystick)
const joyEl=$('#joystick'),joyKnob=$('#joy-knob');
const joy={active:false,id:null,x:0,y:0};
function updateJoy(clientX,clientY){
 if(!joyEl||!joyKnob)return;
 const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 const v=joystickVector(clientX-cx,clientY-cy,r.width*.31);
 joyKnob.style.transform=`translate3d(${v.knobX.toFixed(1)}px,${v.knobY.toFixed(1)}px,0)`;
 joy.x=v.x;joy.y=v.y;

}
function resetJoy(){joy.active=false;joy.id=null;joy.x=0;joy.y=0;joyEl?.classList.remove('active');if(joyKnob)joyKnob.style.transform='translate3d(0,0,0)'}
if(joyEl){
 joyEl.addEventListener('pointerdown',e=>{if(e.button!==0||joy.active)return;e.preventDefault();if(document.activeElement?.matches('input,textarea,[contenteditable]'))document.activeElement.blur();stopTour();me.path=[];pending='';setOverview(false);joy.active=true;joy.id=e.pointerId;joyEl.classList.add('active');try{joyEl.setPointerCapture(e.pointerId)}catch{}updateJoy(e.clientX,e.clientY)});
 joyEl.addEventListener('pointermove',e=>{if(joy.active&&e.pointerId===joy.id)updateJoy(e.clientX,e.clientY)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])joyEl.addEventListener(ev,e=>{if(e.pointerId===joy.id)resetJoy()});
 joyEl.addEventListener('contextmenu',e=>e.preventDefault());
}

// Navigation overlay and a lightweight live minimap; map coordinates stay unchanged.
const mini=$('#mini-map'),miniCtx=mini?.getContext('2d');
if(IS_PORTRAIT&&mini){mini.width=160;mini.height=240;mini.style.aspectRatio='2/3';document.getElementById('stage').classList.add('portrait-map');}
const mapSwitch=$('#map-layout-toggle');
if(mapSwitch){
 mapSwitch.textContent=IS_PORTRAIT?'↔ Ngang':'↕ Dọc';
 mapSwitch.addEventListener('click',()=>{const url=new URL(location.href);url.searchParams.set('map',IS_PORTRAIT?'landscape':'portrait');location.assign(url.href);});
}
const toolsToggle=$('#tools-toggle'),toolsStage=$('#stage');
function setTools(open){toolsToggle?.setAttribute('aria-expanded',String(open));toolsStage?.classList.toggle('tools-open',open);}
toolsToggle?.addEventListener('click',()=>setTools(toolsToggle.getAttribute('aria-expanded')!=='true'));
for(const key of ['#full','#account-toggle','#locations-toggle','#mini-toggle'])$(key)?.addEventListener('click',()=>setTools(false));
cv.addEventListener('pointerdown',()=>setTools(false));
let miniLast=-1e9,miniOpen=true,lastHeadingLabel='';
function drawRoute(ctx,z,miniature=false){
 if(!me.path.length)return;
 const end=me.path.at(-1);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(...me.p);for(const p of me.path)ctx.lineTo(...p);
 ctx.strokeStyle='rgba(15,47,38,.64)';ctx.lineWidth=(miniature?2.8:5)/z;ctx.stroke();
 ctx.setLineDash([(miniature?5:10)/z,(miniature?3:7)/z]);ctx.lineWidth=(miniature?1.5:2.5)/z;ctx.strokeStyle=touring?'#ffdf80':'#b7ffda';ctx.stroke();
 ctx.setLineDash([]);ctx.beginPath();ctx.arc(end[0],end[1],(miniature?4:10)/z,0,TAU_LOCAL);ctx.fillStyle='#fff2c3';ctx.fill();ctx.strokeStyle='#185b46';ctx.lineWidth=(miniature?1.5:2.5)/z;ctx.stroke();
 if(!miniature){ctx.fillStyle='#185b46';ctx.beginPath();ctx.arc(end[0],end[1],3/z,0,TAU_LOCAL);ctx.fill()}
 ctx.restore();
}
const TAU_LOCAL=Math.PI*2;
function drawFacingArrow(ctx,a,z){
 const h=a.heading??0,x=Math.sin(h),y=Math.cos(h),u=Math.max(.8,1/z),r=27*u;
 ctx.save();ctx.translate(a.p[0]+x*r,a.p[1]+y*r*.62);ctx.rotate(Math.atan2(y,x));ctx.beginPath();ctx.moveTo(8*u,0);ctx.lineTo(-5*u,-5*u);ctx.lineTo(-3*u,0);ctx.lineTo(-5*u,5*u);ctx.closePath();ctx.fillStyle='#fff2b4';ctx.strokeStyle='#214536';ctx.lineWidth=1.2*u;ctx.fill();ctx.stroke();ctx.restore();
}
function drawNavigation(ms,c,z){
 const active=me.path.length>0||!!pending||touring;
 $('#nav-stop').hidden=!active;
 const label=directionName(me.heading||0);
 if(label!==lastHeadingLabel){lastHeadingLabel=label;$('#heading-name').textContent=label}
 $('#heading-needle').style.transform='rotate('+compassDegrees(me.heading||0)+'deg)';
 if(ms-miniLast<100)return;miniLast=ms;
 const progress=touring?Math.max(0,TOUR_NODES.length-1-me.path.length):0;
 $('#nav-distance').textContent=touring?'🚲 '+Math.round(progress/(TOUR_NODES.length-1)*100)+'%':active?'Đang đi':freeCenter?'Đang xem':'Chạm để đi';
 if(touring){const k=TOUR_NODES[progress];if(TOUR_STOPS[k]&&tourLabel!==k){tourLabel=k;say('🚲 Tham quan · '+TOUR_STOPS[k]);}}
 if(!miniOpen||!miniCtx||!mini)return;
 const mw=mini.width||300,mh=mini.height||169,k=mw/WORLD_W,ky=mh/WORLD_H;
 miniCtx.setTransform(1,0,0,1,0,0);miniCtx.clearRect(0,0,mw,mh);
 miniCtx.setTransform(k,0,0,ky,0,0);
 if(map.complete&&map.naturalWidth){miniCtx.globalAlpha=.62;miniCtx.drawImage(map,0,0,WORLD_W,WORLD_H);miniCtx.globalAlpha=1;}
 drawRoute(miniCtx,k,true);
 miniCtx.strokeStyle='#fff';miniCtx.lineWidth=1.3/k;miniCtx.strokeRect(c[0]-W/(2*z),c[1]-H/(2*z),W/z,H/z);
 for(const id of ['church','temple','dock','plaza']){const p=N[id];miniCtx.fillStyle='#ffebae';miniCtx.beginPath();miniCtx.arc(p[0],p[1],2.5/k,0,TAU_LOCAL);miniCtx.fill()}
 miniCtx.save();miniCtx.translate(...me.p);miniCtx.rotate(Math.PI/2-(me.heading||0));miniCtx.fillStyle='#fff';miniCtx.strokeStyle='#0d553d';miniCtx.lineWidth=1.5/k;
 miniCtx.beginPath();miniCtx.moveTo(8/k,0);miniCtx.lineTo(-5/k,-5/k);miniCtx.lineTo(-2/k,0);miniCtx.lineTo(-5/k,5/k);miniCtx.closePath();miniCtx.fill();miniCtx.stroke();miniCtx.restore();
 miniCtx.setTransform(1,0,0,1,0,0);
}
function stopMovement(){resetInput();stopTour();me.path=[];pending='';me.pose='';}
function turnInPlace(delta){stopMovement();setOverview(false);me.targetHeading=wrapAngle((me.targetHeading??0)+delta*Math.PI/4);const f=facingFor(me.targetHeading);me.face=f.face;me.flip=f.flip;say('Hướng nhân vật: '+directionName(me.targetHeading));}
$('#turn-left')?.addEventListener('click',()=>turnInPlace(1));
$('#turn-right')?.addEventListener('click',()=>turnInPlace(-1));
$('#nav-stop')?.addEventListener('click',()=>{stopMovement();say('Đã dừng di chuyển.');});
$('#mini-toggle')?.addEventListener('click',()=>{miniOpen=!miniOpen;$('#minimap-body').hidden=!miniOpen;$('#mini-toggle').setAttribute('aria-expanded',String(miniOpen));$('#mini-toggle').textContent=miniOpen?'⌄ Bản đồ':'› Bản đồ';miniLast=-1e9;});
mini?.addEventListener('click',e=>{if(ledEditor.active)return;const r=mini.getBoundingClientRect();if(r.width<=0||r.height<=0)return;const p=mapPoint(e.clientX-r.left,e.clientY-r.top,r.width,r.height,WORLD_W,WORLD_H);resetInput();walkTo(p);setOverview(false);say('Đang đi tới điểm đã chọn trên bản đồ nhỏ.');});
mini?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!ledEditor.active){resetInput();walkTo(N.plaza);setOverview(false);}}});
const reducedMotion=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
let globeOn=false;const globe=createGlobe({reduced:reducedMotion});
const fireworks=createFireworks({lowPower:IS_PORTRAIT,reduced:reducedMotion,onSound:k=>{if(navigator.userActivation?.hasBeenActive!==false)sfx(k)}});
let autoFireworksShown=false,fireworksWasActive=false,fireworksLastVisible=null;
function syncFireworks(){
 const b=$('#fireworks-toggle');if(!b)return;
 b.hidden=settings.features.fireworks===false||ledEditor.active;fireworksLastVisible=!b.hidden;
 b.setAttribute('aria-pressed',String(fireworks.active));
 b.textContent=fireworks.active?'■ Dừng pháo hoa':'🎆 Pháo hoa';
}
$('#fireworks-toggle')?.addEventListener('click',()=>{
 if(settings.features.fireworks===false||ledEditor.active)return;
 if(fireworks.active){fireworks.stop();autoFireworksShown=true;say('Đã tắt pháo hoa.');}
 else if(fireworks.start()){autoFireworksShown=true;setOverview(true);say('🎆 Chúc mừng năm mới · Ecohome Nhơn Bình!');}
 else say('Hiệu ứng pháo hoa được tắt theo tùy chọn giảm chuyển động của thiết bị.');
 syncFireworks();
});
function fireworksFrame(dt){
 if(settings.features.fireworks===false||ledEditor.active||document.hidden)fireworks.stop();
 else if(settings.features.fireworks_auto===true&&lightMode==='auto'&&lightTarget.phase==='night'&&!autoFireworksShown&&!reducedMotion){
  autoFireworksShown=true;if(!fireworks.active)fireworks.start();
 }
 fireworks.update(dt);
 if(fireworks.active){
  g.save();g.setTransform(dpr,0,0,dpr,0,0);
  // Gentle evening tint, no full-screen flash. UI stays outside the canvas.
  const shade=g.createLinearGradient(0,0,0,H);shade.addColorStop(0,'rgba(3,13,34,.64)');shade.addColorStop(.72,'rgba(3,13,34,.12)');shade.addColorStop(1,'rgba(3,13,34,0)');
  g.fillStyle=shade;g.fillRect(0,0,W,H);
  fireworks.render(g,W,H);g.restore();
 }
 if(fireworksWasActive!==fireworks.active||fireworksLastVisible!==(settings.features.fireworks!==false&&!ledEditor.active)){fireworksWasActive=fireworks.active;syncFireworks()}
}
let last=0;
function frame(ms){requestAnimationFrame(frame);const t=ms/1000,dt=Math.min(.05,t-last||0);last=t;
 let walking=false;
 const moving=me.path.length>0||held().size>0||(joy.active&&(joy.x||joy.y));
 const targetSpeed=ridingBike?(touring?tourSpeed(me.p,me.path):moving?195:155):135;me.speed+=(targetSpeed-me.speed)*Math.min(1,dt*3);
 if(held().size||(joy.active&&(joy.x||joy.y)))walking=manual(dt);
 else walking=move(me,dt);
 turn(me,dt);
 if(touring&&!me.path.length){stopTour(false);say('🚲 Đã hoàn thành một vòng dạo An Lạc!')}
 const encounter=guardEncounter(me.p,guardState,ms,MAP_GUARDS);if(encounter)showGuard(encounter);
 if(me.pose&&t>me.until)me.pose='';
 if(pending&&!me.path.length&&dist(me.p,N[pending.k])<34){const task=pending;pending='';if(task.arrival)task.arrival();else animate(task.type,task.k)}
 for(const n of npcs){if(!move(n,dt)&&t>n.wait){const ks=Object.keys(N).filter(k=>!k.startsWith('road'));n.path=route(n.p,N[ks[Math.random()*ks.length|0]]);n.wait=t+2+Math.random()*4}turn(n,dt)}
 const remotes=[...remotePlayers.values()];
 for(const r of remotes){
  const dx=r.target[0]-r.p[0],dy=r.target[1]-r.p[1],d=Math.hypot(dx,dy);
  r.walking=d>2;
  if(r.walking){
   const k=Math.min(1,dt*6);r.p[0]+=dx*k;r.p[1]+=dy*k;
   aim(r,dx,dy);
   r.travel=(r.travel||0)+d*k;r.step+=dt*9;
  }else{r.face=r.targetFace||r.face;r.flip=r.targetFlip||r.flip;r.targetHeading=legacyHeading(r.face,r.flip)}
  turn(r,dt);
 }
 const fit=Math.min(W/WORLD_W,H/WORLD_H);
 const targetZoom=overview?fit:zoom;
 renderZoom=overview?targetZoom:smooth(renderZoom||targetZoom,targetZoom,dt,14);
 const z=Math.max(.001,renderZoom);
 const target=overview?cameraCenter(me.p,W,H,z,true):freeCenter||cameraCenter(me.p,W,H,z,false);
 cam=overview?[...target]:freeCenter?[...target]:[smooth(cam[0],target[0],dt,18),smooth(cam[1],target[1],dt,18)];
 const c=cam;

 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.fillStyle='#173a2c';g.fillRect(0,0,cv.width,cv.height);
 g.setTransform(dpr*z,0,0,dpr*z,dpr*(W/2-c[0]*z),dpr*(H/2-c[1]*z));
 if(ms-lastLightCheck>1000||!lastLightCheck){
  lastLightCheck=ms;lightMode=effectiveMode(lightMode,previewUntil,Date.now(),ledEditor.active);lightTarget=resolveLighting(lightMode);syncTimePill();
 }
 const blend=Math.min(1,dt*2.5),next={...lightTarget};
 for(const k of ['night','sunset','dawn','stars','glowAlpha','lights','streetLights','ledLights'])next[k]=lightState[k]+(lightTarget[k]-lightState[k])*blend;
 for(const k of ['ambientRgb','glowRgb'])next[k]=lightState[k].map((v,i)=>v+(lightTarget[k][i]-v)*blend);
 lightState=next;
 if(map.complete&&map.naturalWidth)g.drawImage(map,0,0,WORLD_W,WORLD_H);
 if(!ledEditor.active)drawRoute(g,z);
 for(let i=0;i<18;i++){g.globalAlpha=.25+.25*Math.sin(t*2+i);oval(...fishingPoint(i),10,1.6,'#fff')}g.globalAlpha=1;
 drawStreetPosts(g,lightState.streetLights??lightState.lights,t);
 life(t);drawReleasedFish(t);quota();lotus(t);pet(t,dt);
 runFlock(dt);flock.draw(g,t,chase);
 [me,...remotes,...npcs,...guards,...hosts].sort((a,b)=>a.p[1]-b.p[1]).forEach(a=>chibi(a,t,a===me?walking:a.isRemote?a.walking:a.path.length>0,a===me));
 drawAtmosphereAndLights(g,lightState,t,getActiveLedStrips(ledEditor));
 ledEditor.drawOverlay(g);
 $('#navigation-hud').hidden=ledEditor.active;$('#heading-tools').hidden=ledEditor.active;if(!ledEditor.active){drawFacingArrow(g,me,z);drawNavigation(ms,c,z)}else $('#nav-stop').hidden=true;
 // Transparent, uncluttered POI icons. Text appears near the player only.
 if(!ledEditor.active)for(const [k,s] of Object.entries(SITES)){
  const [x,y]=sitePin(k),u=Math.max(.75,1/z),close=dist(me.p,N[k])<145&&!overview;
  g.save();g.textAlign='center';g.textBaseline='middle';g.font='bold '+(close?14:19)*u+'px system-ui';
  const label=close?s.n:s.n.split(' ')[0];g.lineWidth=3*u;g.strokeStyle='#163c32';g.lineJoin='round';g.strokeText(label,x,y);g.fillStyle='#fff8dc';g.fillText(label,x,y);g.restore();
 }
 guards.forEach(n=>{if(n.guard.id===guardTalk&&t<guardTalkUntil)bubble(n,'🛡️ '+settings.characters.guard.name);else nameTag(n,'🛡 '+settings.characters.guard.name)});
 hosts.forEach(n=>{const c=settings.characters[n.role];roleFx(n,c,t);if(n===tuyen&&n.until>t)bubble(n,'Bắt hộ bà con gà! 🐔');else nameTag(n,c.name)});guards.forEach(n=>roleFx(n,settings.characters.guard,t));
 npcs.forEach((n,i)=>{const hi=n.hi>t;if(hi||(t+i*3.3)%16<2.5)bubble(n,hi?'Chào bạn nha 💗':TALK[(i+(t/16|0))%TALK.length])});
 effects(dt,t);
 // Render after atmosphere/particles so the names stay legible at night.
 for(const r of remotes){
  if(!r.nameplate)continue;
  const tag=drawNameplate(g,r.nameplate,r.name,{zoom:z,level:r.level,rank:rankForLevel(r.level)});
  if(r.hi>t)bubble(r,'Chào hàng xóm 👋',[r.nameplate[0],tag.top-28]);
 }
 if(me.nameplate)drawNameplate(g,me.nameplate,nick||'Khách ghé thăm',{own:true,zoom:z,level:me.level,rank:rankForLevel(me.level)});
 {const fit=Math.min(W/WORLD_W,H/WORLD_H);globeOn=!ledEditor.active&&(overview||renderZoom<=fit*(globeOn?1.12:1.03));globe.draw(g,W,H,dpr,dt,globeOn);}
 fireworksFrame(dt);
 const k=near(),b=$('#act');if(!me.path.length&&!pending&&k!==nearest){nearest=k;if(PLACE[k])host.select?.(PLACE[k]);}b.hidden=!canAct(k)||!!me.pose;$('#hall-enter').hidden=k!=='temple'||!!me.pose||!settings.features.hall;$('#church-enter').hidden=k!=='church'||!!me.pose||!settings.features.church_hall;if(k&&b.textContent!==SITES[k].act)b.textContent=SITES[k].act;
 cv.toScene=(px,py)=>viewPoint(px,py,W,H,c,z)}

function tapMap(clientX,clientY){if(!cv.toScene||ledEditor.active)return;stopTour();resetInput();if(globe.visible){setOverview(false);zoom=Math.max(base,IS_PORTRAIT?.62:.85);cam=cameraCenter(me.p,W,H,zoom);return}cv.focus({preventScroll:true});const r=cv.getBoundingClientRect(),p=cv.toScene(clientX-r.left,clientY-r.top);
 chase=null;const hen=flock.at(p);if(hen){if(ridingBike)toggleBike(false);setOverview(false);chase=hen;chaseAge=chaseTick=0;say('Đuổi theo chú gà nào!');return}
 if(tuyen&&dist(p,[tuyen.p[0],tuyen.p[1]-42])<36){tuyen.until=performance.now()/1000+5;const c=settings.characters.tuyen;if(c.link)places.card(c);say(c.name+': Bắt hộ bà đàn gà với, có Phước đó cháu!');return}
 const host=hosts.find(n=>dist(p,[n.p[0],n.p[1]-42])<36);if(host){goPlace(host.role);return}
 const legend=!IS_PORTRAIT&&legendHit(p);if(legend){goPlace(legend[2]);return}
 const guard=guards.find(n=>dist(p,[n.p[0],n.p[1]-42])<32);if(guard){showGuard(guard.guard);return}
 const site=Object.keys(SITES).find(k=>dist(p,sitePin(k))<Math.max(25,26/(renderZoom||1)));
 const realFriend=!site&&[...remotePlayers.values()].find(n=>dist(p,[n.p[0],n.p[1]-40])<42);
 if(realFriend){realFriend.hi=performance.now()/1000+2.5;me.pose='heart';me.path=[];pending='';me.until=performance.now()/1000+1.5;chime([523,659]);say('Bạn vừa vẫy chào '+realFriend.name+' 👋');return}
 const friend=!site&&npcs.find(n=>dist(p,[n.p[0],n.p[1]-40])<42);
 if(friend){friend.hi=performance.now()/1000+2.5;friend.path=[];friend.wait=friend.hi;me.pose='heart';me.path=[];pending='';me.until=performance.now()/1000+1.5;chime([523,659]);return}
 walkTo(site?N[site]:p);setOverview(false);if(PLACE[site])host.select(PLACE[site])}
let startPinch=1;
function inspectView(){if(!freeCenter){freeCenter=[...cam];zoom=Math.max(.001,renderZoom||zoom);overview=false;syncViewMode()}}
const mapGesture=createMapGesture({onTap:tapMap,onPan(dx,dy){if(ledEditor.active)return;inspectView();freeCenter=panCenter(freeCenter,dx,dy,renderZoom||zoom,WORLD_W,WORLD_H)},onPinch(ratio,start){if(ledEditor.active)return;if(start){inspectView();startPinch=zoom}else zoom=pinchZoom(startPinch,ratio,1,Math.min(W/WORLD_W,H/WORLD_H),Math.max(2.4,base))}});
cv.onpointerdown=e=>{if(ledEditor.handlePointerDown(e))return;if(e.button!==0||ledEditor.active||!cv.toScene)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}mapGesture.down(e.pointerId,e.clientX,e.clientY)};
cv.addEventListener('pointermove',e=>{if(!ledEditor.active)mapGesture.move(e.pointerId,e.clientX,e.clientY)});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,e=>mapGesture.up(e.pointerId,e.clientX,e.clientY,ev!=='pointerup'));
cv.addEventListener('wheel',e=>{if(ledEditor.active)return;e.preventDefault();if(overview)inspectView();zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),Math.min(W/WORLD_W,H/WORLD_H),Math.max(2.4,base))},{passive:false});


const KEY={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
let inputOrder=0;
function held(){return activeDirections([...keys.values()].sort((a,b)=>a.order-b.order).map(v=>v.dir));}
function resetInput(){keys.clear();resetJoy();}
export function releaseControls(){resetInput();mapGesture.reset()}
function syncViewMode(){$('#all').setAttribute('aria-pressed',String(overview));$('#follow')?.setAttribute('aria-pressed',String(!overview&&!freeCenter));$('#nav-mode').textContent=overview?'Toàn cảnh':freeCenter?'Khám phá':'Bám nhân vật'}
function setOverview(on){if(overview===on&&!freeCenter)return;overview=on;freeCenter=null;syncViewMode();}
function manual(dt){
 const dirs=held();
 let dx=Number(dirs.has('r'))-Number(dirs.has('l')),dy=Number(dirs.has('d'))-Number(dirs.has('u'));
 const analog=joy.active&&(joy.x||joy.y);if(analog){dx=joy.x;dy=joy.y}
 stopTour();me.path=[];pending='';if(Math.hypot(dx,dy)<.05)return false;me.pose='';setOverview(false);
 const strength=analog?Math.min(1,Math.hypot(dx,dy)):1;
 const q=walkDirection(N,E,me.p,dx,dy,me.speed*dt*strength),x=q[0]-me.p[0],y=q[1]-me.p[1],travel=Math.hypot(x,y);if(travel<1e-6){aim(me,dx,dy);return false}
 aim(me,x,y);me.p=q;me.travel=(me.travel||0)+travel;me.step+=travel/Math.max(1,me.speed)*(6+me.speed/22);return true;
}
const textTarget=e=>e.target.closest?.('input,textarea,select,[contenteditable="true"]');
addEventListener('keydown',e=>{if(e.isComposing||textTarget(e)||e.target.closest?.('button')||document.querySelector('dialog[open]')){resetInput();return}
 if(KEY[e.code]){e.preventDefault();if(!keys.has(e.code)){keys.set(e.code,{dir:KEY[e.code],order:++inputOrder});manual(.035)}}
 if(e.code==='KeyE'&&!e.repeat)act();if(e.code==='KeyQ'&&!e.repeat)turnInPlace(1);if(e.code==='KeyR'&&!e.repeat)turnInPlace(-1)});
addEventListener('keyup',e=>{keys.delete(e.code)});addEventListener('blur',()=>{resetInput();mapGesture.reset()});
document.addEventListener('focusin',e=>{if(textTarget(e)||e.target.closest?.('dialog'))resetInput()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();mapGesture.reset()}else{lastLightCheck=0;lightMode=effectiveMode(lightMode,previewUntil,Date.now(),ledEditor.active);lightTarget=resolveLighting(lightMode);syncTimePill()}});
$('#act').onclick=act;$('#in').onclick=()=>{if(overview)inspectView();zoom=clamp(zoom*1.2,Math.min(W/WORLD_W,H/WORLD_H),Math.max(2.4,base))};$('#out').onclick=()=>{if(overview)inspectView();zoom=clamp(zoom/1.2,Math.min(W/WORLD_W,H/WORLD_H),Math.max(2.4,base))};$('#all').onclick=()=>setOverview(!overview);$('#follow')?.addEventListener('click',()=>{setOverview(false);zoom=Math.max(base,IS_PORTRAIT?.62:.85);cam=cameraCenter(me.p,W,H,zoom);say('📍 Camera đang bám theo nhân vật.')});
const siteOf=place=>Object.keys(PLACE).find(k=>PLACE[k]===place);
export function connect(h){host=h}
export function setLevel(level){me.level=Math.max(1,Number(level)||1)}
export function setPlayer(avatar,name,look=null){me.who=WHO[avatar]||'Chàng trai';myAvatarEmoji=avatar||'👨';nick=name;if(look!==undefined)me.look=look}
export function goToHall(arrival){if(ridingBike)toggleBike(false);resetInput();setOverview(false);walkTo(N.temple,{k:'temple',arrival});say('Đang đi tới chính điện…');}
export function goToChurchHall(arrival){if(ridingBike)toggleBike(false);resetInput();setOverview(false);if(dist(me.p,N.church)<34)arrival();else walkTo(N.church,{k:'church',arrival});}
export function goToChurchActivity(kind,done){if(ridingBike)toggleBike(false);resetInput();setOverview(false);const arrive=()=>{animate(kind,'church');done?.()};if(dist(me.p,N.church)<34)arrive();else walkTo(N.church,{k:'church',arrival:arrive})}
export function goTo(place){resetInput();setOverview(false);walkTo(N[siteOf(place)])}
export function play(place,kind){const k=siteOf(place),type={incense:'incense',fish:'fish',bell:'bell',tree:'petal',wish:'petal',visit:'heart',church:'church',prayer:'prayer',candle:'candle'}[kind];resetInput();setOverview(false);
 if(dist(me.p,N[k])<34)animate(type,k);else{walkTo(N[k],{k,type})}}
const panel=$('#stage');
let fullScroll=0;
const setFull=on=>{if(on===panel.classList.contains('full'))return;resetInput();if(on)fullScroll=scrollY;panel.classList.toggle('full',on);$('#world').classList.toggle('immersive',on);document.documentElement.classList.toggle('lock',on);$('#full').textContent=on?'✕':'⛶';$('#full').setAttribute('aria-pressed',String(on));$('#full').setAttribute('aria-label',on?'Thoát toàn màn hình':'Toàn màn hình');zoom=0;renderZoom=0;size();if(!on)scrollTo(0,fullScroll)};
function leaveFull(){setFull(false);if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})}
$('#full').onclick=()=>{const on=!panel.classList.contains('full');if(!on){leaveFull();return;}setFull(true);try{document.documentElement.requestFullscreen?.()?.catch?.(()=>{})}catch{}syncViewport()};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&panel.classList.contains('full'))setFull(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&panel.classList.contains('full')&&$('#account-panel').hidden&&$('#interaction-panel').hidden&&$('#location-panel').hidden&&$('#chat-panel').hidden)leaveFull()});
quota();size();requestAnimationFrame(frame);

// Chibi trong Chính Điện có hào quang thiền định khi ngồi vào bồ đoàn.
export function drawHallAvatar(canvas,avatar,praying=false,sitting=false,look=null){
 const prev=g;g=canvas.getContext('2d');
 try{
  g.clearRect(0,0,canvas.width,canvas.height);
  if(sitting){
   const aura=g.createRadialGradient(canvas.width/2,canvas.height-28,4,canvas.width/2,canvas.height-28,34);
   aura.addColorStop(0,'rgba(255,224,130,0.6)');aura.addColorStop(1,'rgba(255,190,70,0)');
   g.fillStyle=aura;g.beginPath();g.arc(canvas.width/2,canvas.height-28,34,0,7);g.fill();
  }
  g.save();
  if(sitting){g.translate(0,11);g.scale(1.04,.82)}
  chibi({who:WHO[avatar]||'Chàng trai',look:look||me.look,p:[canvas.width/2,canvas.height-6],face:'front',flip:1,step:0,pose:praying||sitting?'incense':'',blinkSeed:2.0},1,false,false);
  g.restore();
 }finally{g=prev}
}
export function drawCharacterPreview(canvas,avatar,look,opts={}){
 const prev=g;g=canvas.getContext('2d');
 try{
  const w=canvas.width,h=canvas.height,t=(opts.t??performance.now()/1000);
  g.clearRect(0,0,w,h);
  const bg=g.createRadialGradient(w/2,h*0.42,10,w/2,h*0.5,w*0.65);
  bg.addColorStop(0,'#fff8e6');bg.addColorStop(1,'#dceee4');
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(20,68,54,0.12)';g.beginPath();g.ellipse(w/2,h-24,46,12,0,0,7);g.fill();
  g.save();
  g.translate(w/2,h-26);g.scale(1.72,1.72);
  chibi({who:WHO[avatar]||'Chàng trai',look,p:[0,0],face:opts.face||'front',flip:1,step:0,pose:opts.pose||'',blinkSeed:1.2},t,false,true);
  g.restore();
 }finally{g=prev}
}

cv.addEventListener('pointermove',e=>{ledEditor.handlePointerMove(e)});
cv.addEventListener('pointerup',e=>{ledEditor.handlePointerUp(e)});
cv.addEventListener('pointercancel',e=>{ledEditor.handlePointerUp(e)});
