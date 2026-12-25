// Toàn cảnh "quả địa cầu": hiện khi zoom xa nhất. Ảnh tròn + bầu trời sao, khí quyển, vành sáng xoay.
export function createGlobe({reduced=false,src='/assets/anlac/globe.webp?v=3'}={}){
 const img=new Image();img.src=src;
 const stars=Array.from({length:150},(_,i)=>({x:(i*.6180339)%1,y:(i*.7548777)%1,r:.4+(i%5)*.3,p:i*2.4}));
 let a=0,clock=0,key='';let bg;
 function draw(g,W,H,dpr,dt,show){
  const ready=img.complete&&img.naturalWidth>0;
  a=reduced?(show?1:0):Math.max(0,Math.min(1,a+(show?1:-1.8)*Math.min(dt,.05)*1.3));
  if(!ready||a<=0)return;
  if(!reduced)clock+=dt;
  const t=clock,ease=a*a*(3-2*a);
  // Lùi dần từ gần ra xa, rồi trôi nhẹ trong không gian.
  const R=Math.min(W*.47,H*.36)*(1+(1-ease)*1.3),x=W/2,y=H*.48+Math.sin(t*.7)*5;
  g.save();g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=Math.min(1,a*1.6);
  bg??=globalThis.document?.createElement?.('canvas');
  if(bg&&key!==W+'x'+H+'x'+dpr){key=W+'x'+H+'x'+dpr;bg.width=W*dpr;bg.height=H*dpr;const c=bg.getContext('2d');c.scale(dpr,dpr);const sky=c.createRadialGradient(x,H*.48,Math.min(W,H)*.2,x,H*.48,Math.max(W,H));sky.addColorStop(0,'#173f73');sky.addColorStop(1,'#030a1c');c.fillStyle=sky;c.fillRect(0,0,W,H);}
  if(bg)g.drawImage(bg,0,0,W,H);
  g.fillStyle='#fff';
  for(const s of stars){g.globalAlpha=a*(.45+.4*Math.sin(t*1.8+s.p));g.beginPath();g.arc((s.x*W+t*2*s.r)%W,s.y*H,s.r,0,7);g.fill();}
  g.globalAlpha=a;
  const halo=g.createRadialGradient(x,y,R*.96,x,y,R*1.22);
  halo.addColorStop(0,'rgba(150,215,255,.85)');halo.addColorStop(.3,'rgba(80,165,255,.35)');halo.addColorStop(1,'rgba(60,140,255,0)');
  g.fillStyle=halo;g.beginPath();g.arc(x,y,R*1.22,0,7);g.fill();
  // Nửa sau của vành quỹ đạo nằm khuất sau quả cầu.
  const orbit=(from,to)=>{g.save();g.translate(x,y);g.rotate(-.24);g.lineWidth=1.5;g.strokeStyle='rgba(255,224,150,.55)';
   g.beginPath();g.ellipse(0,0,R*1.18,R*.34,0,from,to);g.stroke();
   for(let i=0;i<3;i++){const q=(t*.5+i*2.094)%(Math.PI*2);if(q>=from&&q<to){g.fillStyle='#fff6c8';g.shadowColor='#ffd66b';g.shadowBlur=12;g.beginPath();g.arc(Math.cos(q)*R*1.18,Math.sin(q)*R*.34,3.5,0,7);g.fill();}}
   g.restore();};
  orbit(Math.PI,Math.PI*2);
  g.save();g.beginPath();g.arc(x,y,R,0,7);g.clip();
  g.translate(x,y);g.rotate(Math.sin(t*.22)*.05);g.drawImage(img,-R*1.01,-R*1.01,R*2.02,R*2.02);
  // Khối cầu: viền tối dần, vệt nắng di chuyển.
  const lx=-R*.35+Math.sin(t*.3)*R*.5;
  const shade=g.createRadialGradient(lx,-R*.35,R*.2,0,0,R);
  shade.addColorStop(0,'rgba(255,245,210,.14)');shade.addColorStop(.6,'rgba(0,0,0,0)');shade.addColorStop(.88,'rgba(3,18,48,.28)');shade.addColorStop(1,'rgba(3,14,40,.75)');
  g.fillStyle=shade;g.fillRect(-R,-R,R*2,R*2);g.restore();
  orbit(0,Math.PI);
  g.restore();
 }
 return {draw,get visible(){return a>.5}};
}
