// Pure navigation math. Angle convention: zero = towards bottom (south);
// positive angles turn toward the right (east). World artwork remains upright.
export const TAU=Math.PI*2;
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function wrapAngle(a){return Math.atan2(Math.sin(a),Math.cos(a))}
export function vectorHeading(dx,dy,fallback=0){return Math.hypot(dx,dy)>1e-6?Math.atan2(dx,dy):fallback}
export function rotateTowards(current,target,rate,dt){
 const delta=wrapAngle(target-current),step=Math.max(0,rate*dt);
 return wrapAngle(current+clamp(delta,-step,step));
}
export function legacyHeading(face,flip=1){return face==='back'?Math.PI:face==='side'?Math.PI/2*(flip<0?-1:1):0}
export function facingFor(angle){
 const a=wrapAngle(angle),s=Math.sin(a),c=Math.cos(a),turn=Math.abs(s);
 return {back:c<-.18,side:turn>.92,flip:s<-.00001?-1:1,turn,front:Math.max(0,c),face:Math.abs(s)>Math.abs(c)*.9?'side':c<0?'back':'front'};
}
export function directionName(angle){
 return ['Nam','Đông Nam','Đông','Đông Bắc','Bắc','Tây Bắc','Tây','Tây Nam'][((Math.round(wrapAngle(angle)/(Math.PI/4))%8)+8)%8];
}
export function compassDegrees(angle){return ((180-angle*180/Math.PI)%360+360)%360}
export function joystickVector(dx,dy,radius,deadzone=.13){
 const d=Math.hypot(dx,dy),r=Math.max(1,radius),fraction=clamp(d/r,0,1),strength=clamp((fraction-deadzone)/(1-deadzone),0,1);
 const ux=d?dx/d:0,uy=d?dy/d:0;
 return {x:ux*strength,y:uy*strength,strength,knobX:ux*fraction*r,knobY:uy*fraction*r};
}
export function viewPoint(px,py,width,height,center,scale){return [center[0]+(px-width/2)/scale,center[1]+(py-height/2)/scale]}
export function mapPoint(px,py,width,height,worldW,worldH){return [clamp(px/width,0,1)*worldW,clamp(py/height,0,1)*worldH]}
export function panCenter(center,dx,dy,scale,worldW,worldH){return [clamp(center[0]-dx/scale,0,worldW),clamp(center[1]-dy/scale,0,worldH)]}
export function smooth(current,target,dt,rate=12){return current+(target-current)*(1-Math.exp(-Math.max(0,dt)*rate))}
export function pinchZoom(initial,distance,startDistance,min,max){return clamp(initial*distance/Math.max(1,startDistance),min,max)}
// Pointer state machine: a tap is emitted only after release; any drag or
// multi-touch gesture invalidates all taps until every pointer is released.
export function createMapGesture({threshold=9,onTap=()=>{},onPan=()=>{},onPinch=()=>{}}={}){
 const points=new Map();let changed=false,pinch=null;
 const pair=()=>[...points.values()].slice(0,2);
 const span=()=>{const [a,b]=pair();return Math.hypot(a.x-b.x,a.y-b.y)};
 return {
  down(id,x,y){
   if(!points.size){changed=false;pinch=null}
   points.set(id,{x,y,startX:x,startY:y});
   if(points.size>=2){changed=true;pinch=span();onPinch(1,true)}
  },
  move(id,x,y){const p=points.get(id);if(!p)return;
   const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
   if(points.size>=2){changed=true;const s=span();if(pinch==null){pinch=s;onPinch(1,true)}else onPinch(s/Math.max(1,pinch),false);return}
   if(!changed&&Math.hypot(x-p.startX,y-p.startY)>=threshold){changed=true;onPan(x-p.startX,y-p.startY);return}
   if(changed&&pinch===null)onPan(dx,dy);
  },
  up(id,x,y,cancel=false){
   if(!points.has(id))return;
   const p=points.get(id),tap=!cancel&&!changed&&points.size===1&&Math.hypot(x-p.startX,y-p.startY)<threshold;
   points.delete(id);if(cancel)changed=true;
   if(tap)onTap(x,y);
   if(!points.size){changed=false;pinch=null}
  },
  reset(){points.clear();changed=false;pinch=null}
 };
}
