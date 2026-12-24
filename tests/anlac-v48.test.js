import {N,E,POND} from '../assets/anlac/map-layout.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {computeLighting,resolveLighting,solarTimesVN} from '../assets/anlac/lighting.js';
import {effectiveMode,PREVIEW_MS,TOUR_NODES,tourRoute,wheelPhase,createReleaseBatch,sampleFish,RELEASE_LIFETIME} from '../assets/anlac/world-effects.js';
test('Vietnam clock is independent of device time zone; preview expires',()=>{
 assert.equal(resolveLighting('auto',new Date('2026-12-23T05:00:00Z')).phase,'day');
 assert.equal(resolveLighting('auto',new Date('2026-12-23T13:00:00Z')).phase,'night');
 assert.equal(effectiveMode('night',PREVIEW_MS,PREVIEW_MS),'auto');
 assert.equal(effectiveMode('night',PREVIEW_MS,PREVIEW_MS,true),'night');
});
test('lighting is continuous around sunset, sunrise and midnight',()=>{
 for(const d of [1,172,355]){
  const {sunrise,sunset}=solarTimesVN(d);
  for(const x of [0,4.75,sunrise-.75,sunrise,sunrise+.55,sunset-.65,sunset,sunset+.65,22.75,24]){
   const a=computeLighting(x-.001,d),b=computeLighting(x+.001,d);
   assert.ok(Math.abs(a.ledLights-b.ledLights)<.03);assert.ok(Math.abs(a.streetLights-b.streetLights)<.03);
  }
 }
});
test('outer bicycle route closed, follows connected graph, wheel phase proportional to distance',()=>{
 assert.equal(TOUR_NODES[0],TOUR_NODES.at(-1));assert.ok(TOUR_NODES.length>31);
 for(let i=1;i<TOUR_NODES.length;i++)assert.ok(E.some(([a,b])=>(a===TOUR_NODES[i-1]&&b===TOUR_NODES[i])||(b===TOUR_NODES[i-1]&&a===TOUR_NODES[i])),TOUR_NODES[i-1]+'-'+TOUR_NODES[i]);
 const nodes=Object.fromEntries(TOUR_NODES.map((k,i)=>[k,[i,0]]));
 assert.equal(tourRoute(N).length,TOUR_NODES.length-1);assert.ok(Math.abs(wheelPhase(22)-2)<1e-9);
 const js=readFileSync('assets/anlac/map-game.js','utf8');
 assert.ok(TOUR_NODES.includes('churchWalk'));assert.ok(TOUR_NODES.includes('br'));
 assert.match(js,/stopTour\(\);me.path=\[\]/);
});
test('release fish flight, splash impact continuity, bounded swim, and expiry',()=>{
 const batch=createReleaseBatch(0,()=>.5);
 assert.equal(batch.length,7);
 for(const f of batch){
  assert.equal(sampleFish(f,f.start-.1),null);
  const a=sampleFish(f,f.start+f.flight-.00001),b=sampleFish(f,f.start+f.flight+.00001);
  assert.equal(a.water,false);assert.equal(b.water,true);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.03);
  for(let i=2;i<40;i+=.25){const p=sampleFish(f,f.start+i);assert.ok(Math.abs(p.x-POND.center[0])<=POND.rx&&Math.abs(p.y-POND.center[1])<=POND.ry)}
  assert.equal(sampleFish(f,f.start+RELEASE_LIFETIME+.1),null);
 }
});
