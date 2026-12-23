import {GUARDS,guardEncounter} from './guard.js?v=3.8';
import {walkDirection,activeDirections} from './controls.js?v=3.7';
import {sfxOn} from './sfx.js?v=4.1';
import {settings} from './cloud.js?v=4.1';
import {vnDay} from './logic.js';
// Toạ độ tính trực tiếp trên ảnh bản đồ 1672×941, nên nhân vật luôn khớp đường đi.
const $=s=>document.querySelector(s),cv=$('#cv');let g=cv.getContext('2d');
const map=new Image();map.src='/assets/anlac/world.png';
const N={plaza:[505,770],arch:[500,680],a:[640,705],b:[722,635],c:[810,575],d:[900,540],e:[975,498],f:[1012,440],h:[1035,388],i:[1074,348],gate:[1077,300],court:[1135,277],temple:[1192,240],
bell1:[1060,245],bell:[958,215],lotus:[1350,265],br0:[1150,398],br1:[1190,396],br:[1260,372],br2:[1335,394],r0:[1400,393],r1:[1465,392],r2:[1540,440],r3:[1580,530],r4:[1575,645],r5:[1525,715],r6:[1430,772],r7:[1310,808],r8:[1150,820],s1:[975,805],s2:[880,760],s3:[835,695],s4:[800,635],
k0:[900,682],k1:[942,706],dock:[1055,718],v1:[640,770],garden:[725,748],home:[410,700]};
const E='plaza-arch plaza-a a-b b-c c-d d-e e-f f-h h-i i-gate gate-court court-temple court-bell1 bell1-bell court-lotus h-br0 br0-br1 br1-br br-br2 br2-r0 r0-r1 r1-r2 r2-r3 r3-r4 r4-r5 r5-r6 r6-r7 r7-r8 r8-s1 s1-s2 s2-s3 s3-s4 s4-c s3-k0 k0-k1 k1-dock plaza-v1 v1-garden garden-b plaza-home'.split(' ').map(e=>e.split('-'));
const SITES={temple:{n:'🛕 Chùa',act:'Thắp hương',type:'incense',paid:1,done:'Nén hương thơm đã dâng. Chúc nhà mình bình an.'},dock:{n:'🐟 Hồ cá',act:'Thả cá',type:'fish',paid:1,done:'Đàn cá tung tăng xuống hồ.'},
bell:{n:'🔔 Gác chuông',act:'Thỉnh chuông',type:'bell',done:'Tiếng chuông ngân xa.'},lotus:{n:'🪷 Hồ sen',act:'Ngắm sen',type:'petal',done:'Sen nở, lòng nhẹ.'},br:{n:'🌉 Cầu đá',act:'Chúc bình an',type:'petal',done:'Gió hồ mát rượi.'},
garden:{n:'🌳 Vườn hoa',act:'Trồng cây',type:'petal',done:'Hoa lá xanh tươi.'},plaza:{n:'🏠 Quảng trường',act:'Ghé thăm',type:'heart',done:'Chào hàng xóm!'}};
const PEOPLE={'Bảo vệ':['#303737','#30618b',0,1],'Thiếu nữ':['#4a2f27','#6f9f90',1,1],'Chàng trai':['#2f2623','#5a7fa8',0,1],'Bé gái':['#4a2f27','#e58fa0',1,.84],'Bé trai':['#35271f','#e0a34e',0,.82],'Ông':['#d5d5d2','#8a7258',0,.97],'Bà':['#cfcfd0','#8e6c97',1,.93]};
const WHO={'👨':'Chàng trai','👩':'Thiếu nữ','👦':'Bé trai','👧':'Bé gái','👴':'Ông','👵':'Bà'};
// V4.2: Tùy chỉnh nhân vật (kiểu tóc, màu tóc, trang phục, màu trang phục, phụ kiện)
export const HAIR_STYLES=[
 {id:'short',label:'Ngắn gọn'},{id:'long',label:'Tóc dài'},{id:'bun',label:'Búi cao'},
 {id:'curly',label:'Tóc xoăn'},{id:'twin',label:'Hai bím'},{id:'ponytail',label:'Đuôi ngựa'}
];
export const HAIR_COLORS=[
 {id:'#25201e',label:'Đen nhánh'},{id:'#5c3828',label:'Nâu hạt dẻ'},{id:'#9c6438',label:'Nâu vàng'},
 {id:'#d8dadf',label:'Bạc trắng'},{id:'#8a2b36',label:'Đỏ rượu'},{id:'#22334a',label:'Xanh đen'},
 {id:'#5c4370',label:'Tím khói'},{id:'#d4a24c',label:'Vàng mật'}
];
export const OUTFIT_STYLES=[
 {id:'aodai',label:'Áo dài'},{id:'aolam',label:'Áo lam'},{id:'casual',label:'Dạo phố'},
 {id:'dress',label:'Váy sen'},{id:'baba',label:'Áo bà ba'},{id:'sport',label:'Thể thao'}
];
export const OUTFIT_COLORS=[
 {id:'#5a7fa8',label:'Xanh lam'},{id:'#4f9a88',label:'Ngọc bích'},{id:'#e07a9a',label:'Hồng sen'},
 {id:'#d99b38',label:'Vàng nghệ'},{id:'#836096',label:'Tím Huế'},{id:'#c94b4b',label:'Đỏ son'},
 {id:'#e6dfd3',label:'Trắng kem'},{id:'#4e6e58',label:'Xanh rêu'}
];
export const ACCESSORIES=[
 {id:'none',label:'Không'},{id:'hat_la',label:'Nón lá'},{id:'glasses',label:'Kính tròn'},
 {id:'flower',label:'Hoa cài'},{id:'cap',label:'Mũ lưỡi trai'},{id:'scarf',label:'Khăn choàng'}
];
export const DEFAULT_STYLE={hairStyle:'',hairColor:'',outfitStyle:'',outfitColor:'',accessory:'none'};
let myStyle={...DEFAULT_STYLE};
try{const savedSt=JSON.parse(localStorage.getItem('ecohome-anlac-style-v42'));if(savedSt&&typeof savedSt==='object')myStyle={...DEFAULT_STYLE,...savedSt}}catch{}
export function getPlayerStyle(){return {...myStyle}}
export function setPlayerStyle(st){myStyle={...DEFAULT_STYLE,...(st||{})};me.style={...myStyle};try{localStorage.setItem('ecohome-anlac-style-v42',JSON.stringify(myStyle))}catch{}}

