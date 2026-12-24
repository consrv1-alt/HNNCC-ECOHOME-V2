import test from 'node:test';
import assert from 'node:assert/strict';
import {measureViewport,isMobileDevice,installViewport} from '../assets/anlac/viewport.js';
import {selectLayout} from '../assets/anlac/map-layout.js';
test('recognizes phones, Zalo webview, desktop-site mode and rotated touch screen',()=>{
 for(const device of [
  {width:390,height:844},
  {width:980,height:1700,screenWidth:390,screenHeight:844,touch:5},
  {width:915,height:412,touch:5},
  {width:980,height:800,ua:'Mozilla Android'},
  {width:980,height:800,ua:'Zalo'},
  {width:1280,height:900,mobile:true}
 ])assert.equal(selectLayout(device),'portrait');
 assert.equal(selectLayout({width:1440,height:900,touch:5,screenWidth:1440,screenHeight:900}),'landscape');
 assert.equal(selectLayout({width:390,height:844,override:'landscape'}),'landscape');
 assert.equal(isMobileDevice({width:1200,height:900}),false);
});
test('visible viewport takes precedence; older webviews use inner or client size',()=>{
 assert.deepEqual(measureViewport({width:390,height:844,visual:{width:390,height:515,offsetTop:7,offsetLeft:0}}),{width:390,height:515,top:7,left:0});
 assert.deepEqual(measureViewport({width:390,height:844}),{width:390,height:844,top:0,left:0});
 assert.equal(measureViewport({height:0,clientHeight:720}).height,720);
});
test('bars, keyboard and orientation update all dimensions without reload',()=>{
 const props={},classes=new Set(),events={};
 const visual={width:390,height:730,offsetTop:0,addEventListener:(e,fn)=>events['visual:'+e]=fn};
 const w={visualViewport:visual,innerWidth:390,innerHeight:844,navigator:{maxTouchPoints:5},
 document:{documentElement:{style:{setProperty:(k,v)=>props[k]=v}},addEventListener:(e,fn)=>events[e]=fn},addEventListener:(e,fn)=>events[e]=fn,requestAnimationFrame:fn=>fn()};
 installViewport(w,{classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k)}});
 assert.equal(props['--app-vh'],'730px');assert.ok(classes.has('compact-hud'));
 visual.height=410;visual.offsetTop=20;events['visual:resize']();
 assert.equal(props['--app-vh'],'410px');assert.equal(props['--app-vtop'],'20px');assert.ok(classes.has('short-hud'));
 visual.height=844;visual.width=844;visual.offsetTop=0;events.orientationchange();
 assert.equal(props['--app-vw'],'844px');assert.equal(props['--app-vh'],'844px');assert.ok(classes.has('compact-hud'));assert.ok(!classes.has('short-hud'));
});
