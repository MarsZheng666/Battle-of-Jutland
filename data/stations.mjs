/**
 * Routes and station keeping, minutes, true north and nautical miles.
 * A differentiated curve fitted to station references, never a claim of GPS precision.
 * Compiled offline. See tracks.mjs; each of these constraints can be edited independently.
 */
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
const routes=Object.fromEntries(Object.entries(marks).map(([k,v])=>[k,curve(v)]))
const {grand,scheer,beatty,hipper,evan,hood,galatea,scouts,night}=routes
// Separate movements. H.I, H.V–VIII, X, XII, XIV, XV, XVIII; G.2, G.5–15, G.24, G.35–36.
const cromarty=curve([[-2145,-316.4,40.9],[-2220,-315.6,40.9],[-2300,-307,43],[100,-274,51],[400,-223,60],[700,-173,69],[1000,-126,72],[1200,-99,69]])
const elbe=curve([[100,94,-184],[300,92.4,-183.8],[400,79,-177],[530,63,-164],[730,61,-134],[1030,47,-92],[1200,37,-79]])
const scoutsEast=curve([[800,-132,-10],[1030,-87,-2],[1200,-52,-1.7],[1350,-22,-1.8],[1420,-10.3,-7.9],[1440,-12.2,-3.1],[1500,-18.1,.63],[1530,-19.1,4.6],[1600,-9,-1.7],[1620,-4.7,-8.8],[1633,-2.6,-13.8],[1640,-1.35,-16.1],[1645,-2.05,-17.33],[1700,-6.17,-13.55],[1730,-11.4,-4.66],[1800,-5.1,4.92],[1840,3.1,-6.1],[1920,6.3,-15.1],[2015,-8.35,-22.75],[2124,-9.2,-35.4],[2200,-11.1,-45],[2215,-11.84,-46.96],[2223,-10.75,-48.92],[2232,-8.93,-51.06],[2300,-4.33,-56.29],[2400,1.79,-73.05],[2635,11,-116.22],[2650,9.55,-120.2],[3000,0,-67]])
const arb=curve([[1530,-45,23],[1650,-24,7],[1730,-14.2,2.24],[1755,-8.5,1.8],[1805,-6.1,1.65],[1817,-4.7,-1.4],[1822,-5.51,-2.91],[1831,-7.9,-1.4],[1850,-4.9,3.22],[1930,3.27,-5.12],[2100,-5.33,-29.46]])
const engadine=curve([[-2100,-307,-58.3],[-2300,-284,-56],[400,-189,-22],[800,-112,-8],[1200,-45,-5],[1430,-14.6,-4.32],[1455,-19.25,.3],[1505,-21.4,1.15],[1517,-21.41,1.17],[1532,-20.4,1.31],[1610,-18.2,-4.1],[1700,-12.36,-8.06],[1800,-11.66,-2.43],[1845,-7.1,-2.36],[1900,-6.3,-2.3],[2005,-6.71,-1.9],[2200,-18.7,3.4],[2400,-32.3,10.32],[2800,-57.22,24.24],[3225,-75.33,32.2],[3300,-76,32.84],[3600,-117,42.2]])
const defender=curve([[1822,-1.2,-2.44],[1828,-1.47,-3.58],[1840,-2.43,-3.64],[1858,-2.54,-3.54],[1915,-2.86,-3.14],[1935,-3.7,-2.62],[2030,-9.14,.46],[2330,-27.64,6.7],[3000,-70,21],[3600,-117,26.6]])
const warwounded=curve([[1830,-6.1,.5],[1840,-8.5,-.26],[1900,-12.83,1.44],[1930,-19.1,2.3],[2130,-51.3,-.77],[2400,-87.2,-10.9],[3200,-207,-36.9],[3600,-270,-50]])
const hoodScreen=curve([[1640,-6.33,10.15],[1700,1,5.33],[1721,6.78,.8],[1737,4.24,-1.92],[1742,4.76,-2.47],[1752,6.6,-1.81],[1800,7.35,.12],[1840,8.33,6.23]])
const reuter=curve([[1510,10,-41],[1600,5.02,-27.2],[1633,-.01,-18.4],[1642,.66,-21.1],[1652,-1.34,-21.35],[1710,-3.1,-17.67],[1745,-7.74,-9.54],[1815,-8.44,-2.87],[1855,-10.34,-9.66],[1920,-6.41,-11.53],[2000,-13.63,-20.18],[2100,-17.95,-32.64],[2150,-14.83,-43.63],[2205,-12.22,-46.33],[2223,-10.52,-50.22],[2235,-8.99,-51.44],[2300,-6.9,-56.8],[2400,1,-68.3]])
// A ship disabled at sea continues to drift. Tows are separate routes, not a freeze of an entire group.
const crippled=curve([[1833,2.45,-4.25],[1843,1.24,-5.71],[1855,-.55,-6.89],[1920,-3.44,-8.15],[1938,-3.94,-10.72],[2000,-4.67,-14.43],[2100,-4.85,-23.2],[2200,-4.5,-31.1],[2300,-3.95,-38],[2400,-3.42,-42.16],[2500,-3.25,-45.14],[2545,-3.94,-45.34],[2605,-3.97,-45.5]])
// Reconstruct two transfers from C and German signals 1860,1898–1900,1933–1938.
// A short stop out of the column. The exact positions are not attested.
const transfer=curve([[2110,-16,-30],[2129,-16.07,-34.8],[2144,-14.41,-38.58],[2151,-13.65,-40.21],[2155,-13.57,-40.36],[2158,-13.56,-40.38],[2201,-13.35,-40.81],[2212,-11.8,-44.25],[2230,-9.33,-48.67],[2248,-6.62,-52.24]])
const helmMoltke=t=>insert(t,hipper(t-2.094),transfer(t),2124,2143,2220,2300)
const chase=curve([[1600,-9.42,-7.6],[1610,-6.35,-11.23],[1616,-4.41,-13.25],[1620,-3.69,-14.47],[1627,-2.48,-17.43],[1632,-2.03,-19.13],[1639,-1.7,-21.83],[1645,-3.23,-21.54],[1657,-5.5,-16.65],[1712,-8,-10.38],[1742,-11.46,1.7]])
const petard=curve([[1612,-6.14,-12.41],[1618,-4.7,-14.19],[1625,-3.06,-16.59],[1630,-2.42,-17.74],[1640,-2.74,-20.29],[1648,-1.31,-21.96],[1655,-1.73,-22.18],[1705,-3.18,-18.66],[1720,-8,-13.66],[1742,-12.61,-4.19]])
const screen=curve([[1540,-7.61,6.8],[1555,-6.81,-3.95],[1604,-5.15,-8.53],[1613,-3.32,-12.39],[1620,-3.49,-14.98],[1629,-2.81,-17.65],[1642,-.35,-21.67],[1652,3.76,-19.45],[1720,-3.44,-10.73]])
const contact=curve([[1350,-.24,-9.4],[1410,-3.6,-5.42],[1420,-5.25,-4.55],[1428,-6.68,-4.33],[1431,-6.02,-4.91],[1436,-4.95,-5.75],[1450,-8.51,-.23],[1510,-13.23,6.32]])
const ambush=curve([[1650,-6.67,-14.65],[1720,-8.85,-4.63],[1742,-4.55,2.29],[1756,1.36,3.56],[1804,3.12,1.12],[1816,.18,-1.79],[1824,-1.7,-3.34],[1835,-4.9,-6],[1900,-2.7,-4.11],[1910,-.23,-4.29],[1917,2.98,-4.21],[1921,4.36,-4.87],[1925,3.05,-6.21],[1928,1.55,-6.87],[1945,-6.6,-8.62],[2005,-11.21,-15.2]])
const destroy=curve([[1700,-.32,-13.45],[1745,-3.47,.59],[1806,-1.43,1.41],[1815,-3.21,-1.24],[1835,-2.91,-6.27],[1855,-4.02,-5.32],[1907,-1.05,-4.11],[1919,2.69,-5.54],[1923,2.85,-5.97],[1928,1.29,-7.62],[1940,-4.65,-9.28],[2010,-10.43,-14.44]])
const shark=curve([[1735,9.25,-3.11],[1747,7.53,-.22],[1757,3.23,-.98],[1804,.31,-1.11],[1813,-.28,-2.91],[1835,8.2,-4.6]])
const s54=curve([[1830,-5,-9],[1854,-1.3,-2.38],[1902,1,-2.35],[1910,-1.59,-5.37],[1930,-4,-8.35]])
const battle4=curve([[2110,-2.66,-28.4],[2130,-2.72,-33.1],[2200,-3.9,-40.3],[2235,-4.43,-50.14],[2300,-4.45,-57.19],[2330,-3.8,-63.65],[2336,-2.72,-65.1],[2348,-.02,-68],[2400,2.63,-69.68],[2424,6.84,-73.14],[2442,8.37,-77.66],[2530,8.45,-90.42],[2630,10.43,-107.46],[2700,10.61,-108],[2800,4.22,-87.6]])
const battle12=curve([[2110,1.3,-29.33],[2130,2.02,-32.3],[2200,3.34,-40.8],[2300,5.44,-57.58],[2400,9.42,-73.31],[2500,14.25,-83.7],[2550,20.77,-88.31],[2605,22.31,-87.34],[2611,23.02,-85.14],[2620,25.49,-86.41],[2640,22.87,-94.61],[2700,16.94,-99.34],[2800,8.34,-90.25]])
const battle13=curve([[2100,-10.6,-26.55],[2130,-3.98,-34.74],[2200,-2.23,-42.63],[2300,1.21,-59.69],[2400,4.67,-75.32],[2500,12.3,-81.01],[2600,24.74,-89.92],[2637,29.6,-90.74],[2653,26.56,-95.32],[2725,14.92,-103.44],[2800,6.51,-93.78]])
const castor=curve([[2124,-6.23,-35.26],[2148,-10.8,-40.54],[2204,-12.75,-44.72],[2220,-8.21,-48.67],[2300,-2.86,-59.3],[2400,1.55,-73.54],[2630,9.91,-109.3],[2700,8.81,-113.3],[2800,5.11,-96.2]])
const black=curve([[1810,-7.16,1.59],[1820,-5.72,-.84],[1845,-6.67,-6.16],[1930,-11.5,-17.41],[2030,-12.23,-29.15],[2155,-10.25,-44.2],[2255,-6.2,-57],[2345,-.23,-66.1],[2409,2.72,-68.33],[2415,3.19,-69.5]])
const fleetOffset=(s,phase=0)=>{const a=(s%2-.5)*.3;return [(s%4)*.223-.3+a,(Math.floor(s/4)-1)*.266+phase+a*.35]}
const lineB=(t,i)=>{
 // Divisions disposed from east (port) to west. Afternoon head separation ~2,000 yd.
 const d=Math.floor(i/4),slot=i%4,ld=t-slot*.928,pos=grand(ld)
 const f=1-smoothAt(2150,2300,t)*.32,dr=1-smoothAt(1940,2110,t)
 const side=(2.5-d)*f
 const six=add(pos,side*.548,side*.86)
 const lead=add(grand(t-i*.913),1.37*dr,2.15*dr)
 let p=patch(t,six,lead,1815+d,1833+d*2)
 if(d<2)p=patch(t,add(cromarty(ld),(.5-d)*.42,(.5-d)*.75),p,700,1200)
 return p
}
const vx=.553,vy=Math.sqrt(1-vx*vx)
const pivot=minute(1833), uTurnDuration=2.72
export function reversal(t,i){
 // With all stations turning simultaneously through starboard semicircles,
 // the order relative to the heading reverses, but the projected spacing is conserved.
 const gap=(i*.282+Math.floor(i/4)*.073)
 let p=[-3.3-gap*vx,-2.21-gap*vy],sign=1
 const R=.226
 for(const order of [pivot,pivot+22,pivot+44]){
   if(t<=order)break
   const q=Math.PI*clamp((t-order)/uTurnDuration)
   const ahead=sign*(R*Math.sin(q)+clamp((t-order-uTurnDuration),0,22-uTurnDuration)*(-.259))
   const right=sign*R*(1-Math.cos(q))
   p=add(p,ahead*vx+right*vy,ahead*vy-right*vx)
   sign=-sign
 }
 return p
}
const lineG=(t,i)=>{
 const old=i>=16,lead=t-i*1.09
 const d=scheer(lead)
 const first=add(d,0,2.58*smoothAt(1645,1815,lead))
 let p=t<pivot-30?first:t<pivot?blend(first,reversal(pivot,i).map((x,j)=>x+(t-pivot)*.259*(j?vy:vx)),smooth(pivot-31,pivot-3,t)):reversal(t,i)
 // The II Squadron re-forms aft, with I Squadron leading under Westfalen.
 const k=old?i:15-i
 if(old)p=patch(t,add(elbe(t-(i-16)*1.2),0,-.3),p,730,1115)
 const after=night(t-k*1.183)
 return patch(t,p,after,old?1916:1920,old?2019:2001)
}
const getBase=(s,t)=>{
 const {unit,order:o,id}=s
 const [a,b]=fleetOffset(o)
 const q=t-o*.874, k=t-o*.646
 let p
 switch(unit){
 case 'B1':case 'B2':case 'B3':case 'B4':case 'B5':case 'B6':{
   const i=(+unit[1]-1)*4+o
   p=lineB(t,i)
   if(unit==='B6')p=add(p,-smoothAt(2215,2615,t)*.21,smoothAt(2215,2615,t)*2.23)
   if(id==='marlborough')p=patch(t,p,add([-4.9,-100.3],-Math.max(0,t-minute(2735))*.176,Math.max(0,t-minute(2735))*.103),2603,2800)
   return p
 }
 case 'BC0':case 'BC1':case 'BC2':{
   const slot=unit==='BC0'?0:unit==='BC1'?o+1:o+4
   // The gap left by a loss closes over several minutes.
   const back=slot-(slot>=3?smoothAt(1628,1644,t):0)
   p=beatty(t-back*.938-(id==="newzealand"?1.19*smoothAt(1615,1643,t)*(1-smoothAt(1715,1800,t)):0))
   return unit==='BC2'?add(p,-3.1*(1-smoothAt(1500,1536,t)),1.35*(1-smoothAt(1500,1536,t))):p
 }
 case 'BC3':return hood(q)
 case 'BS5':{
   p=evan(t-o*.995)
   if(id==='warspite'){
     const u=clamp((t-minute(1819))/9.2),r=.274
     // Starboard wheel jam. Two tight circles followed by withdrawal.
     const turn=[-7.23+Math.cos(u*4*Math.PI)*r,1.42-Math.sin(u*4*Math.PI)*r]
     p=patch(t,patch(t,p,turn,1815,1819),warwounded(t),1828,1832)
   }
   return p
 }
 case 'A1':{
   p=add(grand(q+16),2.13,-3.8)
   p=insert(t,p,arb(q),1430,1625,1850,2050)
   if(id==='blackprince')return patch(t,p,black(t),1755,1815)
   if(id==='warrior')return patch(t,p,add(engadine(t-.64),-.03,-.11),1818,1856)
   return p
 }
 case 'A2':return add(grand(q+21),-1.44-o*.91,-2.72-o*.48)
 case 'L1':return add(galatea(t-o*1.12),o*.028,o*.032)
 case 'L2':return insert(t,add(beatty(q),5.7,-1.52),scoutsEast(q),730,1000,2635,3000)
 case 'L3':return add(beatty(q+.17),-1.7+o*.08,3.3-o*.47)
 case 'L4':return add(grand(q+6),2.72-4.55*smoothAt(1845,1918,t)*(1-smoothAt(1928,1950,t)),1.32)
 case 'LS':return add(grand(t-3.4-o*4),-2.25,1.28)
 case 'LH':return id==='chester'?insert(t,add(hood(q),-.72,.43),hoodScreen(t),1610,1700,1800,1840):add(hood(q),.62,-1.21)
 case 'DS':return add(grand(q-7),-1.7,.14+o*.09)
 case 'AV':return engadine(t)
 case 'D1':{
    p=add(beatty(k+1.7),-1.22,.18)
    if(id==='defender')p=patch(t,p,defender(t),1725,1858)
    return p
 }
 case 'D9':return add(beatty(k+1.03),.63,.72)
 case 'D4':{
    p=add(grand(k-6.3),-3.82,1.21)
    p=insert(t,p,add(battle4(t-o*.387),a*.35,b*.3),1955,2130,2650,2800)
    if(id==='spitfire')p=insert(t,p,add(lineG(t,14),.055,-.032),2329,2334,2334,2340)
    if(id==='sparrowhawk')p=patch(t,p,add(battle4(minute(2355)-1.94),-.15,-.12+.0031*(t-minute(2355))),2349,2355)
    if(id==='broke')p=patch(t,p,add(battle4(minute(2355)-1.94),-.19,.004*(t-minute(2355))),2352,2355)
    if(id==='spitfire'||id==='broke')p=add(p,-Math.max(0,t-minute(2410))*.122,Math.max(0,t-minute(2410))*.081)
    return p
 }
 case 'D4G':return add(grand(k-15),-2.31,-2.16)
 case 'D4H':return insert(t,add(hood(k),.94,-.67),shark(k),1652,1745,1830,1900)
 case 'D11':return insert(t,add(grand(k+7),2.71+a,-.46+b),add(castor(k),a*.45,b*.35),2000,2148,2630,2800)
 case 'D12':return insert(t,add(grand(k-2),.56+a,3.66+b),add(battle12(k),a*.37,b*.46),1950,2130,2645,2759)
 case 'D13':{
   p=add(beatty(k+3.28),1.32+a,.14+b)
   const attack=add(chase(t-(o-6)*.412),a*.5,b*.4)
   p=insert(t,p,attack,1550,1615,1710,1750)
   if(id==='petard')p=insert(t,p,petard(t),1604,1612,1717,1753)
   if(id==='onslow')return patch(t,p,add(defender(t-.57),.09,-.07),1750,1824)
   if(id==='nomad')p=add(p,-.33*smoothAt(1615,1622,t),.62*smoothAt(1615,1622,t))
   return insert(t,p,add(battle13(t-(o-12)*.617),a*.47,b*.36),1940,2120,2700,2800)
 }
 case 'G3':case 'GF':case 'G1':case 'G2':return lineG(t,({G3:0,GF:7,G1:8,G2:16})[unit]+o)
 case 'R1':{
    if(id==='moltke'&&t>minute(2124))return helmMoltke(t)
    if(id==='lutzow')return patch(t,hipper(t),crippled(t),1837,1845)
    return hipper(t-(o-smoothAt(1840,1855,t))*1.047)
 }
 case 'R2':{
   p=scouts(q)
   if(id==='elbing')p=patch(t,insert(t,p,add(lineG(t,12),.08,.03),2317,2340,2340,2350),add(lineG(minute(2340),12),.07,.004*(t-minute(2340))),2340,2342)
   if(id==='wiesbaden')p=add(p,-1.9*smoothAt(1740,1756,t),.135*smoothAt(1740,1756,t))
   return p
 }
 case 'R4':return insert(t,add(lineG(q,0),1.62,-1.39),reuter(q),1300,1530,2340,2500)
 case 'T0':{
   p=o===0?add(lineG(t,6),-1.4,1.2):add(hipper(t-4),-1.42,-1)
   if(!o)p=insert(t,p,add(lineG(t+6,15),-.9,-.26),2200,2325,2345,2420)
   else p=insert(t,p,add(shark(t),-2.32,-.94),1745,1802,1806,1830)
   return p
 }
 case 'T1':{
   p=add(hipper(k-4.45),-1.38,-1.77)
   if(id==='g39'){
       const come=patch(t,p,add(crippled(t),.012,-.038),1835,1856)
       const f=smoothAt(1942,2011,t)*(1-smoothAt(2134,2149,t))+smoothAt(2200,2220,t)
       return patch(t,come,add(helmMoltke(t),.038+.43*f,.022+.25*f),1902,1952)
   }
   p=patch(t,p,add(crippled(t),a*.87,b*1.5+(o%2?.54:-.52)),1845,1933)
   return patch(t,p,add(night(t-93-o),a,b),2606,3050)
 }
 case 'T2':{
   p=add(scouts(k),-.84+a,-.3+b)
   if(id==='b109'||id==='b110')p=insert(t,p,add(contact(t-(o-5)*.41),0,(o-5)*.23),1300,1350,1500,1520)
   return p
 }
 case 'T3':{
   p=insert(t,add(lineG(k,1),2.82+a,.37+b),add(destroy(k),a,b),1640,1750,1945,2035)
   if(id==='s54')p=insert(t,p,s54(t),1820,1853,1902,1928)
   return p
 }
 case 'T5':return add(lineG(k,7),-2.41+a,-1.19+b)
 case 'T6':return add(hipper(k+1.66),1.51+a,-1.92+b)
 case 'T7':return add(lineG(k,13),1.84+a,1.56+b)
 case 'T9':{
   p=add(hipper(k-1.8),-1.87+a,-1.52+b)
   p=insert(t,p,add(screen(t-(o-4)*.408),a*.52,b*.56),1510,1553,1650,1700)
   return insert(t,p,add(ambush(t-(o-3)*.43+(id==="s33"?1.87:0)),a*.54,b*.61),1700,1756,1940,2010)
 }
 default:throw Error(unit)
 }
}
// Compact mooring lattices; individual moorings and the outbound fairways are illustrative.
const ports={
 forth:[-307.1,-57.53,10,-2120,-2300], scapa:[-289.6,113.4,10,-2210,-2340],
 cromarty:[-315.83,40.82,5,-2145,-2300], elbe:[93,-183.4,5,256,452],
 jade:[72.2,-185.33,10,227,425], jadeFirst:[72.1,-183.2,9,55,250]
}
function origin({unit,fleet}){
 if(fleet==='DE'){
  if(unit==='G2')return 'elbe'
  return ['R1','R2','T1','T2','T6','T9'].includes(unit)?'jadeFirst':'jade'
 }
 if(unit==='B1'||unit==='B2')return 'cromarty'
 return ['BC0','BC1','BC2','BS5','L1','L2','L3','D1','D9','D13','AV'].includes(unit)?'forth':'scapa'
}
export function createPaths(db){
 const portsUsed={},drift=['wiesbaden','rostock','nestor','nomad','shark','v27','v48','tipperary']
 return db.ships.map((s,serial)=>{
  const key=s.id==="regensburg"?"jadeFirst":origin(s)
  const [x,y,width,dep,off]=ports[key],i=portsUsed[key]??0
  portsUsed[key]=i+1
  const px=(i%width-width*.5)*.216,py=(Math.floor(i/width)-2)*.239
  const moor=[x+px-.24*py,y+py+px*.14]
  const castOff=minute(dep)+(i%7)*1.08
  const fail=db.damage.find(d=>d.ship===s.id&&d.kind==='disable'&&drift.includes(s.id))
  const sink=db.damage.find(d=>d.ship===s.id&&d.kind==='lost')
  const failAt=(fail?.time??Infinity)/60
  const lostAt=(sink?.time??Infinity)/60
  const dying=Math.min(failAt,lostAt)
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
    if(t<minute(off))p=blend(moor,p,smooth(castOff,minute(off),t))
    if(t>dying-.55)p=blend(p,originAt,smooth(dying-.55,dying+.06,t))
    if(s.fleet==='DE'&&!sink&&t>minute(3230)){
      const j=serial%99
      const home=[72.51+(j%10-4.5)*.24,-185.14+(Math.floor(j/10)-4)*.255]
      p=patch(t,p,home,3300,3555)
    }
    return p
  }
  return {s,path,castOff,dying,lostAt,loss:sink,endOfLife:lostAt+(sink?.duration||0)/60}
 })
}