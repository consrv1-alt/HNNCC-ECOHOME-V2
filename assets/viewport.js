// Use the actual visible viewport, including the changing browser bars and IME.
const positive=(...values)=>values.find(v=>Number.isFinite(v)&&v>0)||1;
const offset=v=>Number.isFinite(v)?Math.max(0,v):0;
export function measureViewport({visual,width,height,clientWidth,clientHeight}={}){
 return {width:Math.max(1,Math.round(positive(visual?.width,width,clientWidth))),
 height:Math.max(1,Math.round(positive(visual?.height,height,clientHeight))),
 top:Math.round(offset(visual?.offsetTop)),left:Math.round(offset(visual?.offsetLeft))};
}
export function isMobileDevice({width=1920,height=1080,screenWidth,screenHeight,coarse=false,touch=0,ua='',mobile=false}={}){
 const smallScreen=Number.isFinite(screenWidth)&&Number.isFinite(screenHeight)&&Math.min(screenWidth,screenHeight)<=600;
 return !!mobile||/Android|iPhone|iPod|Windows Phone|Mobile|Zalo/i.test(ua)||width<=767||
 ((coarse||touch>0)&&(Math.min(width,height)<=767||smallScreen));
}
export function deviceInfo(w=globalThis){
 const doc=w.document?.documentElement;
 const bounds=measureViewport({visual:w.visualViewport,width:w.innerWidth??doc?.clientWidth??1920,height:w.innerHeight??doc?.clientHeight??1080,clientWidth:doc?.clientWidth,clientHeight:doc?.clientHeight});
 return {...bounds,screenWidth:w.screen?.width,screenHeight:w.screen?.height,coarse:!!w.matchMedia?.('(any-pointer: coarse)')?.matches||!!w.matchMedia?.('(pointer: coarse)')?.matches,touch:w.navigator?.maxTouchPoints||0,ua:w.navigator?.userAgent||'',mobile:w.navigator?.userAgentData?.mobile===true};
}
export function installViewport(w=globalThis,stage=w.document?.getElementById?.('stage')){
 const root=w.document?.documentElement;
 if(!root?.style?.setProperty)return ()=>{};
 // Device class remains stable when keyboard appears or the phone rotates.
 const mobile=isMobileDevice(deviceInfo(w));
 let previous='',queued=false;
 function sync(){
  queued=false;
  const b=measureViewport({visual:w.visualViewport,width:w.innerWidth,height:w.innerHeight,clientWidth:root.clientWidth,clientHeight:root.clientHeight});
  const fingerprint=[b.width,b.height,b.left,b.top].join(':');
  if(fingerprint===previous)return;
  previous=fingerprint;
  root.style.setProperty('--app-vw',b.width+'px');
  root.style.setProperty('--app-vh',b.height+'px');
  root.style.setProperty('--app-vtop',b.top+'px');
  root.style.setProperty('--app-vleft',b.left+'px');
  stage?.classList?.toggle('compact-hud',mobile||b.width<=800);
  stage?.classList?.toggle('short-hud',b.height<=520);
  stage?.classList?.toggle('narrow-hud',b.width<=374);
 }
 const schedule=()=>{if(!queued){queued=true;if(w.requestAnimationFrame)w.requestAnimationFrame(sync);else sync()}};
 sync();
 for(const event of ['resize','orientationchange','pageshow'])w.addEventListener?.(event,schedule);
 for(const event of ['resize','scroll'])w.visualViewport?.addEventListener?.(event,schedule);
 w.document?.addEventListener?.('fullscreenchange',schedule);
 w.document?.addEventListener?.('visibilitychange',schedule);
 return sync;
}
