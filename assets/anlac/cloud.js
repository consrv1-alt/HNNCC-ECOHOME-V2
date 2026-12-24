import {defaults,visible,validate} from './settings.js?v=5.5';
export let settings=defaults(),communityProfile=null;
let db=null,token='',status='guest',auth=null,redraw,prev='',busy=false,queued=false,epoch=0,uid='';
function applyFade(){globalThis.document?.documentElement?.style?.setProperty?.('--icon-opacity',String((100-settings.icon_fade)/100))}
export const cloudStatus=()=>status;
export const activitiesFor=place=>settings.activities.filter(x=>x.place===place);
export async function request(action,data={}){const r=await fetch('/api/anlac',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action,data})});const j=await r.json();if(!r.ok)throw Object.assign(Error(j.error||'Không kết nối được cộng đồng'),{status:r.status,code:j.code});return j}
function setSession(session){const next=session?.user?.id||'',nextToken=session?.access_token||'';if(next!==uid){epoch++;uid=next;communityProfile=null;status='guest';prev='';token=nextToken;redraw?.();authUI()}else token=nextToken}
function authUI(){const box=document.getElementById('cloud-auth');box.replaceChildren();if(!auth)return;const b=document.createElement('button');b.className='quiet';b.type='button';const t=document.createElement('small');t.textContent=({guest:'',unregistered:'Chưa đăng ký',approved:'Thành viên An Lạc',pending:'Chờ duyệt',blocked:'Đã khóa'}[status]||'');box.append(t,b);b.textContent=token?'Đăng xuất':'Đăng nhập Google';b.onclick=async()=>{b.disabled=true;try{if(!db)throw Error('Google chưa sẵn sàng');if(token){const {error}=await db.auth.signOut();if(error)throw error;setSession(null);await refresh()}else{const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)throw error}}catch(e){document.getElementById('cloud-state').textContent=e.message}finally{b.disabled=false}};
 if(token&&status==='unregistered'&&!settings.auto_approve){const f=document.createElement('form'),i=document.createElement('input'),submit=document.createElement('button');i.placeholder='Mã căn hộ';i.required=true;i.maxLength=24;i.setAttribute('aria-label','Mã căn hộ');submit.textContent='Gửi đăng ký';f.append(i,submit);f.onsubmit=async e=>{e.preventDefault();try{await request('register',{apartment:i.value});await refresh()}catch(e){document.getElementById('cloud-state').textContent=e.message}};box.append(f)}}
async function refresh(){if(busy){queued=true;return}busy=true;
 try{
  let start=epoch,j=await request('snapshot');if(start!==epoch){queued=true;return}auth=j.auth;
  if(auth&&!db){try{const m=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');db=m.createClient(auth.url,auth.anon,{auth:{storageKey:'anlac-v34-google'}});db.auth.onAuthStateChange((_event,session)=>{setSession(session);setTimeout(refresh,0)})}catch{document.getElementById('cloud-state').textContent='Google chưa sẵn sàng.'}}
  if(auth&&db&&!token){const session=(await db.auth.getSession()).data.session;if(session){setSession(session);start=epoch;j=await request('snapshot')}}
  else if(auth&&db&&start!==epoch){start=epoch;j=await request('snapshot')}
  if(start!==epoch){queued=true;return}
  if(!auth){token='';uid='';epoch++}status=j.status;communityProfile=j.profile||null;settings=validate(j.settings);const signature=JSON.stringify([settings,status,!!token,communityProfile]);if(signature!==prev){prev=signature;applyFade();redraw();authUI()}document.getElementById('cloud-state').textContent=auth&&!db?'Google chưa sẵn sàng.':'Cấu hình đã đồng bộ';
 }catch(e){settings=visible(settings,false);status='guest';communityProfile=null;prev='';applyFade();redraw();authUI();document.getElementById('cloud-state').textContent=e?.status===401?'Phiên đăng nhập hết hạn. Đăng xuất rồi đăng nhập lại.':'Chưa đồng bộ được máy chủ; dùng cấu hình gần nhất trên trang.'}
 finally{busy=false;if(queued){queued=false;setTimeout(refresh,0)}}
}
export function initCloud(cb){redraw=cb;cb();refresh();setInterval(()=>{if(!document.hidden)refresh()},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})}
export async function saveCommunityProfile(name,avatar){const e=epoch,j=await request('community_profile',{name,avatar});if(e!==epoch)throw Error('Tài khoản đã thay đổi.');communityProfile=j;redraw();return j}
export function updateCommunityProfile(p){if(status==='approved'&&p&&JSON.stringify(p)!==JSON.stringify(communityProfile)){communityProfile=p;redraw()}}
