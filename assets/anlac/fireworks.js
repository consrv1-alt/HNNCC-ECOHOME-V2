// 3D particle coordinates in a bounded stage, projected through a virtual lens.
// This is a visual simulation only; sound is reported through onSound, no physical fireworks or instructions.
const PALETTES=[
 ['#fff3bb','#ffc85b','#ff7848'],['#f7d9ff','#b68cff','#ff70ad'],
 ['#c1fff5','#62e9bb','#40abff'],['#fff9e3','#ffdd79','#ffb33b'],
 ['#ffd9cc','#ff657d','#ef3657'],['#d9eaff','#76b8ff','#9b94ff']
];
export const SHOW_SECONDS=26;
export function projectSpark({x,y,z},width,height){
 const focal=1.8,scale=focal/Math.max(.75,focal+z);
 const extent=Math.min(width,height);
 return {x:width*.5+x*extent*scale,y:height*.30+y*extent*scale,scale};
}
const bound=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createFireworks({random=Math.random,lowPower=false,reduced=false,onSound=()=>{}}={}){
 const max=lowPower?360:720,burstCount=lowPower?48:86;
 let active=false,elapsed=0,launchAt=0,rockets=[],sparks=[],smoke=[],serial=0;
 function launch(){
  const x=(random()-.5)*.62,y=-.18+random()*.35,z=(random()-.5)*.45;
  rockets.push({x,y:.54,z,tx:x+(random()-.5)*.12,ty:y,age:0,dur:.68+random()*.5,palette:PALETTES[serial++%PALETTES.length]});
  onSound('launch');
 }
 function burst(r){
  const ring=serial%3===0;
  for(let i=0;i<burstCount&&sparks.length<max;i++){
   const a=i*2.399963229728653,cz=ring?(random()-.5)*.18:2*(i+.5)/burstCount-1,rr=Math.sqrt(1-cz*cz),speed=.23+random()*.27;
   const vx=Math.cos(a)*rr*speed,vy=Math.sin(a)*rr*speed*.72,vz=cz*speed;
   sparks.push({x:r.tx,y:r.ty,z:r.z,px:r.tx,py:r.ty,pz:r.z,vx,vy,vz,age:0,life:1.4+random()*1.3,color:r.palette[i%r.palette.length],tw:random()*6.28});
  }
  onSound('boom');
  smoke.push({x:r.tx,y:r.ty,z:r.z,age:0});
  if(smoke.length>8)smoke.shift();
 }
 function start(){
  if(reduced)return false;
  elapsed=0;launchAt=0;rockets=[];sparks=[];smoke=[];active=true;return true;
 }
 function stop(){active=false;rockets=[];sparks=[];smoke=[];}
 function update(dt){
  if(!active)return;
  dt=bound(dt,0,.05);elapsed+=dt;
  if(elapsed<SHOW_SECONDS-4&&elapsed>=launchAt){launch();launchAt=elapsed+(elapsed>18?.45:.96)+random()*.35;}
  for(const r of rockets){
   r.age+=dt;
   if(r.age>=r.dur)burst(r);
  }
  rockets=rockets.filter(r=>r.age<r.dur);
  for(const p of sparks){
   p.px=p.x;p.py=p.y;p.pz=p.z;
   p.age+=dt;const drag=Math.exp(-dt*.91);p.vx*=drag;p.vy=p.vy*drag+.16*dt;p.vz*=drag;
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
  }
  sparks=sparks.filter(p=>p.age<p.life&&p.y<.76);
  for(const p of smoke)p.age+=dt;
  smoke=smoke.filter(p=>p.age<2.2);
  if(elapsed>=SHOW_SECONDS)stop();
 }
 function render(g,W,H){
  if(!active||W<=0||H<=0)return;
  const size=Math.min(W,H);
  g.save();g.globalCompositeOperation='source-over';
  for(const p of smoke){
   const v=projectSpark(p,W,H),r=Math.max(1,(.035+p.age*.026)*size*v.scale);
   const grad=g.createRadialGradient(v.x,v.y,0,v.x,v.y,r);grad.addColorStop(0,'rgba(190,170,160,'+(.10*(1-p.age/2.2))+')');grad.addColorStop(1,'rgba(190,170,160,0)');
   g.fillStyle=grad;g.beginPath();g.arc(v.x,v.y,r,0,Math.PI*2);g.fill();
  }
  g.globalCompositeOperation='lighter';g.lineCap='round';
  for(const r of rockets){
   const a=bound(r.age/r.dur,0,1),b=bound(a-.08,0,1);
   const v=projectSpark({x:r.x+(r.tx-r.x)*a,y:r.y+(r.ty-r.y)*a,z:r.z},W,H);
   const trail=projectSpark({x:r.x+(r.tx-r.x)*b,y:r.y+(r.ty-r.y)*b,z:r.z},W,H);
   g.globalAlpha=.8;g.lineWidth=2;g.strokeStyle='#ffe2a0';g.beginPath();g.moveTo(trail.x,trail.y+8);g.lineTo(v.x,v.y);g.stroke();
   g.fillStyle='#fffbea';g.beginPath();g.arc(v.x,v.y,2.2,0,Math.PI*2);g.fill();
  }
  for(const p of sparks){
   const v=projectSpark(p,W,H),prev=projectSpark({x:p.px,y:p.py,z:p.pz},W,H);
   const fade=(1-p.age/p.life)**1.25,tw=.72+.28*Math.sin(p.age*20+p.tw);
   g.globalAlpha=bound(fade*tw,0,1);g.strokeStyle=p.color;g.lineWidth=bound(1.1*v.scale, .55, 2.4);
   // Extend a short trail back along velocity for a luminous falling willow effect.
   g.beginPath();g.moveTo(prev.x-(v.x-prev.x)*2,prev.y-(v.y-prev.y)*2);g.lineTo(v.x,v.y);g.stroke();
   g.fillStyle=p.color;g.beginPath();g.arc(v.x,v.y,Math.max(.65,1.5*v.scale),0,Math.PI*2);g.fill();
   if(!lowPower&&p.age<.8){g.globalAlpha=fade*.18;g.beginPath();g.arc(v.x,v.y,3.2*v.scale,0,Math.PI*2);g.fill();}
  }
  g.restore();
 }
 return {start,stop,update,render,get active(){return active},get count(){return sparks.length},get elapsed(){return elapsed}};
}
