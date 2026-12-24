import {settings} from './cloud.js?v=5.5';
// Âm thanh tự tạo bằng Web Audio, không cần file.
let ctx,on=true;
try{on=localStorage.getItem('anlac-sfx')!=='0'}catch{}
export const sfxOn=()=>on;
export function toggleSfx(){on=!on;try{localStorage.setItem('anlac-sfx',on?'1':'0')}catch{}return on}
let out,files={};
function setup(){ctx=new AudioContext();out=ctx.createGain();out.connect(ctx.destination);
 // Tiếng vang của gian điện.
 const n=ctx.sampleRate*2.5|0,ir=ctx.createBuffer(2,n,ctx.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3}
 const rev=ctx.createConvolver(),wet=ctx.createGain();rev.buffer=ir;wet.gain.value=.25;out.connect(rev).connect(wet).connect(ctx.destination)}
function tone(f,at,dur,vol,to=f,attack=.006){const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+at;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+attack);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(out);o.start(t);o.stop(t+dur)}
function noise(at,dur,vol,freq,type='bandpass'){const n=ctx.sampleRate*dur|0,buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2;const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain();s.buffer=buf;f.type=type;f.frequency.value=freq;v.gain.value=vol;s.connect(f).connect(v).connect(out);s.start(ctx.currentTime+at)}
// Chuông đồng: nhiều bội âm lệch nhau, hơi "rung".
function strike(f,at,vol,dur){for(const [r,a] of [[.5,.5],[1,1],[1.006,.7],[2.01,.45],[2.76,.3],[5.4,.12]])tone(f*r,at,dur/Math.sqrt(r),vol*a);noise(at,.05,vol,3000)}
const drop=(at,f)=>tone(f,at,.09,.08,f*2.4);
const SOUNDS={
 incense(){noise(0,.6,.12,5000,'highpass');[0,1.3,2.6].forEach(t=>strike(523,t+.4,.09,3))},
 bell(){strike(110,0,.2,9)},
 mo(){for(let i=0;i<5;i++){const t=i*.55-i*i*.02;tone(420,t,.14,.3,330,.002);noise(t,.04,.25,1100)}},
 fish(){noise(0,.5,.7,900,'lowpass');noise(.05,.35,.25,3500);for(let i=0;i<9;i++)drop(.25+i*.13+Math.random()*.08,420+Math.random()*700)},
 tree(){noise(0,.3,.3,400,'lowpass');noise(.3,.7,.15,3200);SOUNDS.bird()},
 bird(){const f=2300+Math.random()*900;for(let i=0;i<4;i++)tone(f,i*.13,.09,.035,f*(i%2?.75:1.35))},
 wish(){for(let i=0;i<7;i++)strike(1050+Math.random()*900,i*.17,.025,2)},
 visit(){[392,523,659].forEach((f,i)=>strike(f,i*.3,.06,2.5))},
 launch(){tone(500+Math.random()*200,0,.55,.035,1600,.08);noise(0,.4,.05,2500,'highpass')},
 // Nổ: tiếng trầm dội + tiếng bung + lách tách tàn lửa.
 boom(){const f=90+Math.random()*50;tone(f,0,.9,.5,32,.004);noise(0,.8,.9,650,'lowpass');noise(0,.12,.5,1800);for(let i=0;i<14;i++)noise(.18+Math.random()*.9,.035,.08+Math.random()*.12,4000,'highpass')},
 door(){noise(0,1.8,.5,260,'lowpass');tone(95,0,1.7,.07,55,.3);noise(1.7,.3,.8,180,'lowpass');strike(196,1.9,.08,5)}
};
// Có file assets/anlac/audio/<tên>.mp3 (bản thu thật) thì dùng file đó.
export function sfx(kind){if(!on||!settings.features.sound)return;try{if(!ctx)setup();ctx.resume();if(!SOUNDS[kind])kind='visit';
 const synth=()=>SOUNDS[kind]();if(files[kind]===false)return synth();
 synth()}catch{}}
// Tiếng chim thỉnh thoảng trong vườn, sau khi người chơi đã tương tác.
setInterval(()=>{if(on&&settings.features.sound&&ctx&&!document.hidden&&!document.querySelector('#hall[open],#church-hall[open]'))SOUNDS.bird()},9000);
const WISHES=['Chúc gia đình bạn thân tâm an lạc, vạn sự cát tường.','Chúc ông bà, cha mẹ nhiều sức khỏe, sống lâu vui vẻ.','Chúc nhà mình trên thuận dưới hòa, ấm êm hạnh phúc.','Chúc bạn công việc hanh thông, lòng luôn nhẹ nhàng.','Chúc các cháu chăm ngoan, học hành tiến tới.','Chúc cư dân Ecohome xóm giềng thuận hòa, bình an.','Mong bạn gieo điều lành, gặp nhiều duyên tốt.','Chúc một ngày bớt lo toan, thêm nụ cười.','Cầu cho mưa thuận gió hòa, quốc thái dân an.','Mong những người bạn thương luôn được bình an.'];
let last=-1;
let custom=[];
export function setWishes(w){custom=Array.isArray(w)?w.filter(Boolean):[]}
export function blessing(){if(custom.length)return custom[Math.random()*custom.length|0];let i;do i=Math.random()*WISHES.length|0;while(i===last);last=i;return WISHES[i]}
let timer;
export function toast(text){let e=document.getElementById('bless');if(!e){e=Object.assign(document.createElement('div'),{id:'bless'});e.setAttribute('role','status');document.body.append(e)}e.textContent='🪷 '+text;e.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('show'),6000)}
