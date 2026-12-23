// Shared seats are leased by the server, with a clearly separate personal mode.
export function capacityFor(n){return n<=10?10:n<=50?50:n<=100?100:n<=200?200:Math.min(10000,Math.ceil(n/100)*100)}
export function stepSeat(n,dir,first,last){const col=(n-first)%5;return dir==='l'&&col>0?n-1:dir==='r'&&col<4&&n<last?n+1:dir==='u'&&n-5>=first?n-5:dir==='d'&&n+5<=last?n+5:n}
export function createSeating(root,{request,approved,drawAvatar,onSit,onPray,onChange}){
 root.innerHTML='<header><div><h3>🪷 Chọn bồ đoàn lễ Phật</h3><p data-summary></p></div><label>Khu bồ đoàn <select data-zone></select></label></header><p data-state role="status"></p><div class="hall-control"><div class="hall-dpad" aria-label="Di chuyển trong chính điện"><button data-hdir="u" aria-label="Lên">▲</button><button data-hdir="l" aria-label="Trái">◀</button><button data-hdir="d" aria-label="Xuống">▼</button><button data-hdir="r" aria-label="Phải">▶</button></div><div><button data-sit>🪷 Ngồi bồ đoàn</button><button data-pray disabled>🙏 Lễ Phật</button><button data-retry hidden>Kết nối lại</button></div></div><div class="hall-grid" data-grid aria-label="Sơ đồ bồ đoàn"></div><p class="hall-legend">🟤 Bồ đoàn trống · 🧘 Đang có người ngồi · ✨ Chọn bồ đoàn để hiện nhân vật ngay trên ảnh Chính điện</p>';
 const $=s=>root.querySelector(s),grid=$('[data-grid]'),zone=$('[data-zone]'),say=t=>$('[data-state]').textContent=t;
 let active=false,shared=false,session='',epoch=0,busy=false,valid=false,timer,seat=1,cursor=1,area=0,cap=10,count=1,occupied=new Set([1]),avatar='👨',playerName='Cư dân',seated=false,prayTimer,praying=false;
 const bounds=()=>[area*50+1,Math.min(cap,(area+1)*50)];
 function emit(){
  onChange?.({
   active,shared,valid,seat,cursor,area,cap,count,
   occupied:[...occupied],avatar,playerName,seated,praying
  });
 }
 function spawnSitBurst(el){
  if(!el)return;
  const burst=document.createElement('span');burst.className='sit-burst';burst.textContent='🪷 ✦ 🪷';
  el.append(burst);setTimeout(()=>burst.remove(),1200);
 }
 function draw(){const zones=Math.ceil(cap/50);area=Math.min(area,zones-1);const [first,last]=bounds();if(cursor<first||cursor>last)cursor=first;
  if(zone.options.length!==zones){zone.replaceChildren(...Array.from({length:zones},(_,i)=>Object.assign(document.createElement('option'),{value:String(i),textContent:'Khu '+(i+1)+' · '+(i*50+1)+'–'+Math.min(cap,(i+1)*50)})))}else for(let i=0;i<zones;i++)zone.options[i].textContent='Khu '+(i+1)+' · '+(i*50+1)+'–'+Math.min(cap,(i+1)*50);zone.value=String(area);
  $('[data-summary]').textContent=shared?(valid?count+' người · '+cap+' bồ đoàn · '+(cap-count)+' còn trống':'Chưa có dữ liệu chỗ ngồi trực tuyến'):'Chế độ cá nhân · 10 bồ đoàn';
  const previous=grid.querySelector('.hall-walker');const token=previous||Object.assign(document.createElement('canvas'),{className:'hall-walker',width:72,height:86});token.setAttribute('aria-label','Nhân vật của bạn');drawAvatar?.(token,avatar,praying,seated&&cursor===seat);
  const cells=[];for(let n=first;n<=last;n++){
   const isOther=occupied.has(n)&&n!==seat,isOwn=n===seat,isSeatedMe=isOwn&&seated&&cursor===seat;
   const b=document.createElement('button');
   b.className='cushion'+(isOther?' occupied':'')+(isOwn?' own':'')+(isSeatedMe?' seated-me':'')+(n===cursor?' target':'');
   b.dataset.seat=n;
   b.innerHTML=isOther?`<span class="cushion-icon">🧘</span><small>${n}</small>`:`<span class="cushion-ring"></span><small>${n}</small>`;
   b.setAttribute('aria-label','Bồ đoàn '+n+(isOwn?', chỗ của bạn':isOther?', đã có người':', còn trống'));
   b.disabled=!valid||isOther;
   b.onclick=()=>{cursor=n;draw();choose()};
   cells.push(b);
  }
  grid.replaceChildren(...cells,token);token.classList.toggle('sitting',seated&&cursor===seat);token.classList.toggle('praying',praying);
  const target=grid.querySelector('[data-seat="'+cursor+'"]');
  if(target){token.style.left=(target.offsetLeft+target.offsetWidth/2)+'px';token.style.top=(target.offsetTop+target.offsetHeight/2)+'px';}
  $('[data-sit]').disabled=!valid||busy||occupied.has(cursor)&&cursor!==seat;$('[data-pray]').disabled=!valid||!seated||busy;$('[data-retry]').hidden=!active||!shared||valid||busy;root.querySelectorAll('[data-hdir]').forEach(b=>b.disabled=!valid||busy);
  emit();
 }
 function apply(j,joined=false){const old=seat;seat=j.seat;cap=j.capacity;count=j.count;occupied=new Set(j.occupied);valid=true;if(joined){area=Math.floor((seat-1)/50);cursor=seat;seated=true;say('Đã ngồi vào bồ đoàn '+seat+'. Bấm 🙏 Lễ Phật để hành lễ.')}else if(old!==seat){seated=false;cursor=seat;area=Math.floor((seat-1)/50)}}
 async function call(action,extra={},joined=false){if(!active||busy)return;const id=epoch,sid=session;busy=true;draw();try{const j=await request('hall_'+action,{session:sid,...extra});if(id!==epoch||!active){if(action==='join')request('hall_leave',{session:sid}).catch(()=>{});return}apply(j,joined);if(action==='select'){seated=true;say('Đã tọa thiền tại bồ đoàn '+seat+' 🪷');onSit?.()}}catch(e){if(id!==epoch)return;valid=false;seated=false;say(e.message||'Không đồng bộ được chỗ ngồi.');}finally{if(id===epoch){busy=false;draw();if(action==='select'&&seated)spawnSitBurst(grid.querySelector('[data-seat="'+seat+'"]'))}}}
 function choose(){if(!valid||busy)return;if(occupied.has(cursor)&&cursor!==seat){say('Bồ đoàn đã có người. Hãy chọn vị trí khác.');return}if(shared&&cursor!==seat){call('select',{seat:cursor});return}if(!shared){occupied=new Set([cursor]);seat=cursor}seated=true;say('Đã tọa thiền tại bồ đoàn '+seat+' 🪷');onSit?.();draw();spawnSitBurst(grid.querySelector('[data-seat="'+seat+'"]'))}
 function move(dir){if(!valid||busy)return;const n=stepSeat(cursor,dir,...bounds());if(n===cursor)return;seated=false;praying=false;cursor=n;draw()}
 root.querySelectorAll('[data-hdir]').forEach(b=>b.onclick=()=>move(b.dataset.hdir));
 zone.onchange=()=>{area=Number(zone.value);cursor=bounds()[0];seated=false;draw()};
 $('[data-sit]').onclick=choose;
 $('[data-pray]').onclick=()=>{
  if(!seated||!valid)return;
  praying=true;
  say('Nam mô A Di Đà Phật 🙏 — Thành tâm lễ Phật (3 vái)…');
  onPray?.();
  draw();
  clearTimeout(prayTimer);
  prayTimer=setTimeout(()=>{praying=false;if(active){say('Đã hoàn thành lễ Phật. Chúc bạn thân tâm an lạc 🪷');draw()}},5400);
 };
 $('[data-retry]').onclick=()=>{if(!approved()){say('Đăng nhập lại để vào chính điện chung.');return}call('join',{},true)};
 root.addEventListener('keydown',e=>{const dir={ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r'}[e.key];if(dir&&!e.target.matches('select,input')){e.preventDefault();move(dir)}});
 window.addEventListener('resize',()=>{if(active)draw()});document.addEventListener('visibilitychange',()=>{if(active&&shared&&valid&&!document.hidden)call('poll')});
 function stop(){active=false;epoch++;clearInterval(timer);clearTimeout(prayTimer);const old=session;if(shared&&old)request('hall_leave',{session:old}).catch(()=>{});busy=false;valid=false;emit()}
 return {start(a,name){stop();active=true;avatar=a||'👨';playerName=name||'Cư dân';shared=approved();session=crypto.randomUUID();seat=cursor=1;area=0;cap=10;count=1;occupied=new Set([1]);seated=!shared;praying=false;valid=!shared;say(shared?'Đang kết nối chính điện chung…':'Chạm vào bồ đoàn bên dưới để hiện nhân vật trên ảnh Chính điện và lễ Phật.');draw();if(shared){call('join',{},true);timer=setInterval(()=>{if(!document.hidden&&active&&valid)call('poll')},10000)}},stop,refreshAccess(){if(active&&shared&&!approved()){stop();say('Phiên đăng nhập thay đổi. Hãy trở ra và vào lại.');draw()}}};
}
