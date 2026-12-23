import {sites,stepPlayer,routeTo,mesh,buildWorld,character,cameraFor,pickGround,project} from './space.js';
export function startWorld(canvas,{onNear,onInteract,appearance,onStatus}){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)throw Error('Thiết bị không hỗ trợ WebGL');
 function shader(type,source){let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,`attribute vec3 pos;attribute vec3 col;uniform vec3 eye,forward,right,up;uniform float aspect;varying vec3 c;varying float depth;void main(){vec3 p=pos-eye;float z=dot(p,forward);gl_Position=vec4(dot(p,right)/(.54*aspect),dot(p,up)/.54,1.002002*z-.2002002,z);c=col;depth=z;}`));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 c;varying float depth;void main(){float fog=smoothstep(23.,64.,depth);gl_FragColor=vec4(mix(c,vec3(.79,.88,.85),fog),1.);}`));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 const U=Object.fromEntries(['eye','forward','right','up','aspect'].map(k=>[k,gl.getUniformLocation(prog,k)])),P=gl.getAttribLocation(prog,'pos'),C=gl.getAttribLocation(prog,'col');
 const staticBuffer=gl.createBuffer(),dynBuffer=gl.createBuffer(),world=buildWorld();gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(world),gl.STATIC_DRAW);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.79,.88,.85,1);
 function draw(buffer,len){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(P);gl.enableVertexAttribArray(C);gl.vertexAttribPointer(P,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(C,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,len/6)}
 let p={x:0,z:13},follow={...p},yaw=.48,zoom=12,heading=Math.PI,phase=0,keys=new Set(),route=[],cam,aspect=1,near='',motion='',until=0,stop=false,last=0,actionTime=0,actionKind='',pointer=null,joystick={x:0,y:0};
 const map=document.getElementById('miniMap'),marker=document.getElementById('mapMarker'),labels=document.getElementById('worldLabels'),nLabel=document.getElementById('nearLabel');
 const known=Object.fromEntries(sites.map(t=>[t.id,t]));
 function go(id){let t=known[id];if(!t)return;route=routeTo(p,t);onStatus('Đang đi tới địa điểm đã chọn…')}
 function moveTo(x,z){route=routeTo(p,{x,z});}
 function nearSite(){let n=sites.map(t=>({...t,d:Math.hypot(p.x-t.x,p.z-t.z)})).sort((a,b)=>a.d-b.d)[0];return n.d<2.4?n.id:''}
 function frame(ts){if(stop)return;let dt=Math.min(.045,(ts-last)/1000||0);last=ts;
 const mv=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)-joystick.y,
 side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joystick.x;
 if(keys.has('q'))yaw-=dt*1.6;if(keys.has('r'))yaw+=dt*1.6;let x=0,z=0;
 if(Math.abs(mv)+Math.abs(side)>.08){route=[];x=-Math.sin(yaw)*mv+Math.cos(yaw)*side;z=-Math.cos(yaw)*mv-Math.sin(yaw)*side}
 else if(route.length){let t=route[0];x=t.x-p.x;z=t.z-p.z;if(Math.hypot(x,z)<.22){route.shift();x=z=0}}
 let len=Math.hypot(x,z),moving=len>.001;if(moving){let speed=keys.has('shift')?5.2:3.6;let dist=Math.min(speed*dt,route.length?len:Infinity);let next=stepPlayer(p,x/len*dist,z/len*dist);moving=Math.hypot(next.x-p.x,next.z-p.z)>.0001;p=next;if(moving){heading=Math.atan2(x,z);phase+=dt*11}}
 let n=nearSite();if(n!==near){near=n;onNear(n)}
 follow.x+=(p.x-follow.x)*Math.min(1,dt*9);follow.z+=(p.z-follow.z)*Math.min(1,dt*9);cam=cameraFor(follow,yaw,zoom);
 const w=Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.6)),h=Math.round(canvas.clientHeight*Math.min(devicePixelRatio||1,1.6));
 if(w>0&&h>0&&(canvas.width!==w||canvas.height!==h)){canvas.width=w;canvas.height=h}aspect=canvas.width/canvas.height||1;
 gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform3fv(U.eye,cam.eye);gl.uniform3fv(U.forward,cam.f);gl.uniform3fv(U.right,cam.r);gl.uniform3fv(U.up,cam.u);gl.uniform1f(U.aspect,aspect);
 draw(staticBuffer,world.length);
 const a=appearance();let dynamic=character(p,heading,phase,moving,a.avatar,a.robe,ts<until?motion:'');const m=mesh();
 // Fish move below the surface line, with visible colorful backs; animated ripple rings.
 for(let i=0;i<7;i++){let t=ts*.00055+i*1.7,x=12.6+2.8*Math.cos(t),z=5+3.5*Math.sin(t*1.07+i);m.sphere(x,.31,z,.2,.09,.13,i%2?'#f1d7a0':'#d97b43',8);m.box(x-.17,.27,z,.22,.055,.08,'#efd7a8',t)}
 if(ts<until&&actionKind==='incense'){for(let i=0;i<6;i++){let k=((ts-actionTime)*.001+i*.25)%1.8;m.sphere(Math.sin(k*3+i)*.12,1.5+k,-5.7,.04+k*.08,.05+k*.07,.04+k*.08,'#c8d8cf',8)}}
 if(ts<until&&actionKind==='fish'){let t=(ts-actionTime)/1800;m.sphere(9+Math.min(2,t*2),.32,5,.22,.12,.17,'#f6a867',10)}
 if(ts<until&&actionKind==='tree'){m.cylinder(-10,0,3,.1,.06,.7,'#886b42',7);m.sphere(-10,.85,3,.34,.45,.34,'#6b9f54',8)}
 dynamic=dynamic.concat(m.verts);gl.bindBuffer(gl.ARRAY_BUFFER,dynBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dynamic),gl.DYNAMIC_DRAW);draw(dynBuffer,dynamic.length);
 if(marker){marker.style.left=(p.x+18)/36*100+'%';marker.style.top=(p.z+18)/36*100+'%';marker.style.rotate=heading+'rad'}
 if(labels){for(const el of labels.children){let t=known[el.dataset.site],v=project(cam,[t.x,1.95,t.z],aspect);let ok=v&&v.z<23&&Math.abs(v.x)<.92&&Math.abs(v.y)<.83;el.hidden=!ok;if(ok){el.style.left=(v.x+1)*50+'%';el.style.top=(1-v.y)*50+'%'}}}
 if(nLabel)nLabel.hidden=!near;
 requestAnimationFrame(frame);
 }
 function keyDown(e){if(e.target.matches('input,textarea,select')||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift','q','r','e','+','-','='].includes(k)){e.preventDefault();if(k==='e'&&!e.repeat&&near)onInteract(near);else if(k==='+'||k==='=')zoom=Math.max(6,zoom-1.5);else if(k==='-')zoom=Math.min(27,zoom+1.5);else keys.add(k)}}
 window.addEventListener('keydown',keyDown);window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();joystick={x:0,y:0}});
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}});
 canvas.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId)return;let dx=e.clientX-pointer.x;if(Math.abs(dx)>2||Math.abs(e.clientY-pointer.y)>2)pointer.moved=true;if(pointer.moved)yaw-=dx*.008;pointer.x=e.clientX;pointer.y=e.clientY});
 canvas.addEventListener('pointerup',e=>{if(!pointer)return;if(!pointer.moved&&cam){let r=canvas.getBoundingClientRect(),g=pickGround(cam,2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height,aspect);if(g)moveTo(g.x,g.z)}pointer=null});
 canvas.addEventListener('pointercancel',()=>pointer=null);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.min(27,Math.max(6,zoom+Math.sign(e.deltaY)*1.5))},{passive:false});
 const joy=document.getElementById('joystick'),knob=document.getElementById('joystickKnob');
 if(joy){let id=null;function change(e){let r=joy.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.35),y=(e.clientY-r.top-r.height/2)/(r.height*.35),l=Math.max(1,Math.hypot(x,y));joystick={x:x/l,y:y/l};knob.style.transform='translate('+joystick.x*24+'px,'+joystick.y*24+'px)'}
 joy.onpointerdown=e=>{id=e.pointerId;joy.setPointerCapture(id);change(e)};joy.onpointermove=e=>{if(e.pointerId===id)change(e)};joy.onpointerup=joy.onpointercancel=()=>{id=null;joystick={x:0,y:0};knob.style.transform=''}}
 document.getElementById('zoomIn').onclick=()=>zoom=Math.max(6,zoom-2);document.getElementById('zoomOut').onclick=()=>zoom=Math.min(27,zoom+2);document.getElementById('cameraReset').onclick=()=>{yaw=.48;zoom=12};
 document.getElementById('nearAction').onclick=()=>{if(near)onInteract(near)};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop=true;onStatus('Đồ họa 3D bị gián đoạn. Tải lại để tiếp tục.')});
 requestAnimationFrame(frame);
 return {go,near:()=>near,effect(kind){motion=actionKind=kind;actionTime=performance.now();until=actionTime+2300},position:()=>({...p})}
}
