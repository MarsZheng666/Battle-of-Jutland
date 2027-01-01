/**
 * Night of 31 May. C, diagrams 44–45; DD, fourth flotilla, footnotes 40–42;
 * S, night operations. The pairs, relative parts struck and the lock between
 * Broke and Sparrowhawk are recorded. The minutes, vectors, speeds of impact,
 * geographic origin of each group and disengagement intervals are inferred.
 * Local tangent coordinates in m, s, forward and to starboard of the reference.
 * Each constraint is baked into the same global track as the rest of the passage.
 */
import {DEG,NM,arc,clamp,mix,smooth}from '../src/sim/geo.mjs'
import {hermite}from '../src/sim/tracks.mjs'
const P=84780,N=85020,B=85200
export const contacts=[
 {a:'posen',b:'elbing',time:P,until:P+6,refs:['C','DD','S'],station:-.52,side:1},
 {a:'nassau',b:'spitfire',time:N,until:N+7,refs:['C','DD','D329','GE172'],station:.57,side:-1,heel:.096},
 {a:'broke',b:'sparrowhawk',time:B,until:B+96,refs:['C','DD'],station:.51,side:1},
 {a:'contest',b:'sparrowhawk',time:B+60,until:B+65,refs:['C','DD'],station:-.97,side:-1}
]
export function acceptedContact(a,b,t){
 return authorisedSide(a,b,t)||contacts.some(c=>t>=c.time-55&&t<c.until+65&&
     ((a===c.a&&b===c.b)||(a===c.b&&b===c.a)))
}
export function nightStep(t){
 if(t>=97380&&t<98040)return 3
 if((t>=84690&&t<84855)||(t>=84945&&t<85095)||(t>=85125&&t<85335))return 1
 return t>=84450&&t<85530?5:15
}
function passage(keys){
 // Row: offset in s, metres along the reference axes, velocity components and
 // optional heading relative to the reference. Motion astern is allowed.
 return t=>{
   let i=1
   while(i+1<keys.length&&keys[i][0]<t)i++
   const [a,x,z,u,v,r]=keys[i-1],[b,y,w,g,h,s]=keys[i]
   const k=clamp((t-a)/(b-a)),q=hermite({},k,x,z,u,v,y,w,g,h,b-a)
   if(t<a||t>b){
     const dt=t-clamp(t,a,b)
     q.x+=q.vx*dt;q.z+=q.vz*dt
   }
   const c=r===undefined?Math.atan2(v,u):r*DEG
   const d=s===undefined?Math.atan2(h,g):s*DEG
   const az=c+arc(d-c)*k
   return [q.x,q.z,az]
 }
}
const rules={}
function add(id,[time,e,n,north],path,[start,full,a,b]){
 const crs=north*DEG,s=Math.sin(crs),c=Math.cos(crs)
 rules[id]={id,time,at(t){
   t-=time
   if(t<=start||t>=b)return null
   const [x,z,bg]=path(t)
   const w=smooth(start,full,t)*(a===undefined?1:1-smooth(a,b,t))
   return {x:e*NM+s*x+c*z,z:-n*NM-c*x+s*z,heading:arc(crs+bg),w,
     pin:w===1,fix:t>=full&&!(t>a)}
 }}
}
// Elbing comes through the van from the port side. Her after starboard shell
// touches the stem of Posen. The forward impulse pushes her clear.
const p=[P,-3.91,-62.38,154]
add('posen',p,t=>[7.18*t,0,0],[-248,-79,88,260])
add('elbing',p,passage([
 [-461,-3630,-2090,8.1,4.2,24],[-140,-1076,-777,8.6,5,31],
 [-31,-155,-171,8.38,6,36],[0,105.12,15.3,9.65,4.95,36],
 [3,138.95,25.19,11.84,4.3,35],[13,233.3,75.3,8,5.1,32],
 [48,446,199,4.4,2,25],[105,573,248,1,.44,22],
 [162,597,260,.139,.029,19],[800,686,280,.139,.029,19]
]),[-750,-180])
const g=[N,-3.28,-63.63,133]
add('nassau',g,t=>[7.36*t,0,0],[-275,-71,91,271])
add('spitfire',g,passage([
 [-525,-2060,-647,7.3,3.5],[-350,-727,-348,8.2,-.4],
 [-211,311,-447,6.5,-2.87],[-144,700,-631,4.1,-.9],
 [-108,826,-560,-.63,5.6],[-62,620,-202,-8.5,6.98],
 [-32,362,-66,-8.74,2.36],[-7,135,-20.9,-9.45,1.32,172],
 [0,69,-15.68,-9,-.24,176],[4,35,-17.43,-8,-.4,180],
 [12,-19,-22.7,-6,-.99,189],[48,-183,-79,-3.87,-1.8,207],
 [156,-596,-165,-4.05,.1,176],[412,-1633,32,-4.06,1,166],
 [2200,-8920,1860,-4.14,.9,168]
]),[-843,-407])
// Independent approach and emergency sheer of a following destroyer.
// Speeds immediately following an impact are centre-of-mass translation,
// not a change in heading. The two vessels stay fouled until after Contest.
const b=[B,-2.02,-64.58,104]
const sh=passage([
 [-540,-2130,-3080,3.74,8.27],[-290,-1514,-1189,3.7,6.41],
 [-143,-987,-396,4.46,4.4],[-86,-651,-187,7.35,3.05],
 [-34,-268,-33,7.71,1.5],[-5,-31.7,-1.6,7.1,.33,1.4],
 [-1,-4.12,-.26,5.98,.2,.3],[0,0,0,1.84,-.23,0],
 [6,8,-2.1,1.13,-.37,-2],[27,26,-8.5,.55,-.22,-6],
 [60,37.2,-12,.22,-.033,-9],[90,42,-12.5,.116,.01,-10],
 [160,50.12,-11.8,.116,.01,-10],[700,112.76,-6.4,.116,.01,-10]
])
add('sparrowhawk',b,sh,[-848,-360])
const bro=passage([
 [-540,-1920,-2760,2.8,7.8],[-255,-1050,-795,4.9,6.29],
 [-131,-406,-7,5.3,6],[-84,-139,206,6.71,2.5,24],
 [-59,34,218,6.29,-1.24,-19],[-29,107,163,-.9,-4.26,-85],
 [-7,63.56,75,-3.2,-4.63,-112],[-2,48.33,51.7,-3.1,-4.24,-118],
 [0,45,46,.8,-.7,-120]
])
function entangled(t){
 const [x,z,r]=sh(t),a=Math.exp(-t/22)
 const dx=44.92+.08*a,dz=46.4-.4*a
 const astern=r-120*DEG,f=astern+38*DEG*smooth(118,175,t)
 const away=Math.max(0,t-90)
 // Engines first go astern to separate the ships.
 const back=105*(1-Math.exp(-.00066*away**2))
 return [x+dx*Math.cos(r)-dz*Math.sin(r)-back*Math.cos(astern),
         z+dx*Math.sin(r)+dz*Math.cos(r)-back*Math.sin(astern),f]
}
const [le,ln]=entangled(175)
const withdrawn=passage([[175,le,ln,.116,.01,-92],[203,le+2,ln-27,.41,-2.28,-81],
 [309,le-43,ln-419,-1.78,-4.02,-113],[511,le-551,ln-1225,-2.8,-3.99,-125],
 [1210,le-3005,ln-3644,-3.6,-3.22,-138],[2500,le-8393,ln-6570,-4.51,-1.88,-157]])
