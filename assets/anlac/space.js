// Original low-poly scene, no external engine/assets. X/Z are the ground plane.
export const sites=[
{id:'home',x:0,z:13},{id:'temple',x:0,z:-7},{id:'fish',x:7,z:5},
{id:'garden',x:-10,z:3},{id:'bridge',x:7,z:-2},{id:'bell',x:-9,z:-7}];
const obstacles=[[-17,-11,10,16],[-5.8,5.8,-17,-9.4],[8.5,17,0,10],[-14,-10,-14,-9],[-15,-11.8,1,7]];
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
 function tri(a,b,c,col){const normal=unit(cross(sub(b,a),sub(c,a))),l=.62+.38*Math.abs(dot(normal,light)),rgb=color(col).map(n=>n*l);for(const p of [a,b,c])verts.push(...p,...rgb)}
 const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
 function box(x,y,z,w,h,d,col,angle=0){
 const c=Math.cos(angle),s=Math.sin(angle),p=(a,b,e)=>[x+a*c+e*s,y+b,z-a*s+e*c];
 let v=[p(-w/2,0,-d/2),p(w/2,0,-d/2),p(w/2,0,d/2),p(-w/2,0,d/2),p(-w/2,h,-d/2),p(w/2,h,-d/2),p(w/2,h,d/2),p(-w/2,h,d/2)];
 for(let f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[0,3,2,1]])quad(...f.map(i=>v[i]),col);
 }
 function cylinder(x,y,z,r1,r2,h,col,n=16){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,p=(t,r,k)=>[x+Math.cos(t)*r,y+k,z+Math.sin(t)*r];quad(p(a,r1,0),p(b,r1,0),p(b,r2,h),p(a,r2,h),col);tri([x,y+h,z],p(b,r2,h),p(a,r2,h),col)}}
 function sphere(x,y,z,rx,ry,rz,col,n=12){for(let i=0;i<n;i++)for(let j=0;j<n/2;j++){let p=(a,b)=>[x+rx*Math.cos(a)*Math.sin(b),y+ry*Math.cos(b),z+rz*Math.sin(a)*Math.sin(b)],a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,c=j*2*Math.PI/n,d=(j+1)*2*Math.PI/n;quad(p(a,c),p(b,c),p(b,d),p(a,d),col)}}
 function roof(x,y,z,w,d,h,col){const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],u=[x-w*.32,y+h,z],v=[x+w*.32,y+h,z];quad(a,b,v,u,col);quad(e,u,v,c,col);tri(a,u,e,col);tri(b,c,v,col);box(x,y-.12,z,w+.35,.17,d+.28,'#edbf82');box(x,y+h,z,w*.66,.14,.24,'#a94b2c')}
 return {verts,box,cylinder,sphere,roof,tri,quad}
}
export function buildWorld(){
 const m=mesh(),{box,cylinder,sphere,roof}=m;
 box(0,-.65,0,64,.65,49,'#799d63');
 // Surrounding urban blocks, road belt and Ecohome landscaping
 for(let x of [-20.2,20.2]){box(x,.001,0,3.4,.035,42,'#596b70');for(let z=-20;z<21;z+=3)box(x,.043,z,.08,.01,1.55,'#f2e8b7')}
 for(let z of [-20.5,20.5]){box(0,.002,z,43,.035,3.3,'#596b70');for(let x=-20;x<21;x+=3)box(x,.043,z,1.55,.01,.08,'#f2e8b7')}
 function tower(x,z,w,d,floors){
   let h=floors*.72;
   box(x,0,z,w+.45,.32,d+.45,'#b5baaa');
   box(x,.32,z,w,h,d,'#eaece5');
   box(x,.32,z,w+.09,.76,d+.09,'#48626b');
   for(let i=1;i<floors;i++){let y=.32+i*.72;
     for(let xx=-w/2+.53;xx<w/2-.25;xx+=.85)for(let side of [-1,1]){
       box(x+xx,y,z+side*(d/2+.023),.55,.47,.04,(i+Math.round(xx*2))%6===0?'#c8b781':'#4b758e');
       box(x+xx,y-.09,z+side*(d/2+.14),.69,.065,.24,'#d1dbd6');
     }
     for(let zz=-d/2+.48;zz<d/2-.28;zz+=.8)for(let side of [-1,1])box(x+side*(w/2+.025),y,z+zz,.04,.47,.5,'#557e92');
   }
   box(x,h+.32,z,w+.16,.18,d+.16,'#c8d4c6');
   box(x,h+.5,z,w-.32,.1,d-.32,'#658d49');
   box(x,h+.6,z,w*.35,.68,d*.4,'#f2ede2');
   for(let i=0;i<3;i++)sphere(x-w*.3+i*w*.3,h+.77,z+d*.32,.35,.33,.32,'#789f4c',8);
 }
 tower(-26,-12,7.0,7.5,15);tower(-26,0,7.0,7.8,17);tower(-26,12,7.0,7.5,13);
 tower(-14,13,5.7,5.6,9);
 tower(-10,-22,8,3.1,12);tower(2,-22,9,3.1,15);tower(14,-22,8,3.1,12);
 for(let i=0;i<6;i++){let x=6+i*3.3,z=23;
   box(x,0,z,2.9,2.1,2.4,'#f1e7d4');roof(x,2.1,z,3.1,2.6,.68,'#677b85');
   box(x,.3,z-1.23,.72,1.45,.06,'#617f89');box(x-1,.85,z-1.24,.51,.58,.06,'#88b6c4');
 }
 // Arrival plaza and parking details
 cylinder(0,.04,12.4,2.55,2.55,.07,'#d2b895',28);
 cylinder(0,.12,12.4,1.3,1.3,.012,'#d9ccac',24);
 for(let i=0;i<8;i++){let a=i*Math.PI/4;box(Math.cos(a)*.9,.14,12.4+Math.sin(a)*.9,.72,.02,.15,'#b18f6f',-a)}

 box(0,.01,0,5,.08,34,'#e1d7bc');box(0,.015,-5,29,.08,5,'#d4c8ae');box(0,.025,8,27,.08,3,'#e0d6bc');
 for(let z=-16;z<=16;z+=1.5)for(let x of [-1.6,0,1.6])box(x,.10,z,1.46,.028,1.39,'#c9c0ad');
 // Sandstone perimeter, hedges, gate, front courtyard
 for(let i=-16;i<=16;i+=2){for(let z of [-18,18]){if(z===18&&Math.abs(i)<4)continue;box(i,0,z,1.9,.65,.48,'#b6a78d');box(i,.65,z,2,.12,.62,'#e6cba0')}for(let x of [-18,18]){box(x,0,i,.48,.65,1.9,'#b6a78d');box(x,.65,i,.62,.12,2,'#e6cba0')}}
 for(let x of [-2.9,2.9]){box(x,0,15,.7,3,.8,'#e0c18c');box(x,.15,15,1,.4,1,'#9d8464')}
 roof(0,3,15,7.1,2.6,1.05,'#355f55');box(0,2.45,15,4.8,.24,.4,'#a47542');
 // Temple: warm timber pavilion with jade roof, courtyard brazier, separate garden
 box(0,0,-13,12.9,.35,8.4,'#b6a78b');box(0,.35,-13,11.9,.3,7.6,'#ddd0b7');box(0,.65,-13,10.3,2.9,6,'#e7cb98');
 for(let x of [-4.6,-2.3,0,2.3,4.6]){box(x,.65,-9.8,.38,3.2,.4,'#85513b');box(x,.65,-16.1,.38,3.2,.4,'#85513b')}
 for(let x of [-3.6,3.6]){box(x,1,-9.86,1.3,1.8,.1,'#496953');for(let j=0;j<3;j++)box(x-.4+j*.4,1,-9.77,.08,1.8,.08,'#cda966')}
 box(0,.65,-9.94,2.7,2.4,.13,'#68452e');box(0,2.95,-9.79,2.8,.52,.13,'#255247');
 roof(0,3.85,-13,12.5,8.4,1.65,'#b24e30');box(0,5.15,-13,5.4,.52,3.5,'#d7b982');roof(0,5.65,-13,7,4.5,1.3,'#c35c38');
 for(let i=0;i<4;i++)box(0,i*.13,-8.8-i*.25,5.3,.14,.66,'#c3b8a4');
 cylinder(0,.08,-5.7,.65,.55,.3,'#92724d');cylinder(0,.38,-5.7,.36,.65,.55,'#99713c');cylinder(0,.93,-5.7,.75,.72,.17,'#b98a42');
 for(let i=0;i<5;i++){cylinder((i-2)*.13,1.1,-5.7,.025,.025,.45,'#81523b',5);sphere((i-2)*.13,1.55,-5.7,.035,.04,.035,'#e2904d',6)}
 // Lanterns, temple flowers and decorative ridge finials.
 for(let x of [-4.6,4.6]){sphere(x,2.81,-9.55,.23,.33,.23,'#e2af45',10);cylinder(x,2.45,-9.55,.04,.04,.16,'#b95834',6)}
 for(let x of [-6.1,6.1]){sphere(x,4.0,-13,.4,.34,.35,'#e8bc69',10)}
 for(let x of [-3.7,3.7]){cylinder(x,.12,-7.8,.38,.28,.42,'#a67a53');sphere(x,.72,-7.8,.38,.48,.38,'#6d994b',10);for(let k=0;k<5;k++){let a=k*6.283/5;sphere(x+.32*Math.cos(a),.91,-7.8+.32*Math.sin(a),.16,.13,.16,'#f1b1bb',8)}}

 // Rectangular ornamental pond with boardwalk and lotus pads
 box(12.7,.02,5,8.7,.14,10.2,'#86a69a');box(12.7,.17,5,8.1,.055,9.5,'#529faf');
 for(let x of [8.45,16.95])box(x,.14,5,.25,.22,10.2,'#ddd1af');
 for(let z of [0,10])box(12.7,.14,z,8.6,.22,.25,'#ddd1af');
 for(let i=0;i<12;i++){let x=9.3+(i*2.21)%7,z=.8+(i*3.13)%8.5;cylinder(x,.25,z,.38,.38,.035,'#5c914e',10);if(i%3===0)sphere(x,.37,z,.16,.13,.16,'#f5bdce',8)}
 for(let j=0;j<9;j++)box(7,.06,1-j*.42,2.0,.10,.4,'#ac835b');
 for(let x of [6.1,7.9]){for(let z of [-2.5,1])box(x,0,z,.15,.85,.16,'#a7794d');box(x,.75,-.75,.13,.12,3.7,'#b18f68')}
 // Release dock, lotus plants, raised paths.
 for(let i=0;i<7;i++)box(7,.07,3.5+i*.43,2.3,.11,.4,'#b88c5b');
 for(let x of [5.85,8.15])for(let z of [3.55,6.15])box(x,.15,z,.12,.76,.12,'#986c42');
 for(let z of [3.55,6.15])box(7,.84,z,2.4,.1,.13,'#bc955e');
 for(let i=0;i<7;i++){let x=9.5+(i*2.41)%6.4,z=1+(i*1.83)%8.1;for(let j=0;j<5;j++){let a=j*6.283/5;sphere(x+.17*Math.cos(a),.32,z+.17*Math.sin(a),.12,.1,.12,'#ed8eb4',8)}}
 // Bell pavilion and garden
 for(let x of [-13.5,-10.5])for(let z of [-13.5,-9.5])box(x,0,z,.36,3.2,.36,'#83543c');
 roof(-12,3.2,-11.5,4.5,5.3,1.1,'#a75d39');
 cylinder(-12,1.15,-11.5,.77,.45,1.22,'#b18b48');cylinder(-12,2.37,-11.5,.16,.13,.7,'#a68346');
 for(let i=0;i<6;i++)box(-13.6,0,1.5+i,.95,.24,.72,'#9b7e5e');
 for(let i=0;i<6;i++){let z=1.5+i;for(let j=0;j<4;j++){let x=-13.9+j*.2;sphere(x,.45,z,.15,.23,.15,'#6c9b4f',8);sphere(x,.62,z,.1,.1,.1,i%2?'#f1adbe':'#e5bd6b',6)}}
 // Small entrance garden and decorative lantern paths
 for(let i=0;i<6;i++){let z=-2+i*2.5;for(let x of [-3.2,3.2]){cylinder(x,0,z,.09,.065,1.15,'#5d6956',8);box(x,1.1,z,.22,.28,.22,'#ffe0a1');roof(x,1.38,z,.34,.34,.14,'#476953')}}

 // Trees / shrubs: deterministic varied forms
 let seed=31;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<44;i++){let x=(rnd()*2-1)*16.5,z=(rnd()*2-1)*16.9;if(Math.abs(x)<6||Math.abs(z+5)<2.8||Math.abs(z-8)<2.1||!walkable(x,z)||sites.some(t=>Math.hypot(t.x-x,t.z-z)<2.1))continue;let h=1.9+rnd()*1.5;cylinder(x,0,z,.18,.11,h,'#786746',7);sphere(x,h,z,1.25,1.15,1.23,i%3?'#589260':'#8cb46d',10);sphere(x+.5,h-.3,z+.35,.83,.88,.8,'#77a66b',10)}
 // Tree-lined streets and garden belt outside the walkable area.
 function tree(x,z,h=2.5,flower=false){cylinder(x,0,z,.17,.11,h,'#8b7150',8);sphere(x,h,z,.95,.9,.95,flower?'#dda0ab':'#699b51',12);sphere(x+.48,h-.26,z+.3,.68,.65,.68,flower?'#f0bbc2':'#8db760',10)}
 for(let z=-17;z<=17;z+=4){tree(22.7,z,2.8,z%8===3);tree(29.7,z,2.8)}
 for(let x=-17;x<=3;x+=4)tree(x,23,2.4,x%8===3);
 for(let z=-16;z<=16;z+=4){if(z<10)tree(-17,z,2.2);tree(17.45,z,2.3,z%8===0)}
 for(let x of [-10,-7,7,10,14]){tree(x,17,2.2,x===7);if(x>6)tree(x,-17.2,2.2,x===10)}
 for(let x of [-7.2,7.2])for(let z of [-3.3,10.5]){
   cylinder(x,.04,z,.66,.66,.14,'#c8b390',16);cylinder(x,.18,z,.55,.55,.06,'#72994e',16);
   for(let i=0;i<5;i++){let a=i*6.283/5;sphere(x+.36*Math.cos(a),.35,z+.36*Math.sin(a),.16,.16,.16,'#e099ac',8)}
 }
 for(let x of [-7,7])for(let z of [-13,13]){box(x,0,z,.45,1.6,.45,'#a99a80');box(x,1.5,z,.74,.48,.74,'#f1cb7c');roof(x,1.98,z,1,1,.28,'#42685b')}
 for(let x of [-9,12])for(let z of [-4,12]){box(x,.18,z,2,.16,.55,'#aa8d67');for(let dx of [-.7,.7])box(x+dx,0,z,.17,.19,.4,'#827461')}
 return m.verts;
}
export function character(p,heading,phase,moving,avatar,robe='#397d73',motion=''){
 const m=mesh(),s=Math.sin(heading),c=Math.cos(heading),pt=(x,y,z)=>[p.x+x*c+z*s,y,p.z-x*s+z*c];
 const b=(x,y,z,w,h,d,col)=>m.box(...pt(x,y,z),w,h,d,col,heading),sp=(x,y,z,rx,ry,rz,col,n=12)=>m.sphere(...pt(x,y,z),rx,ry,rz,col,n);
 const old=['👴','👵'].includes(avatar),female=['👩','👧','👵'].includes(avatar),kid=['👦','👧'].includes(avatar);
 const skin=old?'#dba77f':'#ecc19a',hair=old?'#b8b5a6':'#393730';
 const bob=moving?Math.abs(Math.sin(phase))*.055:0,leg=moving?Math.sin(phase)*.19:0;
 m.cylinder(p.x,.105,p.z,.43,.43,.012,'#84927e',16);
 for(let k of [-1,1]){
   b(k*.145,.08+bob,leg*k,.22,.53,.24,'#3d5659');
   sp(k*.145,.105+bob,leg*k+.05,.144,.105,.22,'#55483f',10);
 }
 // Rounded, robe-like tunic and golden trim
 sp(0,1.0+bob,0,.33,.41,.22,robe,14);
 b(0,.59+bob,0,.52,.31,.36,robe);
 b(0,.79+bob,.004,.55,.07,.38,'#d9b476');
 b(0,1.14+bob,.20,.045,.18,.04,'#d9b476');
 sp(0,1.39+bob,0,.13,.13,.12,skin,10);
 for(let k of [-1,1]){
   let prayer=['incense','prayer','bell'].includes(motion),wave=prayer?.28:-leg*k, handX=prayer?k*.105:k*.39;
   sp(k*.34,1.14+bob,wave*.3,.135,.20,.13,robe,12);
   sp(k*.34,.91+bob,wave,.105,.21,.10,robe,12);
   sp(handX,prayer?1.12+bob:.72+bob,wave+.04,.10,.12,.09,skin,12);
 }
 sp(0,1.56+bob,0,.30,.33,.27,skin,16);
 sp(0,1.74+bob,-.045,.303,.19,.265,hair,14);
 sp(0,1.70+bob,-.18,.275,.22,.15,hair,12);
 if(female){sp(0,1.71+bob,-.29,.17,.19,.16,hair,12);for(let k of [-1,1])sp(k*.245,1.61+bob,-.04,.085,.25,.17,hair,12)}
 for(let k of [-1,1]){
   sp(k*.29,1.55+bob,.005,.055,.09,.055,skin,10);
   sp(k*.107,1.59+bob,.247,.042,.055,.025,'#272d29',10);
   sp(k*.103,1.605+bob,.268,.012,.015,.008,'#ffffff',8);
   b(k*.11,1.665+bob,.239,.092,.018,.026,hair);
 }
 sp(0,1.52+bob,.262,.043,.056,.064,skin,10);
 sp(0,1.45+bob,.254,.062,.018,.019,'#a36857',10);
 // Small scarf and pocket for a distinct customizable resident character.
 b(.155,.94+bob,.205,.11,.12,.032,'#d9b476');
 if(kid)sp(0,1.88+bob,-.025,.09,.06,.08,hair,10);
 if(kid){for(let i=0;i<m.verts.length;i+=6){m.verts[i]=p.x+(m.verts[i]-p.x)*.85;m.verts[i+1]*=.82;m.verts[i+2]=p.z+(m.verts[i+2]-p.z)*.85}}
 return m.verts;
}
export function cameraFor(p,yaw,zoom){let target=[p.x,1.05,p.z],eye=[p.x+Math.sin(yaw)*zoom,1.05+zoom*.64,p.z+Math.cos(yaw)*zoom],f=unit(sub(target,eye)),r=unit(cross(f,[0,1,0])),u=cross(r,f);return{eye,f,r,u}}
export function pickGround(cam,ndcx,ndcy,aspect){let d=cam.f.map((v,i)=>v+cam.r[i]*ndcx*.54*aspect+cam.u[i]*ndcy*.54);if(d[1]>=-.001)return null;let t=-cam.eye[1]/d[1];return{x:cam.eye[0]+d[0]*t,z:cam.eye[2]+d[2]*t}}
export function project(cam,p,aspect){let v=sub(p,cam.eye),z=dot(v,cam.f);if(z<.2)return null;return{x:dot(v,cam.r)/(.54*aspect*z),y:dot(v,cam.u)/(.54*z),z}}
