import test from 'node:test';
import assert from 'node:assert/strict';
import {nameplateAnchor,labelText,drawNameplate} from '../assets/anlac/nameplate.js';
test('name stays above avatar, moves with actor and adjusts for bicycle',()=>{
 const actor={p:[500,700]};
 assert.deepEqual(nameplateAnchor(actor,1),[500,592]);
 assert.deepEqual(nameplateAnchor(actor,1,true),[500,578]);
 actor.p=[650,760];
 assert.deepEqual(nameplateAnchor(actor,1),[650,652]);
});
test('Vietnamese name remains intact, long label is trimmed, drawn above anchor at mobile zoom',()=>{
 const m=s=>Array.from(s).length*8;
 assert.equal(labelText('Phạm Văn Còn',m,160),'Phạm Văn Còn');
 assert.equal(labelText('Phạm Văn Còn',m,48),'Phạm …');
 const text=[];
 const g=new Proxy({measureText:s=>({width:m(s)}),fillText:(...a)=>text.push(a)},{get:(t,k)=>t[k]||(()=>{}),set:(t,k,v)=>(t[k]=v,true)});
 const r=drawNameplate(g,[100,200],'Cư dân',{own:true,zoom:.45});
 assert.ok(r.top<200&&r.top+r.height===200);
 assert.equal(text[0][0],'LV.1 · Cư dân');assert.ok(text[0][2]<200);
});
