/**
 * Routes and station keeping, minutes, true north and nautical miles.
 * A differentiated curve fitted to station references, never a claim of GPS precision.
 * Compiled offline. See tracks.mjs; each of these constraints can be edited independently.
 */
import {britishDeployment,germanDeployment,fifthAtNight,lagged}from './battle-lines.mjs'
import {inspection,elbingPatrol,firstContacts,inconstantPatrol,slowGalatea,thirdCruisers,goodenoughDay,tender,tenderEscort}from './scouting.mjs'
import {newCourse,stragglers,fastWing,pursuit}from './daybreak.mjs'
import {dusk}from './light-action.mjs'
import {approach,joinBC2,evasiveHelm}from './approach.mjs'
import {fitNinth}from './goldsmith.mjs'
import {attackRoutes}from './last-attack.mjs'
import {marks} from './tracks.mjs'
import {mix,smooth,clamp,DEG} from '../src/sim/geo.mjs'
export const minute=h=>Math.floor(Math.abs(h)/100)*60+Math.abs(h)%100-(h<0?1440:0)
const add=([e,n],x=0,y=0)=>[e+x,n+y]
const blend=([x,y],[u,v],k)=>[mix(x,u,k),mix(y,v,k)]
const smoothAt=(a,b,t)=>smooth(minute(a),minute(b),t)
const patch=(t,path,f,a,b)=>t>=minute(b)?f:t<=minute(a)?path:blend(path,f,smoothAt(a,b,t))
const insert=(t,base,p,a,b,c,d)=>blend(base,p,smoothAt(a,b,t)*(1-smoothAt(c,d,t)))
export function curve(knots){
 const k=knots.map(([h,x,y])=>[minute(h),x,y])
 for(let i=1;i<k.length;i++)if(k[i][0]<=k[i-1][0])throw Error('Unordered route '+JSON.stringify(knots[i]))
 const v=k.map((p,i)=>{
  if(!i||i===k.length-1)return [0,0,0]
  const prev=k[i-1],next=k[i+1],a=p[0]-prev[0],b=next[0]-p[0]
  return p.map((x,j)=>Math.min(1,2*Math.min(a,b)**.35/(a**.35+b**.35))*
     ((x-prev[j])/a*b+(next[j]-x)/b*a)/(a+b))
 })
 return t=>{
  let l=0,r=k.length-1
  if(t<=k[0][0])return k[0].slice(1)
  if(t>=k[r][0])return k[r].slice(1)
  while(l+1<r){const m=(l+r)>>1;if(k[m][0]>t)r=m;else l=m}
  const a=k[l],b=k[r],h=b[0]-a[0],u=(t-a[0])/h,e=u*u*(3-2*u)
  const channel=j=>mix(a[j],b[j],e)+h*u*(1-u)*((1-u)*v[l][j]-u*v[r][j])
  return [channel(1),channel(2)]
 }
}
const segment=(k,v)=>k==='grand'?[...v.filter(m=>m[0]<2200),...newCourse]:k==='beatty'?[...approach(k,v).filter(m=>m[0]<2550),...pursuit]:k==='galatea'?[...v.filter(a=>a[0]<1200),...firstContacts,...v.filter(a=>a[0]>2020)]:approach(k,v)
const routes=Object.fromEntries(Object.entries(marks).map(([k,v])=>[k,curve(segment(k,v))]))
import {boedicker,madlung,michelsen,wintour,koch,hindmost}from './pickets.mjs'
const fourthScreen=curve(wintour),seventhScreen=curve(koch),lastScouts=curve(hindmost)
const secondScreen=curve(boedicker),damagedScout=curve(madlung),michelsenRoute=curve(michelsen)
const {grand,scheer,beatty,hipper,evan,hood,galatea,scouts,night,mauve}=routes
// Separate movements. H.I, H.V–VIII, X, XII, XIV, XV, XVIII; G.2, G.5–15, G.24, G.35–36.
const cromarty=curve([[-2145,-316.4,40.9],[-2220,-315.6,40.9],[-2300,-307,43],[100,-274,51],[400,-223,60],[700,-173,69],[1000,-126,72],[1200,-99,69]])
const elbe=curve([[100,94,-184],[300,92.4,-183.8],[400,79,-177],[530,63,-164],[730,61,-134],[1030,47,-92],[1200,37,-79]])
const scoutsEast=curve([...goodenoughDay,[1830,-9.56,3.14],[1840,-7.04,4.82],[1855,-4.81,4.1],[1900,-3.62,2.64],[1903,-2.82,1.84],[1904,-2.48,1.73],[1905,-2.16,1.83],[1907,-1.96,2.49],[1912,-2.04,3.79],[1916,-1.63,4.87],[1920,-1.13,4.27],[1935,.31,-1.94],[2015,-3.35,-17.95],[2124,-9.2,-35.4],[2200,-11.1,-45],[2215,-11.84,-46.96],[2223,-10.75,-48.92],[2232,-8.93,-51.06],[2300,-4.33,-56.29],[2400,1.79,-73.05],[2635,11,-116.22],[2650,9.55,-120.2],[3000,0,-67]])
const arb=curve([[1530,-45,23],[1650,-24,7],[1730,-14.2,2.24],[1755,-8.5,1.8],[1805,-6.69,2.67],[1810,-5.93,1.47],[1816,-5.17,-.61],[1818,-5.27,-1.29],[1820,-5.57,-1.94],[1822,-5.86,-2.38],[1831,-7.9,-1.4],[1850,-4.9,3.22],[1930,3.27,-5.12],[2100,-5.33,-29.46]])
const engadine=curve([[-2100,-307,-58.3],[-2300,-284,-56],[400,-189,-22],...tender,[1833,-8.09,-1.6],[1840,-7.47,-2.11],[1846,-7.83,-1.95],[1900,-8.55,-1.57],[1938,-9.93,-.87],[2000,-10.24,-.75],[2200,-18.7,3.4],[2400,-32.3,10.32],[2800,-57.22,24.24],[3225,-75.33,32.2],[3300,-76,32.84],[3600,-117,42.2]])
const defender=curve([[1822,-1.2,-2.44],[1828,-1.47,-3.58],[1840,-2.43,-3.64],[1858,-2.54,-3.54],[1915,-2.86,-3.14],[1935,-3.7,-2.62],[2030,-9.14,.46],[2330,-27.64,6.7],[3000,-70,21],[3600,-117,26.6]])
const labour=curve([[1813,-5.81,.64],[1818,-5.58,-1.41],[1819,-5.63,-1.71],[1820,-5.75,-1.94],[1822,-6.04,-2.15],[1824,-6.27,-2.22],[1827,-6.52,-2.26],[1832,-6.82,-2.28],[1840,-7.31,-2.2],[1900,-8.37,-1.68],[1938,-9.71,-.97],[2000,-10.05,-.84]])
const warwounded=curve([[1828,-6.43,-2.47],[1830,-7.04,-2.39],[1840,-9.23,-1.32],[1900,-12.83,1.44],[1930,-19.1,2.3],[2130,-51.3,-.77],[2400,-87.2,-10.9],[3200,-207,-36.9],[3600,-270,-50]])
const hoodScreen=curve([[1640,-6.33,10.15],[1700,1,5.33],[1721,6.78,.8],[1737,4.24,-1.92],[1742,4.76,-2.47],[1752,6.6,-1.81],[1800,7.35,.12],[1840,8.33,6.23]])
const reuter=curve([[1510,10,-41],[1600,5.02,-27.2],[1633,-.01,-18.4],[1642,.66,-21.1],[1652,-1.34,-21.35],[1710,-3.1,-17.67],[1745,-7.74,-9.54],[1815,-8.44,-2.87],[1855,-10.34,-9.66],[1920,-6.41,-11.53],[2000,-13.63,-20.18],[2100,-17.95,-32.64],[2150,-14.83,-43.63],[2205,-12.22,-46.33],[2223,-10.52,-50.22],[2235,-8.99,-51.44],[2300,-6.9,-56.8],[2400,1,-68.3]])
// A ship disabled at sea continues to drift. Tows are separate routes, not a freeze of an entire group.
const crippled=curve([[1833,2.45,-4.25],[1843,1.24,-5.71],[1855,-.55,-6.89],[1920,-3.44,-8.15],[1938,-3.94,-10.72],[2000,-4.67,-14.43],[2100,-4.85,-23.2],[2200,-4.5,-31.1],[2300,-3.95,-38],[2400,-3.42,-43.37],[2410,-3.33,-44.34],[2424,-3.19,-44.81],[2440,-3.25,-45.14],[2525,-3.94,-45.34],[2545,-4.077,-45.36]])
// Reconstruct two transfers from C and German signals 1860,1898–1900,1933–1938.
// A short stop out of the column. The exact positions are not attested.
const transfer=curve([[2110,-16,-30],[2129,-16.07,-34.8],[2144,-14.41,-38.58],[2151,-13.65,-40.21],[2155,-13.57,-40.36],[2158,-13.56,-40.38],[2201,-13.35,-40.81],[2212,-11.8,-44.25],[2230,-9.33,-48.67],[2248,-6.62,-52.24]])
const helmMoltke=t=>insert(t,hipper(t-2.094),transfer(t),2124,2143,2220,2300)
const chase=curve([[1600,-9.42,-7.6],[1610,-6.35,-11.23],[1616,-4.48,-12.62],[1620,-3.79,-13.71],[1624,-2.8,-14.24],[1627,-2.57,-15.11],[1630,-2.03,-15.75],[1633,-1.01,-15.84],[1636,-.98,-16.76],[1639,-1.04,-17.97],[1645,-2.48,-18.65],[1657,-5.5,-16.65],[1712,-8,-10.38],[1742,-11.46,1.7]])
function lastEscort(t,id) {
  const west=id==='v45'||id==='g40',north=id==='g37'||id==='g40'
  const x=west?-.212:id==='g37'?.09:.235,y=north?(id==='g37'?.317:.217):-.209
  const pull=add(crippled(t),x,y)
  if(id==='g38'){
    const fire=launch(t)
    return patch(t,pull,fire,2538,2543)
  }
  return pull
}
const launch=curve([[2538,-3.79,-45.59],[2541,-3.73,-45.69],[2543,-3.91,-45.76],[2545,-4.17,-45.8],[2547,-4.47,-45.86],[2550,-4.34,-46.69],[2556,-2.81,-49.18]])
const thirdShip=curve([[1634,-11.72,-14.27],[1648,-8.564,-19.384],[1658,-6.041,-21.458],[1703,-5.803,-21.638],[1707,-5.838,-20.637],[1710,-5.623,-19.967],[1712,-5.299,-19.512],[1714,-5.443,-18.862],[1719,-6.776,-17.102],[1736,-10.638,-9.324],[1754,-12.773,-1.169],[1815,-9.649,5.512],[1830,-5.73,4.96]])
const petard=curve([[1612,-6.14,-12.41],[1618,-4.38,-13.77],[1625,-4.31,-15.8],[1627,-4.08,-16.11],[1630,-3.12,-16.55],[1638,-3.25,-18.34],[1644,-3.65,-17.52],[1648,-2.9,-16.59],[1651,-2.21,-16.1],[1656,-2.82,-15.53],[1705,-5.25,-15.09],[1720,-8,-13.66],[1742,-12.61,-4.19]])
// Brooks, pp. 44–45. Seydlitz's evasive helm and the intercept are fitted
// to the reported starboard bow strike. Individual helm angles are unknown.
const avoid=curve(evasiveHelm),joinSecond=curve(joinBC2)
const screen=curve([[1540,-7.61,6.8],[1555,-6.81,-3.95],[1604,-5.15,-8.53],[1613,-3.32,-12.39],[1620,-3.49,-14.98],[1629,-2.81,-17.65],[1642,-.35,-21.67],[1650,2.28,-19.38],[1652,2.29,-18.55],[1656,1.13,-17.19],[1700,-.51,-16.83],[1708,-3.1,-15.44],[1720,-5.98,-11.61]])
const contact=curve(inspection),elbingFirst=curve(elbingPatrol),aidTender=curve(tenderEscort)
const inconstantFirst=curve(inconstantPatrol),fan=curve(slowGalatea),l3=curve(thirdCruisers)
const ambush=curve([[1650,-6.67,-14.65],[1720,-8.85,-4.63],[1742,-4.55,2.29],[1756,1.36,3.56],[1804,3.12,1.12],[1816,.18,-1.79],[1824,-1.7,-3.34],[1835,-4.9,-6],[1900,-3.7,-3.19],[1910,-2.43,-3.57],[1916,-.75,-3.71],[1919,.47,-3.81],[1921,.94,-4.51],[1923,.82,-5.44],[1925,.24,-6.02],[1928,-.95,-6.66],[1945,-6.6,-8.62],[2005,-11.21,-15.2]])
const destroy=curve([[1700,-.32,-13.45],[1745,-3.47,.59],[1806,-1.43,1.41],[1815,-3.21,-1.24],[1835,-2.91,-6.27],[1855,-4.02,-5.32],[1907,-1.05,-4.11],[1919,2.69,-5.54],[1923,2.85,-5.97],[1928,1.29,-7.62],[1940,-4.65,-9.28],[2010,-10.43,-14.44]])
const shark=curve([[1735,9.25,-3.11],[1747,7.53,-.22],[1757,3.23,-.98],[1804,.31,-1.11],[1813,-.28,-2.91],[1835,8.2,-4.6]])
const s54=curve([[1830,-5,-9],[1854,-1.3,-2.38],[1902,1,-2.35],[1910,-1.59,-5.37],[1930,-4,-8.35]])
const battle4=curve([[2110,-2.66,-28.4],[2130,-2.72,-33.1],[2200,-3.9,-40.3],[2235,-4.43,-50.14],[2300,-4.45,-57.19],[2330,-3.8,-63.65],[2336,-2.72,-65.1],[2348,-.02,-68],[2400,2.63,-69.68],[2424,6.84,-73.14],[2442,8.37,-77.66],[2530,8.45,-90.42],[2630,10.43,-107.46],[2700,10.61,-108],[2800,4.22,-87.6]])
const finalRun=attackRoutes({curve,insert,minute,add,smoothAt})
const battle12=curve([[2110,1.3,-29.33],[2130,2.02,-32.3],[2200,3.34,-40.8],[2300,5.44,-57.58],[2400,9.42,-73.31],[2430,14.2,-74.3],[2500,16.92,-76.69],[2530,20.88,-80.16],[2543,22.76,-82.9],[2554,25.45,-85.25],[2558,26.38,-86.702],[2600,26.577,-87.285],[2601,26.252,-87.29],[2602,25.91,-87.028],[2605,24.915,-86.042],[2609,23.542,-84.79],[2612,22.543,-83.748],[2614,22.322,-83.025],[2616,22.649,-82.967],[2620,23.55,-84.242],[2624,23.56,-85.94],[2626,23.14,-86.67],[2635,22.31,-90.635],[2645,20.42,-94.86],[2659,16.302,-99.48],[2710,13.035,-101.27],[2800,8.34,-90.25]])
const battle13=curve([[2025,-9.43,-20.13],[2051,-10.73,-26.45],[2100,-9.23,-28.38],[2130,-3.98,-34.74],[2200,-2.23,-42.63],[2300,1.21,-59.69],[2400,4.67,-75.32],[2500,12.3,-81.01],[2600,24.74,-89.92],[2637,29.6,-90.74],[2653,26.56,-95.32],[2725,14.92,-103.44],[2800,6.51,-93.78]])
const {call,caroline,comus,castor,kempenfelt,fifth}=dusk(curve)
const black=curve([[1810,-7.16,1.59],[1820,-5.72,-.84],[1845,-6.67,-6.16],[1930,-11.5,-17.41],[2030,-12.23,-29.15],[2155,-10.25,-44.2],[2255,-6.2,-57],[2335,-1.27,-63.25],[2345,.095,-65.037],[2359,1.446,-66.501],[2405,2.153,-67.39],[2409,2.773,-67.73],[2413,3.17,-68.02],[2416,3.38,-68.16],[2418,3.42,-68.19]])
const fleetOffset=(s,phase=0)=>{const a=(s%2-.5)*.3;return [(s%4)*.223-.3+a,(Math.floor(s/4)-1)*.266+phase+a*.35]}
const laggards=stragglers(curve,grand)
const sunrise=curve(fastWing)
const lineB=(t,i)=>britishDeployment(grand,cromarty,t,i)
const lineG=(t,i)=>germanDeployment(scheer,elbe,night,t,i,mauve)
// Faulknor and the 1st Division, D pp.332 & 339. Single V-class boat
// seen on the starboard beam; first division breaks off, closes and rejoins.
const goodenough=curve([[2140,-10.95,-38.2],[2154,-11.22,-41.6],[2205,-11.14,-44.38],[2214,-10.73,-46.92],
 [2217,-10.48,-47.87],[2220,-10.03,-48.73],[2223,-9.19,-49.29],[2228,-8.65,-50.37],
 [2235,-7.9,-51.94],[2240,-7.42,-53.06],[2250,-6,-54.85],[2303,-4.2,-57.12]])
