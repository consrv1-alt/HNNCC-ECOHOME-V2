import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/hnncc.js';
const origin='https://test.example';
Object.assign(process.env,{APP_ORIGIN:origin,SUPABASE_URL:'https://db.example',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_ROLE_KEY:'server-key',SESSION_SECRET:'s'.repeat(48)});
const result=async (action,data={},token='',o=origin)=>{
 const req={method:'POST',headers:{origin:o,authorization:token?'Bearer '+token:''},body:{action,data}};
 const res={setHeader(){},status(status){this.code=status;return this},json(body){return {status:this.code,body}}};
 return handler(req,res);
};
test('API rejects wrong origin and missing admin token before database access',async()=>{assert.equal((await result('public',{},'','https://evil.example')).status,403);assert.equal((await result('summary')).status,401);assert.equal((await result('vote',{choices:{}})).status,401)});
test('resident verification and vote only via signed token; role restrictions',async()=>{
 const old=globalThis.fetch;const calls=[];
 globalThis.fetch=async (url,opts)=>{const b=opts.body?JSON.parse(opts.body):null;calls.push({url,b});let payload;
 if(url.includes('/rpc/hnn_attempt'))payload=true;
 else if(url.includes('/rpc/hnn_action'))payload=b.p_action==='verify'?{room:'TEST1',owner:'Test'}:{receipt:'demo'};
 else if(url.includes('/auth/v1/user'))payload={id:'test-user'};
 else if(url.includes('/hnn_admins?'))payload=[{role:'monitor'}];
 else throw Error('Unexpected '+url);
 return new Response(JSON.stringify(payload),{status:200,headers:{'content-type':'application/json'}});
 };
 try{
 const v=await result('verify',{room:'TEST1',code:'1234567890'});assert.equal(v.status,200);assert(v.body.token);assert(!JSON.stringify(v.body).includes('1234567890'));
 const vote=await result('vote',{choices:{q1:'agree'},revision:1},v.body.token);assert.equal(vote.status,200);assert.equal(calls.at(-1).b.p_role,'resident');assert.equal(calls.at(-1).b.p_room,'TEST1');
 const forbidden=await result('config',{},'admin-token');assert.equal(forbidden.status,403);
 }finally{globalThis.fetch=old}
});
