import fs from 'node:fs';
import {buildWorld,character,sites} from './assets/anlac/space.js';
function split(v){const pos=[],col=[];for(let i=0;i<v.length;i+=6){pos.push(...v.slice(i,i+3));col.push(...v.slice(i+3,i+6).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4))}return {pos,col}}
function glb(name,base,poses=[]){
 const {pos,col}=split(base),chunks=[],views=[],accessors=[];let size=0;
 function add(arr,type,bounds=false,target){let float=new Float32Array(arr),buf=Buffer.from(float.buffer);let offset=size;chunks.push(buf);size+=buf.length;views.push({buffer:0,byteOffset:offset,byteLength:buf.length,...(target?{target}:{})});
   let width=type==='VEC3'?3:1,a={bufferView:views.length-1,componentType:5126,count:arr.length/width,type};
   if(bounds){let min=Array(width).fill(Infinity),max=Array(width).fill(-Infinity);for(let i=0;i<arr.length;i++){min[i%width]=Math.min(min[i%width],arr[i]);max[i%width]=Math.max(max[i%width],arr[i])}a.min=min;a.max=max}
   accessors.push(a);return accessors.length-1}
 const prim={attributes:{POSITION:add(pos,'VEC3',true,34962),COLOR_0:add(col,'VEC3',false,34962)},mode:4,material:0};
 const node={name,mesh:0},mesh={primitives:[prim]},animations=[];
 if(poses.length){
   prim.targets=poses.map(({v})=>{let p=split(v).pos;if(p.length!==pos.length)throw Error('topology mismatch');return {POSITION:add(p.map((x,i)=>x-pos[i]),'VEC3',false,34962)}});
   mesh.weights=poses.map(()=>0);mesh.extras={targetNames:poses.map(p=>p.name)};
   function anim(name,times,indices){const out=[];for(let idx of indices)for(let j=0;j<poses.length;j++)out.push(idx===j?1:0);animations.push({name,samplers:[{input:add(times,'SCALAR',true),output:add(out,'SCALAR'),interpolation:'LINEAR'}],channels:[{sampler:0,target:{node:0,path:'weights'}}]})}
   anim('Walk',[0,.25,.5,.75,1],[0,1,2,3,0]);anim('Prayer',[0,.4,1.6,2],[-1,4,4,-1]);
   anim('Idle',[0,1],[-1,-1]);
 }
 let obj={asset:{version:'2.0',generator:'Ecohome An Lac original asset builder'},extensionsUsed:['KHR_materials_unlit'],scene:0,scenes:[{nodes:[0]}],nodes:[node],meshes:[mesh],materials:[{name:'Vertex colours - baked lighting',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:1},extensions:{KHR_materials_unlit:{}}}],buffers:[{byteLength:size}],bufferViews:views,accessors,...(animations.length?{animations}:{})};
 let j=Buffer.from(JSON.stringify(obj)),pad=(4-j.length%4)%4;j=Buffer.concat([j,Buffer.alloc(pad,32)]);
 let bin=Buffer.concat(chunks),head=Buffer.alloc(12),jhead=Buffer.alloc(8),bhead=Buffer.alloc(8);
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(12+8+j.length+8+bin.length,8);jhead.writeUInt32LE(j.length);jhead.write('JSON',4);bhead.writeUInt32LE(bin.length);bhead.write('BIN\0',4);
 fs.writeFileSync('models/'+name+'.glb',Buffer.concat([head,jhead,j,bhead,bin]));
}
glb('ecohome_world',buildWorld());
const people=[['resident_male','👨','#397d73'],['resident_female','👩','#b66e86'],['resident_boy','👦','#557db0'],['resident_girl','👧','#d99556'],['resident_grandfather','👴','#657d50'],['resident_grandmother','👵','#80629e']];
for(let [name,a,robe] of people){let make=(phase,moving,motion='')=>character({x:0,z:0},0,phase,moving,a,robe,motion);glb(name,make(0,false),[...Array.from({length:4},(_,i)=>({name:'step_'+i,v:make(i*Math.PI/2,true)})),{name:'prayer',v:make(0,false,'prayer')}])}
fs.writeFileSync('models/locations.json',JSON.stringify({coordinateSystem:'Y up; x/z ground; origin center',spawn:{x:0,y:0,z:13},sites:sites.map(s=>({...s,y:0})),walkBounds:{minX:-18,maxX:18,minZ:-17.5,maxZ:17.5},collisionRects:[[-17,-11,10,16],[-5.8,5.8,-17,-9.4],[8.5,17,0,10],[-14,-10,-14,-9],[-15,-11.8,1,7]]},null,2));