let save={day:'',got:[]},me_who='Chàng trai',host={},nick='',myAvatarEmoji='👨';
try{const x=JSON.parse(localStorage.getItem('anlac-lotus-v1'));if(Array.isArray(x?.got))save=x}catch{}
const store=()=>{try{localStorage.setItem('anlac-lotus-v1',JSON.stringify(save))}catch{}};
function quota(){if(save.day!==vnDay()){save.day=vnDay();save.got=[]}}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function snap(p){let best;for(const [u,v] of E){const a=N[u],b=N[v],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy))),q=[a[0]+dx*t,a[1]+dy*t],d=dist(p,q);if(!best||d<best.d)best={q,d,u,v}}return best}
function route(from,to){const s=snap(from),t=snap(to);if(s.u===t.u&&s.v===t.v)return[t.q];
 const P={...N,S:s.q,T:t.q},adj={};const link=(a,b)=>{(adj[a]??=[]).push(b);(adj[b]??=[]).push(a)};
 E.forEach(e=>link(...e));link('S',s.u);link('S',s.v);link('T',t.u);link('T',t.v);
 const cost={S:0},prev={},open=new Set(['S']);
 while(open.size){let k=[...open].reduce((a,b)=>cost[a]<cost[b]?a:b);open.delete(k);if(k==='T')break;for(const n of adj[k]){const c=cost[k]+dist(P[k],P[n]);if(c<(cost[n]??1e9)){cost[n]=c;prev[n]=k;open.add(n)}}}
 const out=[];for(let k='T';k&&k!=='S';k=prev[k])out.unshift(P[k]);return out}
const actor=(at,who,speed)=>({p:[...N[at]],path:[],who,speed,face:'front',flip:1,step:0,pose:'',until:0,wait:0});
const me={...actor('plaza',me_who,135),style:{...myStyle}};
const guardState={inside:null,last:{}},guards=GUARDS.map(x=>({...actor('plaza','Bảo vệ',0),p:[x.p[0]+24,x.p[1]-12],guard:x}));
let guardTimer,guardTalk=null,guardTalkUntil=0;
function showGuard(item){const notice=$('#guard-notice');$('#guard-title').textContent='Bảo vệ · '+item.name;notice.hidden=false;guardTalk=item.id;guardTalkUntil=performance.now()/1000+5;clearTimeout(guardTimer);guardTimer=setTimeout(()=>{notice.hidden=true},6500)}
$('#guard-close').onclick=()=>{$('#guard-notice').hidden=true;clearTimeout(guardTimer)};
const npcs=['a','e','r3','court','s1'].map((k,i)=>actor(k,Object.keys(PEOPLE).filter(k=>k!=='Bảo vệ')[i+1],38+i*4));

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
   x:Math.round(me.p[0]),
   y:Math.round(me.p[1]),
   face:me.face,
   flip:me.flip,
   pose:me.pose,
   zone:'map'
  });
  const activeIds=new Set();
  for(const p of (j.players||[]).slice(0,50)){
   activeIds.add(p.id);
   const cur=remotePlayers.get(p.id),who=WHO[p.avatar]||'Chàng trai';
   if(cur){
    cur.target=[p.x,p.y];cur.who=who;cur.name=p.name;cur.pose=p.pose||'';
    cur.targetFace=p.face||'front';cur.targetFlip=p.flip||1;
   }else{
    remotePlayers.set(p.id,{id:p.id,name:p.name,who,p:[p.x,p.y],target:[p.x,p.y],face:p.face||'front',flip:p.flip||1,step:0,pose:p.pose||'',isRemote:true,hi:0});
   }
  }
  for(const id of remotePlayers.keys())if(!activeIds.has(id))remotePlayers.delete(id);
  presenceCb?.(j.total_online||1);
 }catch{/* giữ nguyên trạng thái cũ khi mạng chập chờn */}
 finally{presenceBusy=false}
}
addEventListener('pagehide',()=>{if(presenceOn&&presenceApi)presenceApi('presence_leave').catch(()=>{})});

function move(a,dt){let left=a.speed*dt,walked=0;
 while(a.path.length&&left>1e-6){const t=a.path[0],dx=t[0]-a.p[0],dy=t[1]-a.p[1],d=Math.hypot(dx,dy);
  if(d<1e-6){a.p=[...t];a.path.shift();continue;}
  a.face=Math.abs(dx)>Math.abs(dy)*.9?'side':dy<0?'back':'front';if(Math.abs(dx)>.001)a.flip=Math.sign(dx);
  const step=Math.min(d,left);if(step===d){a.p=[...t];a.path.shift()}else{a.p[0]+=dx/d*step;a.p[1]+=dy/d*step}left-=step;walked+=step;
 }a.step+=walked/a.speed*(6+a.speed/22);return walked>0}
