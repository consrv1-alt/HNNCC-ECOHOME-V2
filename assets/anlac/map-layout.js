// Pixel coordinates on the supplied 1672 × 941 artwork.
export const WORLD_W=1672,WORLD_H=941;
export const MAP_VERSION='eco-v53';
export const at=(x,y)=>[x,y];
export const N={
 plaza:[812,650],arch:[804,604],home:[726,602],a:[907,600],b:[966,549],c:[1023,518],d:[1093,478],e:[1148,436],f:[1149,411],h:[1140,393],i:[1165,374],gate:[1203,357],court:[1266,300],temple:[1291,272],
 bell1:[1175,284],bell:[1100,263],lotus:[1451,348],
 br0:[1241,400],br1:[1287,377],br:[1331,367],br2:[1379,387],r0:[1429,365],r1:[1499,371],r2:[1553,394],r3:[1583,444],r4:[1580,506],r5:[1546,575],r6:[1500,620],r7:[1425,662],r8:[1338,680],s1:[1250,681],s2:[1160,673],s3:[1081,641],s4:[1042,589],k0:[1114,604],k1:[1150,611],dock:[1198,604],v1:[914,661],garden:[970,620],
 churchGate:[228,577],churchWalk:[294,576],churchLeft:[224,539],churchLeft2:[224,476],churchSteps:[307,445],church:[307,411],churchRight:[387,464],churchRight2:[407,539],
 // South and west roadway; the upper road is obscured by the skyline, so not used.
 road0:[994,757],road1:[910,756],road2:[840,758],road3:[751,757],road4:[648,758],road5:[538,758],road6:[422,756],road7:[320,752],road8:[224,742],road9:[145,716],road10:[84,674],road11:[46,620],road12:[24,555],road13:[21,494],road14:[34,450],
 parkEntry:[68,471],parkLane:[94,503],parkWalk:[192,560],
 west0:[466,487],west1:[501,541],west2:[551,592],west3:[605,635],west4:[650,668],west5:[708,674],
 south0:[917,699],south1:[933,748],
 lake0:[1051,660],lake1:[1012,631],
};
// Separate courtyard access and landscape loop. Edges are undirected.
export const E=('plaza-arch plaza-home plaza-a a-b b-c c-d d-e e-f f-h h-i i-gate gate-court court-temple court-bell1 bell1-bell court-lotus h-br0 br0-br1 br1-br br-br2 br2-r0 r0-r1 r1-r2 r2-r3 r3-r4 r4-r5 r5-r6 r6-r7 r7-r8 r8-s1 s1-s2 s2-s3 s3-s4 s4-c s3-k0 k0-k1 k1-dock plaza-v1 v1-garden garden-b v1-lake1 lake1-lake0 lake0-s3 plaza-west5 west5-west4 west4-west3 west3-west2 west2-west1 west1-west0 west0-churchRight2 churchGate-churchWalk churchWalk-churchLeft churchLeft-churchLeft2 churchLeft2-churchSteps churchSteps-church churchSteps-churchRight churchRight-churchRight2 churchRight2-churchWalk churchGate-parkWalk parkWalk-parkLane parkLane-parkEntry parkEntry-road14 v1-south0 south0-south1 south1-road0').split(' ').map(e=>e.split('-'));
E.push(...Array.from({length:14},(_,i)=>['road'+i,'road'+(i+1)]));
export const MAP_GUARDS=[{id:'west',name:'Lối vào Block – cổng bên trái',p:N.home},{id:'main',name:'Lối vào Block – cổng chính',p:N.arch},{id:'east',name:'Lối vào Block – cổng bên phải',p:N.a}];
export const POND={center:at(1382,557),rx:108,ry:55,release:at(1217,598)};
export function fishingPoint(i){return [POND.center[0]+Math.cos(i*2.4)*POND.rx*.82,POND.center[1]+Math.sin(i*2.4)*POND.ry*.82]}
export function cameraCenter(position,W,H,zoom,overview=false){
 return overview?[WORLD_W/2,WORLD_H/2]:[position[0],position[1]-38/zoom];
}
// Do not render coordinates from clients using older artwork.
export function packPose(pose,level=1){return '6:'+String(pose||'').replace(/[^a-z]/g,'').slice(0,8)+':'+Math.min(9999,Math.max(1,Math.floor(Number(level)||1)))}
export function unpackPose(value){const m=/^6:([a-z]{0,8}):(\d{1,4})$/.exec(value||'');return m?{pose:m[1],level:Math.max(1,Number(m[2]))}:null}
