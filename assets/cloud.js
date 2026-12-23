import {SUPABASE_URL,SUPABASE_ANON_KEY} from './config.js';
export let db=null,user=null,settings={};
let list=[];
export async function connect(){if(!SUPABASE_URL)return null;if(!db){const m=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');db=m.createClient(SUPABASE_URL,SUPABASE_ANON_KEY)}user=(await db.auth.getSession()).data.session?.user||null;return db}
export const login=()=>db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
export const activitiesFor=place=>list.filter(x=>x.place===place);
export async function initCloud(redraw){try{if(!await connect())return;
 const s=await db.from('anlac_settings').select('data').eq('id',1).maybeSingle();settings=s.data?.data||{};redraw();
 const b=document.createElement('button');b.type='button';b.className='quiet';document.querySelector('.top').append(b);
 if(!user){b.textContent='Đăng nhập Google';b.onclick=login}
 else{let {data:me,error}=await db.from('anlac_residents').select('status').eq('user_id',user.id).maybeSingle();if(error)throw error;
  if(!me){const apartment=(prompt('Đăng ký cư dân: nhập số căn hộ (ví dụ A-0805)')||'').trim().slice(0,20);
   if(apartment){const r=await db.from('anlac_residents').insert({user_id:user.id,email:user.email,full_name:user.user_metadata.full_name||'',apartment});if(!r.error)me={status:'pending'}}}
  const label={approved:'✅ Cư dân',pending:'⏳ Chờ duyệt',blocked:'⛔ Tạm khóa'}[me?.status]||'Chưa đăng ký';
  b.textContent=label+' · Thoát';b.onclick=async()=>{await db.auth.signOut();location.reload()}}
 // RLS tự lọc hoạt động chỉ dành cho cư dân đã duyệt.
 const {data}=await db.from('anlac_activities').select('*').eq('enabled',true).order('sort');list=data||[];redraw()}catch(e){console.warn('An Lạc cloud:',e.message)}}
