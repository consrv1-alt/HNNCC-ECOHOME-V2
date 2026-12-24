// Nameplates above the avatar, independent of its facing direction.
export function nameplateAnchor(actor,scale,onBike=false){
 return [actor.p[0],actor.p[1]-scale*(108+(onBike?14:0))];
}
export function labelText(name,measure,maxWidth){
 const full=String(name||'Cư dân An Lạc').trim().normalize('NFC')||'Cư dân An Lạc';
 if(measure(full)<=maxWidth)return full;
 const chars=Array.from(full);
 while(chars.length&&measure(chars.join('')+'…')>maxWidth)chars.pop();
 return chars.join('')+'…';
}
export function drawNameplate(g,anchor,name,{own=false,zoom=1,level=1,rank=null}={}){
 const unit=Math.min(3,Math.max(1,.92/Math.max(.1,zoom)));
 const [x,y]=anchor;
 g.save();g.font=`600 ${13*unit}px system-ui, sans-serif`;
 const dot=own?0:12*unit,px=9*unit,h=23*unit;
 const title=labelText('LV.'+(level||1)+' · '+name,t=>g.measureText(t).width,145*unit);
 const w=g.measureText(title).width+px*2+dot;
 const left=x-w/2,top=y-h;
 g.fillStyle=own?'rgba(17,61,49,.94)':'rgba(18,36,44,.92)';
 g.beginPath();g.roundRect(left,top,w,h,7*unit);g.fill();
 g.strokeStyle=own?'#ffe19b':'#90d8bf';g.lineWidth=1.2*unit;g.stroke();
 // Tiny pointer connects the label to its character.
 g.beginPath();g.moveTo(x-3*unit,y);g.lineTo(x,y+4*unit);g.lineTo(x+3*unit,y);g.closePath();g.fill();
 if(!own){g.fillStyle='#61e6ae';g.beginPath();g.arc(left+px+3*unit,top+h/2,3*unit,0,Math.PI*2);g.fill();}
 g.fillStyle=own?'#fff5d6':'#f3fff9';g.textAlign='left';g.textBaseline='middle';
 g.fillText(title,left+px+dot,top+h/2);
 let rankTop=top;
 if(rank){g.font=`700 ${11*unit}px system-ui, sans-serif`;const caption=labelText(rank.icon+' '+rank.title,t=>g.measureText(t).width,155*unit),rw=g.measureText(caption).width+16*unit,rh=19*unit;rankTop=top-rh-3*unit;
  g.fillStyle='#241e17ee';g.beginPath();g.roundRect(x-rw/2,rankTop,rw,rh,6*unit);g.fill();g.strokeStyle=rank.color;g.stroke();g.fillStyle=rank.color;g.textAlign='center';g.fillText(caption,x,rankTop+rh/2)}
 g.restore();
 return {left,top:rankTop,width:w,height:y-rankTop};
}
