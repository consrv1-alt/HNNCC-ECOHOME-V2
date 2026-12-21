// Notification contains no resident PII or authentication KEY.
export async function deliverKeyNotice(id,env=process.env,fetcher=fetch){
 const key=env.RESEND_API_KEY,recipient=env.ADMIN_NOTIFICATION_EMAIL,from=env.RESEND_FROM,origin=env.APP_ORIGIN;
 if(!key||!recipient||!from||!origin)return 'missing_config';
 let link;
 try {
  const u=new URL(origin);
  if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||!/^\S+@\S+\.\S+$/.test(recipient.trim())||/[\r\n]/.test(from))return 'invalid_configuration';
  link=new URL('/admin/',u).href;
 }catch{return 'invalid_configuration'}
 const payload={from,to:[recipient.trim()],subject:'[ECOHOME] Có yêu cầu cấp mã xác nhận mới',text:'Ban Quản Trị vừa nhận một yêu cầu cấp KEY mới.\n\nVui lòng đăng nhập Admin PRO → Yêu cầu cấp KEY để xem và xác minh thông tin.\n'+link+'\n\nKhông gửi mã xác nhận cho người chưa được xác minh. Đây là thông báo tự động.'};
 try{
  const r=await fetcher('https://api.resend.com/emails',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'ecohome-key-request/'+id},body:JSON.stringify(payload),signal:AbortSignal.timeout(6000)});
  if(!r.ok)return 'provider_rejected';
  const response=await r.json().catch(()=>null);
  return typeof response?.id==='string'&&response.id?'accepted':'provider_rejected';
 }catch{return 'timeout_or_network'}
}