function oval(x,y,rx,ry,c,r=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,r,0,7);g.fill()}
function line(c,w,...p){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(p[0],p[1]);p.length>4?g.quadraticCurveTo(p[2],p[3],p[4],p[5]):g.lineTo(p[2],p[3]);g.stroke()}
const INK='#5a352b';
function blob(x,y,rx,ry,c,r=0){oval(x,y,rx,ry,c,r);g.strokeStyle=INK;g.lineWidth=1.4;g.stroke()}
function chibi(a,t,walking,isMe){
 const baseInfo=PEOPLE[a.who]||PEOPLE['Chàng trai'];
 const st=a.style||(isMe?myStyle:null)||{};
 const hair=st.hairColor||baseInfo[0];
 const robe=st.outfitColor||baseInfo[1];
 const female=st.hairStyle?['long','bun','twin','ponytail','curly'].includes(st.hairStyle):Boolean(baseInfo[2]);
 const hairStyle=st.hairStyle||(baseInfo[2]?'bun':'short');
 const outfitStyle=st.outfitStyle||'aolam';
 const accessory=st.accessory||'none';
 const size=baseInfo[3],side=a.face==='side',back=a.face==='back',pray=a.pose==='incense'||a.pose==='bell',joy=a.pose==='heart'||a.pose==='petal'||a.pose==='fish';
 const sw=walking?Math.sin(a.step):0,bob=walking?Math.abs(sw)*4:joy?Math.abs(Math.sin(t*9))*9:Math.sin(t*2.4)*.8,skin='#ffdcc2';
 g.save();g.translate(...a.p);const k=size*(isMe?1.02:a.isRemote?.94:.8)*(.78+a.p[1]/2400);g.scale(k*(side?a.flip:1),k);
 oval(0,0,19,6,'#0004');
 if(isMe){g.strokeStyle='#ffe27a';g.lineWidth=2.5;g.beginPath();g.ellipse(0,0,23+Math.sin(t*4)*2,9,0,0,7);g.stroke()}
 else if(a.isRemote){g.strokeStyle='#7ee8b7cc';g.lineWidth=1.8;g.beginPath();g.ellipse(0,0,21,8,0,0,7);g.stroke()}
 // Giày / chân
 blob(-7+sw*6,-3-Math.max(0,sw)*5,6.5,4.5,'#7a4a3a');blob(7-sw*6,-3-Math.max(0,-sw)*5,6.5,4.5,'#7a4a3a');
 g.translate(0,-bob);g.rotate(sw*.05);
 // Tóc sau lưng (cho tóc dài / xoăn / hai bím / đuôi ngựa)
 if(!back){
  if(hairStyle==='long'){blob(0,-42,28,29,hair)}
  else if(hairStyle==='curly'){blob(-18,-44,12,14,hair);blob(18,-44,12,14,hair);blob(0,-46,26,24,hair)}
  else if(hairStyle==='twin'){blob(-22,-38,9,17,hair,.22);blob(22,-38,9,17,hair,-.22)}
  else if(hairStyle==='ponytail'){blob(side?-22:16,-45,10,19,hair,side?.35:-.25)}
  else if(female){blob(0,-48,27,24,hair)}
 }
 // Thân / Trang phục theo outfitStyle
 g.fillStyle=robe;g.strokeStyle=INK;g.lineWidth=1.4;
 if(outfitStyle==='dress'){
  g.beginPath();g.moveTo(-9,-29);g.quadraticCurveTo(-22,-10,-21,-4);g.quadraticCurveTo(0,2,21,-4);g.quadraticCurveTo(22,-10,9,-29);g.fill();g.stroke();
  if(!back){line('#fff7e8',2.4,-14,-11,0,-7,14,-11);oval(0,-18,4,4,'#ffd36e')}
 }else if(outfitStyle==='aodai'){
  g.beginPath();g.moveTo(-9,-29);g.quadraticCurveTo(-18,-13,-16,-3);g.quadraticCurveTo(0,2,16,-3);g.quadraticCurveTo(18,-13,9,-29);g.fill();g.stroke();
  if(!back){line('#fff6e4',2.6,-6,-29,6,-29);line('#ffd36e',2.4,0,-27,0,-4);oval(0,-20,3.5,3.5,'#ffe27a')}
 }else if(outfitStyle==='casual'||outfitStyle==='sport'){
  g.beginPath();g.moveTo(-10,-29);g.lineTo(-15,-12);g.lineTo(15,-12);g.lineTo(10,-29);g.closePath();g.fill();g.stroke();
  g.fillStyle=outfitStyle==='sport'?'#2d3a4b':'#3d526b';
  g.beginPath();g.roundRect(-13,-13,26,9,3);g.fill();g.stroke();
  if(!back){
   if(outfitStyle==='sport'){line('#ffffffcc',2.4,-11,-24,11,-24);line('#ffe27a',2.2,-9,-19,9,-19)}
   else{line('#fff',2.6,-5,-29,0,-23,5,-29);oval(0,-19,2,2,'#fff')}
  }
 }else if(outfitStyle==='baba'){
  g.beginPath();g.moveTo(-9,-29);g.quadraticCurveTo(-17,-13,-15,-6);g.quadraticCurveTo(0,-1,15,-6);g.quadraticCurveTo(17,-13,9,-29);g.fill();g.stroke();
  if(!back){line('#5a352b',1.6,0,-28,0,-7);oval(-7,-12,4,3,'#0002');oval(7,-12,4,3,'#0002')}
 }else{
  // Áo lam đi chùa mặc định
  g.beginPath();g.moveTo(-9,-29);g.quadraticCurveTo(-19,-13,-17,-5);g.quadraticCurveTo(0,1,17,-5);g.quadraticCurveTo(19,-13,9,-29);g.fill();g.stroke();
  if(!back){line('#fff6e4',3,-7,-29,1,-19,5,-17);line('#fff6e4',3,7,-29,0,-21);line('#ffd36e',3,-13,-13,0,-10,13,-13)}
 }
 // Khăn choàng cổ
 if(accessory==='scarf'){
  line('#e85d5d',6,-11,-28,0,-24,11,-28);
  if(!back)line('#e85d5d',5,6,-26,9,-16);
 }
 // Tay
 if(pray&&!back){line(robe,9,-12,-26,-11,-14,-2,-20);line(robe,9,12,-26,11,-14,2,-20);blob(-2,-24,2.8,6,skin,.25);blob(2,-24,2.8,6,skin,-.25)}
 else for(const d of [-1,1]){const up=(a.pose==='heart'&&d>0)||joy&&a.pose!=='heart',x=d*(up?22:19)-sw*d*(side?10:3),y=up?-40+Math.sin(t*12)*4:-14;line(robe,8,d*10,-27,x,y);blob(x,y+(up?-3:3),3.8,3.8,skin)}
 // Đầu
 const hy=-53+(walking?0:Math.sin(t*2.4-.8)*.7);
 blob(0,hy,26,23,skin);
 g.fillStyle=hair;g.beginPath();
 if(back)g.ellipse(0,hy-2,27,24,0,0,7);
 else{g.moveTo(-26,hy+4);g.bezierCurveTo(-33,hy-34,33,hy-34,26,hy+4);g.quadraticCurveTo(22,hy-12,12,hy-12);g.quadraticCurveTo(10,hy-6,5,hy-13);g.quadraticCurveTo(-6,hy-6,-22,hy-7)}
 g.fill();g.stroke();
 g.strokeStyle='#fff5';g.lineWidth=2.5;g.beginPath();g.arc(0,hy-4,18,3.9,4.6);g.stroke();
 // Chi tiết kiểu tóc phía trên
 if(hairStyle==='bun'){
  blob(side?-10:0,hy-29,11,10,hair);
  line(robe,4.5,side?-20:-10,hy-22,side?-10:0,hy-18,side?0:10,hy-22);
  line(robe,4,side?-20:9,hy-22,side?-30:21,hy-16,side?-27:19,hy-2+Math.sin(t*3)*3);
 }else if(hairStyle==='twin'){
  blob(-20,hy-18,6,6,robe);blob(20,hy-18,6,6,robe);
 }else if(hairStyle==='ponytail'){
  blob(side?-16:12,hy-24,6,5,robe);
 }else if(hairStyle==='curly'){
  blob(-18,hy-20,9,8,hair);blob(18,hy-20,9,8,hair);blob(0,hy-26,11,8,hair);
 }else if(hairStyle==='short'){
  line(hair,5,2,hy-24,5,hy-36,13+Math.sin(t*3)*2,hy-31);
 }
 // Phụ kiện mặc định theo nhân vật gốc (nếu không phải custom)
 if(a.who==='Bảo vệ'){blob(0,hy-22,24,10,'#174060');blob(side?12:0,hy-14,22,4,'#102e47');if(!back)blob(side?6:0,hy-23,4,4,'#f3cd62');}
 if((a.who==='Bé gái'&&accessory==='none')||accessory==='flower'){
  for(let i=0;i<5;i++)oval(18+Math.cos(i*1.26)*4,hy-18+Math.sin(i*1.26)*4,3.4,3.4,'#ff8fb8');
  oval(18,hy-18,2.6,2.6,'#ffe27a');
 }
 if((a.who==='Bé trai'&&accessory==='none')||accessory==='cap'){
  blob(0,hy-21,21,9,accessory==='cap'?robe:'#e8574a');blob(side?20:0,hy-15,15,4,accessory==='cap'?'#2c3e50':'#c8403a');
 }
 if(!back){const o=side?8:0,blink=(t+a.p[0])%3.7<.13;
  for(const d of side?[1]:[-1,1]){const x=o+d*11,y=hy+5;
   if(pray||joy||blink)line(INK,2.6,x-5,y+1,x,y-5,x+5,y+1);
   else{blob(x,y,5.5,7,'#4a2a22');oval(x-1.5,y-2.8,2.4,2.8,'#fff');oval(x+2,y+2.6,1.2,1.2,'#fff')}
   oval(x+d*4,y+9,5,2.8,'#ff8f8a88')}
  if(joy)blob(o,hy+15,4.5,4,'#c9484f');else line(INK,1.8,o-4,hy+13,o,hy+18,o+4,hy+13);
  if(a.who==='Ông'||accessory==='glasses'){
   g.strokeStyle=INK;g.lineWidth=1.5;
   for(const x of side?[o+11]:[o-11,o+11]){g.beginPath();g.arc(x,hy+5,8,0,7);g.stroke()}
   if(!side)line(INK,1.4,o-3,hy+5,o+3,hy+5);
   if(a.who==='Ông')line('#eee',4,o-7,hy+19,o,hy+27,o+7,hy+19);
  }
 }
 if((a.who==='Bà'&&accessory==='none')||accessory==='hat_la'){
  g.fillStyle='#f2d99a';g.beginPath();g.moveTo(-31,hy-13);g.lineTo(0,hy-40);g.lineTo(31,hy-13);g.quadraticCurveTo(0,hy-7,-31,hy-13);g.fill();g.strokeStyle=INK;g.lineWidth=1.4;g.stroke();
 }
 g.restore()
}
function bubble(a,text){g.font='bold 14px system-ui';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(text).width+16,x=a.p[0],y=a.p[1]-112;g.fillStyle='#fffffff0';g.beginPath();g.roundRect(x-w/2,y-13,w,26,13);g.moveTo(x-5,y+12);g.lineTo(x,y+20);g.lineTo(x+5,y+12);g.fill();g.fillStyle='#3a2a22';g.fillText(text,x,y)}
const cat={p:[470,785],flip:1};
function pet(t,dt){const dx=me.p[0]-cat.p[0],dy=me.p[1]-cat.p[1],d=Math.hypot(dx,dy),run=d>42;
 if(run){const q=Math.min(d-42,Math.max(90,d*1.6)*dt);cat.p=[cat.p[0]+dx/d*q,cat.p[1]+dy/d*q];cat.flip=Math.sign(dx)||1}
 g.save();g.translate(...cat.p);g.scale(cat.flip,1);const y=run?-Math.abs(Math.sin(t*14))*4:0;oval(0,0,14,4,'#0003');g.translate(0,y);
 line('#e89a45',5,-10,-9,-22,-12,-18,-24+Math.sin(t*4)*4);blob(-2,-9,12,8,'#f4ad55');
 for(const e of [2,14]){g.fillStyle='#f4ad55';g.beginPath();g.moveTo(e,-23);g.lineTo(e+3,-34);g.lineTo(e+8,-24);g.fill();g.stroke()}
 blob(9,-19,11,9,'#ffbd68');oval(6,-20,1.8,2.4,INK);oval(14,-20,1.8,2.4,INK);oval(10,-16,1.6,1.2,'#e96f7a');g.restore()}
