/* ECOHOME: curated theme palettes. Shared by browser and API validation. */
(function(root){
 const palettes=Object.freeze({
  eco:['Ecohome mặc định','#103f35','#0c6450','#08765a','#e1f2eb','#f4f7f6',''],
  spring:['Mùa xuân • xanh non','#184b36','#347947','#24713c','#e8f4e4','#f5f9f3','Chào mùa xuân – cùng vun đắp cộng đồng xanh.'],
  tet:['Tết • đỏ và vàng','#831e2b','#b33b2c','#a02532','#fff1dc','#fff9f0','Chúc Quý cư dân năm mới an khang, hạnh phúc!'],
  lavender:['Tháng 3 • tím hoa','#49336f','#7656a2','#68438c','#f1eafa','#faf7fd',''],
  blossom:['Tháng 4 • hoa nở','#803b56','#ad5073','#953e62','#fae9f0','#fff8fa',''],
  ocean:['Mùa hè • biển xanh','#10466e','#087c98','#15638b','#e3f3fa','#f3f9fb','Cùng giữ không gian sống xanh, sạch, đẹp.'],
  sunlight:['Nắng hè • vàng ấm','#735018','#a66b17','#885911','#fff0d4','#fffbf2',''],
  jade:['Tháng 7 • xanh ngọc','#10534c','#238977','#147367','#e0f5ed','#f1faf7',''],
  autumn:['Mùa thu • cam đất','#793b25','#a85a31','#934626','#fbece1','#fff9f3',''],
  moon:['Trung thu • đêm trăng','#34346e','#66518c','#59458b','#efeafa','#faf8fd','Chúc các gia đình một mùa Trung thu đoàn viên.'],
  amber:['Tháng 10 • hổ phách','#6c481f','#a17630','#79561d','#f9edd8','#fcf8f1',''],
  winter:['Mùa đông • xanh lam','#243c61','#44668e','#365780','#e8eff9','#f5f8fc',''],
  festive:['Giáng sinh • xanh thông','#174a3a','#36735a','#285f4a','#e5f4ed','#f4faf7','Chúc Quý cư dân một mùa Giáng sinh ấm áp.']
 });
 const monthDefaults=['spring','spring','lavender','blossom','ocean','sunlight','jade','ocean','autumn','amber','winter','festive'];
 const seasonDefaults=['spring','ocean','autumn','winter'];
 const defaults=()=>({mode:'manual',manual:'eco',months:[...monthDefaults],seasons:[...seasonDefaults],message:''});
 const validKey=v=>typeof v==='string'&&Object.hasOwn(palettes,v);
 const modes=['manual','monthly','seasonal'];
 function validate(value){
  if(!value||!modes.includes(value.mode)||!validKey(value.manual)||!Array.isArray(value.months)||value.months.length!==12||!value.months.every(validKey)||!Array.isArray(value.seasons)||value.seasons.length!==4||!value.seasons.every(validKey)||typeof value.message!=='string'||value.message.length>180)throw Error('Cấu hình chủ đề không hợp lệ');
  return {mode:value.mode,manual:value.manual,months:[...value.months],seasons:[...value.seasons],message:value.message.trim()};
 }
 function normalize(value){try{return validate(value)}catch{return defaults()}}
 function currentMonth(now=new Date()){return Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Ho_Chi_Minh',month:'numeric'}).format(now))}
 function seasonIndex(month){return month>=3&&month<=5?0:month>=6&&month<=8?1:month>=9&&month<=11?2:3}
 function resolve(value,month=currentMonth()){
  const v=normalize(value);
  const id=v.mode==='monthly'?v.months[month-1]:v.mode==='seasonal'?v.seasons[seasonIndex(month)]:v.manual;
  const [name,deep,end,accent,soft,surface,greeting]=palettes[id||'eco'];
  return {id:id||'eco',name,deep,end,accent,soft,surface,message:v.message||greeting};
 }
 function paint(el,p){
  if(!el)return;
  for(const key of ['deep','end','accent','soft','surface'])el.style.setProperty('--eco-theme-'+key,p[key]);
 }
 function apply(value){
  if(typeof document==='undefined')return;
  const p=resolve(value);paint(document.documentElement,p);
  const greeting=document.getElementById('ecoThemeGreeting');
  if(greeting){greeting.textContent=p.message;greeting.hidden=!p.message;}
 }
 root.EcoTheme={palettes,defaults,validate,normalize,currentMonth,seasonIndex,resolve,paint,apply};
})(globalThis);
