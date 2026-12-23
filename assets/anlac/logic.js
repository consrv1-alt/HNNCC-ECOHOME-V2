export const PACKS = [
 {id:'huong5', name:'5 nén hương ảo', kind:'incense', qty:5, price:5000, emoji:'🪔'},
 {id:'ca5', name:'5 cá ảo', kind:'fish', qty:5, price:5000, emoji:'🐟'},
 {id:'huong20', name:'20 nén hương ảo', kind:'incense', qty:20, price:15000, emoji:'🪔'},
 {id:'ca20', name:'20 cá ảo', kind:'fish', qty:20, price:15000, emoji:'🐠'}
];
export const AVATARS=['👨','👩','👦','👧','👴','👵'];
export let DAILY_LIMIT=10;
export function setDailyLimit(n){if(Number.isInteger(n)&&n>=1&&n<=100)DAILY_LIMIT=n}
export function vnDay(now=new Date()) {return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
export function dailyRemaining(p,now=new Date()){return Math.max(0,DAILY_LIMIT-(p.free_day===vnDay(now)?(p.free_used||0):0))}
export function initialProfile(name,avatar){return {name,avatar,free_day:vnDay(),free_used:0,incense:0,fish:0,incense_total:0,fish_total:0,visits:0,trees:0}}
export function demoAction(p,kind,now=new Date()){
 let n={...p};if(n.free_day!==vnDay(now)){n.free_day=vnDay(now);n.free_used=0}
 if(kind==='visit'){n.visits++;return n}
 if(kind==='tree'){n.trees++;return n}
 if(!['incense','fish'].includes(kind))throw Error('Hoạt động không hợp lệ')
 if(n.free_used<DAILY_LIMIT)n.free_used++;
 else if(n[kind]>0)n[kind]--;
 else throw Error('Đã hết lượt miễn phí và vật phẩm. Hẹn bạn ngày mai hoặc ghé cửa hàng.')
 n[kind+'_total']++;return n
}
export const LOCATIONS=[
 {id:'home',label:'Khu cư dân',emoji:'🏡',x:29,y:80},
 {id:'temple',label:'Chùa An Lạc',emoji:'🛕',x:64,y:36},
 {id:'fish',label:'Bến thả cá',emoji:'🐟',x:62,y:75},
 {id:'garden',label:'Vườn an lạc',emoji:'🌱',x:47,y:67},
 {id:'bridge',label:'Cầu vọng cảnh',emoji:'🌉',x:77,y:40},
 {id:'bell',label:'Gác chuông',emoji:'🔔',x:57,y:20}
];