function life(t){for(let i=0;i<9;i++){const d=i%2?1:-1,u=t*(.16+i*.012)*d+i*2.1,x=1270+Math.cos(u)*(90+i*14),y=600+Math.sin(u)*(40+i*7);g.save();g.translate(x,y);g.rotate(Math.atan2(Math.cos(u)*(40+i*7)*d,-Math.sin(u)*(90+i*14)*d));oval(0,0,10,3.8,i%3?'#ff8a2a':'#fff1df');oval(-11,Math.sin(t*9+i)*2,4,3,'#ffb066');g.restore()}
 for(let i=0;i<6;i++){const x=280+i*230+Math.sin(t*.7+i)*90,y=640-(i%3)*150+Math.cos(t*.9+i*2)*60,w=2+Math.abs(Math.sin(t*13+i))*6,c=['#ffd23f','#ff7eb6','#8fd3ff'][i%3];oval(x-w/2-1,y,w,5,c,-.4);oval(x+w/2+1,y,w,5,c,.4);line(INK,2,x,y-4,x,y+4)}
 for(let i=0;i<22;i++)oval((i*197+t*(14+i%5*4))%1700-10,(i*89+t*(20+i%4*6))%960-10,4,2.4,'#ffabc8cc',t+i)}
const LOTUS=['b','e','r3','s1','bell1'];
function lotus(t){for(const k of LOTUS){if(save.got.includes(k))continue;const [x,y]=N[k],yy=y-14+Math.sin(t*3+x)*4;oval(x,y,11,4,'#0003');for(const [dx,r] of [[-8,-.8],[8,.8],[-4,-.3],[4,.3],[0,0]])oval(x+dx,yy,5,11,'#ff8fbe',r);oval(x,yy+4,5,3,'#ffe27a');
  if(dist(me.p,N[k])<22){save.got.push(k);store();chime([660,880]);for(let i=0;i<8;i++)fx.push({type:'heart',x:x+(Math.random()-.5)*40,y:y-40,age:-i*.08,v:0});say(save.got.length===5?'Bạn đã gom đủ 5 đóa sen hôm nay! 🎉':`Nhặt được một đóa sen (${save.got.length}/5).`)}}}
