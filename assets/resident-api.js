'use strict';
let residentToken='',loadedRevision=null,refreshing=false;
let selectedEvalPeriod='',evalPeriodYear=2026,evalPeriodExplicit=false;
const yearPeriods=year=>['Cả Năm '+year,...['I','II','III','IV'].map(q=>'Quý '+q+' / '+year)];
function validYear(value){const n=Number(value);return Number.isInteger(n)&&n>=2000&&n<=2099?n:null}
function putPeriods(id,values,selected){
 const el=document.getElementById(id);if(!el)return;
 if(el.options.length!==values.length||values.some((v,i)=>el.options[i].value!==v||el.options[i].textContent!==(v==='ALL'?'Toàn Bộ Các Kỳ (Tất cả phiếu)':v))){
  el.replaceChildren(...values.map(v=>{const o=document.createElement('option');o.value=v;o.textContent=v==='ALL'?'Toàn Bộ Các Kỳ (Tất cả phiếu)':v;return o}));
 }
 el.value=values.includes(selected)?selected:values[0];
}
function evaluationYears(){
 return [...new Set([2026,evalPeriodYear,Math.max(2026,evalPeriodYear-1)])].sort((a,b)=>b-a);
}
function allowedEvaluationPeriods(){return evaluationYears().flatMap(yearPeriods)}
function renderEvaluationPeriodPicker(years){
 const host=document.getElementById('evalPeriodButtons');
 const label=document.getElementById('evalPeriodCurrent');
 if(label)label.textContent='Đang chọn: '+selectedEvalPeriod;
 if(!host)return;
 const periods=years.flatMap(yearPeriods);
 let buttons=Array.from(host.querySelectorAll('button[data-eval-period]'));
 if(buttons.length!==periods.length||buttons.some((b,i)=>b.dataset.evalPeriod!==periods[i])){
  host.replaceChildren(...years.map(year=>{
   const row=document.createElement('div');row.className='eval-period-row';
   const heading=document.createElement('span');heading.className='eval-period-year';heading.textContent=String(year);
   const choices=document.createElement('div');choices.className='eval-period-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label','Kỳ đánh giá năm '+year);
   for(const [i,period] of yearPeriods(year).entries()){
    const b=document.createElement('button');b.type='button';b.className='eval-period-choice';b.dataset.evalPeriod=period;
    b.textContent=['Cả năm','Quý I','Quý II','Quý III','Quý IV'][i];
    b.setAttribute('aria-label',period);b.addEventListener('click',()=>window.syncEvalPeriod(period));choices.appendChild(b);
   }
   row.append(heading,choices);return row;
  }));
  buttons=Array.from(host.querySelectorAll('button[data-eval-period]'));
 }
 for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.evalPeriod===selectedEvalPeriod));
}
function syncEvaluationPeriods(year=evalPeriodYear){
 evalPeriodYear=validYear(year)||2026;
 const years=evaluationYears(),periods=years.flatMap(yearPeriods);
 if(!evalPeriodExplicit||!periods.includes(selectedEvalPeriod)){
  selectedEvalPeriod=yearPeriods(evalPeriodYear)[0];evalPeriodExplicit=false;
 }
 renderEvaluationPeriodPicker(years);
 // Retain the existing statistics filter and historical values.
 const historic=Array.isArray(state.evaluations)?state.evaluations.map(e=>e?.period).filter(v=>typeof v==='string'&&v.trim()&&v.length<=80&&v!=='ALL'):[];
 const analytics=['ALL',...new Set([...periods,...historic])];
 putPeriods('homePeriodFilter',analytics,val('homePeriodFilter')||'ALL');
}
window.syncEvalPeriod=function(period){
 if(allowedEvaluationPeriods().includes(period)){selectedEvalPeriod=period;evalPeriodExplicit=true}
 syncEvaluationPeriods();
};
const val=id=>document.getElementById(id)?.value||'';
async function call(action,data={},authenticated=false){
 const response=await fetch('/api/hnncc',{method:'POST',headers:{'Content-Type':'application/json',...(authenticated?{Authorization:'Bearer '+residentToken}:{})},body:JSON.stringify({action,data})});
 const result=await response.json().catch(()=>({error:'API chưa hoạt động. Hãy truy cập bản Vercel.'}));
 if(!response.ok)throw Error(result.error||'Không thể kết nối máy chủ');return result;
}
function err(e){showToast(e.message||'Không thể kết nối. Chưa ghi nhận dữ liệu.','error')}
function updateMeetingLabels(d){
 state.meetingYear=validYear(d.meetingYear)||validYear(String(d.meetingTitle||'').match(/20\d{2}/)?.[0])||2026;
 state.candidateTerm=d.candidateTerm||'2027 - 2030';state.incumbentTerm=d.incumbentTerm||'2025 - 2027';
 for(const [attr,value] of [['meeting-year',state.meetingYear],['candidate-term',state.candidateTerm],['incumbent-term',state.incumbentTerm]])document.querySelectorAll('[data-'+attr+']').forEach(el=>el.textContent=value);
 syncEvaluationPeriods(state.meetingYear);
}
async function refreshNominations(){
 const token=residentToken,term=state.candidateTerm;if(!token||!state.verifiedResident)return;
 try{const r=await call('nomination_state',{},true);if(token===residentToken&&r.term===state.candidateTerm){state.nominationIds=new Set(r.ids||[]);renderIncumbentBQT()}}catch{}
}
window.nominateIncumbent=async (id,btn)=>{
 if(!residentToken||!state.verifiedResident){scrollToCandidateVerify();showToast('Xác thực căn hộ trước khi đề cử','info');return}
 const member=state.incumbentBQT.find(x=>x.id===id);
 if(!member?.nominationOpen||state.nominationIds?.has(id))return;
 if(!confirm('Đề cử '+member.name+' cho nhiệm kỳ '+state.candidateTerm+'? Đây là đề cử, không phải phiếu bầu.'))return;
 btn.disabled=true;const token=residentToken,term=state.candidateTerm;
 try{const r=await call('nomination_submit',{id,term},true);if(residentToken===token&&state.candidateTerm===term){(state.nominationIds||=new Set()).add(id);renderIncumbentBQT();showToast(r.duplicate?'Căn hộ đã đề cử thành viên này.':'Đã gửi đề cử tới BQT.')}}catch(e){err(e)}finally{btn.disabled=!!state.nominationIds?.has(id)}
};
async function refresh(silent=true){
 if(refreshing)return;refreshing=true;
 try{
  const d=await call('public');if(loadedRevision!==d.revision){state.votingSelections={};loadedRevision=d.revision;}
  for(const k of ['votingItems','evalCriteria','incumbentBQT','navConfig','attendance','votingOpen','evaluations','candidates','qaList'])state[k]=d[k];
  window.applySiteBrand?.(d.siteBrand);window.EcoTheme?.apply(d.siteTheme);const oldTerm=state.candidateTerm;updateMeetingLabels(d);if(oldTerm!==state.candidateTerm){state.nominationIds=new Set();await refreshNominations()}
  if(d.meetingTitle){document.title=d.meetingTitle;const heading=document.getElementById('meetingTitle');if(heading)heading.textContent=d.meetingTitle;}
  renderAllViews();window.refreshEcoMenu?.();syncVerificationAcrossTabs();setOnlineSyncStatus('synced');
  if(!silent)showToast('Đã cập nhật dữ liệu máy chủ');
 }catch(e){state.votingOpen=false;updateVotingGateUI();setOnlineSyncStatus('local','Mất kết nối máy chủ');if(!silent)err(e);}
 finally{refreshing=false}
}
window.pullDataFromVercelBlob=refresh;
async function verify(room,code){
 try{
  const r=await call('verify',{room,code});residentToken=r.token;state.verifiedResident=r.resident;state.likedCandidateIds=new Set(r.resident.liked||[]);state.votingSelections={};state.currentRatings={};state.nominationIds=new Set();
  ['votePhoneInput','evalPhoneInput','candVerifyPhoneInput'].forEach(id=>{const el=document.getElementById(id);if(el)el.value=''});
  syncEvaluationPeriods();syncVerificationAcrossTabs();renderVotingItems();renderEvalCriteriaForm();renderIncumbentBQT();await refreshNominations();showToast('Xác thực thành công căn '+r.resident.room);return true;
 }catch(e){err(e);return false}
}
window.handleVotingQuickVerify=()=>verify(val('voteRoomInput'),val('votePhoneInput'));
window.handleCandidateQuickVerify=()=>verify(val('candVerifyRoomInput'),val('candVerifyPhoneInput'));
window.handleEvaluationQuickVerify=async()=>{syncEvaluationPeriods();await verify(val('evalRoomInput'),val('evalPhoneInput'));};
async function submitBusy(id,fn){
 const btn=document.getElementById(id);if(btn?.disabled)return;if(btn)btn.disabled=true;
 try{await fn()}catch(e){err(e)}finally{if(btn)btn.disabled=!state.verifiedResident}
}
window.handleSubmitVotingBallot=()=>submitBusy('btnSubmitVoting',async()=>{
 if(!residentToken||!state.votingOpen)throw Error('Cần xác thực và cổng biểu quyết đang mở');
 if(!state.votingItems.length||state.votingItems.some(q=>!state.votingSelections[q.id]))throw Error('Vui lòng chọn đủ tất cả nội dung');
 if(!confirm('Gửi phiếu chính thức? Không thể thay đổi sau khi ghi nhận.'))return;
 const r=await call('vote',{choices:state.votingSelections,revision:loadedRevision},true);
 alert((r.duplicate?'Căn hộ đã gửi phiếu trước đó. Không ghi thêm phiếu.':'Phiếu đã được ghi nhận thành công!')+'\nMã biên nhận: '+r.receipt+'\nThời điểm: '+new Date(r.createdAt).toLocaleString('vi-VN'));
 if(!r.duplicate){playSuccessChime();launchCelebrationConfetti();}
});
window.handleEvaluationSubmit=()=>submitBusy('btnSubmitEval',async()=>{
 if(!residentToken||!state.verifiedResident)throw Error('Vui lòng xác thực căn hộ');
 const period=selectedEvalPeriod;
 if(!period||!allowedEvaluationPeriods().includes(period))throw Error('Vui lòng chọn kỳ đánh giá hợp lệ');
 const scores=Object.fromEntries(state.evalCriteria.map(c=>[c.id,state.currentRatings[c.id]||0]));
 if(Object.values(scores).some(x=>!x))throw Error('Vui lòng chấm điểm tất cả tiêu chí');
 const r=await call('evaluation',{period,scores,comment:val('evalCommentInput')},true);
 showEvaluationSuccessModal(r);playSuccessChime();launchCelebrationConfetti();document.getElementById('evalCommentInput').value='';await refresh();
});
window.handleCandidateSubmit=async e=>{
 e.preventDefault();const b=e.target.querySelector('[type=submit]');if(b?.disabled)return;if(b)b.disabled=true;
 try{
  if(!residentToken)throw Error('Vui lòng xác thực căn hộ');
  const file=document.getElementById('candPhotoInput')?.files?.[0];
  const avatar=file?await compressImageToDataURL(file,320):'';
  await call('candidate',{type:val('candTypeInput'),name:val('candNameInput'),room:val('candRoomInput'),phone:val('candPhoneInput'),role:val('candRoleInput'),bio:val('candBioInput'),avatar},true);
  e.target.reset();showToast('Hồ sơ đã được gửi, đang chờ BQT duyệt.');await refresh();
 }catch(x){err(x)}finally{if(b)b.disabled=false}
};
window.toggleLikeCandidate=async id=>{
 try{if(!residentToken)throw Error('Vui lòng xác thực căn hộ');const liked=!state.likedCandidateIds.has(id);await call('like',{id,liked},true);liked?state.likedCandidateIds.add(id):state.likedCandidateIds.delete(id);await refresh();}catch(e){err(e)}
};
function qaCount(){const counter=document.getElementById('qaCount');if(counter)counter.textContent=val('qaContentInput').length+'/3000'}
let qaSending=false;
window.handleQASubmit=async e=>{
 e.preventDefault();if(qaSending)return;
 const input=document.getElementById('qaContentInput'),btn=document.getElementById('qaSubmit'),content=input.value.trim();
 if(!residentToken){err(Error('Vui lòng xác thực tại mục Biểu quyết, Đánh giá hoặc Ứng cử trước khi gửi góp ý'));return}
 if(!content||content.length>3000){err(Error('Nhập nội dung từ 1 đến 3000 ký tự'));return}
 qaSending=true;btn.disabled=true;input.readOnly=true;btn.textContent='Đang gửi…';
 try{await call('qa',{content},true);input.value='';qaCount();showToast('Đã gửi góp ý tới BQT. Chỉ công khai sau khi BQT phản hồi.');await refresh()}
 catch(x){err(x)}finally{qaSending=false;btn.disabled=false;input.readOnly=false;btn.textContent='Gửi góp ý'}
};
document.addEventListener('DOMContentLoaded',async()=>{
 document.getElementById('qaContentInput')?.addEventListener('input',qaCount);qaCount();
 setOnlineSyncStatus('syncing');syncEvaluationPeriods();renderAllViews();syncVerificationAcrossTabs();
 await refresh(false);const hash=location.hash.slice(1);switchTab(hash||state.navConfig.defaultHome);
 setInterval(()=>{if(document.visibilityState==='visible')refresh()},30000);
 window.addEventListener('online',()=>refresh());
});
