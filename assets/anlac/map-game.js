// Toạ độ tính trực tiếp trên ảnh bản đồ 1672×941, nên nhân vật luôn khớp đường đi.
const $=s=>document.querySelector(s),cv=$('#cv'),g=cv.getContext('2d');
const map=new Image();map.src='/assets/anlac/map.webp';
const N={plaza:[505,770],arch:[500,680],a:[640,705],b:[722,635],c:[810,575],d:[900,540],e:[975,498],f:[1012,440],h:[1035,388],i:[1074,348],gate:[1077,300],court:[1135,277],temple:[1192,240],
bell1:[1060,245],bell:[958,215],lotus:[1350,265],br0:[1150,398],br1:[1190,396],br:[1260,372],br2:[1335,394],r0:[1400,393],r1:[1465,392],r2:[1540,440],r3:[1580,530],r4:[1575,645],r5:[1525,715],r6:[1430,772],r7:[1310,808],r8:[1150,820],s1:[975,805],s2:[880,760],s3:[835,695],s4:[800,635],
k0:[900,682],k1:[942,706],dock:[1055,718],v1:[640,770],garden:[725,748],home:[410,700]};
const E='plaza-arch plaza-a a-b b-c c-d d-e e-f f-h h-i i-gate gate-court court-temple court-bell1 bell1-bell court-lotus h-br0 br0-br1 br1-br br-br2 br2-r0 r0-r1 r1-r2 r2-r3 r3-r4 r4-r5 r5-r6 r6-r7 r7-r8 r8-s1 s1-s2 s2-s3 s3-s4 s4-c s3-k0 k0-k1 k1-dock plaza-v1 v1-garden garden-b plaza-home'.split(' ').map(e=>e.split('-'));
const SITES={temple:{n:'🛕 Chùa',act:'Thắp hương',type:'incense',paid:1,done:'Nén hương thơm đã dâng. Chúc nhà mình bình an.'},dock:{n:'🐟 Hồ cá',act:'Thả cá',type:'fish',paid:1,done:'Đàn cá tung tăng xuống hồ.'},
bell:{n:'🔔 Gác chuông',act:'Thỉnh chuông',type:'bell',done:'Tiếng chuông ngân xa.'},lotus:{n:'🪷 Hồ sen',act:'Ngắm sen',type:'petal',done:'Sen nở, lòng nhẹ.'},br:{n:'🌉 Cầu đá',act:'Đứng ngắm hồ',type:'petal',done:'Gió hồ mát rượi.'},
garden:{n:'🌳 Vườn hoa',act:'Ngắm hoa',type:'petal',done:'Hoa lá xanh tươi.'},plaza:{n:'🏠 Quảng trường',act:'Vẫy chào',type:'heart',done:'Chào hàng xóm!'}};
const PEOPLE={'Thiếu nữ':['#4a2f27','#6f9f90',1,1],'Chàng trai':['#2f2623','#5a7fa8',0,1],'Bé gái':['#4a2f27','#e58fa0',1,.84],'Bé trai':['#35271f','#e0a34e',0,.82],'Ông':['#d5d5d2','#8a7258',0,.97],'Bà':['#cfcfd0','#8e6c97',1,.93]};
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
let save={day:'',used:0,who:'Thiếu nữ'};try{Object.assign(save,JSON.parse(localStorage.getItem('anlac-map-v4')))}catch{}
if(!PEOPLE[save.who])save.who='Thiếu nữ';
const store=()=>{try{localStorage.setItem('anlac-map-v4',JSON.stringify(save))}catch{}};
function quota(){if(save.day!==day()){save.day=day();save.used=0}$('#quota').textContent=`Còn ${3-save.used}/3 lượt`}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// Điểm gần nhất trên mạng đường, dùng cho cả chạm và phím.
function snap(p){let best;for(const [u,v] of E){const a=N[u],b=N[v],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy))),q=[a[0]+dx*t,a[1]+dy*t],d=dist(p,q);if(!best||d<best.d)best={q,d,u,v}}return best}
function route(from,to){const s=snap(from),t=snap(to);if(s.u===t.u&&s.v===t.v)return[t.q];
 const P={...N,S:s.q,T:t.q},adj={};const link=(a,b)=>{(adj[a]??=[]).push(b);(adj[b]??=[]).push(a)};
 E.forEach(e=>link(...e));link('S',s.u);link('S',s.v);link('T',t.u);link('T',t.v);
 const cost={S:0},prev={},open=new Set(['S']);
 while(open.size){let k=[...open].reduce((a,b)=>cost[a]<cost[b]?a:b);open.delete(k);if(k==='T')break;for(const n of adj[k]){const c=cost[k]+dist(P[k],P[n]);if(c<(cost[n]??1e9)){cost[n]=c;prev[n]=k;open.add(n)}}}
 const out=[];for(let k='T';k&&k!=='S';k=prev[k])out.unshift(P[k]);return out}