let audio;
function chime(notes){if(!settings.features.sound||!sfxOn())return;try{audio??=new AudioContext();audio.resume();notes.forEach((f,i)=>{const o=audio.createOscillator(),v=audio.createGain(),at=audio.currentTime+i*.14;o.frequency.value=f;v.gain.setValueAtTime(.16,at);v.gain.exponentialRampToValueAtTime(.001,at+1.8);o.connect(v).connect(audio.destination);o.start(at);o.stop(at+1.8)})}catch{}}
const TALK=['A Di Đà Phật 🙏','Trời mát ghê!','Sen nở đẹp quá 🪷','Đi dạo không nè?','Chào hàng xóm 👋','Meo meo~'];
const isMobileView=()=>window.matchMedia?.('(pointer: coarse)').matches||Math.min(window.innerWidth,window.innerHeight)<=920;
let W=0,H=0,dpr=1,zoom=0,overview=isMobileView(),cam=[836,470],fx=[],pending='',keys=new Map(),base=1,nearest=null;
function size(){dpr=Math.min(devicePixelRatio||1,2);W=Math.max(1,cv.clientWidth);H=Math.max(1,cv.clientHeight);cv.width=W*dpr;cv.height=H*dpr;base=Math.max(W/1672,H/941);zoom=Math.max(base,zoom||base*1.04)}
new ResizeObserver(size).observe(cv);
const PLACE={plaza:'home',temple:'temple',dock:'fish',garden:'garden',br:'bridge',bell:'bell'};
const say=t=>$('#msg').textContent=t;
function near(){return Object.keys(SITES).find(k=>dist(me.p,N[k])<34)}
function walkTo(p,site=''){pending=site;me.pose='';me.path=route(me.p,p)}
function animate(type,k){me.pose=type;me.face='front';me.path=[];me.until=performance.now()/1000+2.6;
 const [x,y]=N[k],o={incense:[x,y-20],fish:[x+70,y+40],bell:[940,160],petal:[x,y-30],heart:[x,y-80]}[type];
 for(let i=0;i<14;i++)fx.push({type,x:o[0]+(Math.random()-.5)*50,y:o[1],age:-i*.12,v:Math.random()-.5})}
const canAct=k=>k&&(!PLACE[k]||settings.features[SITES[k].type==='heart'?'visit':SITES[k].type==='petal'?(k==='garden'?'tree':'wish'):SITES[k].type]);
function act(){const k=near();if(!canAct(k)||me.pose)return;if(PLACE[k])host.act(PLACE[k]);else{animate('petal',k);say(SITES[k].done)}}
function effects(dt,t){fx=fx.filter(f=>(f.age+=dt)<2.2);for(const f of fx){if(f.age<0)continue;const a=f.age;g.globalAlpha=1-a/2.2;
 if(f.type==='incense')oval(f.x+Math.sin(a*4+f.v*9)*8,f.y-a*40,4+a*5,4+a*5,'#f4efe6');
 else if(f.type==='fish'){const x=f.x+f.v*90*a,y=f.y+Math.abs(f.v)*30-Math.sin(Math.min(a,1)*Math.PI)*45;oval(x,y,10,4.5,'#ff8a2a',f.v);oval(x-Math.sign(f.v)*11,y,4,6,'#ffd9a0');if(a>1){g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.ellipse(x,y+4,(a-1)*26,(a-1)*9,0,0,7);g.stroke()}}
 else if(f.type==='bell'){g.strokeStyle='#ffe27a';g.lineWidth=3;g.beginPath();g.arc(940,160,12+a*60,0,7);g.stroke()}
 else if(f.type==='heart'){g.font='20px sans-serif';g.fillText('💗',f.x+Math.sin(a*5)*9,f.y-a*35)}
 else oval(f.x+f.v*140*a,f.y+a*30+Math.sin(a*6)*6,6,3.5,'#ff9fc0',a*4)}g.globalAlpha=1}

// V4.0: Vòng tròn cảm ứng điều hướng 360° (Virtual Joystick)
const joyEl=$('#joystick'),joyKnob=$('#joy-knob'),JOY_MAX=36;
const joy={active:false,id:null,x:0,y:0};
function updateJoy(clientX,clientY){
 if(!joyEl||!joyKnob)return;
 const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 let dx=clientX-cx,dy=clientY-cy;const d=Math.hypot(dx,dy);
 if(d>JOY_MAX){dx=dx/d*JOY_MAX;dy=dy/d*JOY_MAX}
 joyKnob.style.transform=`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`;
 if(d/JOY_MAX<.14){joy.x=0;joy.y=0}else{joy.x=dx/JOY_MAX;joy.y=dy/JOY_MAX}
}
function resetJoy(){joy.active=false;joy.id=null;joy.x=0;joy.y=0;joyEl?.classList.remove('active');if(joyKnob)joyKnob.style.transform='translate3d(0,0,0)'}
if(joyEl){
 joyEl.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();if(document.activeElement?.matches('input,textarea,[contenteditable]'))document.activeElement.blur();joy.active=true;joy.id=e.pointerId;joyEl.classList.add('active');try{joyEl.setPointerCapture(e.pointerId)}catch{}updateJoy(e.clientX,e.clientY)});
 joyEl.addEventListener('pointermove',e=>{if(joy.active&&e.pointerId===joy.id)updateJoy(e.clientX,e.clientY)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])joyEl.addEventListener(ev,e=>{if(e.pointerId===joy.id)resetJoy()});
 joyEl.addEventListener('contextmenu',e=>e.preventDefault());
}


// V4.2: Đồng bộ không gian theo thời gian thực (giờ Việt Nam) + Đèn chung cư & Đèn đường lung linh chiều tối
let timeMode='auto'; // 'auto' | 'day' | 'sunset' | 'night'
function getVnHour(){
 try{
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());
  const h=Number(parts.find(p=>p.type==='hour')?.value||12);
  const m=Number(parts.find(p=>p.type==='minute')?.value||0);
  return h+m/60;
 }catch{const d=new Date();return d.getHours()+d.getMinutes()/60}
}
function getAtmosphereState(){
 const h=timeMode==='day'?11:timeMode==='sunset'?17.85:timeMode==='night'?21:getVnHour();
 let night=0,sunset=0,dawn=0,label='Ban ngày',icon='☀️';
 if(h>=19||h<5){night=1;label='Buổi tối';icon='🌙'}
 else if(h>=16.5&&h<19){
  night=(h-16.5)/2.5;
  sunset=Math.sin(Math.min(1,(h-16.5)/2.2)*Math.PI);
  label=h<18?'Chiều tà':'Chạng vạng';icon='🌅';
 }else if(h>=5&&h<7.5){
  night=1-(h-5)/2.5;
  dawn=Math.sin(((h-5)/2.5)*Math.PI);
  label='Bình minh';icon='🌄';
 }
 return {h,night,sunset,dawn,label,icon};
}
function syncTimeButton(){
 const btn=$('#time-mode');if(!btn)return;
 const st=getAtmosphereState();
 const mapLabel={auto:`Tự động (${st.label})`,day:'Ban ngày',sunset:'Chiều tà',night:'Buổi tối'};
 btn.textContent=timeMode==='auto'?st.icon:({day:'☀️',sunset:'🌅',night:'🌙'}[timeMode]);
 btn.title='Không gian: '+mapLabel[timeMode]+' · Bấm để chuyển chế độ';
 btn.setAttribute('aria-label','Không gian '+mapLabel[timeMode]);
}
$('#time-mode')?.addEventListener('click',()=>{
 const order=['auto','day','sunset','night'];
 timeMode=order[(order.indexOf(timeMode)+1)%order.length];
 syncTimeButton();
 const names={auto:'Đồng bộ thời gian thực',day:'Chế độ Ban ngày',sunset:'Chế độ Chiều tà lung linh',night:'Chế độ Buổi tối bật đèn'};
 say(names[timeMode]);
});
setInterval(syncTimeButton,30000);syncTimeButton();

