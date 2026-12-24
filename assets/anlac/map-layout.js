// The exact uploaded artwork is 1754×896; retain its aspect ratio and
// keep coordinates within the existing presence RPC bounds (1672×941).
export const WORLD_W=1672,WORLD_H=896*1672/1754;
export const MAP_VERSION='church-v5';
export const at=(x,y)=>[x*WORLD_W/1754,y*WORLD_W/1754];
const raw={
 plaza:[830,706],arch:[817,623],home:[770,650],a:[933,648],b:[991,590],c:[1079,538],d:[1166,503],e:[1230,452],f:[1280,413],h:[1293,375],i:[1309,337],gate:[1323,302],court:[1410,250],temple:[1438,214],
 bell1:[1271,231],bell:[1202,204],lotus:[1587,281],br0:[1394,360],br1:[1440,344],br:[1493,345],br2:[1544,355],r0:[1597,333],r1:[1644,329],r2:[1704,360],r3:[1739,433],r4:[1741,578],r5:[1713,647],r6:[1645,698],r7:[1551,738],r8:[1440,753],s1:[1323,749],s2:[1236,706],s3:[1159,649],s4:[1117,589],k0:[1197,640],k1:[1240,655],dock:[1307,651],v1:[951,707],garden:[1040,684],
 churchGate:[297,783],churchWalk:[297,605],churchLeft:[179,574],churchLeft2:[165,471],churchSteps:[274,451],church:[278,416],churchRight:[381,479],churchRight2:[390,584],
 road0:[830,835],road1:[700,835],road2:[560,833],road3:[400,830],road4:[297,830],road5:[195,826],road6:[125,780],road7:[72,715],road8:[31,640],road9:[15,560],road10:[22,464],road11:[49,370],road12:[91,276],road13:[147,200],road14:[209,147],road15:[295,106],road16:[387,76],road17:[464,65],road18:[490,95],road19:[473,170],road20:[471,280],road21:[481,395],road22:[502,495],road23:[543,577],road24:[584,659],road25:[628,741],road26:[676,807],road27:[761,835],
};
export const N=Object.fromEntries(Object.entries(raw).map(([k,p])=>[k,at(...p)]));
export const E='plaza-arch plaza-a a-b b-c c-d d-e e-f f-h h-i i-gate gate-court court-temple court-bell1 bell1-bell court-lotus h-br0 br0-br1 br1-br br-br2 br2-r0 r0-r1 r1-r2 r2-r3 r3-r4 r4-r5 r5-r6 r6-r7 r7-r8 r8-s1 s1-s2 s2-s3 s3-s4 s4-c s3-k0 k0-k1 k1-dock plaza-v1 v1-garden garden-b plaza-home churchGate-churchWalk churchWalk-churchLeft churchLeft-churchLeft2 churchLeft2-churchSteps churchSteps-church churchSteps-churchRight churchRight-churchRight2 churchRight2-churchWalk churchGate-road4'.split(' ').map(e=>e.split('-'));
E.push(['plaza','road0'],...Array.from({length:27},(_,i)=>['road'+i,'road'+(i+1)]),['road27','road0']);
export const MAP_GUARDS=[{id:'west',name:'Lối vào Block – cổng bên trái',p:N.home},{id:'main',name:'Lối vào Block – cổng chính',p:N.arch},{id:'east',name:'Lối vào Block – cổng bên phải',p:N.a}];
export const POND={center:at(1480,525),rx:103,ry:69,release:at(1329,640)};
export function fishingPoint(i){return [POND.center[0]+Math.cos(i*2.4)*POND.rx*.82,POND.center[1]+Math.sin(i*2.4)*POND.ry*.82]}
export function cameraCenter(position,W,H,zoom,overview=false){
 return overview?[WORLD_W/2,WORLD_H/2]:[position[0],position[1]-38/zoom];
}
// Encode map version and cosmetic level in the existing presence pose slot (16 chars).
export function packPose(pose,level=1){return '5:'+String(pose||'').replace(/[^a-z]/g,'').slice(0,8)+':'+Math.min(9999,Math.max(1,Math.floor(Number(level)||1)))}
export function unpackPose(value){const m=/^5:([a-z]{0,8}):(\d{1,4})$/.exec(value||'');return m?{pose:m[1],level:Math.max(1,Number(m[2]))}:null}
