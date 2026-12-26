import {initBgm,syncBgm} from './bgm.js?v=5.5';
import {AVATARS,DAILY_LIMIT,setDailyLimit,LOCATIONS,vnDay,dailyRemaining,initialProfile,demoAction} from './logic.js?v=5.5';
import * as game from './map-game.js?v=5.5';
import {openChurchHall,syncChurchHall} from './church-hall.js?v=5.5';
import {openHall,syncHall} from './hall.js?v=5.5';
import {sfx,sfxOn,toggleSfx,blessing,setWishes,toast} from './sfx.js?v=5.5';
import {initCloud,activitiesFor,settings,communityProfile,cloudStatus,request,saveCommunityProfile,updateCommunityProfile} from './cloud.js?v=5.5';
import {initCommunity,communityState} from './community.js?v=5.5';
import {HAIR_STYLES,HAIR_COLORS,ROBE_COLORS,ACCESSORIES,defaultCharacter,loadCharacter,saveCharacter,randomCharacter} from './character.js?v=5.5';
import {loadMerit,levelFor,awardMerit,rankForLevel,nextRank,claimChurchDaily} from './merit.js?v=5.5';
const key='ecohome-anlac-free-v1', $=id=>document.getElementById(id);
const fresh=()=>({profile:initialProfile('Khách ghé thăm','👨'),days:[],journal:[]});
let data=fresh(), persisted=true;
try{const raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);if(saved?.profile && Array.isArray(saved.days)&&Array.isArray(saved.journal))data=saved}}catch{persisted=false}
const activities={
 church:{copy:'Vào bên trong nhà thờ, chọn ghế, cầu nguyện hoặc thắp nến ảo. Hoạt động tự nguyện, tôn trọng mọi tín ngưỡng.',actions:[['church','⛪ Ghé thăm nhà thờ'],['prayer','🙏 Cầu nguyện bình an'],['candle','🕯️ Thắp nến ảo']]},
 home:{copy:'Dành một chút thời gian yên tĩnh trước khi bắt đầu ngày mới.',actions:[['visit','🏡 Ghé thăm khu cư dân']]},
 temple:{copy:'Thắp một nén hương ảo và dành một phút để tĩnh tâm.',actions:[['incense','🪔 Thắp hương ảo'],['visit','🛕 Viếng chùa']]},
 fish:{copy:'Gửi một chú cá ảo về hồ nước trong bản đồ.',actions:[['fish','🐟 Thả cá ảo']]},
 garden:{copy:'Thêm một cây xanh vào khu vườn tượng trưng của bạn.',actions:[['tree','🌱 Trồng cây ảo']]},
 bridge:{copy:'Ngắm phong cảnh và dành một lời chúc tốt đẹp cho cộng đồng.',actions:[['wish','🌿 Gửi lời chúc bình an']]},
 bell:{copy:'Một khoảnh khắc thư giãn tại gác chuông.',actions:[['bell','🔔 Gõ chuông tượng trưng']]}
};
let place='temple',draftAvatar=data.profile.avatar,customLook=loadCharacter(),draftLook={...customLook},meritState=loadMerit(data),previewFace='front',previewPose='',previewRaf=0,day=vnDay(),lastUpdate='';
function save(){try{localStorage.setItem(key,JSON.stringify(data));persisted=true}catch{persisted=false}}
function refreshFromStorage(){try{const raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);if(saved?.profile&&Array.isArray(saved.days)&&Array.isArray(saved.journal))data=saved}}catch{}}
function markDay(){const d=vnDay();if(!data.days.includes(d)){data.days.push(d);save()}}
function renderMeritUI(){
 const lv=levelFor(meritState.points);game.setLevel(lv.lv);const rank=rankForLevel(lv.lv),next=nextRank(lv.lv);
 if($('merit-rank'))$('merit-rank').textContent=rank?rank.icon+' '+rank.title:'Chưa có danh hiệu mốc cấp';
 if($('merit-rank-next'))$('merit-rank-next').textContent=next?'Mốc tiếp theo: LV.'+next.lv+' · '+next.title:'Đã đạt danh hiệu cao nhất';
 if($('hud-lv-pill'))$('hud-lv-pill').textContent='LV.'+lv.lv;
 if($('hud-merit-pill'))$('hud-merit-pill').textContent='🪷 '+lv.points;
 if($('merit-lv-title'))$('merit-lv-title').textContent=`${lv.icon} LV.${lv.lv} · ${lv.title}`;
 if($('merit-points'))$('merit-points').textContent=`🪷 ${lv.points} Phước`;
 const pct=Math.round(lv.progress*100);
 if($('merit-bar-fill'))$('merit-bar-fill').style.width=pct+'%';
 const bar=document.querySelector('.merit-bar');if(bar)bar.setAttribute('aria-valuenow',String(pct));
 const todayPts=meritState.today===vnDay()?meritState.todayPoints:0;
 if($('merit-next-note'))$('merit-next-note').textContent=`Còn ${lv.toNext} Phước để lên LV.${lv.lv+1} · Hôm nay: +${todayPts} Phước`;
}
function gainMerit(kind){
 if(kind==='chicken'){const d=vnDay();if(meritState.chickenDay!==d){meritState.chickenDay=d;meritState.chickens=0}if(meritState.chickens>=10){game.showMeritFloat('Hôm nay đã đủ 10 lượt Phước bắt gà 🐔',false);return}meritState.chickens++}
 const res=awardMerit(meritState,kind,vnDay());
 renderMeritUI();
 game.showMeritFloat(`+${res.delta} Phước 🪷`,false);
 if(res.leveledUp){
  setTimeout(()=>{
   game.showMeritFloat(`🎉 Lên cấp LV.${res.after.lv} · ${res.after.title}!`,true);
   toast(`Chúc mừng! Bạn đã đạt LV.${res.after.lv} (${res.after.title}) với ${res.after.points} Phước 🪷`);
  },650);
 }
}

