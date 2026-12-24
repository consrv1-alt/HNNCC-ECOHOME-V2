import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {capacityFor,stepSeat} from '../assets/anlac/hall-seats.js';
import {validate} from '../assets/anlac/settings.js';
import handler from '../api/anlac.js';
test('hall capacity tiers and directional bounds',()=>{
 for(const [n,c] of [[0,10],[10,10],[11,50],[50,50],[51,100],[100,100],[101,200],[200,200],[201,300],[9980,10000]])assert.equal(capacityFor(n),c);
 assert.equal(stepSeat(1,'l',1,10),1);assert.equal(stepSeat(5,'r',1,10),5);assert.equal(stepSeat(6,'u',1,10),1);assert.equal(stepSeat(10,'d',1,10),10);assert.equal(stepSeat(53,'r',51,100),54);
});
test('background audio configuration remains optional and validates URLs',()=>{assert.equal(validate({}).features.bgm,true);assert.equal(validate({bgm_url:'https://example.com/a.mp3'}).bgm_url,'https://example.com/a.mp3');assert.throws(()=>validate({bgm_url:'http://example.com/a.mp3'}));assert.equal(validate({features:{bgm:false}}).features.bgm,false)});
test('seat RPC only service role, atomic allocation and lease expiry',()=>{const sql=readFileSync('supabase/upgrade-v3.9-anlac-seats.sql','utf8');assert.match(sql,/seat integer not null unique/);assert.match(sql,/pg_advisory_xact_lock/);assert.match(sql,/expires_at<=stamp/);assert.match(sql,/interval '75 seconds'/);assert.match(sql,/sid is distinct from p_session/);assert.match(sql,/r.status='approved'/);assert.match(sql,/grant execute.*to service_role/);assert.match(sql,/revoke all.*from public,anon,authenticated/)});
test('hall API validates auth, seat and translates occupied/expired errors',async()=>{
 Object.assign(process.env,{SUPABASE_URL:'https://db.example',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'service',APP_ORIGIN:'https://app.example'});
 const session='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',original=global.fetch;let google=true,error='',rpc=0;
 global.fetch=async(url,o)=>{if(url.endsWith('/auth/v1/user'))return Response.json({id:'actor',email:'user@example.com',email_confirmed_at:'2026-01-01',app_metadata:{provider:google?'google':'email'}});if(url.endsWith('/hnn_anlac_hall_v39')){rpc++;const b=JSON.parse(o.body);assert.equal(b.p_actor,'actor');assert.equal(b.p_session,session);assert.equal(o.headers.apikey,'service');return error?Response.json({message:error},{status:400}):Response.json({seat:1,count:11,capacity:50,occupied:[1]})}throw Error(url)};
 async function call(action,data,auth=true){let status,body;await handler({method:'POST',headers:{origin:'https://app.example',...(auth?{authorization:'Bearer user'}:{})},body:{action,data}},{setHeader(){},status(x){status=x;return this},json(x){body=x}});return{status,body}}
 try{assert.equal((await call('hall_join',{session},false)).status,401);google=false;assert.equal((await call('hall_join',{session})).status,403);google=true;assert.equal((await call('hall_select',{session,seat:10001})).status,400);assert.equal(rpc,0);assert.equal((await call('hall_join',{session})).body.capacity,50);error='AL39_TAKEN';assert.equal((await call('hall_select',{session,seat:2})).body.code,error);error='AL39_EXPIRED';assert.equal((await call('hall_poll',{session})).status,409)}finally{global.fetch=original}
});
