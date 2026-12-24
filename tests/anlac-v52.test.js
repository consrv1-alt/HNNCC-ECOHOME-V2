import test from 'node:test';
import assert from 'node:assert/strict';
import {vectorHeading,rotateTowards,wrapAngle,legacyHeading,facingFor,directionName,compassDegrees,joystickVector,viewPoint,mapPoint,panCenter,smooth,pinchZoom,createMapGesture} from '../assets/anlac/navigation.js';
import {N,E,WORLD_W,WORLD_H} from '../assets/anlac/map-layout.js';
import {walkDirection} from '../assets/anlac/controls.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`);
test('heading covers eight compass directions and interpolates across angle seam without spinning backwards',()=>{
 const coords=[[0,1,'Nam'],[1,1,'Đông Nam'],[1,0,'Đông'],[1,-1,'Đông Bắc'],[0,-1,'Bắc'],[-1,-1,'Tây Bắc'],[-1,0,'Tây'],[-1,1,'Tây Nam']];
 for(const [x,y,name] of coords){const h=vectorHeading(x,y);assert.equal(directionName(h),name);assert.ok(Number.isFinite(compassDegrees(h)))}
 const t=rotateTowards(179*Math.PI/180,-179*Math.PI/180,Math.PI,1/180);close(Math.abs(wrapAngle(t)),Math.PI);close(rotateTowards(t,-179*Math.PI/180,Math.PI,1/90),-179*Math.PI/180);
 assert.equal(facingFor(Math.PI).back,true);assert.equal(facingFor(Math.PI/4).side,false);assert.equal(facingFor(-Math.PI/2).flip,-1);close(legacyHeading('side',-1),-Math.PI/2);
});
test('proportional joystick works at varying sizes and manual movement stays on path network',()=>{
 assert.equal(joystickVector(3,0,40).strength,0);
 const half=joystickVector(20,0,40),full=joystickVector(80,0,40),scaled=joystickVector(12,0,24);
 close(half.strength,scaled.strength);close(full.strength,1);close(full.knobX,40);assert.ok(half.strength>0&&half.strength<1);
 // Horizontal synthetic corridor: pointer distance determines walking distance; no side jump.
 const n={a:[0,0],b:[100,0]},edges=[['a','b']];
 const p=walkDirection(n,edges,n.a,1,0,20*half.strength),q=walkDirection(n,edges,n.a,1,0,20*full.strength);
 assert.ok(p[0]<q[0]);assert.equal(p[1],0);
 const next=walkDirection(N,E,N.plaza,1,0,10);assert.ok(Math.hypot(next[0]-N.plaza[0],next[1]-N.plaza[1])<=10.00001);
});
test('coordinate transforms, bounded panning, smooth zoom & pinch scaling',()=>{
 assert.deepEqual(viewPoint(100,50,200,100,[500,200],2),[500,200]);
 assert.deepEqual(viewPoint(120,40,200,100,[500,200],2),[510,195]);
 assert.deepEqual(mapPoint(150,75,300,150,WORLD_W,WORLD_H),[WORLD_W/2,WORLD_H/2]);
 assert.deepEqual(panCenter([1,1],200,200,1,WORLD_W,WORLD_H),[0,0]);assert.equal(pinchZoom(1,400,100,.3,2.4),2.4);
 assert.ok(smooth(0,1,.05)>0&&smooth(0,1,.05)<1);
});
test('map gestures distinguish taps from drag, pinch and pointer cancellation',()=>{
 let taps=[],pans=[],pinches=[];
 const m=createMapGesture({onTap:(...v)=>taps.push(v),onPan:(...v)=>pans.push(v),onPinch:(...v)=>pinches.push(v)});
 m.down(1,10,10);m.move(1,12,10);m.up(1,12,10);assert.deepEqual(taps,[[12,10]]);
 m.down(2,0,0);m.move(2,15,0);m.move(2,20,2);m.up(2,20,2);assert.deepEqual(pans,[[15,0],[5,2]]);assert.equal(taps.length,1);
 m.down(3,0,0);m.down(4,100,0);m.move(4,150,0);m.up(4,150,0);m.move(3,15,0);m.up(3,15,0);
 assert.deepEqual(pinches,[[1,true],[1.5,false]]);assert.equal(taps.length,1);assert.equal(pans.length,2);
 m.down(5,10,10);m.up(5,10,10,true);m.down(6,10,10);m.reset();m.up(6,10,10);assert.equal(taps.length,1);
 m.down(7,5,5);m.up(7,50,50);assert.equal(taps.length,1);m.down(8,1,1);m.up(8,1,1);assert.equal(taps.length,2);
});
