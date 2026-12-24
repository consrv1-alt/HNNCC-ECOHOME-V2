import {attendanceView,pct,count,monitorLive} from './live-attendance-v282.js';
import {lunarVN} from './lunar-vn.js';
const $=id=>document.getElementById(id),text=(id,v)=>{const el=$(id);if(el)el.textContent=v};
let latest=null,offset=0,stale=false,noticeSignature="";
function draw(){
 const s=latest?.session,view=attendanceView(s,Date.now()+offset);
 text('liveTitle',s?.title||(latest?'Chưa có phiên hội nghị được công bố':stale?'Chưa tải được thông tin hội nghị':'Đang tải phiên hội nghị...'));
 text('liveState',view?.status||(latest?'Chưa có phiên':'Chưa có dữ liệu'));
 const badge=$('liveState');badge.dataset.open=String(view?.status==='Đang mở check-in');
 text('kpiAttendancePct',view?pct(view.submittedPct):'—');
 text('kpiAttendanceSub',view?count(view.submitted)+' / '+count(view.total)+' căn đã check-in':'Chưa có dữ liệu điểm danh');
 text('headerAttendancePill',view?'Check-in '+pct(view.submittedPct):'Check-in —');
 text('liveConfirmed',view?count(view.confirmed)+' căn · '+pct(view.confirmedPct):'—');
 text('livePending',view?count(view.pending)+' căn':'—');
 text('liveArea',view?count(view.area)+' m² · '+pct(view.areaPct):'—');
 $('liveBar').style.width=(view?.submittedPct||0)+'%';$('liveVerifiedBar').style.width=(view?.confirmedPct||0)+'%';
 const meter=$('liveMeter');meter.setAttribute('aria-valuenow',String(view?.submittedPct||0));
 text('liveMeetingTime',s?.meetingAt?'Giờ họp: '+new Date(s.meetingAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'');
 text('liveUpdated',latest?(stale?'Mất kết nối · số liệu lần cuối: ':'Cập nhật: ')+new Date(latest.serverNow).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):stale?'Chưa kết nối được dữ liệu điểm danh':'Đang kết nối...');
 text('liveDocCount',latest?count(Number(latest.documentCount))+' tài liệu công khai':'—');
 const list=$('liveNotices');const signature=JSON.stringify(latest?.notices);if(latest&&signature!==noticeSignature){noticeSignature=signature;list.replaceChildren();if(!latest.notices.length){list.textContent='Chưa có thông báo.'}else for(const n of latest.notices){const a=document.createElement('a');a.href='/utilities#notices';const b=document.createElement('strong');b.textContent=n.title;const d=document.createElement('small');d.textContent=new Date(n.createdAt).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});a.append(b,d);list.append(a)}}
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date(Date.now()+offset));const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const l=lunarVN(+p.year,+p.month,+p.day);text('liveToday',p.day+'/'+p.month+'/'+p.year);text('liveLunar',l?'Âm lịch: '+l.day+'/'+l.month+(l.leap?' (nhuận)':''):'Âm lịch: —');
}
const refresh=monitorLive(data=>{latest=data;offset=Date.parse(data.serverNow)-Date.now();stale=false;draw()},()=>{stale=true;draw()});
$('liveRefresh').onclick=refresh;setInterval(draw,10000);