function render(){day=vnDay();const p={...data.profile,...(communityProfile||{})},n=dailyRemaining(p);
 $('avatar').textContent=p.avatar;$('player').textContent=p.name;
 $('hud-avatar').textContent=p.avatar;$('hud-player').textContent=p.name;renderMeritUI();
 $('today').textContent=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'full'}).format(new Date());
 $('remaining').textContent=n+'/'+DAILY_LIMIT;$('incense').textContent=p.incense_total;$('fish').textContent=p.fish_total;$('days').textContent=data.days.length;
 $('dots').replaceChildren(...Array.from({length:DAILY_LIMIT},(_,i)=>{let el=document.createElement('i');if(i<n)el.className='available';return el}));
 drawPlace();game.setPlayer(p.avatar,p.name,customLook);
 if(!persisted)$('message').textContent='Trình duyệt không cho phép lưu dữ liệu. Tiến độ có thể mất khi đóng trang.';
}
const enabled=k=>settings.features[k]!==false;
function drawPlace(){const loc=LOCATIONS.find(x=>x.id===place);$('place-title').textContent=loc.label;$('scene').textContent=loc.emoji;$('place-copy').textContent=activities[place].copy;document.querySelectorAll('[data-place]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.place===place)));$('actions').replaceChildren(...activities[place].actions.filter(([k])=>enabled(k)).map(([kind,label])=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=['incense','fish'].includes(kind)&&dailyRemaining(data.profile)<=0;b.addEventListener('click',()=>perform(kind,label));return b}));$('actions').append(...activitiesFor(place).map(x=>{const b=document.createElement('button');b.type='button';b.textContent=x.emoji+' '+x.label;b.onclick=()=>custom(x);return b}));if(place==='temple'&&enabled('hall')){const b=document.createElement('button');b.type='button';b.textContent='🚪 Vào chính điện';b.onclick=enterHall;$('actions').prepend(b)}if(place==='church'&&enabled('church_hall')){const b=document.createElement('button');b.type='button';b.textContent='⛪ Vào nhà thờ';b.onclick=enterChurch;$('actions').prepend(b)}if(!$('actions').children.length)$('actions').append(Object.assign(document.createElement('p'),{textContent:'Chưa có hoạt động tại địa điểm này.'}));if(['temple','fish'].includes(place)&&dailyRemaining(data.profile)<=0&&!lastUpdate)$('message').textContent='Đã hết lượt hôm nay. Hẹn bạn ngày mai!'}
function choose(id){showPanel('');place=id;game.goTo(id);lastUpdate='';$('message').textContent='';drawPlace()}
function perform(kind,label){
 if(!enabled(kind)){$('message').textContent='Hoạt động đang tạm đóng.';return}
 if(['church','prayer','candle'].includes(kind)){
  showPanel('');game.goToChurchActivity(kind,()=>{
   if(!enabled(kind))return;
   toast(recordChurch(kind,label));
  });syncBikeBtn();return;
 }
 refreshFromStorage();markDay();try{if(['wish','bell'].includes(kind)){/* free symbolic actions */}else{if(['incense','fish'].includes(kind)&&dailyRemaining(data.profile)<=0)throw Error('Đã hết lượt miễn phí hôm nay.');data.profile=demoAction(data.profile,kind)}
 data.journal.unshift({label,at:new Date().toISOString()});data.journal=data.journal.slice(0,100);save();lastUpdate=label;render();$('message').textContent=persisted?'Đã ghi nhận: '+label+'.':'Đã ghi nhận tạm thời; trình duyệt không lưu được.';
 game.play(place,kind);if(kind!=='fish')sfx(kind);gainMerit(kind);if(kind==='incense'){const w=blessing();$('message').textContent=w;toast(w)}
 }catch(e){render();$('message').textContent=e.message}
}
for(const loc of LOCATIONS){for(const target of ['places']){const b=document.createElement('button');b.type='button';b.dataset.place=loc.id;b.setAttribute('aria-label',loc.label);b.title=loc.label;b.textContent=target==='spots'?loc.emoji:loc.emoji+' '+loc.label;b.onclick=()=>choose(loc.id);$(target).append(b)}}
game.connect({select(id){if(place===id)return;place=id;lastUpdate='';$('message').textContent='';drawPlace()},act(id){this.select(id);if(id==='church'){showPanel('interaction-panel');return}const first=activities[id].actions.find(([k])=>enabled(k));if(first)perform(...first);else $('message').textContent='Hoạt động đang tạm đóng.'}});
function recordChurch(kind,label){
 if(!enabled(kind))return 'Hoạt động đang tạm đóng.';
 refreshFromStorage();markDay();const first=claimChurchDaily(meritState,kind,vnDay());
 data.journal.unshift({label,at:new Date().toISOString()});data.journal=data.journal.slice(0,100);save();
 if(first)gainMerit(kind);
 return first?'Đã hoàn thành · +5 điểm hoạt động':'Chúc bạn bình an. Điểm hoạt động hôm nay đã ghi nhận.';
}
function enterChurch(){if(!enabled('church_hall'))return;showPanel('');if(game.isRidingBike()){game.toggleBike(false);syncBikeBtn()}game.goToChurchHall(()=>{if(!enabled('church_hall')||document.querySelector('dialog[open]'))return;place='church';game.releaseControls();sfx('door');openChurchHall({avatar:communityProfile?.avatar||data.profile.avatar,name:communityProfile?.name||data.profile.name,look:customLook,level:levelFor(meritState.points).lv,onAction:recordChurch});})}
function enterHall(){if(!enabled('hall'))return;showPanel('');if(game.isRidingBike()){game.toggleBike(false);syncBikeBtn()}game.goToHall(()=>{if(!enabled('hall'))return;place='temple';sfx('door');openHall(()=>{const before=data.profile.incense_total;perform('incense','🪔 Thắp hương ảo');return{ok:data.profile.incense_total>before,text:$('message').textContent}},communityProfile?.avatar||data.profile.avatar,communityProfile?.name||data.profile.name,customLook)})}
$('hall-enter').onclick=enterHall;$('church-enter').onclick=enterChurch;
game.setMeritHandler(kind=>gainMerit(kind));
let bikeAwardedDay='';
const bikeBtn=$('bike-toggle');
function syncBikeBtn(){
 if(!bikeBtn)return;
 const on=game.isRidingBike();
 bikeBtn.setAttribute('aria-pressed',String(on));
 bikeBtn.textContent=on?'🚲 Trả xe đạp':'🚲 Thuê xe đạp';
 bikeBtn.classList.toggle('riding',on);
}
if(bikeBtn)bikeBtn.onclick=()=>{
 showPanel('');
 const on=game.toggleBike();
 syncBikeBtn();
 if(on&&bikeAwardedDay!==vnDay()){bikeAwardedDay=vnDay();gainMerit('bike')}
};

const sound=$('sound'),label=on=>{sound.textContent=on?'🔊':'🔇';sound.setAttribute('aria-pressed',String(on))};label(sfxOn());sound.onclick=()=>label(toggleSfx());
function custom(x){if(!activitiesFor(place).some(a=>a.id===x.id))return;refreshFromStorage();markDay();const label=x.emoji+' '+x.label;data.journal.unshift({label,at:new Date().toISOString()});data.journal=data.journal.slice(0,100);save();render();game.play(place,'wish');sfx(x.sound);gainMerit('custom');const text=x.message||'Đã ghi nhận: '+label+'.';$('message').textContent=text;toast(text)}
let welcomedKey='',welcomeTimer=null;
function vnGreetingPrefix(){
 const h=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',hour12:false}).format(new Date()));
 return h<11?'Chào buổi sáng':h<14?'Chào buổi trưa':h<18?'Chào buổi chiều':'Chào buổi tối';
}
const WELCOME_NOTES=[
 'Chào mừng cư dân trở lại Khu An Lạc Ecohome Nhơn Bình 🪷',
 'Chúc bạn một ngày thân tâm an lạc, gia đình bình an.',
 'Gửi ngàn lời chúc bình an đến ngôi nhà thân yêu của bạn.',
 'Rất vui được gặp bạn tại không gian An Lạc Ecohome Nhơn Bình!'
];
function showWelcomeBanner(name,avatar,status){
 const el=$('welcome-banner');if(!el)return;
 clearTimeout(welcomeTimer);
 $('welcome-avatar').textContent=avatar||'🌿';
 $('welcome-title').textContent=`${vnGreetingPrefix()}, ${name}!`;
 const note=status==='pending'?'Tài khoản cư dân của bạn đang chờ duyệt · Chúc bạn dạo chơi an lạc!'
  :status==='unregistered'?'Đăng nhập Google thành công · Hãy hoàn tất đăng ký căn hộ trong mục Tài khoản.'
  :WELCOME_NOTES[Math.floor(Math.random()*WELCOME_NOTES.length)];
 $('welcome-sub').textContent=note;
 el.hidden=false;
 el.classList.remove('show','leaving');
 void el.offsetWidth;
 el.classList.add('show');
 sfx('visit');
 welcomeTimer=setTimeout(()=>hideWelcomeBanner(),5800);
}
function hideWelcomeBanner(){
 const el=$('welcome-banner');if(!el||el.hidden)return;
 clearTimeout(welcomeTimer);
 el.classList.add('leaving');
 setTimeout(()=>{el.hidden=true;el.classList.remove('show','leaving')},360);
}
$('welcome-close')?.addEventListener('click',hideWelcomeBanner);

function applySettings(){
 const st=cloudStatus(),isApproved=st==='approved';
 communityState({enabled:settings.google_login&&settings.chat_enabled,approved:isApproved,status:st});
 game.setPresence(request,settings.google_login&&isApproved,total=>{
  const pill=$('hud-online-pill');
  if(pill)pill.textContent=isApproved?('🟢 '+total+' online'):'Khách';
 });
 const pill=$('hud-online-pill');
 if(pill&&!isApproved){pill.textContent=({pending:'Chờ duyệt',unregistered:'Chưa ĐK',blocked:'Đã khóa'}[st]||'Khách')}
 const s=settings;setDailyLimit(s.daily_limit);setWishes(s.wishes);$('sound').hidden=!enabled('sound');
 if(!enabled('hall')&&$('hall')?.open)$('hall').close();
 syncHall();syncChurchHall();syncBgm();
 if(s.title){$('title').textContent=s.title;document.title=s.title+' | Ecohome Nhơn Bình';}
 $('notice').textContent=s.notice||'';$('notice').hidden=!s.notice;$('limit-note').textContent=DAILY_LIMIT;
 render();
 if(st!=='guest'&&st!=='blocked'){
  const p={...data.profile,...(communityProfile||{})};
  const keyNow=st+':'+(p.name||'');
  if(welcomedKey!==keyNow&&(!welcomedKey||welcomedKey.startsWith('guest:'))){
   welcomedKey=keyNow;
   showWelcomeBanner(p.name||'Cư dân Ecohome',p.avatar||'🌿',st);
  }
 }else if(st==='guest'){welcomedKey='guest:';}
}
// Các bảng nổi đều nằm trong màn hình game và chỉ mở một bảng mỗi lần.
function showPanel(which){
 for(const [id,button] of [['account-panel','account-toggle'],['location-panel','locations-toggle'],['interaction-panel','interaction-toggle'],['chat-panel','chat-toggle']]){
  const on=id===which;$(id).hidden=!on;$(button).setAttribute('aria-expanded',String(on));
 }
}
$('account-toggle').onclick=()=>showPanel($('account-panel').hidden?'account-panel':'');
$('account-close').onclick=()=>{showPanel('');$('account-toggle').focus({preventScroll:true})};
$('locations-toggle').onclick=()=>showPanel($('location-panel').hidden?'location-panel':'');
$('interaction-toggle').onclick=()=>showPanel($('interaction-panel').hidden?'interaction-panel':'');
$('chat-toggle').onclick=()=>{const open=$('chat-panel').hidden;showPanel(open?'chat-panel':'');if(open){game.releaseControls();$('chat-list').scrollTop=$('chat-list').scrollHeight;}};
$('chat-close').onclick=()=>{showPanel('');$('chat-toggle').focus({preventScroll:true})};
$('interaction-close').onclick=()=>{showPanel('');$('interaction-toggle').focus({preventScroll:true})};
$('cv').addEventListener('pointerdown',()=>showPanel(''));
$('joystick').addEventListener('pointerdown',()=>showPanel(''));
$('stage').addEventListener('keydown',e=>{if(e.key==='Escape'&&(!$('account-panel').hidden||!$('interaction-panel').hidden||!$('location-panel').hidden||!$('chat-panel').hidden)){e.stopPropagation();showPanel('')}});
let feedbackTimer;
new MutationObserver(()=>{const t=$('message').textContent;clearTimeout(feedbackTimer);$('action-feedback').textContent=t;$('action-feedback').hidden=!t||!$('interaction-panel').hidden;if(t)feedbackTimer=setTimeout(()=>$('action-feedback').hidden=true,4500)}).observe($('message'),{childList:true,characterData:true,subtree:true});
initBgm();initCommunity(request,updateCommunityProfile);initCloud(applySettings);
function drawAvatars(){$('avatars').replaceChildren(...AVATARS.map(a=>{const b=document.createElement('button');b.type='button';b.textContent=a;b.setAttribute('aria-label','Nhân vật '+(AVATARS.indexOf(a)+1));b.setAttribute('aria-pressed',String(a===draftAvatar));b.onclick=()=>{draftAvatar=a;drawAvatars()};return b}))}
function drawStudioControls(){
 drawAvatars();
 const chip=(items,cur,onPick)=>items.map(it=>{const b=document.createElement('button');b.type='button';b.textContent=it.label;b.setAttribute('aria-pressed',String(it.id===cur));b.onclick=()=>{onPick(it.id);drawStudioControls()};return b});
 const swatch=(items,cur,onPick)=>items.map(it=>{const b=document.createElement('button');b.type='button';b.className='swatch-btn';b.title=it.label;b.setAttribute('aria-label',it.label);b.setAttribute('aria-pressed',String(it.id===cur));b.innerHTML=it.hex?`<i style="background:${it.hex}"></i><span>${it.label}</span>`:`<i class="auto-swatch">✦</i><span>${it.label}</span>`;b.onclick=()=>{onPick(it.id);drawStudioControls()};return b});
 $('char-hair-styles').replaceChildren(...chip(HAIR_STYLES,draftLook.hairStyle,id=>{draftLook.hairStyle=id}));
 $('char-hair-colors').replaceChildren(...swatch(HAIR_COLORS,draftLook.hairColor,id=>{draftLook.hairColor=id}));
 $('char-robe-colors').replaceChildren(...swatch(ROBE_COLORS,draftLook.robeColor,id=>{draftLook.robeColor=id}));
 $('char-accessories').replaceChildren(...chip(ACCESSORIES,draftLook.accessory,id=>{draftLook.accessory=id}));
}
function runStudioPreview(){
 cancelAnimationFrame(previewRaf);
 const cvPrev=$('char-preview');if(!cvPrev||!$('profile-dialog').open)return;
 game.drawCharacterPreview(cvPrev,draftAvatar,draftLook,{face:previewFace,pose:previewPose,t:performance.now()/1000});
 previewRaf=requestAnimationFrame(runStudioPreview);
}
document.querySelectorAll('[data-ctab]').forEach(btn=>btn.onclick=()=>{
 const target=btn.dataset.ctab;
 document.querySelectorAll('[data-ctab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.ctab===target)));
 document.querySelectorAll('[data-cpane]').forEach(p=>p.hidden=p.dataset.cpane!==target);
});
document.querySelectorAll('[data-pface]').forEach(btn=>btn.onclick=()=>{
 previewFace=btn.dataset.pface;
 document.querySelectorAll('[data-pface]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pface===previewFace)));
});
document.querySelectorAll('[data-ppose]').forEach(btn=>btn.onclick=()=>{
 previewPose=btn.dataset.ppose;
 document.querySelectorAll('[data-ppose]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ppose===previewPose)));
});
$('char-random').onclick=()=>{draftAvatar=AVATARS[Math.floor(Math.random()*AVATARS.length)];draftLook=randomCharacter();drawStudioControls()};
$('char-reset').onclick=()=>{draftLook=defaultCharacter();drawStudioControls()};
$('profile-dialog').addEventListener('close',()=>cancelAnimationFrame(previewRaf));
$('edit').onclick=()=>{$('nickname').value=communityProfile?.name||data.profile.name;draftAvatar=communityProfile?.avatar||data.profile.avatar;draftLook={...customLook};previewFace='front';previewPose='';$('profile-error').textContent='';drawStudioControls();$('profile-dialog').showModal();runStudioPreview()};
$('cancel').onclick=()=>$('profile-dialog').close();
$('profile-form').onsubmit=async e=>{e.preventDefault();const name=$('nickname').value.trim();if(!name)return;const b=$('profile-save');b.disabled=true;try{customLook=saveCharacter(draftLook);if(cloudStatus()==='approved'){await saveCommunityProfile(name,draftAvatar)}else{refreshFromStorage();data.profile.name=name;data.profile.avatar=draftAvatar;save();render()}$('profile-dialog').close()}catch(err){$('profile-error').textContent=err.message}finally{b.disabled=false}};
window.addEventListener('storage',e=>{if(e.key===key){if(e.newValue===null)data=fresh();else refreshFromStorage();render()}});
function resume(){if(document.visibilityState==='visible'){refreshFromStorage();markDay();render()}}document.addEventListener('visibilitychange',resume);setInterval(()=>{if(vnDay()!==day)resume()},30000);markDay();render();