add('broke',b,t=>t<0?bro(t):t<175?entangled(t):withdrawn(t),[-815,-393,1030,1304])
const aft=sh(60)
const xx=aft[0]-44.25,zz=aft[1]-17
add('contest',b,passage([
 [-469,-2088,-2894,5.3,7.13],[-223,-801,-1437,5.8,5.49],
 [-92,-200,-1080,3.13,4.35],[-28,-58,-736,1.39,6.84],
 [44,xx-4,zz-131,.4,8.31,87],[60,xx,zz,.27,8.09,88],
 [76,xx+11,zz+126,1.44,7.72],[139,230,455,6,5],
 [340,1536,1290,7.13,4.36]
]),[-699,-352,156,435])
add('garland',b,passage([
 [-487,-2328,-2877,3.8,7.8],[-187,-1063,-1052,5.1,5.8],
 [-65,-490,-399,5,5.21],[0,-199,-103,2.05,6.17],
 [27,-175,69,-.64,6.73],[97,-114,550,4.1,5.61],[300,1061,1638,6,4.36]
]),[-706,-322,145,466])
// Torpedo hit on Rostock. Her assailant was probably Spitfire. The turn and
// speed loss are constrained so that the range is under 1,000 yards (DD).
add('rostock',[84720,-3.808,-63.506,133],passage([
 [-157,-1086,-64,7.46,.3],[-49,-314,0,6.56,0],[0,0,0,6,0],
 [61,240,25,1.75,.6,18],[125,293,54,.092,.023,19],
 [765,352,69,.092,.023,19]
]),[-506,-140,370,932])
export const nightRule=id=>rules[id]
export const contactPin=(id,t)=>!!rules[id]?.at(t)?.pin

