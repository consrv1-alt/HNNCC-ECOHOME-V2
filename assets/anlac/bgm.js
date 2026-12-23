import {settings} from './cloud.js?v=4.2';
let wanted=true,unlocked=false,inside=false,ctx,loop,audio,version=0,signature='';
try{wanted=localStorage.getItem('anlac-bgm')!=='off'}catch{}
const button=()=>document.getElementById('bgm');
function status(on,label){const b=button();if(!b)return;b.textContent=on?'♫':'♪';b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(on));}
function stop(){version++;clearInterval(loop);audio?.pause();ctx?.suspend().catch(()=>{});status(false,'Bật nhạc nền')}
function note(f,at,d,volume){const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+at;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.4);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d)}
async function play(){stop();if(!wanted||!unlocked||inside||document.hidden||!settings.features.bgm)return;const id=version;try{
 if(settings.bgm_url){if(!audio||audio.dataset.source!==settings.bgm_url){audio=new Audio(settings.bgm_url);audio.dataset.source=settings.bgm_url;audio.loop=true;audio.volume=.28}await audio.play();}
 else{ctx??=new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();if(id!==version)return;let i=0;const melody=[261.63,329.63,392,440,392,329.63,293.66,261.63];const tick=()=>{note(melody[i%8],0,3.6,.045);if(i%4===0)note(i%8===0?130.81:146.83,0,5,.025);i++};tick();loop=setInterval(tick,2600)}
 if(id===version)status(true,'Tắt nhạc nền');
 }catch{if(id===version)status(false,'Chạm để thử phát nhạc nền')}}
export function initBgm(){button().onclick=()=>{wanted=!unlocked||button().getAttribute('aria-pressed')!=='true';unlocked=true;try{localStorage.setItem('anlac-bgm',wanted?'on':'off')}catch{}play()};document.getElementById('stage').addEventListener('pointerdown',e=>{if(!unlocked&&!e.target.closest('#bgm')){unlocked=true;play()}});document.addEventListener('visibilitychange',()=>play());syncBgm()}
export function syncBgm(){button().hidden=!settings.features.bgm;const next=JSON.stringify([settings.features.bgm,settings.bgm_url]);if(next!==signature){signature=next;play()}}
export function setHallMusicMode(yes){inside=yes;play()}
