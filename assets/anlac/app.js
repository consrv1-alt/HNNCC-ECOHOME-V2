import {AVATARS,DAILY_LIMIT,LOCATIONS,vnDay,dailyRemaining,initialProfile,demoAction} from './logic.js';
import {startWorld} from './engine.js';
const key='ecohome-anlac-free-v1', $=id=>document.getElementById(id);
const fresh=()=>({profile:initialProfile('Khách ghé thăm','👨'),days:[],journal:[]});
let data=fresh(), persisted=true;
try{const raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);if(saved?.profile && Array.isArray(saved.days)&&Array.isArray(saved.journal))data=saved}}catch{persisted=false}
const activities={
 home:{copy:'Dành một chút thời gian yên tĩnh trước khi bắt đầu ngày mới.',actions:[['visit','🏡 Ghé thăm khu cư dân']]},
 temple:{copy:'Thắp một nén hương ảo và dành một phút để tĩnh tâm.',actions:[['incense','🪔 Thắp hương ảo'],['visit','🛕 Viếng chùa'],['prayer','🙏 Chắp tay tĩnh tâm']]},
 fish:{copy:'Gửi một chú cá ảo về hồ nước trong bản đồ.',actions:[['fish','🐟 Thả cá ảo']]},
 garden:{copy:'Thêm một cây xanh vào khu vườn tượng trưng của bạn.',actions:[['tree','🌱 Trồng cây ảo']]},
 bridge:{copy:'Ngắm phong cảnh và dành một lời chúc tốt đẹp cho cộng đồng.',actions:[['wish','🌿 Gửi lời chúc bình an']]},
 bell:{copy:'Một khoảnh khắc thư giãn tại gác chuông.',actions:[['bell','🔔 Gõ chuông tượng trưng']]}
};
let place='home',draftAvatar=data.profile.avatar,day=vnDay(),lastUpdate='',engine=null;
function save(){try{localStorage.setItem(key,JSON.stringify(data));persisted=true}catch{persisted=false}}
function refreshFromStorage(){try{const raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);if(saved?.profile&&Array.isArray(saved.days)&&Array.isArray(saved.journal))data=saved}}catch{}}
function markDay(){const d=vnDay();if(!data.days.includes(d)){data.days.push(d);save()}}
function render(){day=vnDay();const p=data.profile,n=dailyRemaining(p);$('avatar').textContent=p.avatar;$('player').textContent=p.name;$('today').textContent=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'full'}).format(new Date());$('remaining').textContent=n+'/'+DAILY_LIMIT;$('incense').textContent=p.incense_total;$('fish').textContent=p.fish_total;$('days').textContent=data.days.length;
 $('dots').replaceChildren(...Array.from({length:DAILY_LIMIT},(_,i)=>{let el=document.createElement('i');if(i<n)el.className='available';return el}));
 $('journal').replaceChildren(...(data.journal.length?data.journal.slice(0,10).map(entry=>{const li=document.createElement('li'),span=document.createElement('span'),time=document.createElement('time');span.textContent=entry.label;time.textContent=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'}).format(new Date(entry.at));time.dateTime=entry.at;li.append(span,time);return li}):[Object.assign(document.createElement('li'),{textContent:'Chưa có hoạt động. Hãy chọn một địa điểm trên bản đồ.'})]));
 drawPlace();
 if(!persisted)$('message').textContent='Trình duyệt không cho phép lưu dữ liệu. Tiến độ có thể mất khi đóng trang.';
}
function drawPlace(){const loc=LOCATIONS.find(x=>x.id===place);$('place-title').textContent=loc.label;$('scene').textContent=loc.emoji;$('place-copy').textContent=activities[place].copy;document.querySelectorAll('[data-place]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.place===place)));$('actions').replaceChildren(...activities[place].actions.map(([kind,label])=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=(engine&&engine.near()!==place)||(['incense','fish'].includes(kind)&&dailyRemaining(data.profile)<=0);b.addEventListener('click',()=>perform(kind,label));return b}));if(engine&&engine.near()!==place){$('message').textContent='Đi tới gần địa điểm để tương tác.'}else if(['temple','fish'].includes(place)&&dailyRemaining(data.profile)<=0&&!lastUpdate)$('message').textContent='Đã hết 3 lượt hôm nay. Hẹn bạn ngày mai!'}
function choose(id){place=id;lastUpdate='';$('message').textContent='';drawPlace()}
function perform(kind,label){
 if(engine&&engine.near()!==place){$('message').textContent='Hãy đi tới địa điểm trước.';return}
 refreshFromStorage();markDay();try{if(['wish','bell','prayer'].includes(kind)){/* free symbolic actions */}else{if(['incense','fish'].includes(kind)&&dailyRemaining(data.profile)<=0)throw Error('Đã hết lượt miễn phí hôm nay.');data.profile=demoAction(data.profile,kind)}
 data.journal.unshift({label,at:new Date().toISOString()});data.journal=data.journal.slice(0,100);save();lastUpdate=label;render();$('message').textContent=persisted?'Đã ghi nhận: '+label+'.':'Đã ghi nhận tạm thời; trình duyệt không lưu được.';
 if(engine)engine.effect(kind);if(kind==='bell')playBell();
 const e=$('map-effect'),loc=LOCATIONS.find(x=>x.id===place);e.style.left=loc.x+'%';e.style.top=loc.y+'%';e.textContent=label.split(' ')[0];e.classList.remove('animate');void e.offsetWidth;e.classList.add('animate');
 }catch(e){render();$('message').textContent=e.message}
}
for(const loc of LOCATIONS){for(const target of ['spots','places']){const b=document.createElement('button');b.type='button';b.dataset.place=loc.id;b.setAttribute('aria-label',loc.label);b.title=loc.label;b.textContent=target==='spots'?loc.emoji:loc.emoji+' '+loc.label;if(target==='spots'){b.className='spot';b.style.left=loc.x+'%';b.style.top=loc.y+'%'}b.onclick=()=>{choose(loc.id);if(engine)engine.go(loc.id)};$(target).append(b)}}
function drawAvatars(){$('avatars').replaceChildren(...AVATARS.map(a=>{const b=document.createElement('button');b.type='button';b.textContent=a;b.setAttribute('aria-label','Nhân vật '+(AVATARS.indexOf(a)+1));b.setAttribute('aria-pressed',String(a===draftAvatar));b.onclick=()=>{draftAvatar=a;drawAvatars()};return b}))}
$('edit').onclick=()=>{$('nickname').value=data.profile.name;draftAvatar=data.profile.avatar;$('robe').value=data.profile.robe||'#397d73';drawAvatars();$('profile-dialog').showModal()};
$('cancel').onclick=()=>$('profile-dialog').close();$('profile-form').onsubmit=e=>{e.preventDefault();const name=$('nickname').value.trim();if(!name)return;refreshFromStorage();data.profile.name=name;data.profile.avatar=draftAvatar;data.profile.robe=$('robe').value;save();render();$('profile-dialog').close()};
window.addEventListener('storage',e=>{if(e.key===key){if(e.newValue===null)data=fresh();else refreshFromStorage();render()}});
function resume(){if(document.visibilityState==='visible'){refreshFromStorage();markDay();render()}}document.addEventListener('visibilitychange',resume);setInterval(()=>{if(vnDay()!==day)resume()},30000);markDay();render();

try{
 for(const loc of LOCATIONS){const el=document.createElement('button');el.type='button';el.className='world-label';el.dataset.site=loc.id;el.textContent=loc.emoji+' '+loc.label;el.onclick=()=>{choose(loc.id);engine.go(loc.id)};$('worldLabels').append(el)}
 $('game3d').hidden=false;
 engine=startWorld($('gameCanvas'),{appearance:()=>data.profile,onNear:id=>{if(id){choose(id);$('gameStatus').textContent='Đã tới '+LOCATIONS.find(l=>l.id===id).label+'.'}else drawPlace();$('nearAction').textContent=id?'Tương tác · E':''},onInteract:id=>{choose(id);const b=$('actions').querySelector('button:not(:disabled)');if(b)b.click()},onStatus:msg=>$('gameStatus').textContent=msg});
 $('world').hidden=true;drawPlace();
}catch(e){$('game3d').hidden=true;$('gameStatus').textContent='Thiết bị không mở được 3D. Bạn vẫn có thể chơi trên bản đồ 2D.'}

function playBell(){
 try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C();ctx.resume().then(()=>{for(const [f,v] of [[220,.11],[442,.055],[658,.026],[913,.018]]){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(v,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+2.6);o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+2.7)}setTimeout(()=>ctx.close(),3000)}).catch(()=>ctx.close())}catch{}
}
