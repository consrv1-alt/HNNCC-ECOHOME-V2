import test from 'node:test';
import assert from 'node:assert/strict';
import {PLANET_MIN,planetBlend,planetRadius,isPlanetZoom,rotatePlanet,surfaceUV,buildSphereGeometry,shadeSphere,createPlanet} from '../assets/anlac/planet.js';
test('map to planet transition is continuous, bounded and reverses',()=>{
 assert.equal(planetBlend(1),0);assert.equal(planetBlend(.68),1);assert.equal(planetBlend(PLANET_MIN),1);
 assert.ok(planetBlend(.83)>.4&&planetBlend(.83)<.6);
 assert.ok(!isPlanetZoom(1)&&isPlanetZoom(.7));
 for(const [w,h] of [[320,568],[390,844],[844,390],[1920,1080]]){assert.ok(planetRadius(w,h,.68)*2<=w);assert.ok(planetRadius(w,h,.68)*2<=h);assert.ok(planetRadius(w,h,PLANET_MIN)<planetRadius(w,h,.68))}
});
test('front hemisphere uses map, far side ocean, tilt and rotation stay bounded',()=>{
 const front=surfaceUV(0,0,1);assert.deepEqual(front,{u:.5,v:.5,coverage:1});
 assert.equal(surfaceUV(0,0,1,Math.PI).coverage,0);
 assert.ok(surfaceUV(.5,0,Math.sqrt(.75)).u>.5);
 const r=rotatePlanet(0,0,99999,99999,390,844);assert.ok(Math.abs(r.yaw)<=Math.PI);assert.equal(r.pitch,1.05);
});
test('sphere raster maps texture, depth shading, transparency, finite pixels',()=>{
 const n=48,geometry=buildSphereGeometry(n),pixels=new Uint8ClampedArray(n*n*4);
 assert.ok(geometry.length>n*n*.7&&geometry.length<n*n*.85);
 const texture={width:2,height:2,data:new Uint8ClampedArray([255,20,0,255,255,20,0,255,255,20,0,255,255,20,0,255])};
 shadeSphere(pixels,geometry,texture,0,0);
 const mid=(24*n+24)*4;
 assert.equal(pixels[3],0);assert.ok(pixels[mid]>150&&pixels[mid+1]<100&&pixels[mid+3]===255);
 const front=pixels[mid];shadeSphere(pixels,geometry,texture,Math.PI,0);
 assert.ok(pixels[mid]<front&&pixels[mid+2]>pixels[mid]);
});
test('renderer reuses a bounded raster canvas and reads map texture once',()=>{
 let mapReads=0,renders=0,output;
 const doc={createElement(){return {getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(b){output=b;renders++},drawImage(){},getImageData(){mapReads++;return {width:1,height:1,data:new Uint8ClampedArray([180,220,45,255])}}}}}}};
 const p=createPlanet({document:doc,lowPower:true,reduced:true});
 const gradient={addColorStop(){}},g=new Proxy({createRadialGradient:()=>gradient},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>(t[k]=v,true)});
 const img={complete:true,naturalWidth:1672,naturalHeight:941};
 p.render(g,390,844,.5,1,1,img);p.render(g,390,844,.5,1,1.1,img);
 assert.equal(mapReads,1);assert.equal(renders,1);assert.equal(output.data.length,256*256*4);
 p.drag(100,25,390,844);p.render(g,390,844,.5,1,1.2,img);assert.equal(renders,2);
 p.reset();p.render(g,390,844,.5,1,1.3,img);assert.equal(renders,3);
});
