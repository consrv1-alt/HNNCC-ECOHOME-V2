import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {walkDirection} from '../assets/anlac/controls.js';
const nodes={a:[0,0],b:[10,0],c:[10,10],d:[20,0],e:[0,3],f:[9,3]};
const edges=[['a','b'],['b','c'],['b','d'],['e','f']];
test('touch directions move along paths, cross junctions and stop at ends',()=>{
 assert.deepEqual(walkDirection(nodes,edges,[0,0],1,0,16),[16,0]);
 assert.deepEqual(walkDirection(nodes,edges,[10,0],0,1,5),[10,5]);
 assert.deepEqual(walkDirection(nodes,edges,[10,10],0,-1,10),[10,0]);
 assert.deepEqual(walkDirection(nodes,edges,[10,0],-1,0,30),[0,0]);
 assert.deepEqual(walkDirection(nodes,edges,[5,0],0,1,100),[5,0]);
 assert.deepEqual(walkDirection(nodes,edges,[0,0],1,1,0),[0,0]);
});
test('diagonal speed is bounded and movement follows the route exactly',()=>{
 const n={a:[0,0],b:[10,10],c:[20,10]},e=[['a','b'],['b','c']];
 const p=walkDirection(n,e,[0,0],1,1,10);
 assert.ok(Math.abs(Math.hypot(...p)-10)<1e-9);
 assert.ok(Math.abs(p[0]-p[1])<1e-9);
});
test('mobile controls and all dynamic interactions live within stage',()=>{
 const html=readFileSync('anlac.html','utf8'),stage=html.split('id="stage"')[1].split('</div></div></section></div>')[0];
 for(const id of ['cv','joystick','places','actions','message','act','full','interaction-panel','location-panel'])assert.ok(stage.includes('id="'+id+'"'),id);
 assert.equal((stage.match(/class="joy-arrow /g)||[]).length,4);
 const css=readFileSync('assets/anlac/style.css','utf8'),js=readFileSync('assets/anlac/map-game.js','utf8');
 assert.match(css,/\.v33 \.layout\{display:block;min-width:0;width:100%\}/);
 assert.match(css,/#joystick[^}]*touch-action:none/);
 for(const event of ['pointerup','pointercancel','lostpointercapture','visibilitychange','blur'])assert.ok(js.includes(event));
 assert.match(js,/setPointerCapture/);assert.match(js,/walkDirection\(N,E/);
 assert.match(html,/app\.js\?v=5\.5/);
});
