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
 else throw Error('Đã hết lượt miễn phí hôm nay. Hẹn bạn ngày mai.')
 n[kind+'_total']++;return n
}
export const LOCATIONS=[
 {id:'church',label:'Nhà thờ Ecohome',emoji:'⛪',x:18,y:44},
 {id:'home',label:'Khu cư dân',emoji:'🏡',x:49,y:69},
 {id:'temple',label:'Chùa An Lạc',emoji:'🛕',x:77,y:29},
 {id:'fish',label:'Bến thả cá',emoji:'🐟',x:72,y:64},
 {id:'garden',label:'Vườn an lạc',emoji:'🌱',x:58,y:66},
 {id:'bridge',label:'Cầu vọng cảnh',emoji:'🌉',x:80,y:39},
 {id:'bell',label:'Gác chuông',emoji:'🔔',x:66,y:28}
];
