import {deviceInfo,isMobileDevice} from "./viewport.js?v=5.5";
// Pixel coordinates on the supplied 1672 × 941 artwork.
// Select once per page load to keep the character stable during rotation.
export function selectLayout({override='',...device}={}){
 if(override==='portrait'||override==='landscape')return override;
 return isMobileDevice(device)?'portrait':'landscape';
}
const override=typeof location!=='undefined'?new URLSearchParams(location.search).get('map'):'';
// Ảnh mới chỉ có bản ngang: mọi thiết bị dùng chung.
export const LAYOUT=selectLayout({...deviceInfo(),override:override==='portrait'?'portrait':'landscape'});
export const IS_PORTRAIT=LAYOUT==='portrait';
export const WORLD_W=IS_PORTRAIT?1024:1672,WORLD_H=IS_PORTRAIT?1536:941;
export const MAP_IMAGE=IS_PORTRAIT?'world-eco-mobile-v54.webp':'world-eco-v53.webp';
export const MAP_VERSION='eco-v53';
export const at=(x,y)=>[x,y];
export const LANDSCAPE_N={
 plaza:[811,633],arch:[808,571],home:[740,617],a:[889,601],b:[941,575],c:[993,552],d:[1045,526],e:[1081,497],f:[1110,471],h:[1133,442],i:[1152,412],gate:[1188,354],court:[1253,315],temple:[1212,273],bell1:[1136,308],bell:[1090,279],lotus:[1363,354],br0:[1214,425],br1:[1266,408],br:[1340,388],br2:[1405,404],r0:[1457,419],r1:[1509,438],r2:[1542,471],r3:[1555,520],r4:[1548,575],r5:[1522,627],r6:[1467,666],r7:[1383,683],r8:[1292,687],s1:[1201,685],s2:[1116,681],s3:[1055,649],s4:[1022,594],k0:[1097,630],k1:[1129,620],dock:[1178,607],v1:[886,675],garden:[954,669],churchGate:[221,568],churchWalk:[276,560],churchLeft:[241,529],churchLeft2:[241,484],churchSteps:[312,448],church:[307,411],churchRight:[383,490],churchRight2:[397,542],road0:[987,761],road1:[902,759],road2:[824,759],road3:[727,757],road4:[623,757],road5:[506,755],road6:[389,746],road7:[279,722],road8:[188,690],road9:[117,646],road10:[70,594],road11:[44,533],road12:[39,468],road13:[53,409],road14:[81,364],parkEntry:[97,455],parkLane:[127,513],parkWalk:[188,560],west0:[422,560],west1:[497,579],west2:[581,607],west3:[607,643],west4:[656,649],west5:[717,643],south0:[886,705],south1:[935,734],lake0:[1045,679],lake1:[987,682],
};
// Independent surveyed game waypoints on the supplied portrait artwork.
export const PORTRAIT_N={
 plaza:[495,989],arch:[489,900],home:[413,905],a:[581,921],b:[610,887],c:[659,861],d:[706,840],e:[746,815],f:[721,766],h:[672,488],i:[650,462],gate:[612,435],court:[570,402],temple:[553,342],
 bell1:[471,351],bell:[421,329],lotus:[685,402],
 br0:[692,482],br1:[709,475],br:[752,460],br2:[791,478],r0:[824,496],r1:[874,514],r2:[915,547],r3:[930,600],r4:[943,659],r5:[952,718],r6:[945,779],r7:[920,822],r8:[872,850],s1:[811,855],s2:[759,850],s3:[713,850],s4:[683,861],k0:[740,813],k1:[769,795],dock:[805,781],v1:[578,1034],garden:[632,1069],
 churchGate:[162,1057],churchWalk:[218,1056],churchLeft:[142,1024],churchLeft2:[143,979],churchSteps:[214,968],church:[214,949],churchRight:[305,981],churchRight2:[322,1035],
 road0:[766,1245],road1:[697,1262],road2:[607,1273],road3:[515,1334],road4:[431,1334],road5:[343,1270],road6:[261,1250],road7:[189,1215],road8:[125,1175],road9:[78,1120],road10:[46,1057],road11:[31,985],road12:[20,916],road13:[18,849],road14:[20,782],
 parkEntry:[65,806],parkLane:[82,912],parkWalk:[102,1028],
 west0:[347,1018],west1:[369,1000],west2:[396,975],west3:[420,955],west4:[448,954],west5:[470,970],
 south0:[493,1093],south1:[464,1252],
 lake0:[595,916],lake1:[604,958],
};
export const N=IS_PORTRAIT?PORTRAIT_N:LANDSCAPE_N;
// Separate courtyard access and landscape loop. Edges are undirected.
export const LANDSCAPE_E=('plaza-arch plaza-home plaza-a a-b b-c c-d d-e e-f f-h h-i i-gate gate-court court-temple court-bell1 bell1-bell court-lotus h-br0 br0-br1 br1-br br-br2 br2-r0 r0-r1 r1-r2 r2-r3 r3-r4 r4-r5 r5-r6 r6-r7 r7-r8 r8-s1 s1-s2 s2-s3 s3-s4 s4-c s3-k0 k0-k1 k1-dock plaza-v1 v1-garden garden-b v1-lake1 lake1-lake0 lake0-s3 plaza-west5 west5-west4 west4-west3 west3-west2 west2-west1 west1-west0 west0-churchRight2 churchGate-churchWalk churchWalk-churchLeft churchLeft-churchLeft2 churchLeft2-churchSteps churchSteps-church churchSteps-churchRight churchRight-churchRight2 churchRight2-churchWalk churchGate-parkWalk parkWalk-parkLane parkLane-parkEntry parkEntry-road14 v1-south0 south0-south1 south1-road0').split(' ').map(e=>e.split('-'));
LANDSCAPE_E.push(...Array.from({length:14},(_,i)=>['road'+i,'road'+(i+1)]));
export const PORTRAIT_E=LANDSCAPE_E.filter(([a,b])=>!['f-h','h-i','i-gate','garden-b','v1-lake1','lake1-lake0','lake0-s3','south1-road0','parkEntry-road14','road3-road4'].includes(a+'-'+b));
PORTRAIT_E.push(...'h-i i-gate e-s3 e-k0 v1-garden garden-lake1 lake1-lake0 lake0-b road14-parkEntry south1-road5 road3-road4'.split(' ').map(e=>e.split('-')).filter(([a,b])=>!PORTRAIT_E.some(([x,y])=>x===a&&y===b||x===b&&y===a)));
export const E=IS_PORTRAIT?PORTRAIT_E:LANDSCAPE_E;
// Presence RPC stays on its existing landscape coordinate space. Resolve nearest
// shared edge + fractional distance, not a distorted x/y stretch.
export function mapPosition(p,from,to,edges){
 let best=null;
 for(const [u,v] of edges){
  if(!from[u]||!from[v])continue;
  const a=from[u],b=from[v],dx=b[0]-a[0],dy=b[1]-a[1],dd=dx*dx+dy*dy;
  if(!dd)continue;
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/dd)),q=[a[0]+dx*t,a[1]+dy*t],d=Math.hypot(p[0]-q[0],p[1]-q[1]);
  if(!best||d<best.d)best={u,v,t,d};
 }
 if(!best)return [...to.plaza];
 const {u,v,t}=best;
 if(to[u]&&to[v])return [to[u][0]+(to[v][0]-to[u][0])*t,to[u][1]+(to[v][1]-to[u][1])*t];
 // Map extra mobile path waypoints to their corresponding horizontal promenade.
 const a=to[u]||to.plaza,b=to[v]||to.plaza;
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
}
// Pack the source layout in the existing pose field. Both screen types retain
// exact same-map positions; cross-layout positions are projected to named paths.
export function encodePosition(p,layout=LAYOUT){
 return layout==='portrait'?[p[0]*1672/1024,p[1]*941/1536]:[...p];
}
export function decodePosition(p,source,target=LAYOUT){
 const q=source==='portrait'?[p[0]*1024/1672,p[1]*1536/941]:[...p];
 if(source===target)return q;
 const from=source==='portrait'?PORTRAIT_N:LANDSCAPE_N,to=target==='portrait'?PORTRAIT_N:LANDSCAPE_N,fromEdges=source==='portrait'?PORTRAIT_E:LANDSCAPE_E,toEdges=target==='portrait'?PORTRAIT_E:LANDSCAPE_E;
 return mapPosition(mapPosition(q,from,to,fromEdges),to,to,toEdges);
}
export const toPresence=p=>encodePosition(p);
export const fromPresence=(p,source='landscape')=>decodePosition(p,source);
export const MAP_GUARDS=[{id:'west',name:'Lối vào Block – cổng bên trái',p:N.home},{id:'main',name:'Lối vào Block – cổng chính',p:N.arch},{id:'east',name:'Lối vào Block – cổng bên phải',p:N.a}];
export const POND=IS_PORTRAIT?{center:[826,665],rx:65,ry:78,release:[808,773]}:{center:at(1356,552),rx:105,ry:55,release:at(1214,590)};
export function fishingPoint(i){return [POND.center[0]+Math.cos(i*2.4)*POND.rx*.82,POND.center[1]+Math.sin(i*2.4)*POND.ry*.82]}
export function cameraCenter(position,W,H,zoom,overview=false){
 return overview?[WORLD_W/2,WORLD_H/2]:[position[0],position[1]-38/zoom];
}
// Do not render coordinates from clients using older artwork.
export function packPose(pose,level=1){return '6:'+String(pose||'').replace(/[^a-z]/g,'').slice(0,8)+':'+Math.min(9999,Math.max(1,Math.floor(Number(level)||1)))}
export function unpackPose(value){const m=/^6:([a-z]{0,8}):(\d{1,4})$/.exec(value||'');return m?{pose:m[1],level:Math.max(1,Number(m[2]))}:null}

export function packMapPose(pose,level=1,layout=LAYOUT){return (layout==='portrait'?'7:':'6:')+packPose(pose,level).slice(2)}
export function unpackMapPose(value){
 const version=String(value||'').slice(0,2);
 if(!['6:','7:'].includes(version))return null;
 const decoded=unpackPose('6:'+String(value).slice(2));
 return decoded?{...decoded,layout:version==='7:'?'portrait':'landscape'}:null;
}