const crescent=curve([[2130,-16.12,-35.03],[2150,-14,-41.3],[2201,-12.88,-43.9],[2209,-11.95,-45.79],
 [2214,-11.27,-47.06],[2220,-10.56,-48.84],[2223,-10.31,-49.79],[2226,-10.3,-50.63],
 [2231,-10.48,-51.82],[2240,-9.81,-53.03],[2250,-8.41,-54.39],[2305,-6.42,-57.91]])
// D pp.176–178 & 181; Corbett 45A. Dublin lost the line during the
// engagement. The detached route to the morning rendezvous is conjectural.
const scott=curve([[2150,-11.44,-39.5],[2206,-11.24,-43.92],[2213,-10.75,-45.86],
 [2217,-10.49,-47.09],[2220,-10.439,-48.08],[2223,-10.1,-48.96],[2226,-9.18,-49.44],
 [2230,-8.2,-50.19],[2234,-7.36,-50.79],[2245,-5.8,-53.51],[2300,-3.26,-56.8],
 [2313,.32,-59.22],[2330,1.72,-63.7],[2350,2.97,-68.11],[2415,5.02,-74.7]])
const firstDivision=curve([[1922,4,-3.5],[1930,4.6,-4.95],[1935,4.98,-6.03],[1939,4.97,-7.11],
 [1942,4.69,-7.56],[1944,4.05,-7.56],[1947,3.18,-7.31],[1949,2.59,-7.51],
 [1951,2.35,-8.27],[1957,2.02,-11.31],[2004,1.78,-14.7],[2010,1,-16.34]])
