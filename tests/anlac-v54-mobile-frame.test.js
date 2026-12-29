import test from 'node:test';
import assert from 'node:assert/strict';
test('portrait game renders map, vertical minimap, bicycle and fireworks without a runtime error',async()=>{
 const queue=[],events=new Map(),elements=new Map(),images=[];
 const grad={addColorStop(){}};
 const g=new Proxy({measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>grad,createRadialGradient:()=>grad},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>(t[k]=v,true)});
 const el=id=>{if(!elements.has(id))elements.set(id,{id,hidden:false,style:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},setAttribute(){},getContext:()=>g,clientWidth:390,clientHeight:844,addEventListener(k,fn){const key=id+':'+k,prev=events.get(key);events.set(key,prev?(e=>{prev(e);fn(e)}):fn)},getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),focus(){}});return elements.get(id)};
 Object.assign(globalThis,{document:{querySelector:s=>el(s),getElementById:id=>el('#'+id),addEventListener(k,fn){events.set('doc:'+k,fn)},hidden:false},innerWidth:390,innerHeight:844,matchMedia:q=>({matches:q.includes('pointer: coarse')}),Image:class{complete=true;naturalWidth=1024;set src(v){images.push(v)}},location:{search:''},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:fn=>(queue.push(fn),queue.length),addEventListener(){},localStorage:{getItem:k=>k==='anlac-light-mode'?'night':null,setItem(){}},setInterval:()=>0,setTimeout:()=>0});
 const game=await import('../assets/anlac/map-game.js');
 assert.match(el('#time-mode').textContent,/Auto/);assert.ok(images.some(p=>p.includes('world-eco-mobile-v54.webp')));assert.equal(el('#mini-map').width,160);assert.equal(el('#mini-map').height,240);
 for(let i=1;i<=4;i++){const fn=queue.shift();assert.equal(typeof fn,'function');fn(i*16)}
 events.get('#time-mode:click')();
 assert.doesNotMatch(el('#time-mode').textContent,/Auto/);
 game.toggleBike(true);assert.equal(el('#bike-tour').hidden,false);
 events.get('#bike-tour:click')();assert.match(el('#bike-tour').textContent,/Dừng/);
 for(let i=5;i<=20;i++)queue.shift()(i*16);
 events.get('#bike-tour:click')();assert.match(el('#bike-tour').textContent,/Dạo/);
 game.toggleBike(false);assert.equal(el('#bike-tour').hidden,true);
 let reached=0;game.goToChurchActivity('prayer',()=>reached++);
 assert.equal(reached,0);
 for(let i=1;i<=420;i++)queue.shift()(320+i*50);
 assert.equal(reached,1,'arrival callback runs once on reaching the church');
 game.setLevel(20);game.setPlayer('👨','Cư dân thử');queue.shift()(21400);
 events.get('#follow:click')();assert.match(el('#msg').textContent,/Camera/);
 events.get('#turn-left:click')();assert.match(el('#msg').textContent,/Hướng nhân vật/);
 for(let i=1;i<=20;i++)queue.shift()(21400+i*16);
 assert.ok(el('#heading-name').textContent);
 events.get('#mini-toggle:click')();assert.equal(el('#minimap-body').hidden,true);
 events.get('#mini-toggle:click')();assert.equal(el('#minimap-body').hidden,false);
 events.get('#mini-map:click')({clientX:50,clientY:50});
 queue.shift()(21800);assert.equal(el('#nav-stop').hidden,false);
 events.get('#nav-stop:click')();queue.shift()(21816);assert.equal(el('#nav-stop').hidden,true);
 events.get('#fireworks-toggle:click')();assert.match(el('#fireworks-toggle').textContent,/Dừng/);
 for(let i=1;i<=180;i++)queue.shift()(21816+i*16);
 events.get('#fireworks-toggle:click')();assert.match(el('#fireworks-toggle').textContent,/Pháo hoa/);
 events.get('#planet-toggle:click')();
 for(let i=1;i<=45;i++)queue.shift()(25000+i*30);
 assert.equal(el('#planet-toolbar').hidden,false);
 events.get('#planet-in:click')();events.get('#planet-out:click')();
 events.get('#planet-reset:click')();events.get('#planet-return:click')();
 for(let i=1;i<=45;i++)queue.shift()(26400+i*30);
 assert.equal(el('#planet-toolbar').hidden,true);
 assert.match(el('#msg').textContent,/Camera/);
 // Wheel crosses the old fit limit into planet and back to the character.
 events.get('#cv:wheel')({deltaY:3000,preventDefault(){}});
 for(let i=1;i<=45;i++)queue.shift()(27800+i*30);
 assert.equal(el('#planet-toolbar').hidden,false);
 events.get('#cv:wheel')({deltaY:-3000,preventDefault(){}});
 for(let i=1;i<=45;i++)queue.shift()(29200+i*30);
 assert.equal(el('#planet-toolbar').hidden,true);
 // Real two-finger gesture callbacks use the same zoom path.
 const canvas=el('#cv');
 canvas.onpointerdown({button:0,pointerId:1,clientX:10,clientY:50,preventDefault(){}});
 canvas.onpointerdown({button:0,pointerId:2,clientX:90,clientY:50,preventDefault(){}});
 events.get('#cv:pointermove')({pointerId:2,clientX:12,clientY:50});
 events.get('#cv:pointerup')({pointerId:1,clientX:10,clientY:50});
 events.get('#cv:pointerup')({pointerId:2,clientX:12,clientY:50});
 for(let i=1;i<=45;i++)queue.shift()(30600+i*30);
 assert.equal(el('#planet-toolbar').hidden,false);
 events.get('#planet-return:click')();
 for(let i=1;i<=45;i++)queue.shift()(32000+i*30);
 assert.equal(el('#planet-toolbar').hidden,true);
 
 
 
});
