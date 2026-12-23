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
 const paint=(p,n,col)=>{let l=.77+.23*Math.max(0,dot(n,light)),rgb=color(col).map(v=>Math.min(1,v*l+.025));verts.push(...p,...rgb)};
 function tri(a,b,c,col){const normal=unit(cross(sub(b,a),sub(c,a))),n=normal[1]<-.01?normal.map(v=>-v):normal;for(const p of [a,b,c])paint(p,n,col)}
 const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
 function smooth(a,b,c,na,nb,nc,col){paint(a,na,col);paint(b,nb,col);paint(c,nc,col)}
 function box(x,y,z,w,h,d,col,angle=0){
 const c=Math.cos(angle),s=Math.sin(angle),p=(a,b,e)=>[x+a*c+e*s,y+b,z-a*s+e*c];
 let v=[p(-w/2,0,-d/2),p(w/2,0,-d/2),p(w/2,0,d/2),p(-w/2,0,d/2),p(-w/2,h,-d/2),p(w/2,h,-d/2),p(w/2,h,d/2),p(-w/2,h,d/2)];
 for(let f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[0,3,2,1]])quad(...f.map(i=>v[i]),col);
 }
 function cylinder(x,y,z,r1,r2,h,col,n=16){
 for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,p=(t,r,k)=>[x+Math.cos(t)*r,y+k,z+Math.sin(t)*r],na=unit([Math.cos(a),(r1-r2)/Math.max(.001,h),Math.sin(a)]),nb=unit([Math.cos(b),(r1-r2)/Math.max(.001,h),Math.sin(b)]);
 let A=p(a,r1,0),B=p(b,r1,0),C=p(b,r2,h),D=p(a,r2,h);smooth(A,B,C,na,nb,nb,col);smooth(A,C,D,na,nb,na,col);tri([x,y+h,z],C,D,col)}}
 function sphere(x,y,z,rx,ry,rz,col,n=12,angle=0){
 const cs=Math.cos(angle),sn=Math.sin(angle),rot=(u,v)=>[u*cs+v*sn,-u*sn+v*cs];
 function point(a,b){let X=Math.cos(a)*Math.sin(b),Y=Math.cos(b),Z=Math.sin(a)*Math.sin(b),[xx,zz]=rot(rx*X,rz*Z),[nx,nz]=rot(X/rx,Z/rz);return{p:[x+xx,y+ry*Y,z+zz],n:unit([nx,Y/ry,nz])}}
 for(let i=0;i<n;i++)for(let j=0;j<n/2;j++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,c=j*2*Math.PI/n,d=(j+1)*2*Math.PI/n,A=point(a,c),B=point(b,c),C=point(b,d),D=point(a,d);smooth(A.p,B.p,C.p,A.n,B.n,C.n,col);smooth(A.p,C.p,D.p,A.n,C.n,D.n,col)}}
 function roof(x,y,z,w,d,h,col){
 // Curved hipped Vietnamese-style roof, modeled rows of clay tiles and uplifted corners.
 let tiles=Math.max(6,Math.ceil(w/.33)),rows=Math.max(4,Math.ceil(d/.52)),palette=col==='#677b85'?['#647c8a','#718897','#8299a1']:col==='#42685b'||col==='#355f55'||col==='#476953'?['#346f5e','#4f8b73','#659c78']:['#b0442d','#d45b37','#e37142','#ba4b30'];
 function point(u,t,side,offset=0){let half=w*(.5-.16*t),lift=.19*h*Math.pow(Math.abs(u),6)*(1-t);return[x+u*half,y+h*Math.pow(t,1.65)+lift+offset,z+side*d*.5*(1-t)]}
 for(let side of [-1,1])for(let i=0;i<tiles;i++)for(let j=0;j<rows;j++){
 let u=-1+2*i/tiles,u2=-1+2*(i+1)/tiles,t=j/rows,t2=(j+1)/rows,colr=palette[(i*7+j*3)%palette.length];
 quad(point(u,t,side),point(u2,t,side),point(u2,t2,side),point(u,t2,side),colr);
 if(w>2){let mid=(u+u2)/2,a=point(mid,t,side,.035),b=point(mid,t2,side,.035),dx=.035;quad([a[0]-dx,a[1],a[2]],[a[0]+dx,a[1],a[2]],[b[0]+dx,b[1],b[2]],[b[0]-dx,b[1],b[2]],palette[1])}
 }
 for(let u of [-1,1])for(let j=0;j<rows;j++){let t=j/rows,t2=(j+1)/rows;quad(point(u,t,-1),point(u,t,1),point(u,t2,1),point(u,t2,-1),palette[0])}
 for(let side of [-1,1])for(let i=0;i<tiles;i++){let a=point(-1+2*i/tiles,0,side),b=point(-1+2*(i+1)/tiles,0,side);quad(a,b,[b[0],b[1]-.12,b[2]],[a[0],a[1]-.12,a[2]],'#e7b96c')}
 box(x,y+h,z,w*.68,.13,.24,'#f1be67');
 if(w>3&&palette.length===4){for(let u of [-1,1]){sphere(x+u*w*.34,y+h+.15,z,.26,.25,.15,'#e6b14d',12);sphere(x+u*w*.35,y+h+.35,z,.11,.20,.11,'#f6d078',10)}}
 }
 return {verts,box,cylinder,sphere,roof,tri,quad}
}
export function buildWorld(){
 const m=mesh(),{box,cylinder,sphere,roof}=m;
 box(0,-.65,0,64,.65,49,'#9dc975');
 // Surrounding urban blocks, road belt and Ecohome landscaping
 for(let x of [-20.2,20.2]){box(x,.001,0,3.4,.035,42,'#64727c');for(let z=-20;z<21;z+=3)box(x,.043,z,.08,.01,1.55,'#f2e8b7')}
 for(let z of [-20.5,20.5]){box(0,.002,z,43,.035,3.3,'#64727c');for(let x=-20;x<21;x+=3)box(x,.043,z,1.55,.01,.08,'#f2e8b7')}
 function tower(x,z,w,d,floors){
   let h=floors*.72;
   box(x,0,z,w+.45,.32,d+.45,'#b5baaa');
   box(x,.32,z,w,h,d,'#f5f5ed');
   box(x,.32,z,w+.09,.76,d+.09,'#48626b');
   for(let i=1;i<floors;i++){let y=.32+i*.72;
     for(let xx=-w/2+.53;xx<w/2-.25;xx+=.85)for(let side of [-1,1]){
       box(x+xx,y,z+side*(d/2+.023),.55,.47,.04,(i+Math.round(xx*2))%6===0?'#f7cc79':'#327da5');
       box(x+xx,y-.09,z+side*(d/2+.14),.69,.065,.24,'#d1dbd6');
     }
     for(let zz=-d/2+.48;zz<d/2-.28;zz+=.8)for(let side of [-1,1])box(x+side*(w/2+.025),y,z+zz,.04,.47,.5,'#4598b7');
   }
   // Architectural facade bands and vertical accents
   for(let xx of [-w/2+.16,w/2-.16])box(x+xx,.32,z,.3,h,.075+d,'#b5d4d6');
   for(let i=2;i<floors;i+=4)box(x,.32+i*.72,z,w+.15,.075,d+.15,'#e1ede8');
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

 box(0,.01,0,5,.08,34,'#f3e2c5');box(0,.015,-5,29,.08,5,'#ebd9bf');box(0,.025,8,27,.08,3,'#f3dfc6');
 for(let z=-16;z<=16;z+=1.5)for(let x of [-1.6,0,1.6])box(x,.10,z,1.46,.028,1.39,'#ead9c0');
 // Sandstone perimeter, hedges, gate, front courtyard
 for(let i=-16;i<=16;i+=2){for(let z of [-18,18]){if(z===18&&Math.abs(i)<4)continue;box(i,0,z,1.9,.65,.48,'#c6b69a');box(i,.65,z,2,.12,.62,'#e6cba0')}for(let x of [-18,18]){box(x,0,i,.48,.65,1.9,'#c6b69a');box(x,.65,i,.62,.12,2,'#e6cba0')}}
 for(let x of [-2.9,2.9]){box(x,0,15,.7,3,.8,'#e0c18c');box(x,.15,15,1,.4,1,'#9d8464')}
 roof(0,3,15,7.1,2.6,1.05,'#355f55');box(0,2.45,15,4.8,.24,.4,'#a47542');
 // Temple: warm timber pavilion with jade roof, courtyard brazier, separate garden
 box(0,0,-13,12.9,.35,8.4,'#b6a78b');box(0,.35,-13,11.9,.3,7.6,'#ddd0b7');box(0,.65,-13,10.3,2.9,6,'#e7cb98');
 for(let x of [-4.6,-2.3,0,2.3,4.6]){box(x,.65,-9.8,.38,3.2,.4,'#85513b');box(x,.65,-16.1,.38,3.2,.4,'#85513b')}
 for(let x of [-4.6,-2.3,0,2.3,4.6]){for(let z of [-9.8,-16.1]){cylinder(x,.65,z,.26,.22,3.2,'#93492e',12);cylinder(x,.65,z,.31,.3,.25,'#dda85c',12);cylinder(x,3.55,z,.28,.3,.2,'#dda85c',12)}}
 for(let x of [-3.6,3.6]){box(x,1,-9.86,1.3,1.8,.1,'#496953');for(let j=0;j<3;j++)box(x-.4+j*.4,1,-9.77,.08,1.8,.08,'#cda966')}
 box(0,.65,-9.94,2.7,2.4,.13,'#68452e');
 for(let i=-3;i<=3;i++)box(i*.35,.78,-9.82,.055,2.18,.06,'#b8794b');
 for(let i=0;i<3;i++)box(0,1.02+i*.65,-9.8,2.68,.06,.05,'#dba85a');
 for(let x of [-1.9,1.9])for(let y of [1.2,2.2]){box(x,y,-9.65,.3,.44,.12,'#d9a94c');box(x,y+.05,-9.57,.19,.33,.06,'#aa543c')}
box(0,2.95,-9.79,2.8,.52,.13,'#255247');
 roof(0,3.85,-13,12.5,8.4,1.65,'#b24e30');box(0,5.15,-13,5.4,.52,3.5,'#d7b982');roof(0,5.65,-13,7,4.5,1.3,'#c35c38');
 for(let i=0;i<4;i++)box(0,i*.13,-8.8-i*.25,5.3,.14,.66,'#c3b8a4');
 cylinder(0,.08,-5.7,.65,.55,.3,'#92724d');cylinder(0,.38,-5.7,.36,.65,.55,'#99713c');cylinder(0,.93,-5.7,.75,.72,.17,'#b98a42');
 for(let i=0;i<5;i++){cylinder((i-2)*.13,1.1,-5.7,.025,.025,.45,'#81523b',5);sphere((i-2)*.13,1.55,-5.7,.035,.04,.035,'#e2904d',6)}
 // Lanterns, temple flowers and decorative ridge finials.
 for(let x of [-4.6,4.6]){sphere(x,2.81,-9.55,.23,.33,.23,'#e2af45',10);cylinder(x,2.45,-9.55,.04,.04,.16,'#b95834',6)}
 for(let x of [-6.1,6.1]){sphere(x,4.0,-13,.4,.34,.35,'#e8bc69',10)}
 for(let x of [-3.7,3.7]){cylinder(x,.12,-7.8,.38,.28,.42,'#a67a53');sphere(x,.72,-7.8,.38,.48,.38,'#6d994b',10);for(let k=0;k<5;k++){let a=k*6.283/5;sphere(x+.32*Math.cos(a),.91,-7.8+.32*Math.sin(a),.16,.13,.16,'#f1b1bb',8)}}

 // Rectangular ornamental pond with boardwalk and lotus pads
 box(12.7,.02,5,8.7,.14,10.2,'#3d9e9b');box(12.7,.17,5,8.1,.055,9.5,'#30bfc6');
 for(let x of [8.45,16.95])box(x,.14,5,.25,.22,10.2,'#e9dbb8');
 for(let z of [0,10])box(12.7,.14,z,8.6,.22,.25,'#e9dbb8');
 for(let i=0;i<12;i++){let x=9.3+(i*2.21)%7,z=.8+(i*3.13)%8.5;cylinder(x,.25,z,.38,.38,.035,'#5c914e',10);if(i%3===0)sphere(x,.37,z,.16,.13,.16,'#f5bdce',8)}
 for(let i=0;i<30;i++){let x=9.05+(i*1.83)%7.2,z=.55+(i*2.77)%8.8;box(x,.229,z,.25+(i%3)*.17,.002,.035,i%3?'#83ded6':'#5dcfc7',Math.sin(i)*.4)}
 for(let i=0;i<16;i++){let t=i*Math.PI/8,x=12.7+4.1*Math.cos(t),z=5+4.7*Math.sin(t);sphere(x,.26,z,.28,.18,.24,i%2?'#d5c7ac':'#aeb8a3',8)}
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
 function tree(x,z,h=2.5,flower=false){cylinder(x,0,z,.17,.11,h,'#8b7150',8);sphere(x,h,z,.95,.9,.95,flower?'#ed91b3':'#5fa638',12);sphere(x+.48,h-.26,z+.3,.68,.65,.68,flower?'#ffc0d8':'#89c34a',10)}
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
 // Planted beds and shrubs next to paths, outside the movement centers
 for(let x of [-5.8,5.5])for(let z of [11,15,-4,-1]){
 cylinder(x,.03,z,.86,.86,.12,'#e6c79a',18);cylinder(x,.15,z,.76,.76,.06,'#538e3e',18);
 for(let k=0;k<8;k++){let a=k*Math.PI/4;sphere(x+.52*Math.cos(a),.36,z+.52*Math.sin(a),.2,.25,.2,'#82b947',10);sphere(x+.54*Math.cos(a),.61,z+.54*Math.sin(a),.13,.11,.13,k%2?'#f39bad':'#ffd37b',8)}
 }
 return m.verts;
}
function buildCharacter(p,heading,phase,moving,avatar,robe='#397d73',motion=''){
 const m=mesh(),s=Math.sin(heading),c=Math.cos(heading),pt=(x,y,z)=>[p.x+x*c+z*s,y,p.z-x*s+z*c];
 const b=(x,y,z,w,h,d,col)=>m.box(...pt(x,y,z),w,h,d,col,heading),sp=(x,y,z,rx,ry,rz,col,n=14)=>m.sphere(...pt(x,y,z),rx,ry,rz,col,n,heading);
 const old=['👴','👵'].includes(avatar),female=['👩','👧','👵'].includes(avatar),kid=['👦','👧'].includes(avatar);
 const skin=old?'#e9b992':'#ffd1a5',hair=old?'#c1c4c5':'#3c2e29',pants='#344c5e',trim='#f3cd8a';
 const bob=moving?Math.abs(Math.sin(phase))*.035:0,leg=moving?Math.sin(phase)*.20:0,prayer=['incense','prayer','bell'].includes(motion);
 // rounded shoes and tapered trousers
 for(let k of [-1,1]){sp(k*.135,.12+bob,leg*k+.045,.136,.088,.22,'#53463f',14);sp(k*.135,.46+bob,leg*k*.64,.14,.36,.135,pants,14)}
 // softly rounded áo lam
 sp(0,.91+bob,0,.34,.43,.235,robe,18);sp(0,.68+bob,0,.30,.13,.21,robe,16);
 sp(0,1.31+bob,0,.125,.14,.12,skin,14);
 // subtle garment trim, collar, buttons
 for(let k of [-1,1]){sp(k*.07,1.23+bob,.19,.085,.038,.029,trim,10)}
 for(let i=0;i<3;i++)sp(0,1.10+bob-i*.11,.229,.026,.026,.019,trim,10);
 for(let k of [-1,1]){
   let swing=prayer?.22:-leg*k,handX=prayer?k*.065:k*.365,handY=prayer?1.17+bob:.69+bob;
   sp(k*.30,1.135+bob,swing*.2,.135,.18,.13,robe,14);
   sp(prayer?k*.20:k*.345,prayer?1.12+bob:.91+bob,swing,.12,.22,.13,robe,14);
   sp(handX,handY,swing+.09,.09,.125,.07,skin,14);
   sp(handX+k*.07,handY+.01,swing+.105,.034,.062,.036,skin,10)
 }
 // rounded face, hair crown, sideburns and fine eyes
 sp(0,1.65+bob,0,.32,.365,.285,skin,24);
 sp(0,1.84+bob,-.07,.32,.205,.27,hair,20);
 sp(0,1.78+bob,-.175,.292,.235,.165,hair,18);
 for(let k of [-1,1]){sp(k*.29,1.62+bob,.015,.055,.085,.05,skin,12);sp(k*.30,1.62+bob,.041,.025,.044,.02,'#df9e86',10)}
 if(female){sp(0,1.82+bob,-.305,.16,.18,.15,hair,16);for(let k of [-1,1]){sp(k*.25,1.72+bob,-.07,.095,.255,.175,hair,16);sp(k*.28,1.49+bob,-.025,.075,.12,.115,hair,12)}}
 else{for(let k of [-1,1])sp(k*.23,1.83+bob,.04,.09,.13,.11,hair,14)}
 for(let k of [-1,1]){
   sp(k*.112,1.69+bob,.26,.057,.069,.031,'#fff7e8',14);sp(k*.112,1.69+bob,.286,.037,.051,.020,'#59463b',14);sp(k*.112,1.69+bob,.302,.024,.035,.012,'#222a2b',12);sp(k*.104,1.711+bob,.313,.013,.016,.006,'#ffffff',10);
   sp(k*.113,1.784+bob,.248,.067,.018,.022,hair,12);sp(k*.185,1.60+bob,.248,.060,.026,.012,'#f4ab96',12);
 }
 sp(0,1.61+bob,.28,.042,.052,.054,skin,16);
 sp(0,1.525+bob,.265,.061,.020,.019,'#b96f61',12);sp(0,1.535+bob,.282,.035,.008,.006,'#f7c3ad',10);
 if(old){for(let k of [-1,1])sp(k*.10,1.75+bob,.263,.064,.01,.012,'#d3cbc0',10)}
 if(kid){sp(0,1.99+bob,-.045,.095,.07,.085,hair,12);for(let i=0;i<m.verts.length;i+=6){m.verts[i]=p.x+(m.verts[i]-p.x)*.84;m.verts[i+1]*=.82;m.verts[i+2]=p.z+(m.verts[i+2]-p.z)*.84}}
 return m.verts;
}
// Quantize gait into 16 reusable local poses; avoid rebuilding thousands of triangles each frame.
const poseCache=new Map();
export function character(p,heading,phase,moving,avatar,robe='#397d73',motion=''){
 const frame=moving?((Math.round(phase/(Math.PI*2)*16)%16)+16)%16:0,key=[avatar,robe,moving,frame,motion].join('|');
 let data=poseCache.get(key);if(!data){data=new Float32Array(buildCharacter({x:0,z:0},0,frame*Math.PI/8,moving,avatar,robe,motion));if(poseCache.size>=24)poseCache.delete(poseCache.keys().next().value);poseCache.set(key,data)}
 const res=new Array(data.length),c=Math.cos(heading),s=Math.sin(heading);
 for(let i=0;i<data.length;i+=6){res[i]=p.x+data[i]*c+data[i+2]*s;res[i+1]=data[i+1];res[i+2]=p.z-data[i]*s+data[i+2]*c;res[i+3]=data[i+3];res[i+4]=data[i+4];res[i+5]=data[i+5]}return res;
}
export function cameraFor(p,yaw,zoom){let target=[p.x,1.05,p.z],eye=[p.x+Math.sin(yaw)*zoom,1.05+zoom*.64,p.z+Math.cos(yaw)*zoom],f=unit(sub(target,eye)),r=unit(cross(f,[0,1,0])),u=cross(r,f);return{eye,f,r,u}}
export function pickGround(cam,ndcx,ndcy,aspect){let d=cam.f.map((v,i)=>v+cam.r[i]*ndcx*.54*aspect+cam.u[i]*ndcy*.54);if(d[1]>=-.001)return null;let t=-cam.eye[1]/d[1];return{x:cam.eye[0]+d[0]*t,z:cam.eye[2]+d[2]*t}}
export function project(cam,p,aspect){let v=sub(p,cam.eye),z=dot(v,cam.f);if(z<.2)return null;return{x:dot(v,cam.r)/(.54*aspect*z),y:dot(v,cam.u)/(.54*z),z}}
