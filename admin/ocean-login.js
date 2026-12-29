// An original Ecohome ocean scene; rendering is decorative and never handles credentials.
export const DIVE_MS=1650;
export const OCEAN_VERTEX=`
attribute vec2 aPos;
void main(){gl_Position=vec4(aPos,0.,1.);}
`;
export const OCEAN_FRAGMENT=`
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform float uDive;
float wave(vec2 p){
 return .31*sin(dot(p,vec2(.66,.82))*2.2+uTime*.64)
       +.17*sin(dot(p,vec2(-.8,.51))*3.9-uTime*.86)
       +.085*sin(dot(p,vec2(.23,.97))*8.0+uTime*1.15)
       +.035*sin(dot(p,vec2(.93,-.36))*15.0-uTime*1.5);
}
vec3 sky(vec3 d){
 float h=max(0.,d.y);
 vec3 col=mix(vec3(.66,.86,.87),vec3(.09,.39,.60),pow(h,.65));
 vec3 sun=normalize(vec3(-.56,.35,1.));
 float glow=pow(max(dot(d,sun),0.),12.);
 return col+vec3(.29,.25,.15)*glow;
}
vec3 ocean(vec2 p){
 vec3 ray=normalize(vec3(p.x,p.y-.10,1.24));
 vec3 sun=normalize(vec3(-.56,.35,1.));
 if(ray.y>=-.006)return sky(ray);
 float t=min(1200.,1.95/max(.003,-ray.y));
 vec2 pos=ray.xz*t;
 // Refine the water intersection on the height field.
 t=min(1200.,(1.95-wave(pos)) / max(.006,-ray.y));pos=ray.xz*t;
 float k=.035+min(.19,t*.0015);
 float a=wave(pos+vec2(k,0.))-wave(pos-vec2(k,0.));
 float b=wave(pos+vec2(0.,k))-wave(pos-vec2(0.,k));
 vec3 n=normalize(vec3(-a/(2.*k),1.,-b/(2.*k)));
 vec3 ref=reflect(ray,n);
 float fres=.07+.90*pow(1.-max(0.,dot(n,-ray)),4.);
 float diffuse=.45+.55*max(0.,dot(n,sun));
 vec3 deep=mix(vec3(.012,.16,.20),vec3(.035,.35,.36),diffuse);
 vec3 col=mix(deep,sky(ref),fres);
 float glitter=pow(max(dot(ref,sun),0.),64.);
 col+=vec3(1.,.94,.69)*glitter*.98;
 float ripple=sin(pos.x*12.+pos.y*8.+uTime*2.)*sin(pos.y*16.-pos.x*4.-uTime*1.3);
 col+=vec3(.09,.20,.22)*pow(max(0.,ripple),10.)*max(.04,1.-t*.018);
 return mix(col,vec3(.46,.67,.72),smoothstep(35.,270.,t)*.87);
}
vec3 underwater(vec2 p,vec2 uv){
 vec3 col=mix(vec3(.007,.055,.125),vec3(.025,.37,.46),pow(uv.y,1.6));
 float beam=pow(max(0.,cos((p.x+.18)*4.5/(1.1-uv.y*.37)+sin(uTime*.28)*.22)),12.);
 col+=vec3(.16,.41,.44)*beam*pow(uv.y,1.7);
 float ceiling=uv.y-.85+sin(p.x*12.+uTime*1.3)*.023+sin(p.x*21.-uTime)*.012;
 float light=exp(-abs(ceiling)*28.);
 col+=vec3(.33,.60,.63)*light*(.5+.5*sin(p.x*8.+uTime*.8));
 return col;
}
void main(){
 vec2 uv=gl_FragCoord.xy/max(uRes,vec2(1.));
 vec2 p=(2.*gl_FragCoord.xy-uRes)/max(1.,uRes.y);
 vec3 s=ocean(p-vec2(0.,uDive*.62));
 vec3 d=underwater(p,uv);
 float blend=smoothstep(.08,.82,uDive);
 vec3 c=mix(s,d,blend);
 float vignette=1.-.19*clamp(length((uv-.5)*1.25),0.,1.);
 gl_FragColor=vec4(clamp(c*vignette,0.,1.),1.);
}
`;
export const easeDive=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function compile(gl,kind,source){const sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);throw Error('Ocean shader unavailable')}return sh}
function makeOcean(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
 if(!gl)return null;
 const vs=compile(gl,gl.VERTEX_SHADER,OCEAN_VERTEX),fs=compile(gl,gl.FRAGMENT_SHADER,OCEAN_FRAGMENT);
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Ocean program unavailable');
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const attr=gl.getAttribLocation(program,'aPos');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
 const res=gl.getUniformLocation(program,'uRes'),time=gl.getUniformLocation(program,'uTime'),dive=gl.getUniformLocation(program,'uDive');
 return {
  draw(t,depth){if(gl.isContextLost())return;const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),k=Math.min(1,960/w,640/h);const cw=Math.max(1,Math.round(w*k)),ch=Math.max(1,Math.round(h*k));
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}gl.viewport(0,0,cw,ch);gl.uniform2f(res,cw,ch);gl.uniform1f(time,t%3600);gl.uniform1f(dive,depth);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
 };
}
// bounded motion; the login API alone decides success.
export function createOceanLogin(root,{reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,clock=globalThis,doc=globalThis.document}={}){
 if(!root)return {begin(){},reset(){},async success(){}};
 const canvas=root.querySelector('#loginOcean'),button=root.querySelector('#loginBtn'),caption=root.querySelector('#loginBtnText'),status=root.querySelector('#loginProgress');
 const rAF=clock.requestAnimationFrame?.bind(clock),cancel=clock.cancelAnimationFrame?.bind(clock);
 let ocean=null,frame=0,start=0,active=false,depth=0,diveAt=0,last=-Infinity,timer=0,resolveDive=null;
 try{if(canvas)ocean=makeOcean(canvas)}catch{}
 root.classList.toggle('ocean-fallback',!ocean);
 function stop(){active=false;if(frame&&cancel)cancel(frame);frame=0}
 function draw(ms){frame=0;if(!active||root.hidden||doc?.hidden){active=false;return}
  if(!start)start=ms;
  if(diveAt)depth=easeDive((ms-diveAt)/DIVE_MS);
  if(ocean&&ms-last>=1000/30){try{ocean.draw((ms-start)/1000,depth);last=ms}catch{ocean=null;root.classList.add('ocean-fallback')}}
  if(!reduced&&ocean&&rAF)frame=rAF(draw);
 }
 function resume(){if(root.hidden||doc?.hidden||active)return;active=true;if(rAF&&ocean)frame=rAF(draw);else active=false}
 function clearDive(){if(timer)clock.clearTimeout(timer);timer=0;if(resolveDive){const done=resolveDive;resolveDive=null;done()}}
 function reset(){clearDive();diveAt=0;depth=0;root.classList.remove('is-verifying','is-diving');root.removeAttribute('aria-busy');if(button)button.disabled=false;if(caption)caption.textContent='Đăng nhập';if(status)status.textContent='';stop();resume()}
 function begin(){root.classList.add('is-verifying');root.setAttribute('aria-busy','true');if(button)button.disabled=true;if(caption)caption.textContent='Đang xác thực…';if(status)status.textContent='Đang kiểm tra tài khoản quản trị.'}
 function success(){
  if(reduced||doc?.hidden||root.hidden)return Promise.resolve();
  root.classList.remove('is-verifying');root.classList.add('is-diving');if(status)status.textContent='Đã xác thực. Đang mở trang quản trị.';diveAt=clock.performance?.now()||1;
  return new Promise(resolve=>{resolveDive=resolve;timer=clock.setTimeout(()=>{timer=0;resolveDive=null;stop();resolve()},DIVE_MS)})
 }
 canvas?.addEventListener('webglcontextlost',e=>{e.preventDefault();ocean=null;root.classList.add('ocean-fallback');stop()});
 doc?.addEventListener?.('visibilitychange',()=>{if(doc.hidden){stop();if(resolveDive)clearDive()}else resume()});
 // Reset particles and renderer on logout; never touches input fields.
 resume();return {begin,reset,success};
}
