import {POND} from './map-layout.js';
// Pure simulation helpers; coordinates match the 1672x941 world artwork.
export const PREVIEW_MS=90000;
export const effectiveMode=(mode,expires,now,editing=false)=>mode!=='auto'&&!editing&&now>=expires?'auto':mode;
export const TOUR_NODES=['plaza',...Array.from({length:28},(_,i)=>'road'+i),'road0','plaza','a','b','c','d','e','f','h','br0','br1','br','br2','r0','r1','r2','r3','r4','r5','r6','r7','r8','s1','s2','s3','s4','c','b','a','plaza'];
export function tourRoute(nodes){return TOUR_NODES.slice(1).map(k=>[...nodes[k]])}
export const wheelPhase=distance=>distance/11;
const mix=(a,b,t)=>a+(b-a)*t;
export const RELEASE_LIFETIME=42;
export function createReleaseBatch(now,random=Math.random){
 return Array.from({length:7},(_,i)=>{
  const phase=random()*Math.PI*2,rx=55+random()*40,ry=35+random()*30,cx=POND.center[0],cy=POND.center[1];
  return {start:now+i*.18,flight:.7+random()*.28,phase,rx,ry,cx,cy,
   speed:.22+random()*.15,dir:i%2?1:-1,scale:.65+random()*.32,palette:i%6,origin:[POND.release[0]+i*2,POND.release[1]]};
 });
}
export function sampleFish(f,now){
 const age=now-f.start;if(age<0||age>RELEASE_LIFETIME)return null;
 const orbit=(t)=>[f.cx+Math.cos(t)*f.rx,f.cy+Math.sin(t)*f.ry];
 const impact=orbit(f.phase),swim=age-f.flight;
 if(swim<0){const p=age/f.flight,dx=impact[0]-f.origin[0],dy=impact[1]-f.origin[1];
  return {x:mix(f.origin[0],impact[0],p),y:mix(f.origin[1],impact[1],p)-Math.sin(p*Math.PI)*55,
   angle:Math.atan2(dy-Math.cos(p*Math.PI)*55*Math.PI,dx),alpha:1,water:false,impact,swim};
 }
 const u=f.phase+swim*f.speed*f.dir,[x,y]=orbit(u);
 return {x,y,angle:Math.atan2(Math.cos(u)*f.ry*f.dir,-Math.sin(u)*f.rx*f.dir),alpha:Math.min(1,(RELEASE_LIFETIME-age)/4),water:true,impact,swim};
}
