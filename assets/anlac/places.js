// Thanh chỉ đường theo chú thích bản đồ + thẻ liên kết của nhân vật.
export const PLACES_BAR=[ // [biểu tượng, tên, điểm đến, x chú thích trên ảnh]
['🏢','B1–B5','home',65],['🏘️','Liền kề','home',143],['⛪','Nhà thờ','church',210],['🛕','Chùa','temple',273],['☕','Café 17H','cafe',345],['🔥','Lư hóa','lava',408],['🏓','Pickleball','pickle',470],['⛲','Hồ','dock',543],['🏊','Hồ bơi','arch',610],['👥','Sinh hoạt','arch',673],['🛝','Sân chơi','west3',742],['🅿️','Bãi xe','parkLane',812]];
export const legendHit=(p)=>{const x=p[0]*1619/1672,y=p[1]*971/941;return y>825&&y<930?PLACES_BAR.find(i=>Math.abs(i[3]-x)<33):null};
export function createPlaces(stage,go){
 const doc=globalThis.document;
 if(!stage?.appendChild||!doc?.createElement)return {card(){}};
 const el=(tag,props)=>Object.assign(doc.createElement(tag),props);
 const bar=el('div',{id:'place-bar',hidden:true}),toggle=el('button',{type:'button',id:'place-toggle',textContent:'🧭 Chỉ đường'}),card=el('div',{id:'place-card',hidden:true});
 toggle.onclick=()=>{bar.hidden=!bar.hidden};
 for(const [icon,name,key] of PLACES_BAR){const b=el('button',{type:'button',textContent:icon+' '+name});b.onclick=()=>{bar.hidden=true;go(key)};bar.appendChild(b)}
 stage.appendChild(toggle);stage.appendChild(bar);stage.appendChild(card);
 return {card(c){
  card.textContent='';card.hidden=false;
  card.appendChild(el('strong',{textContent:c.name}));
  if(c.link)card.appendChild(el('a',{href:c.link,target:'_blank',rel:'noopener noreferrer',textContent:'Mở trang ↗'}));
  const x=el('button',{type:'button',textContent:'Đóng'});x.onclick=()=>{card.hidden=true};card.appendChild(x);
 }};
}
