// Pure simulation helpers; coordinates match the 1672x941 world artwork.
export const PREVIEW_MS=90000;
export const effectiveMode=(mode,expires,now,editing=false)=>mode!=='auto'&&!editing&&now>=expires?'auto':mode;
export const TOUR_NODES=['plaza',...Array.from({length:28},(_,i)=>'road'+i),'road0','plaza'];
export function tourRoute(nodes){return TOUR_NODES.slice(1).map(k=>[...nodes[k]])}
export const wheelPhase=distance=>distance/11;
const mix=(a,b,t)=>a+(b-a)*t;
export const RELEASE_LIFETIME=42;
export function createReleaseBatch(now,random=Math.random){
 return Array.from({length:7},(_,i)=>{
  const phase=random()*Math.PI*2,rx=75+random()*58,ry=45+random()*36,cx=1250,cy=630;
  return {start:now+i*.18,flight:.7+random()*.28,phase,rx,ry,cx,cy,
   speed:.22+random()*.15,dir:i%2?1:-1,scale:.65+random()*.32,palette:i%6,origin:[1080+i*2,710]};
 });
}
export function sampleFish(f,now){
 const age=now-f.start;if(age<0||age>RELEASE_LIFETIME)return null;
 const orbit=(t)=>[f.cx+Math.cos(t)*f.rx,f.cy+Math.sin(t)*f.ry];
 const impact=orbit(f.phase),swim=age-f.flight;
 if(swim<0){const p=age/f.flight,dx=impact[0]-f.origin[0],dy=impact[1]-f.origin[1];
  return {x:mix(f.origin[0],impact[0],p),y:mix(f.origin[1],impact[1],p)-Math.sin(p*Math.PI)*55,
   angle:Math.atan2(dy-Math.cos(p*Math.PI)*55*Math.PI,dx),alpha:1,water:false,impact,swim};
 }
 const u=f.phase+swim*f.speed*f.dir,[x,y]=orbit(u);
 return {x,y,angle:Math.atan2(Math.cos(u)*f.ry*f.dir,-Math.sin(u)*f.rx*f.dir),alpha:Math.min(1,(RELEASE_LIFETIME-age)/4),water:true,impact,swim};
}

// Sinh hoạt của cư dân (NPC) theo địa điểm và giờ trong ngày
export const NPC_SPOTS=[
 {node:'temple',pose:'incense',say:'Cầu cho cả nhà bình an 🙏'},
 {node:'bell',pose:'bell',say:'Boong… 🔔'},
 {node:'garden',pose:'petal',say:'Tưới hoa chút nè 🌱'},
 {node:'lotus',pose:'heart',say:'Sen thơm quá 🪷'},
 {node:'dock',pose:'fish',say:'Cá ơi, ăn nè 🐟'},
 {node:'plaza',pose:'exercise',say:'Vươn vai cho khỏe 💪'}
];
export const NPC_SPEED={'Bé gái':58,'Bé trai':66,'Ông':28,'Bà':26,'Chàng trai':46,'Thiếu nữ':40};
const NPC_TALK={
 dawn:['Chào buổi sáng 🌅','Đi tập thể dục không?','Sáng nay mát ghê!'],
 day:['Nắng lên đẹp quá ☀️','Chào hàng xóm 👋','Ghé hồ sen đi!'],
 dusk:['Chiều mát, đi dạo thôi 🌇','Sắp lên đèn rồi!','Nhà mình ăn cơm chưa?'],
 night:['Đèn đẹp quá ✨','Trăng sáng ghê 🌙','Chúc ngủ ngon nha']
};
export const npcTalk=(phase,i)=>{const list=NPC_TALK[phase]||NPC_TALK.day;return list[i%list.length]};
export const npcResting=(who,label)=>label==='Đêm khuya'&&['Bé gái','Bé trai','Ông','Bà'].includes(who);