const actor=(at,who,speed)=>({p:[...N[at]],path:[],who,speed,face:'front',flip:1,step:0,pose:'',until:0,wait:0});
const me=actor('plaza',save.who,135);
const npcs=['a','e','r3','court','s1'].map((k,i)=>actor(k,Object.keys(PEOPLE)[i+1],38+i*4));
function move(a,dt){const t=a.path[0];if(!t)return false;const dx=t[0]-a.p[0],dy=t[1]-a.p[1],d=Math.hypot(dx,dy),s=a.speed*dt;
 if(d>.5){a.face=Math.abs(dx)>Math.abs(dy)*.9?'side':dy<0?'back':'front';if(Math.abs(dx)>1)a.flip=Math.sign(dx)}
 if(d<=s){a.p=[...t];a.path.shift()}else{a.p[0]+=dx/d*s;a.p[1]+=dy/d*s}a.step+=dt*(6+a.speed/22);return true}
function oval(x,y,rx,ry,c,r=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,r,0,7);g.fill()}
function line(c,w,...p){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(p[0],p[1]);p.length>4?g.quadraticCurveTo(p[2],p[3],p[4],p[5]):g.lineTo(p[2],p[3]);g.stroke()}
// Chibi vẽ theo hình mẫu: đầu to, búi tóc, dải lụa, áo lam, mắt cười, má hồng.
function chibi(a,t,walking,isMe){const [hair,robe,female,size]=PEOPLE[a.who],side=a.face==='side',back=a.face==='back',pray=a.pose==='incense'||a.pose==='bell';
 const sw=walking?Math.sin(a.step):0,bob=walking?Math.abs(sw)*2.5:Math.sin(t*2.4)*.7,skin='#ffd9bc';
 g.save();g.translate(...a.p);const k=size*(isMe?.95:.72)*(.78+a.p[1]/2400);g.scale(k*(side?a.flip:1),k);
 oval(0,0,17,6,'#0004');if(isMe){g.strokeStyle='#ffe27a';g.lineWidth=2.5;g.beginPath();g.ellipse(0,0,21+Math.sin(t*4),8,0,0,7);g.stroke()}
 oval(-7+sw*5,-3-Math.max(0,sw)*4,6,4,'#5a3b30');oval(7-sw*5,-3-Math.max(0,-sw)*4,6,4,'#5a3b30');
 g.translate(0,-bob);
 g.fillStyle=robe;g.beginPath();g.moveTo(-9,-30);g.quadraticCurveTo(-18,-14,-17,-5);g.quadraticCurveTo(0,0,17,-5);g.quadraticCurveTo(18,-14,9,-30);g.fill();
 if(!back){line('#fff6e4',3,-7,-30,1,-20,4,-18);line('#fff6e4',3,7,-30,0,-22)}
 if(pray&&!back){line(robe,9,-12,-27,-11,-16,-2,-22);line(robe,9,12,-27,11,-16,2,-22);oval(-2,-26,2.6,6,skin,.25);oval(2,-26,2.6,6,skin,-.25)}
 else{const wave=a.pose==='heart';for(const s of [-1,1]){const x=s*19-sw*s*(side?9:3),y=wave&&s>0?-42+Math.sin(t*12)*4:-15;line(robe,8,s*10,-28,x,y);oval(x,y+(y<-30?-3:3),3.6,3.6,skin)}}
 if(female&&back)oval(0,-42,19,17,hair);
 oval(0,-51,23,21,skin);
 g.fillStyle=hair;g.beginPath();
 if(back)g.ellipse(0,-53,24,22,0,0,7);else{g.moveTo(-23,-48);g.bezierCurveTo(-29,-82,29,-82,23,-48);g.quadraticCurveTo(19,-62,7,-65);g.quadraticCurveTo(-4,-55,-19,-56)}g.fill();
 if(female){oval(side?-10:0,-78,10,9,hair);line(robe,4,side?-19:-9,-72,side?-10:0,-69,side?-1:9,-72);line(robe,3.5,side?-19:9,-72,side?-27:18,-64,side?-25:17,-52+Math.sin(t*3)*2)}
 else oval(side?4:2,-70,9,5,hair,-.3);
 if(!back){const o=side?7:0;for(const s of side?[1]:[-1,1]){const x=o+s*9;line('#3b2a26',2.4,x-4.5,-48,x,-54,x+4.5,-48);oval(x+s*3,-42,4.5,2.8,'#f5948e88')}
  if(side)oval(o-3,-42,3,2,'#f5948e66');oval(o,-39,3.6,pray?1.3:2.8,'#b9484a')}
 g.restore()}
