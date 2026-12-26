// Đàn gà của Bà Tuyền: chạy theo lối đi; chạm vào gà để đuổi bắt, nhận Phước.
export function createChickens({N,E,count=5,random=Math.random}){
 const ok=k=>N[k]&&!/^(road|church|park)/.test(k),adj={};
 for(const [a,b] of E)if(ok(a)&&ok(b)){(adj[a]??=[]).push(b);(adj[b]??=[]).push(a)}
 const keys=Object.keys(adj),pick=a=>a[random()*a.length|0];
 const spawn=(c={},k=keys.includes('garden')?'garden':keys[0])=>Object.assign(c,{p:[...N[k]],to:pick(adj[k]),away:0,flip:false});
 const list=keys.length?Array.from({length:count},()=>spawn({},pick(keys))):[];
 return {list,
  at:p=>list.find(c=>!c.away&&Math.hypot(c.p[0]-p[0],c.p[1]-10-p[1])<30),
  catch(c){c.away=20},
  update(dt,target){for(const c of list){
   if(c.away){c.away-=dt;if(c.away<=0)spawn(c);continue}
   const [x,y]=N[c.to],dx=x-c.p[0],dy=y-c.p[1],d=Math.hypot(dx,dy),step=(c===target?28:52)*dt;
   if(d<=step){c.p=[x,y];c.to=pick(adj[c.to])}else{c.p[0]+=dx/d*step;c.p[1]+=dy/d*step;c.flip=dx<0}
  }},
  draw(g,t,target){for(const [i,c] of list.entries()){if(c.away)continue;
   const hop=Math.abs(Math.sin(t*9+i))*4;g.save();g.translate(c.p[0],c.p[1]-hop);g.scale(c.flip?-1:1,1);
   g.strokeStyle='#5a3a16';g.lineWidth=1.2;g.fillStyle=i%2?'#fff4d6':'#e59a3c';
   g.beginPath();g.ellipse(0,-9,11,8,0,0,7);g.fill();g.stroke();g.beginPath();g.arc(9,-18,6,0,7);g.fill();g.stroke();
   g.fillStyle='#d8362a';g.beginPath();g.arc(9,-25,2.8,0,7);g.fill();g.fillStyle='#ffb000';g.beginPath();g.moveTo(14,-19);g.lineTo(21,-17);g.lineTo(14,-15);g.fill();
   g.fillStyle='#222';g.fillRect(10,-20,2,2);g.beginPath();g.moveTo(-3,-2);g.lineTo(-3,hop+1);g.moveTo(3,-2);g.lineTo(3,hop+1);g.stroke();g.restore();
   if(c===target){g.font='bold 13px system-ui';g.textAlign='center';g.fillStyle='#d8362a';g.fillText('Cục tác! 🐔',c.p[0],c.p[1]-34)}}}
 };
}
