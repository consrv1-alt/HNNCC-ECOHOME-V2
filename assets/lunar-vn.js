// Astronomical approximation: Meeus new moon series and solar longitude; Vietnam UTC+7.
const rad=Math.PI/180,sin=x=>Math.sin(x*rad),zone=7/24;
function newMoon(k){
 const t=k/1236.85,t2=t*t,t3=t2*t,t4=t3*t;
 const e=1-.002516*t-.0000074*t2;
 const m=2.5534+29.10535670*k-.0000014*t2-.00000011*t3;
 const p=201.5643+385.81693528*k+.0107582*t2+.00001238*t3-.000000058*t4;
 const f=160.7108+390.67050284*k-.0016118*t2-.00000227*t3+.000000011*t4;
 const o=124.7746-1.5637558*k+.0020672*t2+.00000215*t3;
 const c=-.40720*sin(p)+.17241*e*sin(m)+.01608*sin(2*p)+.01039*sin(2*f)+.00739*e*sin(p-m)-.00514*e*sin(p+m)+.00208*e*e*sin(2*m)-.00111*sin(p-2*f)-.00057*sin(p+2*f)+.00056*e*sin(2*p+m)-.00042*sin(3*p)+.00042*e*sin(m+2*f)+.00038*e*sin(m-2*f)-.00024*e*sin(2*p-m)-.00017*sin(o)-.00007*sin(p+2*m)+.00004*sin(2*p-2*f)+.00004*sin(3*m)+.00003*sin(p+m-2*f)+.00003*sin(2*p+2*f)-.00003*sin(p+m+2*f)+.00003*sin(p-m+2*f)-.00002*sin(p-m-2*f)-.00002*sin(3*p+m)+.00002*sin(4*p);
 const extra=.000325*sin(299.77+.107408*k-.009173*t2)+.000165*sin(251.88+.016321*k)+.000164*sin(251.83+26.651886*k)+.000126*sin(349.42+36.412478*k)+.00011*sin(84.66+18.206239*k)+.000062*sin(141.74+53.303771*k)+.00006*sin(207.14+2.453732*k)+.000056*sin(154.84+7.306860*k)+.000047*sin(34.52+27.261239*k)+.000042*sin(207.19+.121824*k)+.00004*sin(291.34+1.844379*k)+.000037*sin(161.72+24.198154*k)+.000035*sin(239.56+25.513099*k)+.000023*sin(331.55+3.592518*k);
 // TT -> UTC approximate delta-T in supported years (2020-2035).
 const year=2000+k/12.3685,dt=62.92+.32217*(year-2000)+.005589*(year-2000)**2;
 return 2451550.09765+29.530588853*k+.0001337*t2-.000000150*t3+.00000000073*t4+c+extra-dt/86400;
}
const jd=(y,m,d)=>Date.UTC(y,m-1,d)/86400000+2440587.5;
const day=j=>Math.floor(j+.5+zone);
function sunTerm(j){const t=(j-2451545)/36525,m=357.52911+35999.05029*t-.0001537*t*t,l=280.46646+36000.76983*t+.0003032*t*t;const lon=l+(1.914602-.004817*t-.000014*t*t)*sin(m)+(.019993-.000101*t)*sin(2*m)+.000289*sin(3*m);return Math.floor(((lon%360+360)%360)/30)}
const dateMoon=k=>day(newMoon(k));
function month11(y){let k=Math.floor((jd(y,12,31)-2451550.09765)/29.530588853);while(dateMoon(k+1)<=Math.floor(jd(y,12,31)+.5))k++;if(sunTerm(dateMoon(k)-.5-zone)>=9)k--;return k}
function months(y){const a=month11(y),b=month11(y+1),count=b-a;let leap=-1;
 if(count===13){for(let i=1;i<count;i++)if(sunTerm(dateMoon(a+i)-.5-zone)===sunTerm(dateMoon(a+i+1)-.5-zone)){leap=i;break}}
 let m=11,yr=y;return Array.from({length:count},(_,i)=>{if(i>0&&i!==leap){m=m%12+1;if(m===1)yr++}return {start:dateMoon(a+i),end:dateMoon(a+i+1),month:m,year:yr,leap:i===leap}})
}
export function lunarVN(y,m,d){if(y<2020||y>2035)return null;const j=Math.floor(jd(y,m,d)+.5);const r=[...months(y-1),...months(y)].find(x=>j>=x.start&&j<x.end);return r?{day:j-r.start+1,month:r.month,year:r.year,leap:r.leap}:null}