// Tow and transfer. A2 (McCartney 2018) and D, pp. 292–293, 321.
// Longitude of Warrior at abandonment is disputed. Use a slower inferred
// tow. Preserve the eyewitness sequence and the scale of the hulls.
export const transfers=[
 {a:'elbing',b:'s53',time:90540,end:91500,side:-1,azimuth:173,offset:13.17,ease:295,castOff:343,release:89,refs:['GE197','GE198','SG1']},
 {a:'rostock',b:'v71',time:101160,end:101760,side:-1,azimuth:171,offset:13.28,ease:392,snap:158,castOff:304,refs:['GE200','SG1']},
 {a:'rostock',b:'v73',time:101227,end:101684,side:1,azimuth:171,offset:13.28,ease:297,refs:['GE200','SG1']},
 {a:'marlborough',b:'fearless',time:96300,end:96480,side:-1,azimuth:340,offset:24.46,ease:162,refs:['SG1','D68','D243']},
 {a:'revenge',b:'fearless',time:97740,end:97800,side:-1,azimuth:340,offset:24.3,ease:119,refs:['D26','D68','D243']},
 {a:'lutzow',b:'g39',time:68280,end:68460,side:1,azimuth:250,offset:20.56,refs:['C','SG31','LZ']},
 {a:'moltke',b:'g39',time:78900,end:79020,side:-1,azimuth:155,offset:20.63,refs:['C','SG31']},
 // Crew transfer is documented by Scheer. Sides, exact times and order
 // are inferred. Keep rescue craft on opposite quarters, away from A turret.
 ...['g40','v45','g37','g38'].map((b,i)=>({
   a:'lutzow',b,time:91200+i*22,end:[92285,92350,92240,92228][i],ease:430,castOff:i===3?395:368,snap:155,release:i===2?99:74,
   side:i===0||i===2?1:-1,azimuth:262,offset:20.52,fore:i<2?43:-47,refs:['S','LZ','GE197','SG1']
 }))
]
export const assists=[
 {a:'galatea',b:'acasta',time:68880,end:69000,refs:['SG31','D243']},
 {a:'nonsuch',b:'acasta',time:129540,end:129600,refs:['D32','D308']},
 {a:'s54',b:'rostock',time:90900,end:100740,refs:['GE198','GE200','SG1']},
 // H2062 identifies G37. Breaks and replacement times of the
 // hawsers are unknown. Use an uninterrupted tow in this solution.
 {a:'g37',b:'g40',time:100500,end:129600,refs:['GE199','GE200','GE209','SG1']},
 {a:'engadine',b:'warrior',time:72000,end:113850,along:114300,off:116100,side:1,refs:['C','D','A2']},
 {a:'marksman',b:'sparrowhawk',time:112800,end:117090,along:117510,off:118500,side:1,astern:true,refs:['D','A2']},
 {a:'defender',b:'onslow',time:69300,end:129600,refs:['C','D']}
]
export function authorisedSide(a,b,t){
 return transfers.some(v=>((a===v.a&&b===v.b)||(a===v.b&&b===v.a))&&t>=v.time-510&&t<=v.end+510)
  ||assists.some(v=>v.along&&((a===v.a&&b===v.b)||(a===v.b&&b===v.a))&&
     t>v.end-100&&t<v.off+480)
}
const W=72000,R=112500 // 20.00 and 07.15
const tow=[W,-10.05,-.84,297]
const drift=passage([
 [-1500,-747,20,.69,-.02,0],[-560,-270,0,.397,0,0],[0,0,0,.35,0,0],
 [255,466,0,3.4,0,0],[5000,16670,0,3.23,0,0],[21000,63360,0,2.72,0,0],
 [41280,114780,0,2.31,0,0],[41850,115893,0,.84,0,0],[42200,116066,9,.23,.041,0],
 [44100,116194,129,-.073,.153,0],[45200,116091,363,-.16,.28,5],
 [57600,114020,3892,-.19,.29,14]
])
add('warrior',tow,drift,[-1450,-456])
add('engadine',tow,t=>{
 const [x,z,r]=drift(t)
 const close=smooth(41850,42300,t)
 const away=Math.max(0,t-44100)
 const acc=1-Math.exp(-away/360)
 const off=smooth(41650,42100,t)*(1-smooth(44100,44400,t))
 return [x+222*(1-close)+6+8.45*acc*away*.91,z+19.01*off+smooth(44100,44500,t)*149+away*acc*-1.18*smooth(44100,44600,t),r-.39*smooth(44230,45000,t)]
},[-1300,-460])
const driftOld=rules.sparrowhawk
const yesterday=driftOld.at(R)
const search=[R,yesterday.x/NM,-yesterday.z/NM,312]
const rescue=passage([
 [-1830,175,118,-.11,-.068,202],[-580,53,40,-.11,-.068,185],[0,0,0,-.08,-.05,180],
 [300,-18,-6,0,0,180],[610,377,-6,2.35,0,180],[4180,9403,-6,2.48,0,180],
 [4590,10060,-6,.29,0,180],[4820,10086,0,.057,.091,180],
 [6000,10168,142,.068,.121,180],[6900,10224,246,.054,.14,180]
])
// Withdraw after taking off survivors, then use guns before rejoining.
// ADM 53/48439 (A2), Sparrowhawk CO report p.321 (D).
const depart=passage([[0,0,0,0,0,0],[115,87,31,1.37,.43,16],[438,567,180,1.5,.56,19],
 [690,849,481,.54,1.94,75],[885,828,967,-.71,3.03,106],[1110,482,2023,-1.61,5.8,103],
 [1430,736,4041,3.7,6.38,60],[2100,5806,7411,8.05,3.21,21]])
add('marksman',search,t=>{
 const [x,z]=rescue(t)
 const take=smooth(4590,5010,t)
 const leave=Math.max(0,t-6000)
 const [dx,dz,r]=depart(leave)
 const dist=Math.max(-180-t,0)
 return [x+181*(1-take)-dist*dist/(dist+80)*6.95+dx,
    z+10.86*smooth(4410,4790,t)+dz+dist*dist/(dist+139)*2.17,
    -.27*(1-smooth(-410,-229,t))+r]
},[-5600,-1400])
add('sparrowhawk',search,rescue,[-2160,-660])
const helped=rules.sparrowhawk
rules.sparrowhawk={at(t){
 const a=driftOld.at(t),v=helped.at(t)
 if(!v)return a
 if(v.pin)return v
 return {x:mix(a.x,v.x,v.w),z:mix(a.z,v.z,v.w),heading:a.heading+arc(v.heading-a.heading)*v.w,w:1,pin:true}
}}
