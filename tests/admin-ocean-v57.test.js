import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createOceanLogin,DIVE_MS,easeDive,OCEAN_FRAGMENT} from '../admin/ocean-login.js';
function mock(){
 const classes=new Set(),attrs={},caption={},status={},button={},listeners={};let id=0,timers=new Map();
 const root={hidden:false,querySelector:s=>({'#loginOcean':{getContext:()=>null,addEventListener(){}},'#loginBtn':button,'#loginBtnText':caption,'#loginProgress':status})[s],classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k),add:(...a)=>a.forEach(k=>classes.add(k)),remove:(...a)=>a.forEach(k=>classes.delete(k))},setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k]};
 const doc={hidden:false,addEventListener:(k,fn)=>listeners[k]=fn};
 const clock={setTimeout:(fn,ms)=>{assert.equal(ms,DIVE_MS);timers.set(++id,fn);return id},clearTimeout:i=>timers.delete(i),performance:{now:()=>100}};
 return {root,classes,attrs,caption,status,button,doc,clock,timers,listeners};
}
test('ocean login fallback, loading, failure recovery and successful dive are controlled independently from credentials',async()=>{
 const m=mock(),fx=createOceanLogin(m.root,{clock:m.clock,doc:m.doc,reduced:false});
 assert.ok(m.classes.has('ocean-fallback'));
 fx.begin();assert.equal(m.button.disabled,true);assert.ok(m.classes.has('is-verifying'));assert.ok(!m.classes.has('is-diving'));
 fx.reset();assert.equal(m.button.disabled,false);assert.ok(!m.classes.has('is-diving'));assert.equal(m.caption.textContent,'Đăng nhập');
 fx.begin();let complete=false;const p=fx.success().then(()=>complete=true);assert.ok(m.classes.has('is-diving'));assert.equal(complete,false);
 const fn=[...m.timers.values()][0];fn();await p;assert.equal(complete,true);
 fx.reset();assert.ok(!m.classes.has('is-diving'));
});
test('reduced motion and hidden tab do not delay authentication',async()=>{
 const m=mock(),fx=createOceanLogin(m.root,{clock:m.clock,doc:m.doc,reduced:true});fx.begin();await fx.success();assert.equal(m.timers.size,0);assert.ok(!m.classes.has('is-diving'));
 const n=mock(),other=createOceanLogin(n.root,{clock:n.clock,doc:n.doc,reduced:false});other.begin();const p=other.success();n.doc.hidden=true;n.listeners.visibilitychange();await p;assert.equal(n.timers.size,0);
});
test('server authentication and summary load precede the decorative effect and dashboard visibility',()=>{
 const js=readFileSync('admin/admin.js','utf8'),html=readFileSync('admin/index.html','utf8'),css=readFileSync('admin/ocean-login.css','utf8');
 const submit=js.split("$('loginForm').onsubmit=")[1].split('async function load')[0];
 assert.ok(submit.indexOf("await api('login'")<submit.indexOf('await load()'));
 assert.ok(submit.indexOf('await load()')<submit.indexOf('await loginMotion.success()'));
 assert.ok(submit.indexOf('await loginMotion.success()')<submit.indexOf("$('dashboard').hidden=false"));
 assert.match(submit,/if\(!ok\)loginMotion\.reset/);
 assert.match(html,/id="password"[^>]*type="password"[^>]*autocomplete="current-password"/);
 assert.match(html,/type="button"[^>]*id="loginShowPassword"/);
 assert.match(html,/id="dashboard"[^>]*hidden/);assert.match(css,/prefers-reduced-motion/);
 assert.equal(easeDive(0),0);assert.equal(easeDive(1),1);assert.equal(easeDive(.5),.5);assert.match(OCEAN_FRAGMENT,/uniform float uDive/);
});
