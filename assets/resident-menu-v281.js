import {defaultMenu,validateMenu,menuTabs} from './menu-v281.js?v=2.8.3';
let items=defaultMenu(),loading=false,drawnSignature="";
function draw(){
 const flags={voting:'showVoting',evaluation:'showEval',candidates:'showCandidates',qa:'showQA'};
 const current=typeof state!=='undefined'?state.activeTab:'home';
 const cfg=typeof state!=='undefined'?state.navConfig:{};
 const signature=JSON.stringify([items,cfg]);if(signature===drawnSignature)return;drawnSignature=signature;
 for(const id of ['mainNavStrip','mobileMenuDrawer','appHomeQuickGrid']){
  const root=document.getElementById(id);if(!root)continue;
  const mobile=id==='mobileMenuDrawer',quick=id==='appHomeQuickGrid';
  const fixed=mobile?[...root.children].filter(n=>n.classList.contains('app-drawer-heading')||n.classList.contains('app-drawer-admin')||n.dataset.menuUtility==='sync'):[];
  // Preserve controls independent of configurable links.
  if(mobile&&!fixed.some(n=>n.dataset.menuUtility==='sync')){
   const sync=[...root.children].find(n=>n.getAttribute('onclick')?.includes('pullDataFromVercelBlob'));
   if(sync){sync.dataset.menuUtility='sync';fixed.push(sync)}
  }
  const frag=document.createDocumentFragment();
  const heading=fixed.find(n=>n.classList.contains('app-drawer-heading'));if(heading)frag.append(heading);
  for(const item of items){
   if(quick&&item.id==='home')continue;
   if(!item.enabled||flags[item.id]&&cfg?.[flags[item.id]]===false)continue;
   const isTab=menuTabs.includes(item.target);
   const el=document.createElement(isTab?'button':'a');
   el.className=quick?'app-quick-card home-utility-card':mobile?'eco-managed-menu w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 font-bold text-sm flex items-center gap-2.5':'nav-pill eco-managed-menu flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition hover:bg-slate-800';
   if(isTab){el.type='button';if(quick)el.dataset.quickNav=item.target;else el.dataset.nav=item.target;el.onclick=()=>window.switchTab(item.target);if(!quick&&current===item.target){el.classList.add('active');el.setAttribute('aria-current','page')}}
   else {el.href=item.target;if(item.id==='anlac'||item.target.startsWith('https:')){el.target='_blank';el.rel='noopener noreferrer'}}
   const img=document.createElement('img');img.className='eco-icon';img.src=item.id==='anlac'?'/assets/anlac/an-lac-moi-ngay.webp':'/assets/icons3d/'+item.icon+'.png';img.alt='';img.width=40;img.height=40;img.setAttribute('aria-hidden','true');img.decoding='async';
   const label=document.createElement('span');label.textContent=item.label;
   if(quick){el.dataset.utility=item.id;const icon=document.createElement('span');icon.className='app-quick-icon mint';icon.append(img);const wrap=document.createElement('span');wrap.className='app-quick-text';const strong=document.createElement('strong');strong.textContent=item.label;wrap.append(strong);el.append(icon,wrap)}else el.append(img,label);frag.append(el);
  }
  fixed.filter(n=>n!==heading).forEach(n=>frag.append(n));root.replaceChildren(frag);
 }
}
window.refreshEcoMenu=async function(){
 if(loading)return;loading=true;
 try{const r=await fetch('/api/conference',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'menu_get'}),cache:'no-store'});if(!r.ok)throw Error();const d=await r.json();items=d.items===null?defaultMenu():validateMenu(d.items)}catch{}finally{loading=false;draw()}
};
draw();window.refreshEcoMenu();
