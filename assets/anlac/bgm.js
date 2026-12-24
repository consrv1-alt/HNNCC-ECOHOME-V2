import {settings} from './cloud.js?v=5.3';
let wanted=true,unlocked=false,inside=false,audio,version=0,signature='';
try{wanted=localStorage.getItem('anlac-bgm')!=='off'}catch{}
const button=()=>document.getElementById('bgm');
function status(on,label){const b=button();if(!b)return;b.textContent=on?'♫':'♪';b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(on));}
function stop(){version++;audio?.pause();status(false,'Bật nhạc nền')}
async function play(){stop();if(!wanted||!unlocked||inside||document.hidden||!settings.features.bgm)return;const id=version;let track;try{
 if(settings.bgm_url){if(!audio||audio.dataset.source!==settings.bgm_url){audio=new Audio(settings.bgm_url);audio.dataset.source=settings.bgm_url;audio.loop=true;audio.volume=.28}track=audio;await track.play();}
 else{status(false,'Chưa có tệp nhạc nền');return}
 if(id===version)status(true,'Tắt nhạc nền');else if(track!==audio||inside||!wanted||document.hidden||!settings.features.bgm)track?.pause();
 }catch{if(id===version)status(false,'Chạm để thử phát nhạc nền')}}
export function initBgm(){button().onclick=()=>{wanted=!unlocked||button().getAttribute('aria-pressed')!=='true';unlocked=true;try{localStorage.setItem('anlac-bgm',wanted?'on':'off')}catch{}play()};document.getElementById('stage').addEventListener('pointerdown',e=>{if(!unlocked&&!e.target.closest('#bgm')){unlocked=true;play()}});document.addEventListener('visibilitychange',()=>play());syncBgm()}
export function syncBgm(){button().hidden=!settings.features.bgm;const next=JSON.stringify([settings.features.bgm,settings.bgm_url]);if(next!==signature){signature=next;play()}}
export function setHallMusicMode(yes){inside=yes;play()}
