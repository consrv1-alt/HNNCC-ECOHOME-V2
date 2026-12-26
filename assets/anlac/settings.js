export const PLACES={church:'Nhà thờ Ecohome',home:'Khu cư dân',temple:'Chùa An Lạc',fish:'Bến thả cá',garden:'Vườn an lạc',bridge:'Cầu vọng cảnh',bell:'Gác chuông'};
export const FEATURES={church:'Thăm nhà thờ',church_hall:'Vào cung thánh nhà thờ',church_music:'Âm thanh nhà thờ',prayer:'Cầu nguyện',candle:'Thắp nến ảo',visit:'Ghé thăm',incense:'Thắp hương',fish:'Thả cá',tree:'Trồng cây',wish:'Gửi lời chúc',bell:'Gõ chuông',hall:'Chính điện',music:'Nhạc chính điện',bgm:'Nhạc nền game',sound:'Âm thanh',mo:'Gõ mõ',fireworks:'Pháo hoa Tết (mô phỏng)',fireworks_auto:'Tự mở màn pháo hoa buổi tối (chỉ bật trong dịp lễ)'};
export const SOUNDS=['visit','incense','fish','tree','wish','bell','mo','bird','door'];
export const EFFECTS={none:'Không',hearts:'Trái tim',sparkle:'Lấp lánh',ring:'Vòng sáng'};
export const NOTICE='Khu vực được bảo vệ 24/7. Vui lòng xuất trình giấy tờ.';
export const CHARACTERS={tuyen:{name:'Bà Tuyền',effect:'none',link:''},guard:{name:'Chú Lộc BV',effect:'none',link:''},pickle:{name:'HLV Pickleball',effect:'sparkle',link:'https://www.ecohome.id.vn/clb-pickleball-ecohome-nh%C6%A1n-b%C3%ACnh'},cafe:{name:'Chủ quán Café 17H',effect:'hearts',link:'https://www.ecohomenhonbinh.online/'}};
const people=v=>Object.fromEntries(Object.entries(CHARACTERS).map(([k,d])=>{const x=v?.[k]??d;return [k,{name:str(x.name,40)||d.name,effect:Object.hasOwn(EFFECTS,x.effect)?x.effect:d.effect,link:url(x.link??d.link)}]}));
export const defaults=()=>({title:'An Lạc mỗi ngày',notice:'',daily_limit:10,icon_fade:75,guard_notice:NOTICE,characters:people(),wishes:[],show_journal:true,google_login:false,auto_approve:true,chat_enabled:true,hall_url:'',music_url:'',bgm_url:'',church_hall_url:'',church_music_url:'',led_map_version:'',led_strips:[],features:Object.fromEntries(Object.keys(FEATURES).map(k=>[k,k!=='fireworks_auto'])),activities:[]});
const str=(v,max)=>String(v??'').trim().slice(0,max);
function url(v){v=str(v,1200);if(!v)return '';let u;try{u=new URL(v)}catch{throw Error('Link tệp phải là HTTPS')};if(u.protocol!=='https:'||u.username||u.password)throw Error('Link tệp phải là HTTPS');return u.href}
export function validateLedStrips(input){
 if(input===undefined||input===null||input==='')return [];
 if(!Array.isArray(input)||input.length>40)throw Error('Tối đa 40 dải LED viền chung cư');
 return input.map(s=>{
  if(!s||typeof s!=='object'||!Array.isArray(s.points)||s.points.length<2||s.points.length>30)throw Error('Mỗi dải LED cần từ 2 đến 30 điểm tọa độ');
  const color=typeof s.color==='string'&&/^#[0-9a-fA-F]{6}$/.test(s.color)?s.color:'#ffd875';
  const width=Math.max(1.5,Math.min(6,Number(s.width)||2.8));
  const points=s.points.map(pt=>{
   if(!Array.isArray(pt)||pt.length!==2)throw Error('Tọa độ LED phải là mảng [x, y]');
   const x=Math.round(Number(pt[0])),y=Math.round(Number(pt[1]));
   if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1672||y<0||y>941)throw Error('Tọa độ LED vượt ngoài bản đồ 1672×941');
   return [x,y];
  });
  return {color,width,chase:s.chase!==false,points};
 });
}
export function validate(input={}){const d=defaults(),n=Number(input.daily_limit??10);if(!Number.isInteger(n)||n<1||n>100)throw Error('Lượt mỗi ngày phải từ 1 đến 100');const list=input.activities??[];if(!Array.isArray(list)||list.length>60)throw Error('Tối đa 60 hoạt động');const ids=new Set();const activities=list.map(x=>{const id=str(x.id,80),label=str(x.label,100);if(!/^[a-zA-Z0-9_-]+$/.test(id)||ids.has(id)||!label||!Object.hasOwn(PLACES,x.place))throw Error('Hoạt động không hợp lệ hoặc trùng mã');ids.add(id);return {id,label,emoji:str(x.emoji,12)||'🪷',place:x.place,message:str(x.message,500),sound:SOUNDS.includes(x.sound)?x.sound:'wish',enabled:x.enabled!==false,residents_only:x.residents_only===true,sort:Math.min(9999,Math.max(0,Number(x.sort)||0))}}).sort((a,b)=>a.sort-b.sort);return {...d,title:str(input.title,120)||d.title,notice:str(input.notice,1000),daily_limit:n,guard_notice:str(input.guard_notice,300)||NOTICE,characters:people(input.characters),icon_fade:Math.min(90,Math.max(0,Math.round(Number.isFinite(Number(input.icon_fade??75))?Number(input.icon_fade??75):75))),wishes:Array.isArray(input.wishes)?input.wishes.slice(0,50).map(x=>str(x,240)).filter(Boolean):[],show_journal:input.show_journal!==false,google_login:input.google_login===true,auto_approve:input.auto_approve!==false,chat_enabled:input.chat_enabled!==false,hall_url:url(input.hall_url),music_url:url(input.music_url),bgm_url:url(input.bgm_url),church_hall_url:url(input.church_hall_url),church_music_url:url(input.church_music_url),led_map_version:['eco-v53','church-v5'].includes(input.led_map_version)?input.led_map_version:'',led_strips:validateLedStrips(input.led_strips),features:Object.fromEntries(Object.keys(FEATURES).map(k=>[k,typeof input.features?.[k]==='boolean'?input.features[k]:d.features[k]])),activities}}
export const visible=(config,approved=false)=>({...config,activities:config.activities.filter(x=>x.enabled&&(!x.residents_only||approved))});
