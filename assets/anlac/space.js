// Original low-poly scene, no external engine/assets. X/Z are the ground plane.
export const sites=[
{id:'home',x:0,z:9},{id:'temple',x:0,z:-7},{id:'fish',x:7,z:5},
{id:'garden',x:-10,z:3},{id:'bridge',x:7,z:-2},{id:'bell',x:-9,z:-7}];
const obstacles=[[-5.8,5.8,-17,-9.4],[8.5,17,0,10],[-14,-10,-14,-9],[-15,-11.8,1,7]];
export function walkable(x,z){return Math.abs(x)<18&&Math.abs(z)<17.5&&!obstacles.some(([a,b,c,d])=>x>a-.35&&x<b+.35&&z>c-.35&&z<d+.35)}
export function stepPlayer(p,dx,dz){let {x,z}=p;if(walkable(x+dx,z))x+=dx;if(walkable(x,z+dz))z+=dz;return {x,z}}
export function routeTo(from,to){
 const cell=([x,z])=>[Math.round(x),Math.round(z)],s=cell([from.x,from.z]),raw=cell([to.x,to.z]);
 const key=(x,z)=>x+','+z;let goals=[];
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){let x=raw[0]+dx,z=raw[1]+dz;if(walkable(x,z))goals.push({x,z,d:Math.hypot(x-to.x,z-to.z)})}
 goals.sort((a,b)=>a.d-b.d);if(!goals.length)return [];
 const g=goals[0],gkey=key(g.x,g.z),start=key(...s),q=[s],prev=new Map([[start,null]]);let i=0;
 while(i<q.length){const [x,z]=q[i++],k=key(x,z);if(k===gkey){let out=[];for(let at=k;at!==start;at=prev.get(at)){let [x,z]=at.split(',').map(Number);out.unshift({x,z})}return out}
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){let nx=x+dx,nz=z+dz,n=key(nx,nz);if(!prev.has(n)&&walkable(nx,nz)){prev.set(n,k);q.push([nx,nz])}}}
 return [];
}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{let n=Math.hypot(...a)||1;return a.map(v=>v/n)};
const light=unit([-0.5,1,0.6]);
const color=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
export function mesh(){
 const verts=[];
 function shade(col,n){const l=.53+.40*Math.max(0,dot(n,light))+.07*Math.max(0,n[1]);return color(col).map(v=>Math.min(1,v*l+.035))}
 function tri(a,b,c,col,normals){const normal=unit(cross(sub(b,a),sub(c,a)));const face=normal[1]<-.7?normal.map(v=>-v):normal;for(const [i,p] of [a,b,c].entries())verts.push(...p,...shade(col,normals?.[i]||face))}
 const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
 function box(x,y,z,w,h,d,col,angle=0){
 const c=Math.cos(angle),s=Math.sin(angle),p=(a,b,e)=>[x+a*c+e*s,y+b,z-a*s+e*c];
 let v=[p(-w/2,0,-d/2),p(w/2,0,-d/2),p(w/2,0,d/2),p(-w/2,0,d/2),p(-w/2,h,-d/2),p(w/2,h,-d/2),p(w/2,h,d/2),p(-w/2,h,d/2)];
 for(let f of [[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0],[4,7,6,5],[0,1,2,3]])quad(...f.map(i=>v[i]),col);
 }
 function cylinder(x,y,z,r1,r2,h,col,n=16){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,p=(t,r,k)=>[x+Math.cos(t)*r,y+k,z+Math.sin(t)*r],na=unit([Math.cos(a),(r1-r2)/h,Math.sin(a)]),nb=unit([Math.cos(b),(r1-r2)/h,Math.sin(b)]);let A=p(a,r1,0),B=p(b,r1,0),C=p(b,r2,h),D=p(a,r2,h);tri(A,B,C,col,[na,nb,nb]);tri(A,C,D,col,[na,nb,na]);tri([x,y+h,z],C,D,col,[[0,1,0],[0,1,0],[0,1,0]])}}
 function sphere(x,y,z,rx,ry,rz,col,n=16,angle=0){
 const co=Math.cos(angle),si=Math.sin(angle),rot=(a,b,c)=>[a*co+c*si,b,-a*si+c*co];
 for(let i=0;i<n;i++)for(let j=0;j<n/2;j++){let sample=(a,b)=>{let X=Math.cos(a)*Math.sin(b),Y=Math.cos(b),Z=Math.sin(a)*Math.sin(b);let q=rot(rx*X,ry*Y,rz*Z);return [[x+q[0],y+q[1],z+q[2]],unit(rot(X/rx,Y/ry,Z/rz))]},a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,c=j*2*Math.PI/n,d=(j+1)*2*Math.PI/n;let A=sample(a,c),B=sample(b,c),C=sample(b,d),D=sample(a,d);tri(A[0],B[0],C[0],col,[A[1],B[1],C[1]]);tri(A[0],C[0],D[0],col,[A[1],C[1],D[1]])}
 }
 function roof(x,y,z,w,d,h,col){
 // Curved eaves, individual tile ribs and warm trim (original design).
 const p=(u,t,side)=>[x+u*w/2*(1-.25*t),y+h*(.12*t+.88*t*t)+.22*Math.pow(Math.abs(u),6)*(1-t),z+side*d/2*(1-t)];
 for(let side of [-1,1])for(let i=0;i<24;i++)for(let j=0;j<8;j++){
 let a=-1+i/12,b=-1+(i+1)/12,t=j/8,k=(j+1)/8;quad(p(a,t,side),p(b,t,side),p(b,k,side),p(a,k,side),i%4===0?'#548a77':col);
 }
 for(let side of [-1,1])for(let i=1;i<24;i++){let u=-1+i/12;for(let j=0;j<8;j++){let t=j/8,k=(j+1)/8,A=p(u-.008,t,side),B=p(u+.008,t,side),C=p(u+.008,k,side),D=p(u-.008,k,side);quad([A[0],A[1]+.025,A[2]],[B[0],B[1]+.025,B[2]],[C[0],C[1]+.025,C[2]],[D[0],D[1]+.025,D[2]],'#315c51')}}
 for(let side of [-1,1])for(let i=0;i<24;i++){let a=-1+i/12,b=-1+(i+1)/12,A=p(a,0,side),B=p(b,0,side);quad(A,B,[B[0],B[1]-.13,B[2]],[A[0],A[1]-.13,A[2]],'#deb377')}
 for(let k of [-1,1]){for(let j=0;j<8;j++){let t=j/8,u=(j+1)/8;quad(p(k,t,-1),p(k,t,1),p(k,u,1),p(k,u,-1),'#c09258')}sphere(x+k*w*.375,y+h+.12,z,.24,.19,.2,'#daa65e',12)}
 box(x,y+h,z,w*.77,.13,.25,'#ae784d');
 }
 return {verts,box,cylinder,sphere,roof,tri,quad}
}
export function buildWorld(){
 const m=mesh(),{box,cylinder,sphere,roof}=m;
 box(0,-.55,0,43,.55,41,'#99b77e');
 // Distant rolling hills, outside walkable perimeter.
 for(let i=0;i<9;i++){let x=-36+i*9;sphere(x,-2,-29,10,7+(i%3)*2,9,'#9db9a2',20)}
 box(0,.01,0,5,.08,34,'#e1d7bc');
 for(let x of [-2.65,2.65])for(let z=-16;z<16;z+=1.25)box(x,.02,z,.24,.12,1.21,'#b7b19b');box(0,.015,-5,29,.08,5,'#d4c8ae');box(0,.025,8,27,.08,3,'#e0d6bc');
 for(let z=-16;z<=16;z+=1.5)for(let x of [-1.6,0,1.6])box(x,.10,z,1.46,.028,1.39,'#c9c0ad');
 // Sandstone perimeter, hedges, gate, front courtyard
 for(let i=-16;i<=16;i+=2){for(let z of [-18,18]){if(z===18&&Math.abs(i)<4)continue;box(i,0,z,1.9,.65,.48,'#b6a78d');box(i,.65,z,2,.12,.62,'#e6cba0')}for(let x of [-18,18]){box(x,0,i,.48,.65,1.9,'#b6a78d');box(x,.65,i,.62,.12,2,'#e6cba0')}}
 for(let x of [-2.9,2.9]){box(x,0,18.0,.7,3,.8,'#e0c18c');box(x,.15,18.0,1,.4,1,'#9d8464')}
 roof(0,3,18.0,7.1,2.6,1.05,'#355f55');box(0,2.45,18.0,4.8,.24,.4,'#a47542');
 for(let x of [-2.4,2.4]){cylinder(x,2.4,18.0,.06,.06,.4,'#966e37',10);sphere(x,2.16,18.0,.22,.29,.22,'#d99843',16);cylinder(x,1.87,18.0,.065,.065,.15,'#a36b34',10)}
 // Temple: warm timber pavilion with jade roof, courtyard brazier, separate garden
 box(0,0,-13,12.9,.35,8.4,'#b6a78b');box(0,.35,-13,11.9,.3,7.6,'#ddd0b7');box(0,.65,-13,10.3,2.9,6,'#e7cb98');
 for(let x of [-4.6,-2.3,0,2.3,4.6]){box(x,.65,-9.8,.38,3.2,.4,'#85513b');box(x,.65,-16.1,.38,3.2,.4,'#85513b')}
 for(let x of [-4.6,-2.3,2.3,4.6]){cylinder(x,.65,-9.6,.25,.23,3.21,'#9b6445',16);cylinder(x,.65,-9.6,.35,.28,.19,'#c4b08a',16);cylinder(x,3.57,-9.6,.29,.34,.15,'#d2a45f',16)}
 for(let x of [-3.6,3.6]){box(x,1,-9.86,1.3,1.8,.1,'#496953');for(let j=0;j<3;j++)box(x-.4+j*.4,1,-9.77,.08,1.8,.08,'#cda966')}
 box(0,.65,-9.94,2.7,2.4,.13,'#68452e');for(let x of [-1.27,0,1.27])box(x,.65,-9.85,.075,2.4,.085,'#d4ab6e');for(let x of [-.35,.35])sphere(x,1.68,-9.75,.07,.07,.035,'#deb877',12);for(let x of [-3.7,3.7]){cylinder(x,3.47,-9.25,.05,.05,.38,'#be9059',10);sphere(x,3.13,-9.25,.23,.29,.23,'#d8794f',18);cylinder(x,2.78,-9.25,.055,.055,.12,'#c58d55',10)}box(0,2.95,-9.79,2.8,.52,.13,'#255247');
 roof(0,3.85,-13,12.5,8.4,1.65,'#366c61');box(0,5.15,-13,5.4,.52,3.5,'#d7b982');roof(0,5.65,-13,7,4.5,1.3,'#367369');
 for(let i=0;i<4;i++)box(0,i*.13,-8.8-i*.25,5.3,.14,.66,'#c3b8a4');
 cylinder(0,.08,-5.7,.65,.55,.3,'#92724d');cylinder(0,.38,-5.7,.36,.65,.55,'#99713c');cylinder(0,.93,-5.7,.75,.72,.17,'#b98a42');
 for(let i=0;i<5;i++)cylinder((i-2)*.13,1.1,-5.7,.025,.025,.45,'#81523b',5);
 // Rectangular ornamental pond with boardwalk and lotus pads
 box(12.7,.02,5,8.7,.14,10.2,'#86a69a');box(12.7,.17,5,8.1,.055,9.5,'#529faf');
 for(let x of [8.45,16.95])box(x,.14,5,.25,.22,10.2,'#ddd1af');
 for(let z of [0,10])box(12.7,.14,z,8.6,.22,.25,'#ddd1af');
 for(let i=0;i<17;i++){let x=9.3+(i*2.21)%7,z=.8+(i*3.13)%8.5;cylinder(x,.25,z,.38,.38,.035,'#629b58',18);if(i%3===0){for(let k=0;k<7;k++){let a=k*Math.PI*2/7;sphere(x+.11*Math.cos(a),.36,z+.11*Math.sin(a),.11,.13,.077,'#f5b4cc',12,a)}sphere(x,.42,z,.065,.06,.065,'#f4ce71',12)}}
 for(let j=0;j<9;j++)box(7,.06,1-j*.42,2.0,.10,.4,'#ac835b');
 for(let x of [6.1,7.9]){for(let z of [-2.5,1])box(x,0,z,.15,.85,.16,'#a7794d');box(x,.75,-.75,.13,.12,3.7,'#b18f68')}
 // Bell pavilion and garden
 for(let x of [-13.5,-10.5])for(let z of [-13.5,-9.5])box(x,0,z,.36,3.2,.36,'#83543c');
 roof(-12,3.2,-11.5,4.5,5.3,1.1,'#a75d39');
 cylinder(-12,1.15,-11.5,.77,.45,1.22,'#b18b48');cylinder(-12,2.37,-11.5,.16,.13,.7,'#a68346');
 for(let i=0;i<6;i++)box(-13.6,0,1.5+i,.95,.24,.72,'#9b7e5e');
 // Trees / shrubs: deterministic varied forms
 let seed=31;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<44;i++){let x=(rnd()*2-1)*16.5,z=(rnd()*2-1)*16.9;if(Math.abs(x)<6||Math.abs(z+5)<2.8||Math.abs(z-8)<2.1||!walkable(x,z)||sites.some(t=>Math.hypot(t.x-x,t.z-z)<2.1))continue;let h=1.9+rnd()*1.5;cylinder(x,.004,z,1.02,1.02,.007,'#819f72',18);cylinder(x,0,z,.18,.11,h,'#786746',7);sphere(x,h,z,1.25,1.15,1.23,i%3?'#589260':'#8cb46d',10);sphere(x+.5,h-.3,z+.35,.83,.88,.8,'#77a66b',10)}
 // Stone flower beds at edges, grouped blooms, pots and ornamental rocks.
 for(let x of [-7.6,7.6])for(let z of [-10.8,11.3]){cylinder(x,0,z,.43,.57,.53,'#aa7049',20);cylinder(x,.53,z,.56,.56,.08,'#d1a87b',20);sphere(x,.83,z,.57,.55,.55,'#68955e',16);for(let k=0;k<5;k++){let a=k*1.256;sphere(x+.32*Math.cos(a),1.05,z+.32*Math.sin(a),.18,.17,.17,'#efc6a1',12)}}
 for(let i=0;i<18;i++){let x=-15.6+(i%3)*.8,z=2+(i/3|0)*.72;for(let k=0;k<3;k++){let a=k*2.1;sphere(x+.19*Math.cos(a),.3,z+.19*Math.sin(a),.21,.22,.17,'#77a76b',10)}sphere(x,.54,z,.16,.14,.16,i%2?'#e7b9cb':'#ffd28b',12)}
 for(let i=0;i<9;i++){let x=9+(i%3)*3.5,z=-1.2-(i/3|0)*.4;sphere(x,.2,z,.37,.35,.28,'#a2a9a0',12)}
 // Patches of low ornamental grass and small flowers in lawns, leaving paths clear.
 for(let i=0;i<120;i++){let x=(rnd()*2-1)*16.4,z=(rnd()*2-1)*16.4;if(Math.abs(x)<3||Math.abs(z+5)<2.8||Math.abs(z-8)<1.8||!walkable(x,z)||sites.some(t=>Math.hypot(t.x-x,t.z-z)<1.2))continue;for(let j=0;j<3;j++){let dx=(j-1)*.10;m.tri([x+dx-.055,.01,z],[x+dx+.05,.01,z],[x+dx*.6,.29+j*.035,z+.08],i%4?'#789d60':'#a8c184');}if(i%9===0)sphere(x,.19,z,.075,.065,.07,'#f6dda5',8)}
 for(let x of [-7,7])for(let z of [-13,13]){box(x,0,z,.45,1.6,.45,'#a99a80');box(x,1.5,z,.74,.48,.74,'#f1cb7c');roof(x,1.98,z,1,1,.28,'#42685b')}
 for(let x of [-9,12])for(let z of [-4,12]){box(x,.18,z,2,.16,.55,'#aa8d67');for(let dx of [-.7,.7])box(x+dx,0,z,.17,.19,.4,'#827461')}
 return m.verts;
}
export const ROBES=['#397d73','#a18d69','#8b687e','#577c9d'];
export function character(p,heading,phase,moving,avatar,robe='#397d73',motion=''){
 const m=mesh(),s=Math.sin(heading),c=Math.cos(heading),pt=(x,y,z)=>[p.x+x*c+z*s,y,p.z-x*s+z*c];
 if(!ROBES.includes(robe))robe=ROBES[0];
 const sp=(x,y,z,rx,ry,rz,col,n=14)=>m.sphere(...pt(x,y,z),rx,ry,rz,col,n,heading);
 const b=(x,y,z,w,h,d,col)=>m.box(...pt(x,y,z),w,h,d,col,heading);
 const female=['👩','👧','👵'].includes(avatar),elder=['👴','👵'].includes(avatar),child=['👦','👧'].includes(avatar);
 const hair=elder?'#aaa8a2':'#35312f',skin=elder?'#e7b28b':'#f6cba5',bob=moving?Math.abs(Math.sin(phase))*.065:0,leg=moving?Math.sin(phase)*.19:0,gesture=['prayer','incense','bell','wish','fish'].includes(motion);
 // Rounded body, soft oversized head, articulated swing and folded hands.
 m.cylinder(p.x,.115,p.z,.47,.47,.008,'#789582',24);
 for(let k of [-1,1]){sp(k*.14,.29+bob,leg*k,.13,.26,.14,'#555d58',12);sp(k*.15,.13+bob,leg*k+.07,.15,.105,.23,'#544638',12)}
 sp(0,.76+bob,0,.34,.43,.25,robe,18);
 sp(0,.57+bob,0,.36,.23,.25,robe,16);
 sp(0,.78+bob,0,.35,.055,.255,'#ddbe84',16);
 // Crossed collar, fabric hem and decorative knot.
 b(0,1.02+bob,.02,.39,.065,.32,'#ddc79e');sp(0,.82+bob,.252,.095,.07,.05,'#c39c60',10);
 for(let k of [-1,1]){
 let wave=gesture? .24:leg*k*.85,ax=gesture?k*.15:k*.39;
 sp(k*.32,.91+bob,.015+wave*.45,.15,.22,.16,robe,14);
 sp(gesture?k*.22:k*.4,.73+bob,.06+wave,.12,.19,.135,robe,12);
 sp(ax,gesture?1.03+bob:.62+bob,.12+wave,.10,.12,.10,skin,12);
 }
 sp(0,1.15+bob,0,.14,.15,.13,skin,12);
 // Chibi head and ears: much larger than torso, dimensional eyes, glints, nose, blush.
 sp(0,1.61+bob,0,.46,.48,.405,skin,24);
 for(let k of [-1,1]){sp(k*.433,1.59+bob,0,.09,.13,.08,skin,12);sp(k*.462,1.59+bob,.03,.035,.07,.035,'#e2a482',10)}
 sp(0,1.9+bob,-.06,.46,.25,.39,hair,22);sp(0,1.68+bob,-.20,.423,.40,.205,hair,20);
 for(let k of [-1,1]){sp(k*.35,1.82+bob,.12,.14,.22,.22,hair,14);if(female)sp(k*.38,1.51+bob,-.13,.105,.30,.16,hair,14)}
 if(female){sp(0,2.03+bob,-.18,.21,.19,.20,hair,16);sp(0,1.98+bob,-.18,.22,.045,.20,'#d0a46c',12)}
 else if(child)sp(.12,2.05+bob,.04,.19,.10,.18,hair,14);
 if(child&&female){sp(.26,1.99+bob,-.04,.15,.085,.085,'#d9a3a0',12);sp(.06,1.99+bob,-.04,.15,.085,.085,'#d9a3a0',12);sp(.16,1.99+bob,.045,.055,.055,.04,'#e5c78d',12)}
 for(let k of [-1,1]){sp(k*.17,1.67+bob,.361,.108,.133,.044,'#fff5e7',16);sp(k*.17,1.665+bob,.397,.077,.106,.034,'#3e3029',16);sp(k*.17-.025,1.71+bob,.423,.026,.034,.018,'#fffefa',10);sp(k*.28,1.51+bob,.32,.09,.045,.034,'#e8a18d',12);sp(k*.17,1.84+bob,.32,.095,.027,.034,hair,12)}
 sp(0,1.59+bob,.402,.07,.065,.052,skin,12);sp(0,1.46+bob,.363,.076,.028,.026,'#b87e6c',12);
 if(elder&&!female){sp(0,1.43+bob,.365,.16,.035,.035,hair,12);sp(0,1.37+bob,.31,.10,.09,.075,hair,12)}
 return m.verts;
}
export function cameraFor(p,yaw,zoom){let aim=zoom>5?1.95:1.05,target=[p.x,aim,p.z],eye=[p.x+Math.sin(yaw)*zoom,aim+zoom*.64,p.z+Math.cos(yaw)*zoom],f=unit(sub(target,eye)),r=unit(cross(f,[0,1,0])),u=cross(r,f);return{eye,f,r,u}}
export function pickGround(cam,ndcx,ndcy,aspect){let d=cam.f.map((v,i)=>v+cam.r[i]*ndcx*.54*aspect+cam.u[i]*ndcy*.54);if(d[1]>=-.001)return null;let t=-cam.eye[1]/d[1];return{x:cam.eye[0]+d[0]*t,z:cam.eye[2]+d[2]*t}}
export function project(cam,p,aspect){let v=sub(p,cam.eye),z=dot(v,cam.f);if(z<.2)return null;return{x:dot(v,cam.r)/(.54*aspect*z),y:dot(v,cam.u)/(.54*z),z}}