// Tọa độ các cụm cửa sổ căn hộ chung cư Ecohome (khu bên trái & phía trên bản đồ 1672x941)
const APT_WINDOWS=[];
const APT_BLOCKS=[
 {x:38,y:88,cols:6,rows:8,dx:19,dy:21,w:10,h:12},
 {x:176,y:58,cols:7,rows:9,dx:19,dy:20,w:10,h:12},
 {x:334,y:86,cols:6,rows:8,dx:19,dy:21,w:10,h:12},
 {x:70,y:318,cols:5,rows:6,dx:20,dy:22,w:11,h:13},
 {x:210,y:296,cols:6,rows:6,dx:20,dy:22,w:11,h:13},
 {x:356,y:312,cols:5,rows:6,dx:20,dy:22,w:11,h:13},
 {x:52,y:505,cols:5,rows:5,dx:21,dy:22,w:11,h:13},
 {x:192,y:492,cols:5,rows:5,dx:21,dy:22,w:11,h:13}
];
APT_BLOCKS.forEach((b,bi)=>{
 for(let r=0;r<b.rows;r++){
  for(let c=0;c<b.cols;c++){
   const seed=(bi*97+r*31+c*17)%100;
   if(seed<28)continue; // Khoảng 72% căn hộ bật đèn buổi tối
   const tone=seed%3===0?'#ffe28a':seed%3===1?'#fff5d1':'#ffbe6b';
   APT_WINDOWS.push({x:b.x+c*b.dx,y:b.y+r*b.dy,w:b.w,h:b.h,tone,phase:seed*.13,thresh:.12+(seed%45)/100});
  }
 }
});

// Tọa độ các trụ đèn đường & đèn lồng dọc lối đi
const STREET_LAMPS=[
 [445,730],[540,745],[625,680],[715,615],[805,555],[895,518],[968,476],[1015,415],
 [1055,342],[1122,268],[1195,222],[958,200],[1260,355],[1388,376],[1525,425],
 [1562,530],[1545,660],[1430,752],[1285,792],[1120,805],[955,785],[845,725],[725,730]
];

function drawSparkle(x,y,r,alpha,color='#fff6cf'){
 g.save();g.globalAlpha=alpha;g.fillStyle=color;
 g.beginPath();
 g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r,y);
 g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r,y);
 g.quadraticCurveTo(x,y,x,y-r);g.fill();
 g.restore();
}

function renderAtmosphere(t){
 const {night,sunset,dawn}=getAtmosphereState();
 if(dawn>0.02){
  g.save();g.fillStyle=`rgba(255,180,120,${(dawn*.22).toFixed(3)})`;g.fillRect(0,0,1672,941);g.restore();
 }
 if(sunset>0.02){
  const grad=g.createLinearGradient(0,0,0,941);
  grad.addColorStop(0,`rgba(255,112,67,${(sunset*.32).toFixed(3)})`);
  grad.addColorStop(.55,`rgba(156,76,122,${(sunset*.24).toFixed(3)})`);
  grad.addColorStop(1,`rgba(35,38,88,${(sunset*.28).toFixed(3)})`);
  g.save();g.fillStyle=grad;g.fillRect(0,0,1672,941);g.restore();
 }
 if(night>0.04){
  const grad=g.createLinearGradient(0,0,0,941);
  grad.addColorStop(0,`rgba(8,18,48,${(night*.62).toFixed(3)})`);
  grad.addColorStop(1,`rgba(12,28,58,${(night*.50).toFixed(3)})`);
  g.save();g.fillStyle=grad;g.fillRect(0,0,1672,941);g.restore();
 }
 if(night<=0.12)return;
 const lit=Math.min(1,(night-.12)/.68);
 g.save();
 // 1. Đèn căn hộ chung cư Ecohome bật sáng lung linh
 for(const w of APT_WINDOWS){
  if(lit<w.thresh)continue;
  const tw=.78+.22*Math.sin(t*1.9+w.phase);
  const a=Math.min(1,(lit-w.thresh)*2.5)*tw;
  // Quầng sáng tỏa nhẹ ngoài cửa sổ
  const glow=g.createRadialGradient(w.x+w.w/2,w.y+w.h/2,2,w.x+w.w/2,w.y+w.h/2,18);
  glow.addColorStop(0,`rgba(255,224,130,${(a*.42).toFixed(3)})`);
  glow.addColorStop(1,'rgba(255,200,90,0)');
  g.fillStyle=glow;g.beginPath();g.arc(w.x+w.w/2,w.y+w.h/2,18,0,7);g.fill();
  // Ô cửa sổ sáng
  g.globalAlpha=a*.92;g.fillStyle=w.tone;
  g.beginPath();g.roundRect(w.x,w.y,w.w,w.h,2);g.fill();
 }
 g.globalAlpha=1;
 // 2. Đèn đường & đèn lồng tỏa sáng dọc lối đi
 g.globalCompositeOperation='lighter';
 for(let i=0;i<STREET_LAMPS.length;i++){
  const [lx,ly]=STREET_LAMPS[i];
  const pulse=.86+.14*Math.sin(t*2.8+i*1.3);
  const rad=46+8*Math.sin(t*1.7+i);
  const halo=g.createRadialGradient(lx,ly,2,lx,ly,rad);
  halo.addColorStop(0,`rgba(255,244,196,${(lit*.78*pulse).toFixed(3)})`);
  halo.addColorStop(.35,`rgba(255,198,92,${(lit*.36*pulse).toFixed(3)})`);
  halo.addColorStop(1,'rgba(255,168,50,0)');
  g.fillStyle=halo;g.beginPath();g.arc(lx,ly,rad,0,7);g.fill();
  // Lõi bóng đèn + tia lấp lánh
  g.fillStyle=`rgba(255,252,230,${(lit*.95).toFixed(3)})`;
  g.beginPath();g.arc(lx,ly,3.2,0,7);g.fill();
  drawSparkle(lx,ly,7+3*Math.sin(t*4+i),lit*.75*pulse);
 }
 // 3. Quầng sáng ấm áp Chùa An Lạc & Gác Chuông
 for(const [tx,ty,tr] of [[1192,205,95],[958,185,68]]){
  const th=g.createRadialGradient(tx,ty,6,tx,ty,tr);
  th.addColorStop(0,`rgba(255,214,110,${(lit*.52).toFixed(3)})`);
  th.addColorStop(1,'rgba(255,160,50,0)');
  g.fillStyle=th;g.beginPath();g.arc(tx,ty,tr,0,7);g.fill();
 }
 // 4. Phản chiếu lung linh trên mặt hồ & đom đóm bay buổi tối
 for(let i=0;i<16;i++){
  const fx=1090+(i*119+Math.sin(t*.7+i)*35)%410;
  const fy=465+(i*67+Math.cos(t*.9+i)*22)%230;
  const fa=lit*(.35+.55*Math.abs(Math.sin(t*2.4+i*1.7)));
  drawSparkle(fx,fy,5+2.5*Math.sin(t*3+i),fa,'#ffe89a');
 }
 g.restore();
}

