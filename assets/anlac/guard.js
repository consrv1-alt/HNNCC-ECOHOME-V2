// Vị trí mô phỏng tại các lối vào khu dân cư trên bản đồ sẵn có, không phải sơ đồ bảo vệ thực tế.
export const GUARDS=[{id:'west',name:'Lối vào Block – cổng bên trái',p:[410,700]},{id:'main',name:'Lối vào Block – cổng chính',p:[500,680]},{id:'east',name:'Lối vào Block – cổng bên phải',p:[640,705]}];
export const GUARD_MESSAGE='Khu vực được bảo vệ 24/7. Vui lòng xuất trình giấy tờ.';
export function guardEncounter(position,state,now,guards=GUARDS){
 const near=guards.map(g=>({g,d:Math.hypot(position[0]-g.p[0],position[1]-g.p[1])})).sort((a,b)=>a.d-b.d)[0];
 if(state.inside&&guards.some(g=>g.id===state.inside&&Math.hypot(position[0]-g.p[0],position[1]-g.p[1])<65))return null;
 state.inside=null;
 if(!near||near.d>44)return null;
 state.inside=near.g.id;
 if(now-(state.last[near.g.id]??-Infinity)<10000)return null;
 state.last[near.g.id]=now;return near.g;
}