let W=0,H=0,dpr=1,zoom=0,overview=false,cam=[505,700],fx=[],pending='',keys=new Set(),base=1;
function size(){dpr=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;base=Math.max(W/1672,H/941);zoom||=Math.max(base,W<700?.9:1.25)}
new ResizeObserver(size).observe(cv);
const say=t=>$('#msg').textContent=t;
function near(){return Object.keys(SITES).find(k=>dist(me.p,N[k])<34)}
function walkTo(p,site=''){pending=site;me.pose='';me.path=route(me.p,p)}
function act(){const k=near();if(!k||me.pose)return;const s=SITES[k];quota();
 if(s.paid){if(save.used>=3)return say('Hôm nay đã dùng đủ 3 lượt. Mai mình ghé lại nhé.');save.used++;store();quota()}
 me.pose=s.type;me.face='front';me.path=[];me.until=performance.now()/1000+2.6;say(s.done);
 const [x,y]=N[k],o={incense:[x,y-20],fish:[x+70,y+40],bell:[940,160],petal:[x,y-30],heart:[x,y-80]}[s.type];
 for(let i=0;i<14;i++)fx.push({type:s.type,x:o[0]+(Math.random()-.5)*50,y:o[1],age:-i*.12,v:Math.random()-.5})}
function effects(dt,t){fx=fx.filter(f=>(f.age+=dt)<2.2);for(const f of fx){if(f.age<0)continue;const a=f.age;g.globalAlpha=1-a/2.2;
 if(f.type==='incense')oval(f.x+Math.sin(a*4+f.v*9)*8,f.y-a*40,4+a*5,4+a*5,'#f4efe6');
 else if(f.type==='fish'){const x=f.x+f.v*90*a,y=f.y+Math.abs(f.v)*30-Math.sin(Math.min(a,1)*Math.PI)*45;oval(x,y,10,4.5,'#ff8a2a',f.v);oval(x-Math.sign(f.v)*11,y,4,6,'#ffd9a0');if(a>1){g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.ellipse(x,y+4,(a-1)*26,(a-1)*9,0,0,7);g.stroke()}}
 else if(f.type==='bell'){g.strokeStyle='#ffe27a';g.lineWidth=3;g.beginPath();g.arc(940,160,12+a*60,0,7);g.stroke()}
 else if(f.type==='heart'){g.font='20px sans-serif';g.fillText('💗',f.x+Math.sin(a*5)*9,f.y-a*35)}
 else oval(f.x+f.v*140*a,f.y+a*30+Math.sin(a*6)*6,6,3.5,'#ff9fc0',a*4)}g.globalAlpha=1}
