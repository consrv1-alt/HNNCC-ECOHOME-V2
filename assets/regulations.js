'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 let rows=[],current='',target=null,loading=false,sending=false,verifying=false;
 const expanded=new Map();
 const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
 const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
 const selected=()=>rows.find(r=>r.id===current);
 function authUI(){
  const verified=Boolean(state.verifiedResident&&residentToken);
  $('regVerifyForm').hidden=verified;
  $('regAuthStatus').textContent=verified?'✓ Căn hộ đã xác thực':'Xác thực căn hộ để gửi góp ý.';
  $('regSend').disabled=!verified||!target||sending;
  $('regSend').classList.toggle('opacity-50',$('regSend').disabled);
 }
 window.syncRegulationAuth=authUI;
 function render(){
  const row=selected();if(!row)return;
  const d=row.data;
  $('regTabs').replaceChildren(...rows.map(r=>{
   const b=node('button','reg-doc-button border border-slate-300 rounded-xl px-3 py-2.5 font-bold text-sm',r.data.shortTitle);b.type='button';b.setAttribute('aria-pressed',String(r.id===current));b.onclick=()=>{current=r.id;render()};return b;
  }));
  $('regDocument').replaceChildren(node('h3','font-black text-lg sm:text-xl text-slate-900',d.title),node('p','text-xs text-slate-500 mt-1','Dự thảo · Phiên bản '+row.revision+' · '+d.clauses.length+' mục'),node('p','text-sm text-slate-600 mt-2',d.subtitle));
  const q=norm($('regSearch').value.trim());
  const visible=d.clauses.filter(c=>norm([c.chapter,c.code,c.title,c.content].join(' ')).includes(q));
  $('regClauses').replaceChildren(...visible.map((c,i)=>{
   const box=node('article','rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50');
   const btn=node('button','reg-comment-btn px-3 py-2 rounded-lg text-sm font-bold bg-emerald-50 text-emerald-800 border border-emerald-200','Góp ý điều khoản');btn.type='button';
   btn.onclick=()=>{target={docId:row.id,docTitle:d.shortTitle,revision:row.revision,clauseId:c.id,code:c.code,title:c.title};$('regFeedbackTarget').textContent=d.shortTitle+' · '+c.code+' · '+c.title;authUI();$('regFeedback').scrollIntoView({behavior:'smooth',block:'start'});};
   const key=row.id+':'+c.id;
   const content=node('div','reg-clause-body text-sm text-slate-700',c.content);content.id='reg-body-'+row.id+'-'+c.id;
   const toggle=node('button','reg-clause-toggle');toggle.type='button';toggle.setAttribute('aria-controls',content.id);
   const indicator=node('span','reg-toggle-indicator');indicator.setAttribute('aria-hidden','true');
   toggle.append(node('span','',c.code+' — '+c.title),indicator);
   const setOpen=open=>{content.hidden=!open;toggle.setAttribute('aria-expanded',String(open));indicator.textContent=open?'−':'+'};
   setOpen(expanded.has(key)?expanded.get(key):Boolean(q)||i===0);
   toggle.onclick=()=>{const open=content.hidden;expanded.set(key,open);setOpen(open)};
   box.append(node('p','text-xs font-bold text-emerald-700',c.chapter),toggle,content,btn);
   return box;
  }));
  $('regStatus').textContent=visible.length+'/'+d.clauses.length+' mục'+(visible.length?'':' · Không có kết quả phù hợp');
 }
 async function load(){
  if(loading)return;loading=true;$('regReload').disabled=true;
  try {
   const result=await call('regulations_list');
   if(!Array.isArray(result))throw Error('Không đọc được danh sách quy chế');
   rows=result.filter(x=>x?.data&&Array.isArray(x.data.clauses)).sort((a,b)=>a.data.order-b.data.order);
   if(!rows.some(x=>x.id===current))current=rows[0]?.id||'';
   if(target&&!rows.some(x=>x.id===target.docId&&x.revision===target.revision&&x.data.clauses.some(c=>c.id===target.clauseId))){
    target=null;$('regFeedbackTarget').textContent='Dự thảo đã cập nhật. Chọn lại điều khoản; nội dung góp ý đang nhập vẫn được giữ.';
   }
   if(rows.length)render();else $('regStatus').textContent='Chưa có dự thảo được công bố.';
  }catch(e){$('regStatus').textContent='Chưa tải được dự thảo. Vui lòng bấm Cập nhật hoặc liên hệ BQT.';}
  finally{loading=false;$('regReload').disabled=false;authUI()}
 }
 window.loadRegulationDrafts=load;
 $('regSearch').addEventListener('input',render);
 const setAll=open=>{const row=selected();if(!row)return;for(const c of row.data.clauses)expanded.set(row.id+':'+c.id,open);render()};
 $('regExpandAll').onclick=()=>setAll(true);
 $('regCollapseAll').onclick=()=>setAll(false);

 $('regReload').onclick=load;
 $('regVerify').onclick=async()=>{
  if(verifying)return;verifying=true;$('regVerify').disabled=true;
  try{await verify($('regRoom').value,$('regCode').value);}finally{$('regCode').value='';verifying=false;$('regVerify').disabled=false;authUI()}
 };
 $('regSend').onclick=async()=>{
  if(sending||!target||!residentToken||!state.verifiedResident)return;
  const text=$('regComment').value.trim();if(!text){showToast('Vui lòng nhập nội dung góp ý','error');return}
  sending=true;authUI();
  try{
   const t=target;const content='[GÓP Ý QUY CHẾ] '+t.docTitle+' | '+t.code+' | '+t.title+' | phiên bản '+t.revision+' | mã '+t.clauseId+'\n'+text;
   if(content.length>3000)throw Error('Góp ý quá dài. Vui lòng rút gọn.');
   await call('qa',{content},true);$('regComment').value='';showToast('Đã gửi góp ý cho BQT');
  }catch(e){err(e)}finally{sending=false;authUI()}
 };
 $('regPrint').onclick=()=>{if(!selected())return;const prior=$('regSearch').value;$('regSearch').value='';render();document.body.classList.add('reg-print');window.addEventListener('afterprint',()=>{document.body.classList.remove('reg-print');$('regSearch').value=prior;render()},{once:true});window.print()};
 authUI();
})();
