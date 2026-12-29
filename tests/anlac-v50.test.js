import test from 'node:test';
import assert from 'node:assert/strict';
import {N,E,WORLD_W,WORLD_H,at,cameraCenter,packPose,unpackPose} from '../assets/anlac/map-layout.js';
import {levelFor,rankForLevel,nextRank,claimChurchDaily,awardMerit} from '../assets/anlac/merit.js';
import {validate} from '../assets/anlac/settings.js';
test('new map aspect and connected church path; every waypoint is within artwork',()=>{
 assert.ok(Math.abs(WORLD_W/WORLD_H-1672/941)<1e-10);
 for(const p of Object.values(N))assert.ok(p[0]>=0&&p[0]<=WORLD_W&&p[1]>=0&&p[1]<=WORLD_H);
 const seen=new Set(['plaza']);for(let i=0;i<Object.keys(N).length;i++)for(const [a,b] of E){if(seen.has(a))seen.add(b);if(seen.has(b))seen.add(a)}
 assert.equal(seen.size,Object.keys(N).length);assert.ok(seen.has('church'));assert.deepEqual(N.church,at(307,411));
});
test('camera follows character even on boundary; overview is centered on map',()=>{
 assert.deepEqual(cameraCenter([15,20],360,700,1),[15,-18]);
 assert.deepEqual(cameraCenter([900,500],360,700,2),[900,481]);
 assert.deepEqual(cameraCenter([15,20],360,700,1,true),[WORLD_W/2,WORLD_H/2]);
});
test('rank milestones preserve old points, new presence packet fits existing RPC',()=>{
 assert.equal(levelFor(2050).lv,10);assert.equal(levelFor(6050).lv,20);
 assert.equal(rankForLevel(9),null);assert.equal(rankForLevel(10).title,'Sứ giả bình an');assert.equal(rankForLevel(20).title,'Người kết nối');assert.equal(nextRank(20).lv,30);
 assert.deepEqual(unpackPose(packPose('bike',100)),{pose:'bike',level:100});assert.equal(unpackPose('bike'),null);assert.ok(packPose('abcdefgh',9999).length<=16);
});
test('each church action grants daily reward once; admin can disable independently',()=>{
 const s={points:2045};assert.ok(claimChurchDaily(s,'church','2026-12-24'));awardMerit(s,'church','2026-12-24');assert.equal(s.points,2050);
 assert.equal(claimChurchDaily(s,'church','2026-12-24'),false);assert.ok(claimChurchDaily(s,'prayer','2026-12-24'));assert.ok(claimChurchDaily(s,'church','2026-12-25'));
 assert.equal(validate({features:{church:false}}).features.church,false);assert.equal(validate({features:{church:false}}).features.candle,true);
});
