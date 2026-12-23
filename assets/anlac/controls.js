// Di chuyển dọc mạng đường, không nhảy sang đường gần đó qua hồ hay tường.
export function walkDirection(nodes,edges,position,dx,dy,distance){
 const mag=Math.hypot(dx,dy);if(!mag||distance<=0)return [...position];
 dx/=mag;dy/=mag;let p=[...position],remaining=distance;
 for(let i=0;i<12&&remaining>1e-6;i++){
  let best=null;
  for(const [u,v] of edges){
   const a=nodes[u],b=nodes[v],vx=b[0]-a[0],vy=b[1]-a[1],len2=vx*vx+vy*vy;if(!len2)continue;
   const t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/len2));
   const q=[a[0]+t*vx,a[1]+t*vy];if(Math.hypot(q[0]-p[0],q[1]-p[1])>1e-5)continue;
   for(const end of [a,b]){
    const ex=end[0]-q[0],ey=end[1]-q[1],len=Math.hypot(ex,ey);if(len<1e-6)continue;
    const score=(ex*dx+ey*dy)/len;
    if(score>0.12&&(!best||score>best.score+1e-8))best={q,ex,ey,len,score,end};
   }
  }
  if(!best)break;
  const step=Math.min(remaining,best.len);p=step===best.len?[...best.end]:[best.q[0]+best.ex/best.len*step,best.q[1]+best.ey/best.len*step];remaining-=step;
 }
 return p;
}
