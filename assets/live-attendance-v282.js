export function attendanceView(session,now=Date.now()){
 if(!session)return null;
 const total=Number(session.totalUnits),submitted=Number(session.submitted),confirmed=Number(session.confirmed),pending=Number(session.pending),area=Number(session.confirmedArea),totalArea=Number(session.totalArea);
 if(![total,submitted,confirmed,pending,area,totalArea].every(Number.isFinite)||total<=0||totalArea<=0||submitted<0||confirmed<0||pending<0||confirmed+pending!==submitted||submitted>total||area<0||area>totalArea)throw Error('Số liệu điểm danh chưa hợp lệ');
 const open=Date.parse(session.opensAt),close=Date.parse(session.closesAt);
 const status=session.state==='closed'||now>=close?'Đã đóng check-in':now<open?'Chưa đến giờ check-in':'Đang mở check-in';
 return {total,submitted,confirmed,pending,area,totalArea,submittedPct:100*submitted/total,confirmedPct:100*confirmed/total,areaPct:100*area/totalArea,status};
}
export const pct=n=>n.toLocaleString('vi-VN',{maximumFractionDigits:2})+'%';
export const count=n=>n.toLocaleString('vi-VN',{maximumFractionDigits:2});
export async function fetchLive(){
 const res=await fetch('/api/conference',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'home_live'}),cache:'no-store'});
 const data=await res.json().catch(()=>null);if(!res.ok||!data||!('session' in data)||!Array.isArray(data.notices)||!Number.isFinite(Date.parse(data.serverNow)))throw Error('Không tải được thống kê');
 attendanceView(data.session,Date.parse(data.serverNow));return data;
}
const signal='eco_attendance_changed_v282';
export function signalCheckin(){
 try{localStorage.setItem(signal,String(Date.now())+'-'+Math.random())}catch{}
}
export function monitorLive(onData,onError){
 let running=false,queued=false;
 async function refresh(){
  if(running){queued=true;return}running=true;
  try{onData(await fetchLive())}catch(e){onError(e)}finally{running=false;if(queued){queued=false;refresh()}}
 }
 window.addEventListener('storage',e=>{if(e.key===signal)refresh()});
 window.addEventListener('pageshow',refresh);
 window.addEventListener('focus',refresh);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh()});
 setInterval(()=>{if(document.visibilityState==='visible')refresh()},15000);
 refresh();return refresh;
}
