// Âm thanh tự tạo bằng Web Audio, không cần file.
let ctx,on=true;
try{on=localStorage.getItem('anlac-sfx')!=='0'}catch{}
export const sfxOn=()=>on;
export function toggleSfx(){on=!on;try{localStorage.setItem('anlac-sfx',on?'1':'0')}catch{}return on}
function tone(f,at,dur,vol,type='sine',to=f){const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+.02);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+dur)}
function noise(at,dur,vol,freq){const n=ctx.sampleRate*dur|0,buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2;const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain();s.buffer=buf;f.type='bandpass';f.frequency.value=freq;v.gain.value=vol;s.connect(f).connect(v).connect(ctx.destination);s.start(ctx.currentTime+at)}
const SOUNDS={
 incense(){for(let i=0;i<3;i++){tone(523,i*.9,2.2,.12);tone(1409,i*.9,1.2,.03)}},
 bell(){tone(130,0,6,.22);tone(196,0,5,.1);tone(355,0,3,.05)},
 fish(){for(let i=0;i<4;i++){noise(i*.22,.3,.5,900+i*250);tone(500+i*90,i*.22+.05,.16,.07,'sine',1100)}},
 tree(){noise(0,.5,.25,2500);[392,494,587,784].forEach((f,i)=>tone(f,i*.12,.6,.09,'triangle'))},
 wish(){[659,784,988,1175,1319].forEach((f,i)=>tone(f,i*.14,1.4,.06))},
 visit(){[440,554,659].forEach((f,i)=>tone(f,i*.16,.7,.09,'triangle'))},
 door(){noise(0,1.8,.35,220);tone(90,0,1.6,.08,'sawtooth',60);tone(196,1.6,4,.1)}
};
export function sfx(kind){if(!on)return;try{ctx??=new AudioContext();ctx.resume();SOUNDS[kind]?.()}catch{}}
const WISHES=['Chúc gia đình bạn thân tâm an lạc, vạn sự cát tường.','Chúc ông bà, cha mẹ nhiều sức khỏe, sống lâu vui vẻ.','Chúc nhà mình trên thuận dưới hòa, ấm êm hạnh phúc.','Chúc bạn công việc hanh thông, lòng luôn nhẹ nhàng.','Chúc các cháu chăm ngoan, học hành tiến tới.','Chúc cư dân Ecohome xóm giềng thuận hòa, bình an.','Mong bạn gieo điều lành, gặp nhiều duyên tốt.','Chúc một ngày bớt lo toan, thêm nụ cười.','Cầu cho mưa thuận gió hòa, quốc thái dân an.','Mong những người bạn thương luôn được bình an.'];
let last=-1;
export function blessing(){let i;do i=Math.random()*WISHES.length|0;while(i===last);last=i;return WISHES[i]}
let timer;
export function toast(text){let e=document.getElementById('bless');if(!e){e=Object.assign(document.createElement('div'),{id:'bless'});e.setAttribute('role','status');document.body.append(e)}e.textContent='🪷 '+text;e.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('show'),6000)}
