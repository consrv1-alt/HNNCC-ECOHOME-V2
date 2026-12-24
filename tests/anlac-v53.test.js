import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {N,E,WORLD_W,WORLD_H,POND,packPose,unpackPose} from '../assets/anlac/map-layout.js';
import {TOUR_NODES,tourSpeed,tourRoute} from '../assets/anlac/world-effects.js';
import {STREET_LAMPS,DEFAULT_LED_STRIPS} from '../assets/anlac/lighting.js';
import {validate} from '../assets/anlac/settings.js';
test('V5.3 map uses new user artwork and coordinates; older client pose not rendered',()=>{
 assert.equal(WORLD_W,1672);assert.equal(WORLD_H,941);
 assert.ok(existsSync('assets/anlac/world-eco-v53.webp'));
 assert.deepEqual(unpackPose(packPose('bike',20)),{pose:'bike',level:20});
 assert.equal(unpackPose('5:bike:20'),null);
 for(const [a,b] of E){assert.ok(N[a]&&N[b]);assert.notDeepEqual(N[a],N[b]);}
 for(const [x,y,dir] of STREET_LAMPS)assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&[-1,1].includes(dir));
 for(const strip of DEFAULT_LED_STRIPS)for(const [x,y] of strip.points)assert.ok(x>=0&&x<=WORLD_W&&y>=0&&y<=WORLD_H);
 assert.equal(validate({led_map_version:'eco-v53'}).led_map_version,'eco-v53');
 assert.equal(validate({led_map_version:'church-v5'}).led_map_version,'church-v5');
});
test('V5.3 tour never uses steps or pond, slows down for corners and completes at plaza',()=>{
 assert.equal(TOUR_NODES[0],'plaza');assert.equal(TOUR_NODES.at(-1),'plaza');
 assert.ok(!TOUR_NODES.some(k=>['churchSteps','church','temple','dock'].includes(k)));
 for(const [x,y] of tourRoute(N))assert.ok(((x-POND.center[0])/POND.rx)**2+((y-POND.center[1])/POND.ry)**2>=1);
 assert.ok(tourSpeed([0,0],[[10,0],[10,10]])<tourSpeed([0,0],[[10,0],[20,0]]));
});
test('V5.3 map overlay alpha without blur and compact mobile tool group',()=>{
 const html=readFileSync('anlac.html','utf8'),css=readFileSync('assets/anlac/style.css','utf8'),js=readFileSync('assets/anlac/map-game.js','utf8');
 assert.match(html,/id="tools-toggle"/);assert.match(html,/width="300" height="169"/);
 assert.match(css,/#stage #game-toolbar #tools-toggle\[aria-expanded=true\] \+ #zoom/);
 assert.match(css,/backdrop-filter:none!important/);
 assert.match(js,/miniCtx.globalAlpha=\.62/);assert.match(js,/sitePin\(k\)/);
});