let last=0;
function frame(ms){requestAnimationFrame(frame);const t=ms/1000,dt=Math.min(.05,t-last||0);last=t;
 let walking=false;
 if(held().size||(joy.active&&(joy.x||joy.y)))walking=manual(dt);
 else walking=move(me,dt);
 const encounter=guardEncounter(me.p,guardState,ms);if(encounter)showGuard(encounter);
 if(me.pose&&t>me.until)me.pose='';
 if(pending&&!me.path.length&&dist(me.p,N[pending.k])<34){const task=pending;pending='';if(task.arrival)task.arrival();else animate(task.type,task.k)}
 for(const n of npcs){if(!move(n,dt)&&t>n.wait){const ks=Object.keys(N);n.path=route(n.p,N[ks[Math.random()*ks.length|0]]);n.wait=t+2+Math.random()*4}}
 const remotes=[...remotePlayers.values()];
 for(const r of remotes){
  const dx=r.target[0]-r.p[0],dy=r.target[1]-r.p[1],d=Math.hypot(dx,dy);
  r.walking=d>2;
  if(r.walking){
   const k=Math.min(1,dt*6);r.p[0]+=dx*k;r.p[1]+=dy*k;
   r.face=Math.abs(dx)>Math.abs(dy)*.9?'side':dy<0?'back':'front';
   if(Math.abs(dx)>.5)r.flip=Math.sign(dx);
   r.step+=dt*9;
  }else{r.face=r.targetFace||r.face;r.flip=r.targetFlip||r.flip}
 }
 const z=overview?Math.min(W/1672,H/941):Math.max(zoom,base),vw=W/z,vh=H/z;
 const clamp=(v,view,max)=>view>=max?max/2:Math.max(view/2,Math.min(max-view/2,v));
 const goal=[clamp(me.p[0],vw,1672),clamp(me.p[1]-30,vh,941)];cam=cam.map((v,i)=>v+(goal[i]-v)*Math.min(1,dt*5));
 const c=[clamp(cam[0],vw,1672),clamp(cam[1],vh,941)];
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);
 g.setTransform(dpr*z,0,0,dpr*z,dpr*(W/2-c[0]*z),dpr*(H/2-c[1]*z));
 if(map.complete&&map.naturalWidth)g.drawImage(map,0,0,1672,941);
 for(let i=0;i<18;i++){g.globalAlpha=.25+.25*Math.sin(t*2+i);oval(1080+(i*137)%430,470+(i*71)%220,10,1.6,'#fff')}g.globalAlpha=1;
 renderAtmosphere(t);
 for(const [k,s] of Object.entries(SITES)){const [x,y]=N[k],yy=y-105+Math.sin(t*2+x)*3;g.font='bold 15px system-ui';const w=g.measureText(s.n).width+18;g.fillStyle='#fffdf0ee';g.beginPath();g.roundRect(x-w/2,yy-13,w,26,13);g.fill();g.fillStyle='#17433a';g.textAlign='center';g.textBaseline='middle';g.fillText(s.n,x,yy)}
 life(t);quota();lotus(t);pet(t,dt);
 [me,...remotes,...npcs,...guards].sort((a,b)=>a.p[1]-b.p[1]).forEach(a=>chibi(a,t,a===me?walking:a.isRemote?a.walking:a.path.length>0,a===me));
 guards.forEach(n=>{if(n.guard.id===guardTalk&&t<guardTalkUntil)bubble(n,'🛡️ Bảo vệ 24/7');else{g.font='bold 12px system-ui';g.textAlign='center';g.fillStyle='#183f38';g.fillText('🛡 Bảo vệ',n.p[0],n.p[1]+15)}});
 npcs.forEach((n,i)=>{const hi=n.hi>t;if(hi||(t+i*3.3)%16<2.5)bubble(n,hi?'Chào bạn nha 💗':TALK[(i+(t/16|0))%TALK.length])});
 for(const r of remotes){
  if(r.hi>t)bubble(r,'Chào hàng xóm 👋');
  g.font='bold 12px system-ui';const lbl='● '+r.name,w=g.measureText(lbl).width+12,[x,y]=r.p;
  g.fillStyle='rgba(18,61,52,.84)';g.beginPath();g.roundRect(x-w/2,y+8,w,18,9);g.fill();
  g.fillStyle='#a7f3d0';g.textAlign='center';g.textBaseline='middle';g.fillText(lbl,x,y+17);
 }
 effects(dt,t);
 if(nick){g.font='bold 13px system-ui';const w=g.measureText(nick).width+12,[x,y]=me.p;g.fillStyle='#123d34cc';g.beginPath();g.roundRect(x-w/2,y+9,w,19,9);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(nick,x,y+19)}
 const k=near(),b=$('#act');if(!me.path.length&&!pending&&k!==nearest){nearest=k;if(PLACE[k])host.select?.(PLACE[k]);}b.hidden=!canAct(k)||!!me.pose;$('#hall-enter').hidden=k!=='temple'||!!me.pose||!settings.features.hall;if(k&&b.textContent!==SITES[k].act)b.textContent=SITES[k].act;
 cv.toScene=(px,py)=>[c[0]+(px-W/2)/z,c[1]+(py-H/2)/z]}