let last=0;
function frame(ms){requestAnimationFrame(frame);const t=ms/1000,dt=Math.min(.05,t-last||0);last=t;
 let walking=false;
 if(keys.size&&!me.pose){me.path=[];pending='';const dx=keys.has('r')-keys.has('l'),dy=keys.has('d')-keys.has('u');
  if(dx||dy){const q=snap([me.p[0]+dx*14,me.p[1]+dy*14]).q;if(dist(q,me.p)>1){me.path=[q];walking=move(me,dt);me.path=[]}}}
 else walking=move(me,dt);
 if(me.pose&&t>me.until)me.pose='';
 if(pending&&!me.path.length&&near()===pending){pending='';act()}
 for(const n of npcs){if(!move(n,dt)&&t>n.wait){const ks=Object.keys(N);n.path=route(n.p,N[ks[Math.random()*ks.length|0]]);n.wait=t+2+Math.random()*4}}
 const z=overview?Math.min(W/1672,H/941):Math.max(zoom,base),vw=W/z,vh=H/z;
 const clamp=(v,view,max)=>view>=max?max/2:Math.max(view/2,Math.min(max-view/2,v));
 const goal=[clamp(me.p[0],vw,1672),clamp(me.p[1]-30,vh,941)];cam=cam.map((v,i)=>v+(goal[i]-v)*Math.min(1,dt*5));
 const c=[clamp(cam[0],vw,1672),clamp(cam[1],vh,941)];
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);
 g.setTransform(dpr*z,0,0,dpr*z,dpr*(W/2-c[0]*z),dpr*(H/2-c[1]*z));
 if(map.complete)g.drawImage(map,0,0,1672,941);
 for(let i=0;i<18;i++){g.globalAlpha=.25+.25*Math.sin(t*2+i);oval(1080+(i*137)%430,470+(i*71)%220,10,1.6,'#fff')}g.globalAlpha=1;
 for(const [k,s] of Object.entries(SITES)){const [x,y]=N[k],yy=y-105+Math.sin(t*2+x)*3;g.font='bold 15px system-ui';const w=g.measureText(s.n).width+18;g.fillStyle='#fffdf0ee';g.beginPath();g.roundRect(x-w/2,yy-13,w,26,13);g.fill();g.fillStyle='#17433a';g.textAlign='center';g.textBaseline='middle';g.fillText(s.n,x,yy)}
 [me,...npcs].sort((a,b)=>a.p[1]-b.p[1]).forEach(a=>chibi(a,t,a===me?walking:a.path.length>0,a===me));
 effects(dt,t);
 const k=near(),b=$('#act');b.hidden=!k||!!me.pose;if(k)b.textContent=SITES[k].act;
 cv.toScene=(px,py)=>[c[0]+(px-W/2)/z,c[1]+(py-H/2)/z]}
cv.onpointerdown=e=>{cv.focus({preventScroll:true});const r=cv.getBoundingClientRect(),p=cv.toScene(e.clientX-r.left,e.clientY-r.top);
 const site=Object.keys(SITES).find(k=>dist(p,[N[k][0],N[k][1]-105])<45);walkTo(site?N[site]:p,site);overview=false};
const KEY={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT')return;if(KEY[e.code]){keys.add(KEY[e.code]);e.preventDefault()}if(e.code==='KeyE')act()});
addEventListener('keyup',e=>keys.delete(KEY[e.code]));addEventListener('blur',()=>keys.clear());
$('#act').onclick=act;$('#in').onclick=()=>{overview=false;zoom=Math.min(2.4,zoom*1.2)};$('#out').onclick=()=>{overview=false;zoom=Math.max(base,zoom/1.2)};$('#all').onclick=()=>overview=!overview;
for(const [k,s] of Object.entries(SITES)){const b=document.createElement('button');b.textContent=s.n;b.onclick=()=>{overview=false;walkTo(N[k],k);say('Đang đi tới '+s.n)};$('#places').append(b)}
for(const n of Object.keys(PEOPLE))$('#who').add(new Option(n,n));
$('#who').value=me.who;$('#who').onchange=e=>{me.who=save.who=e.target.value;store()};
quota();requestAnimationFrame(frame);
