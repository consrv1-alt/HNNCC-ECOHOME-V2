export const menuIcons={home:'Trang chủ',vote:'Biểu quyết',star:'Đánh giá',people:'Nhân sự',document:'Tài liệu',chat:'Hỏi đáp',calendar:'Lịch',checklist:'Điểm danh',building:'Tòa nhà',shield:'Xác thực',backup:'Sao lưu',chart:'Thống kê',community:'Cộng đồng',picture:'Hình ảnh',palette:'Giao diện',menu:'Menu'};
const entry=(id,label,icon,target)=>({id,label,icon,target,enabled:true});
export const defaultMenu=()=>[
 entry('home','Trang Chủ','home','home'),entry('voting','Nội Dung & Biểu Quyết','vote','voting'),
 entry('evaluation','Đánh Giá BQL','star','evaluation'),entry('candidates','Ứng Cử / Đề Cử BQT','people','candidates'),
 entry('regulations','Soạn Thảo Quy Chế','document','regulations'),entry('qa','Thảo Luận / Hỏi Đáp','chat','qa'),
 entry('checkin','Check-in hội nghị','checklist','/utilities#checkin'),entry('meeting','Theo dõi hội nghị','people','/utilities#meeting'),
 entry('calendar','Lịch âm dương','calendar','/utilities#calendar'),entry('notices','Thông báo BQT','chat','/utilities#notices'),
 entry('library','Thư viện hồ sơ','document','/utilities#library'),entry('keyrequest','Yêu cầu cấp KEY','shield','/key-request'),
 entry('utilities','Tiện ích Ecohome','community','/utilities'),entry('anlac','An Lạc mỗi ngày','community','/anlac')
];
export const menuTabs=['home','voting','evaluation','candidates','regulations','qa'];
export function menuSafeLink(s){
 if(typeof s!=='string'||s.length>1500||s!==s.trim())throw Error('Nhập liên kết HTTPS hợp lệ.');
 let u;try{u=new URL(s)}catch{throw Error('Nhập liên kết HTTPS hợp lệ.')}
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Chỉ chấp nhận HTTPS, không có thông tin đăng nhập trong link.');
 return u.href;
}
export function validateMenu(items){
 if(!Array.isArray(items)||items.length>36)throw Error('Menu tối đa 36 mục.');
 const defaults=new Map(defaultMenu().map(i=>[i.id,i])),seen=new Set();
 const result=items.map(i=>{
  if(!i||typeof i.id!=='string'||seen.has(i.id)||!Object.hasOwn(menuIcons,i.icon)||typeof i.enabled!=='boolean'||typeof i.label!=='string'||!i.label.trim()||i.label.length>80)throw Error('Mỗi mục cần tên, icon và mã duy nhất.');
  seen.add(i.id);const base=defaults.get(i.id);
  if(!base&&!/^custom_[a-f0-9]{32}$/.test(i.id))throw Error('Mã mục không hợp lệ.');
  if(base&&i.target!==base.target)throw Error('Không thay đổi đích của mục hệ thống.');
  return {id:i.id,label:i.label.trim(),icon:i.icon,target:base?base.target:menuSafeLink(i.target),enabled:i.id==='home'?true:i.enabled};
 });
 if(!seen.has('anlac')){result.push(defaults.get('anlac'));seen.add('anlac');}
 if(result.length>36)throw Error('Menu tối đa 36 mục.');
 if([...defaults.keys()].some(k=>!seen.has(k)))throw Error('Không xóa mục hệ thống; hãy tắt hiển thị.');
 return result;
}
