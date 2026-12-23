import {character,cameraFor,project} from './space.js?v=2.8.5';
export function portrait(canvas,avatar,robe){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');if(!ctx)return;
 const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#fef7e7');grad.addColorStop(1,'#d9e9df');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 const cam=cameraFor({x:0,z:0},.20,2.65),vertices=character({x:0,z:0},0,0,false,avatar,robe),faces=[];
 for(let i=0;i<vertices.length;i+=18){let p=[0,6,12].map(k=>project(cam,vertices.slice(i+k,i+k+3),w/h));if(p.some(x=>!x))continue;let rgb=[3,4,5].map(k=>Math.round((vertices[i+k]+vertices[i+k+6]+vertices[i+k+12])/3*255));faces.push({p,z:(p[0].z+p[1].z+p[2].z)/3,rgb})}
 faces.sort((a,b)=>b.z-a.z);
 for(const f of faces){ctx.beginPath();f.p.forEach((p,i)=>{const x=(p.x+1)*w/2,y=(1-p.y)*h/2;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle='rgb('+f.rgb.join(',')+')';ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.32;ctx.stroke()}
}
