'use strict';
let residentToken='',loadedRevision=null,refreshing=false;
const val=id=>document.getElementById(id)?.value||'';
async function call(action,data={},authenticated=false){
 const response=await fetch('/api/hnncc',{method:'POST',headers:{'Content-Type':'application/json',...(authenticated?{Authorization:'Bearer '+residentToken}:{})},body:JSON.stringify({action,data})});
 const result=await response.json().catch(()=>({error:'API chưa hoạt động. Hãy truy cập bản Vercel.'}));
 if(!response.ok)throw Error(result.error||'Không thể kết nối máy chủ');return result;
}
function err(e){showToast(e.message||'Không thể kết nối. Chưa ghi nhận dữ liệu.','error')}
async function refresh(silent=true){
 if(refreshing)return;refreshing=true;
 try{
  const d=await call('public');if(loadedRevision!==d.revision){state.votingSelections={};loadedRevision=d.revision;}
  for(const k of ['votingItems','evalCriteria','incumbentBQT','navConfig','attendance','votingOpen','evaluations','candidates','qaList'])state[k]=d[k];
  if(d.meetingTitle){document.title=d.meetingTitle;const heading=document.getElementById('meetingTitle');if(heading)heading.textContent=d.meetingTitle;}
  renderAllViews();syncVerificationAcrossTabs();setOnlineSyncStatus('synced');
  if(!silent)showToast('Đã cập nhật dữ liệu máy chủ');
 }catch(e){state.votingOpen=false;updateVotingGateUI();setOnlineSyncStatus('local','Mất kết nối máy chủ');if(!silent)err(e);}
 finally{refreshing=false}
}
window.pullDataFromVercelBlob=refresh;
async function verify(room,code){
 try{
  const r=await call('verify',{room,code});residentToken=r.token;state.verifiedResident=r.resident;state.likedCandidateIds=new Set(r.resident.liked||[]);state.votingSelections={};state.currentRatings={};
  ['votePhoneInput','evalPhoneInput','candVerifyPhoneInput'].forEach(id=>{const el=document.getElementById(id);if(el)el.value=''});
  syncVerificationAcrossTabs();renderVotingItems();renderEvalCriteriaForm();showToast('Xác thực thành công căn '+r.resident.room);
 }catch(e){err(e)}
}
window.handleVotingQuickVerify=()=>verify(val('voteRoomInput'),val('votePhoneInput'));
window.handleCandidateQuickVerify=()=>verify(val('candVerifyRoomInput'),val('candVerifyPhoneInput'));
window.handleEvaluationQuickVerify=async()=>{await verify(val('evalRoomInput'),val('evalPhoneInput'));document.getElementById('evalPeriodVerifiedSelect').value=val('evalPeriodInput')};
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
 const scores=Object.fromEntries(state.evalCriteria.map(c=>[c.id,state.currentRatings[c.id]||0]));
 if(Object.values(scores).some(x=>!x))throw Error('Vui lòng chấm điểm tất cả tiêu chí');
 const r=await call('evaluation',{period:val('evalPeriodVerifiedSelect')||val('evalPeriodInput'),scores,comment:val('evalCommentInput')},true);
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
window.handleQASubmit=async e=>{
 e.preventDefault();try{if(!residentToken)throw Error('Vui lòng xác thực tại tab Biểu quyết, Đánh giá hoặc Ứng cử trước khi gửi câu hỏi');await call('qa',{content:val('qaContentInput')},true);e.target.reset();showToast('Đã gửi câu hỏi tới BQT. Chỉ công khai sau khi BQT phản hồi.');await refresh()}catch(x){err(x)}
};
document.addEventListener('DOMContentLoaded',async()=>{
 setOnlineSyncStatus('syncing');renderAllViews();syncVerificationAcrossTabs();
 await refresh(false);const hash=location.hash.slice(1);switchTab(hash||state.navConfig.defaultHome);
 setInterval(()=>{if(document.visibilityState==='visible')refresh()},30000);
 window.addEventListener('online',()=>refresh());
});