cv.onpointerdown=e=>{if(!cv.toScene||e.button!==0)return;resetInput();cv.focus({preventScroll:true});const r=cv.getBoundingClientRect(),p=cv.toScene(e.clientX-r.left,e.clientY-r.top);
 const guard=guards.find(n=>dist(p,[n.p[0],n.p[1]-42])<32);if(guard){showGuard(guard.guard);return}
 const site=Object.keys(SITES).find(k=>dist(p,[N[k][0],N[k][1]-105])<45);
 const realFriend=!site&&[...remotePlayers.values()].find(n=>dist(p,[n.p[0],n.p[1]-40])<42);
 if(realFriend){realFriend.hi=performance.now()/1000+2.5;me.pose='heart';me.path=[];pending='';me.until=performance.now()/1000+1.5;chime([523,659]);say('Bạn vừa vẫy chào '+realFriend.name+' 👋');return}
 const friend=!site&&npcs.find(n=>dist(p,[n.p[0],n.p[1]-40])<42);
 if(friend){friend.hi=performance.now()/1000+2.5;friend.path=[];friend.wait=friend.hi;me.pose='heart';me.path=[];pending='';me.until=performance.now()/1000+1.5;chime([523,659]);return}
 walkTo(site?N[site]:p);if(!isMobileView())setOverview(false);if(PLACE[site])host.select(PLACE[site])};

const KEY={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
let inputOrder=0;
function held(){return activeDirections([...keys.values()].sort((a,b)=>a.order-b.order).map(v=>v.dir));}
function resetInput(){keys.clear();resetJoy();}
export function releaseControls(){resetInput()}
function setOverview(on){overview=on;$('#all').setAttribute('aria-pressed',String(on));}
function manual(dt){
 const dirs=held();
 let dx=Number(dirs.has('r'))-Number(dirs.has('l')),dy=Number(dirs.has('d'))-Number(dirs.has('u'));
 if(joy.active&&(joy.x||joy.y)){dx=joy.x;dy=joy.y}
 me.path=[];pending='';if(Math.hypot(dx,dy)<.05)return false;me.pose='';if(!isMobileView())setOverview(false);
 const q=walkDirection(N,E,me.p,dx,dy,me.speed*dt),x=q[0]-me.p[0],y=q[1]-me.p[1];if(Math.hypot(x,y)<1e-6)return false;
 me.face=Math.abs(x)>Math.abs(y)*.9?'side':y<0?'back':'front';if(Math.abs(x)>.01)me.flip=Math.sign(x);me.p=q;me.step+=dt*(6+me.speed/22);return true;
}
const textTarget=e=>e.target.closest?.('input,textarea,select,[contenteditable="true"]');
addEventListener('keydown',e=>{if(e.isComposing||textTarget(e)||e.target.closest?.('button')||document.querySelector('dialog[open]')){resetInput();return}
 if(KEY[e.code]){e.preventDefault();if(!keys.has(e.code)){keys.set(e.code,{dir:KEY[e.code],order:++inputOrder});manual(.035)}}
 if(e.code==='KeyE'&&!e.repeat)act()});
addEventListener('keyup',e=>{keys.delete(e.code)});addEventListener('blur',resetInput);
document.addEventListener('focusin',e=>{if(textTarget(e)||e.target.closest?.('dialog'))resetInput()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput()});
$('#act').onclick=act;$('#in').onclick=()=>{setOverview(false);zoom=Math.max(base,Math.min(2.4,zoom*1.2))};$('#out').onclick=()=>{setOverview(false);zoom=Math.max(base,zoom/1.2)};$('#all').onclick=()=>setOverview(!overview);
const siteOf=place=>Object.keys(PLACE).find(k=>PLACE[k]===place);
export function connect(h){host=h}
export function setPlayer(avatar,name){me.who=WHO[avatar]||'Chàng trai';myAvatarEmoji=avatar||'👨';nick=name}
export function goToHall(arrival){resetInput();setOverview(false);walkTo(N.temple,{k:'temple',arrival});say('Đang đi tới chính điện…');}
export function goTo(place){resetInput();setOverview(false);walkTo(N[siteOf(place)])}
export function play(place,kind){const k=siteOf(place),type={incense:'incense',fish:'fish',bell:'bell',tree:'petal',wish:'petal',visit:'heart'}[kind];resetInput();setOverview(false);
 if(dist(me.p,N[k])<34)animate(type,k);else{walkTo(N[k],{k,type})}}
const panel=$('#stage');
let fullScroll=0;
const setFull=on=>{if(on===panel.classList.contains('full'))return;resetInput();if(on)fullScroll=scrollY;panel.classList.toggle('full',on);$('#world').classList.toggle('immersive',on);document.documentElement.classList.toggle('lock',on);$('#full').textContent=on?'✕':'⛶';$('#full').setAttribute('aria-pressed',String(on));$('#full').setAttribute('aria-label',on?'Thoát toàn màn hình':'Toàn màn hình');zoom=0;size();if(!on)scrollTo(0,fullScroll)};
function leaveFull(){setFull(false);if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})}
$('#full').onclick=()=>{const on=!panel.classList.contains('full');if(!on){leaveFull();return;}setFull(true);document.documentElement.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{})};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&panel.classList.contains('full'))setFull(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&panel.classList.contains('full')&&$('#account-panel').hidden&&$('#interaction-panel').hidden&&$('#location-panel').hidden&&$('#chat-panel').hidden)leaveFull()});
setOverview(overview);quota();size();requestAnimationFrame(frame);

// Chibi trong Chính Điện có hào quang thiền định khi ngồi vào bồ đoàn.
export function drawHallAvatar(canvas,avatar,praying=false,sitting=false,style=null){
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
  chibi({who:WHO[avatar]||'Chàng trai',style:style||myStyle,p:[canvas.width/2,canvas.height-6],face:'front',flip:1,step:0,pose:praying||sitting?'incense':''},1,false,false);
  g.restore();
 }finally{g=prev}
}
export function drawPreviewAvatar(canvas,avatar,style){
 if(!canvas)return;
 const prev=g;g=canvas.getContext('2d');
 try{
  g.clearRect(0,0,canvas.width,canvas.height);
  const bg=g.createRadialGradient(canvas.width/2,canvas.height/2+10,8,canvas.width/2,canvas.height/2+10,56);
  bg.addColorStop(0,'rgba(255,236,179,.55)');bg.addColorStop(1,'rgba(255,236,179,0)');
  g.fillStyle=bg;g.beginPath();g.arc(canvas.width/2,canvas.height/2+10,56,0,7);g.fill();
  chibi({who:WHO[avatar]||'Chàng trai',style:style||myStyle,p:[canvas.width/2,canvas.height-14],face:'front',flip:1,step:0,pose:''},1.2,false,false);
 }finally{g=prev}
}
