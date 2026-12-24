import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {selectLayout,PORTRAIT_N,PORTRAIT_E,LANDSCAPE_N,LANDSCAPE_E,encodePosition,decodePosition,packMapPose,unpackMapPose} from '../assets/anlac/map-layout.js';
import {PORTRAIT_TOUR_NODES} from '../assets/anlac/world-effects.js';
import {createFireworks,projectSpark,SHOW_SECONDS} from '../assets/anlac/fireworks.js';
import {validate} from '../assets/anlac/settings.js';
test('portrait detection, manual override, both map artworks available',()=>{
 assert.equal(selectLayout({width:390,height:844,coarse:true}),'portrait');
 assert.equal(selectLayout({width:844,height:390,coarse:true}),'portrait');
 assert.equal(selectLayout({width:1440,height:900}),'landscape');
 assert.equal(selectLayout({width:390,override:'landscape'}),'landscape');
 assert.ok(existsSync('assets/anlac/world-eco-mobile-v54.webp'));
});
test('portrait roads are connected, bounded and tour avoids sacred building stairs',()=>{
 const seen=new Set(['plaza']);
 for(const p of Object.values(PORTRAIT_N))assert.ok(p[0]>=0&&p[0]<=1024&&p[1]>=0&&p[1]<=1536);
 for(let i=0;i<Object.keys(PORTRAIT_N).length;i++)for(const [a,b] of PORTRAIT_E){assert.ok(PORTRAIT_N[a]&&PORTRAIT_N[b]);if(seen.has(a))seen.add(b);if(seen.has(b))seen.add(a)}
 assert.equal(seen.size,Object.keys(PORTRAIT_N).length);
 assert.equal(PORTRAIT_TOUR_NODES[0],'plaza');assert.equal(PORTRAIT_TOUR_NODES.at(-1),'plaza');
 assert.ok(!PORTRAIT_TOUR_NODES.some(k=>['churchSteps','church','temple','dock'].includes(k)));
 for(let i=1;i<PORTRAIT_TOUR_NODES.length;i++){
  const a=PORTRAIT_TOUR_NODES[i-1],b=PORTRAIT_TOUR_NODES[i];assert.ok(PORTRAIT_E.some(([x,y])=>x===a&&y===b||x===b&&y===a),a+'-'+b);
 }
});
test('presence fits existing RPC bounds, exact same map and shared landmark positions across layouts',()=>{
 for(const k of ['plaza','temple','church','dock','br']){
  const p=PORTRAIT_N[k],wire=encodePosition(p,'portrait');assert.ok(wire[0]<=1672&&wire[1]<=941);
  const round=decodePosition(wire,'portrait','portrait');assert.ok(Math.hypot(round[0]-p[0],round[1]-p[1])<1e-8);
  const cross=decodePosition(wire,'portrait','landscape');assert.ok(Math.hypot(cross[0]-LANDSCAPE_N[k][0],cross[1]-LANDSCAPE_N[k][1])<1e-8);
 }
 assert.deepEqual(unpackMapPose(packMapPose('bike',20,'portrait')),{pose:'bike',level:20,layout:'portrait'});
 assert.deepEqual(unpackMapPose('6:bike:20'),{pose:'bike',level:20,layout:'landscape'});
 assert.ok(packMapPose('abcdefgh',9999,'portrait').length<=16);
});
test('fireworks use depth projection, bounded particle pool, stop and reduced-motion control',()=>{
 const near=projectSpark({x:.2,y:.1,z:-.3},390,844),far=projectSpark({x:.2,y:.1,z:.3},390,844);
 assert.ok(near.scale>far.scale&&near.x>far.x);
 const f=createFireworks({random:()=>.5,lowPower:true});assert.ok(f.start());
 let max=0;
 for(let i=0;i<(SHOW_SECONDS+1)*60;i++){f.update(1/60);max=Math.max(max,f.count)}
 assert.ok(max>0&&max<=360);assert.equal(f.active,false);assert.equal(f.count,0);
 assert.ok(f.start());f.stop();assert.equal(f.active,false);
 assert.equal(createFireworks({reduced:true}).start(),false);
});
test('admin fireworks default manual on, automatic off, explicit settings persist',()=>{
 assert.equal(validate({}).features.fireworks,true);
 assert.equal(validate({}).features.fireworks_auto,false);
 assert.equal(validate({features:{fireworks:false,fireworks_auto:true}}).features.fireworks,false);
 assert.equal(validate({features:{fireworks_auto:true}}).features.fireworks_auto,true);
});