import {nightSearch}from './night-search.mjs'
const missions=nightSearch({add,curve,insert,patch,minute,smoothAt,night})
import {cruiserScreen}from './van.mjs'
const van=cruiserScreen({curve,add,grand,cromarty,minute,patch,port})
import {passageRoutes}from './shoals.mjs'
import {rescueRoutes}from './rescue.mjs'
import {escapeRoutes}from './escape.mjs'
const escape=escapeRoutes({curve,add,patch,minute,smoothAt})
const rescue=rescueRoutes({curve,add,patch,minute,smoothAt})
const passages=passageRoutes({curve,patch,insert,minute,smoothAt,add,night,lineB})
import {minelayerRoute}from './barrier.mjs'
const abdiel=minelayerRoute({call,lineB,curve,patch,smoothAt,add,minute})
import {coveringAttack}from './flotilla-attack.mjs'
const cover=coveringAttack({curve,insert,minute,add})
const ninth=fitNinth({curve,add,patch,minute,smoothAt,beatty})
import {vanActions}from './van-1916.mjs'
const scoutAction=vanActions({curve,insert,patch,add,smoothAt,blend})
const getBase=(s,t)=>scoutAction(s,t,ninth(s,t,mainRoute(s,t)))
const mainRoute=(s,t)=>rescue(s,t,escape(s,t,passages(s,t,missions(s,t,van(s,t,cover(s,t,regularStation(s,t)))))))
const regularStation=(s,t)=>{
 const {unit,order:o,id}=s
 const [a,b]=fleetOffset(o)
 const q=t-o*.874, k=t-o*.646
 let p
 switch(unit){
 case 'B1':case 'B2':case 'B3':case 'B4':case 'B5':case 'B6':{
   const i=(+unit[1]-1)*4+o
   p=lineB(t,i)
   if(unit==='B6')return laggards(s,t,p)
   return p
 }
 case 'BC0':case 'BC1':case 'BC2':{
   const slot=unit==='BC0'?0:unit==='BC1'?o+1:o+4
   // The gap left by a loss closes over several minutes.
   const back=slot-(slot>=3?smoothAt(1628,1644,t):0)
   // A, WM1, WM2. The discrepancy between the wreck spacing and
   // common clock is unresolved. This branch depicts a possible early
   // loss of way at the rear, without assigning a new shell impact.
   const file=unit==='BC2'?.72*smoothAt(1541,1553,t)*(1-smoothAt(1603,1639,t)):0
   const aft=id==='indefatigable'?smoothAt(1559,1603,t):0
   const delay=file+1.93*aft+(id==='newzealand'?1.19*smoothAt(1615,1643,t)*(1-smoothAt(1715,1800,t)):0)
   // D155, GE64–65, C diagram 25. Tiger closes the gap ahead, then
   // sheers to port through the smoke. New Zealand goes to starboard.
   const tiger=id==='tiger',zealand=id==='newzealand'
   const gain=smoothAt(1606,1625,t)*(1-smoothAt(1628,1645,t))
   const close=tiger?.365*gain:zealand?.934*gain:0
   p=add(beatty(t-back*.938-delay+close),-.135*aft,.02*aft)
   if(tiger||zealand){
     const pass=tiger?.044*smoothAt(1626,1626.79,t)*(1-smoothAt(1627.21,1629.19,t))
              :-.087*smoothAt(1626,1627.25,t)*(1-smoothAt(1628.24,1630.16,t))
     p=add(p,pass*.794,pass*.608)
   }
   if(t>minute(1930)&&t<minute(2320))p=insert(t,p,lagged(beatty,t,back,532),1930,2002,2220,2320)
   if(unit==='BC2'&&t<minute(1551)){
       const step=smoothAt(1330,1355,t),j=o*.99
       const wing=add(beatty(t-j),1.58+.86*step,2.55-.8*step)
       const join=patch(t,wing,joinSecond(t-j),1452,1513)
       return insert(t-j,p,join,800,1015,1540,1549)
     }
     return p
 }
 case 'BC3':{
   if(!o)return hood(t)
   // D165, 170. The two following ships turn out clear of the wreck,
   // lose speed, then fall in astern of New Zealand.
   const atWreck=t-.954*o
   const turn=smoothAt(1828,1831,atWreck)*(1-smoothAt(1831,1835,atWreck))
   const distance=lagged(hood,t,o-1,552)
   p=blend(hood(atWreck),distance,smoothAt(1836,1848,t))
   p=add(p,turn*.111,turn*.247)
   const astern=beatty(t-(3+o)*.996)
   const joined=t>minute(1930)&&t<minute(2320)?insert(t,astern,lagged(beatty,t,o+3,532),1930,2002,2220,2320):astern
   return patch(t,p,joined,1848,1859)
 }
 case 'BS5':{
   p=fifthAtNight(grand,t,o,evan(t-o*.995))
   p=patch(t,p,sunrise(t-(o===3?2:o)*1.07),2555,2622)
   if(id==='warspite'){
     // C 29–31 and Molteno's account. Starboard wheel jam, two
     // involuntary turns at about 17–21 kn. The centre itself moves.
     const u=clamp((t-minute(1821)-.27)/8.73),r=.219
     const ang=u*4*Math.PI
     const turn=[-6.12-.4*u+Math.sin(ang)*r,-2.23-.07*u+Math.cos(ang)*r]
     p=patch(t,patch(t,p,turn,1816,1821),warwounded(t),1828,1831)
   }
   return p
 }
 case 'A1':{
   p=add(grand(q+16),2.13,-3.8)
   p=insert(t,p,arb(q),1430,1625,1850,2050)
   if(id==='blackprince')return patch(t,p,black(t),1755,1815)
   if(id==='warrior')return patch(t,p,labour(t),1808,1817)
   return p
 }
 case 'A2':return add(grand(q+21),-1.44-o*.91,-2.72-o*.48)
 case 'L1':{
   const delay=(id==='inconstant'?2-2*smoothAt(1811,1845,t):o)*1.12
   p=add(galatea(t-delay),o*.028,o*.032)
   if(id==='galatea')return insert(t,p,fan(t),1804,1807,2612,2635)
   if(o>=2)p=insert(t,p,inconstantFirst(t-(o-2)*1.06),800,1030,1455,1537)
   return p
 }
 case 'L2':{
   p=insert(t,add(beatty(q),5.7,-1.52),scoutsEast(q),730,1000,2635,3000)
   if(id==='dublin'){
      const side=smoothAt(2330,2430,t)*(1-smoothAt(3300,3405,t))
      return insert(t,add(p,side*5.45,side*1.21),scott(t),2130,2208,2330,2450)
   }
   return insert(t,p,goodenough(t-o*.742),2130,2205,2240,2320)
 }
 case 'L3':return insert(t,add(beatty(q+.17),-1.7+o*.08,3.3-o*.47),l3(q),800,1100,1830,1900)
 case 'L4':{
   const spread=1-smoothAt(1745,1810,t)
   const main=id==='royalist'||id==='caroline'?caroline:id==='comus'?comus:call
   const early=add(call(t),-o*.419,-o*.622)
   const base=add(grand(q+6),2.72,1.32)
   const slot=t-o*1.15
   p=blend(patch(t,main(slot),call(slot),2131,2200),early,spread)
   return insert(t,base,p,1250,1545,2656,2755)
 }
 case 'LS':return add(grand(t-3.4-o*4),-2.25,1.28)
 case 'LH':return id==='chester'?insert(t,add(hood(q),-.72,.43),hoodScreen(t),1610,1700,1800,1840):add(hood(q),.62,-1.21)
 case 'DS':{
    const normal=add(grand(q-7),-1.7,.14+o*.09)
    return id==='abdiel'?abdiel(t,normal):normal
 }
 case 'AV':return engadine(t)
 case 'D1':{
    p=add(beatty(k+1.7),-1.22,.18)
    if(id==='fearless')return laggards(s,t,p)
    if(id==='defender')p=patch(t,p,defender(t),1725,1858)
    return p
 }
 case 'D9':return add(beatty(k+1.03),.63,.72)
 case 'D4':{
    p=add(grand(k-6.3),-3.82,1.21)
    p=insert(t,p,add(battle4(t-o*.387-((id==='garland'||id==='contest')?4.5*smoothAt(2332,2341,t)*(1-smoothAt(2355,2425,t)):0)),a*.35,b*.3),1955,2130,2650,2800)
    if(t>=minute(2010)&&t<minute(2310)){
       const order=[0,1,2,3,4,5,10,11,6,7,8,9][o], flank=order>4?1:0
       const single=smoothAt(2222,2250,t),slot=order-flank*5*(1-single)
       const d=fourthScreen(t-slot*.56)
       p=insert(t,p,add(d,flank*(1-single)*.617,0),2010,2116,2250,2310)
    }
    if(id==='tipperary')p=add(p,-.31*smoothAt(2310,2327,t),.60*smoothAt(2310,2327,t))

    return p
 }
 case 'D4G':return add(grand(k-15),-2.31,-2.16)
 case 'D4H':return insert(t,add(hood(k),.94,-.67),shark(k),1652,1745,1830,1900)
 case 'D11':{
   const order=[0,3,4,1,5,6,7,8,9,10,2,11,12,13,14,15][o]
   const leader=t<minute(2620)?lagged(castor,t,order,349):lagged(castor,t,order,349+44*smoothAt(2620,2640,t))
   const flank=lagged(kempenfelt,t,order-9,346)
   const old=add(grand(t-order*.682+7),2.71+a,-.46+b)
   p=order>=9?insert(t,add(leader,a*.45*(1-smoothAt(2412,2535,t)),b*.35*(1-smoothAt(2412,2535,t))),flank,1912,1956,2218,2308):leader
   return insert(t,old,p,1817,1945,2732,2859)
 }
 case 'D12':{
    p=insert(t,add(grand(k-2),.56+a,3.66+b),add(battle12(k),a*.37,b*.46),1950,2130,2645,2759)
    if(t>minute(2535)&&t<minute(2640)){
       const j=id==='marvel'?1.94:o>=5?o+2:o
       const close=id==='marvel'?smoothAt(2603,2609,t)*(1-smoothAt(2610,2617,t)):0
       let q=add(battle12(t-j*.51),-.173*close,-.46*close)
       p=insert(t,p,q,2535,2553,2621,2640)
    }
    if(t>minute(2535))return finalRun(t,p,o,id)
    if(o===0)return add(p,-.52*smoothAt(1918,1935,t)*(1-smoothAt(1939,1956,t)),1.34*smoothAt(1918,1935,t)*(1-smoothAt(1940,1959,t)))
    if(o<=4)return insert(t,p,firstDivision(t-(o-1)*.565),1912,1932,2006,2027)
    return p
 }
 case 'D13':{
   p=add(beatty(k+3.28),1.32+a,.14+b)
   const attack=add(chase(t-(o-6)*.412),a*.5,b*.4)
   p=insert(t,p,attack,1550,1615,1710,1750)
   if(id==='onslow'||id==='moresby'){
      const other=id==='moresby'
      const escorts=add(aidTender(t-(other?.86:0)),other?-.48:0,other?.22:0)
      p=insert(t,p,escorts,1445,1457,other?1658:1740,other?1750:1814)
    }
    // D228. This escort was detached with Onslow, but attacked
    // separately at the turn north. She did not follow Beatty yet.
    if(id==='moresby')p=insert(t,p,thirdShip(t),1638,1654,1750,1824)
    if(id==='petard')p=insert(t,p,petard(t),1604,1612,1717,1753)
   if(id==='onslow')return patch(t,p,add(defender(t-.57),.09,-.07),1750,1824)
   if(id==='nomad')p=add(p,-.33*smoothAt(1615,1622,t),.62*smoothAt(1615,1622,t))
   return insert(t,p,add(battle13(t-(o-12)*.617),a*.47,b*.36),1940,2120,2700,2800)
 }
 case 'G3':case 'GF':case 'G1':case 'G2':return lineG(t,({G3:0,GF:7,G1:8,G2:16})[unit]+o)
 case 'R1':{
    if(id==='moltke'&&t>minute(2124))return helmMoltke(t)
    if(id==='lutzow')return patch(t,hipper(t),crippled(t),1837,1845)
    const slot=o-smoothAt(1840,1855,t)
    const org=hipper(t-slot*1.047)
    p=t<=minute(1536)||t>=minute(2116)?org:insert(t,org,lagged(hipper,t,slot,500),1536,1546,2051,2116)
    if((id==='derfflinger'||id==='vondertann')&&t>=minute(2104)){
       const fourth=id==='vondertann'?1:0
       const slow=patch(t,lastScouts(t-fourth*1.47),night(t-(22+fourth)*1.12),2200,2222)
       p=patch(t,p,slow,2104,2124)
    }
    // Keep clear as Moltke closes the boat carrying Hipper.
    if(id==='seydlitz'&&t>minute(2123)){
       const check=smoothAt(2127,2135,t)*(1-smoothAt(2142,2154,t))
       const clear=smoothAt(2123,2129,t)*(1-smoothAt(2130,2134,t))
       p=add(p,.14*clear-.083*check,.237*check)
    }
    if(id==='seydlitz'&&t>=minute(2140)){
       const trailing=add(helmMoltke(t-1.19),-.257,-.036)
       p=patch(t,p,trailing,2140,2208)
    }
    return id==='seydlitz'&&t>minute(1650)&&t<minute(1708)?insert(t,p,avoid(t),1650,1653,1702,1708):p
 }
 case 'R2':{
   // G30–31. II Scouting Group passes ahead of the old ships.
   p=add(scouts(q),0,-1.247*smoothAt(2017,2034,t)*(1-smoothAt(2041,2106,t)))
   if(id==='frankfurt'||id==='pillau')p=insert(t,p,secondScreen(t-o*.461),2116,2143,2249,2317)
   if(id==='elbing')p=insert(t,p,damagedScout(t),2116,2148,2250,2318)
   if(id==='elbing')p=insert(t,p,elbingFirst(t),1200,1315,1501,1518)
   if(id==='wiesbaden')p=add(p,-1.9*smoothAt(1740,1756,t),.135*smoothAt(1740,1756,t))
   return p
 }
 case 'R4':{
    p=insert(t,add(lineG(q,0),1.62,-1.39),reuter(q),1300,1530,2340,2500)
    return insert(t,p,crescent(t-o*.772),2112,2200,2239,2325)
 }
 case 'T0':{
   p=o===0?add(lineG(t,6),-1.4,1.2):add(hipper(t-4),-1.42,-1)
   if(!o){
      p=insert(t,p,add(lineG(t+6,15),-.9,-.26),2200,2325,2345,2420)
      p=insert(t,p,michelsenRoute(t),2048,2105,2249,2318)
   }
   else {
     p=insert(t,p,add(shark(t),-2.32,-.94),1745,1802,1806,1830)
     // A continuous turning circle as the cruisers approach the screen.
     p=add(p,-.12*smoothAt(1753,1757,t)*(1-smoothAt(1802,1808,t)),.32*smoothAt(1753,1757,t)*(1-smoothAt(1757,1802,t)))
     p=add(p,.32*smoothAt(1809,1815,t)*(1-smoothAt(1816,1824,t)),-.056*smoothAt(1808,1811,t)*(1-smoothAt(1811,1817,t)))
   }
   return p
 }
 case 'T1':{
   p=add(hipper(k-4.45),-1.38,-1.77)
   if(id==='g39'){
       const come=patch(t,p,add(crippled(t),-.022,.052),1835,1856)
       const f=smoothAt(1942,2011,t)*(1-smoothAt(2134,2149,t))+smoothAt(2200,2220,t)
       return patch(t,come,add(helmMoltke(t),.038+.43*f,.022+.25*f),1902,1952)
   }
   p=patch(t,p,add(crippled(t),a*.87,b*1.5+(o%2?.54:-.52)),1845,1933)
   if(id!=='s32')p=patch(t,p,lastEscort(t,id),2431,2508)
   return patch(t,p,add(night(t-93-o),a,b),2606,3050)
 }
 case 'T2':{
   p=add(scouts(k),-.84+a,-.3+b)
   p=insert(t,p,add(scouts(t),-1.23+.235*(o%5),-.32-Math.floor(o/5)*.28),1430,1455,1536,1555)
   if(id==='b109'||id==='b110')p=insert(t,p,add(contact(t-(o-5)*.15),(o-5)*.134,(o-5)*.19),1300,1350,1451,1511)
   return p
 }
 case 'T3':{
   p=insert(t,add(lineG(k,1),2.82+a,.37+b),add(destroy(k),a,b),1640,1750,1945,2035)
   if(id==='v48')p=add(p,0,-.63*smoothAt(1907,1922,t))
   if(id==='s54')p=insert(t,p,s54(t),1820,1853,1902,1928)
   return p
 }
 case 'T5':return insert(t,add(lineG(k,7),-2.41+a,-1.19+b),lagged(fifth,t,o,326),1910,1957,2057,2140)
 case 'T6':{
   p=add(hipper(k+1.66),1.51+a,-1.92+b)
   if(id==='v45'||id==='g37'){
     p=patch(t,p,add(crippled(t),id==='v45'?.29:.55,id==='v45'?-.32:.67),1835,1902)
     p=patch(t,p,lastEscort(t,id),2431,2508)
     return patch(t,p,add(night(t-93-o),a,b),2606,3050)
   }
   if(o>=4)return insert(t,p,add(crippled(t),.95+(o-5)*.31,.61-(o-5)*.31),1848,1903,1941,2013)
   return insert(t,p,add(ambush(t+2.73-o*.39),a*.4-.16,b*.52+1.56),1847,1916,1927,1959)
 }
 case 'T7':{
    const order=[0,3,4,5,1,2,6,7,8][o]
    const line=seventhScreen(t-order*.289)
    return insert(t,add(lineG(k,13),1.84+a,1.56+b),line,2050,2126,2211,2315)
 }
 case 'T9':{
   p=add(hipper(k-1.8),-1.87+a,-1.52+b)
   p=insert(t,p,add(screen(t-(o-4)*.408),a*.52,b*.56),1510,1553,1659,1716)
   if(['v30','s34','s33'].includes(id))return insert(t,p,add(crippled(t),-1.13+(o-6)*.47,1.2+(o-6)*.17),1842,1904,1942,2015)
   return insert(t,p,add(ambush(t-(o-3)*.43),a*.54,b*.61),1700,1756,1940,2010)
 }
 default:throw Error(unit)
 }
}
import {channels,port,jadeLane}from './departure.mjs'
const departure=channels(curve)
// Individual moorings and the outbound fairways are illustrative.
const ports={
 elbe:[93,-183.4,5,256,452],
 jade:[72.2,-185.33,10,227,425], jadeFirst:[72.1,-183.2,9,55,250]
}
function origin(s){
 const {unit,fleet}=s
 if(fleet==='DE'){
  if(unit==='G2')return 'elbe'
  return ['R1','R2','T1','T2','T6','T9'].includes(unit)?'jadeFirst':'jade'
 }
 return port(s)
}
export function createPaths(db){
 const portsUsed={},drift=['wiesbaden','nestor','nomad','shark','v27','v48','tipperary']
 return db.ships.map((s,serial)=>{
  const key=s.id==="regensburg"?"jadeFirst":origin(s)
  const [x,y,width,dep,off]=ports[key]||[0,0,1,0,0],i=portsUsed[key]??0
  portsUsed[key]=i+1
  const px=(i%width-width*.5)*.216,py=(Math.floor(i/width)-2)*.239
  const pilot=s.fleet==='GB'?departure(s,key,i):null
  const moor=pilot?.home||[x+px-.24*py,y+py+px*.14]
  const castOff=pilot?.castOff??minute(dep)+(i%7)*1.08
  const fail=db.damage.find(d=>d.ship===s.id&&d.kind==='disable'&&drift.includes(s.id))
  const sink=db.damage.find(d=>d.ship===s.id&&d.kind==='lost')
  const failAt=(fail?.time??Infinity)/60
  const lostAt=(sink?.time??Infinity)/60
  const dying=Math.min(failAt,lostAt)
  const sudden=failAt>=lostAt&&['forward','double','split'].includes(sink?.style)
  const originAt=Number.isFinite(dying)?getBase(s,dying):null
  const after=(t)=>{
    const sea=t-dying
    // Wind and current are plausible drift, not instrument readings.
    return add(originAt,sea*.0027,-sea*.0021)
  }
  const path=t=>{
    if(t<=castOff)return moor
    if(t>=dying)return after(Math.min(t,lostAt+1))
    let p=getBase(s,t)
    if(pilot){
       if(t<pilot.resume)p=blend(pilot.fairway(t),p,smooth(pilot.merge,pilot.resume,t))
    }else{
       if(t<minute(off))p=blend(moor,p,smooth(castOff,minute(off),t))
       p=jadeLane(p,t)
    }
    if(t>dying-.55&&!sudden)p=blend(p,originAt,smooth(dying-.55,dying+.06,t))
    if(s.fleet==='DE'&&s.unit!=='T2'&&!['seydlitz','pillau'].includes(s.id)&&!escape.late.has(s.id)&&!rescue.late.includes(s.id)&&!sink&&t>minute(3230)){
      const j=serial%99
      const home=[72.51+(j%10-4.5)*.24,-185.14+(Math.floor(j/10)-4)*.255]
      p=patch(t,p,home,3300,3555)
    }
    return p
  }
  return {s,path,castOff,dying,lostAt,sudden,loss:sink,endOfLife:lostAt+(sink?.duration||0)/60}
 })
}
