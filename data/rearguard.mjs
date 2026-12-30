// Late changes of station in the High Seas Fleet (GMT+24 after midnight).
// G33 and GE176–177,188,190–192 give order, helm or rough intervals.
// The intermediate offsets and radii below are reconstructed. Distances NM.
import {smooth,mix,DEG}from '../src/sim/geo.mjs'
const at=n=>Math.floor(n/100)*60+n%100
const phase=(a,b,t)=>smooth(at(a),at(b),t)
const port=([x,y],m,dir=130)=>[x-m*Math.cos(DEG*dir),y+m*Math.sin(DEG*dir)]

// Integrate a wheel-over at nearly constant speed. The helm is reversed
// after the ordered angle, then the ship closes slowly with the wake.
function sheer(points,knots,radius,hold=.1){
 const cruise=knots/60,angle=points*Math.PI/16
 const arc=radius*angle/cruise
 const span=2*arc+hold
 const table=[]
 let cross=0,astern=0
 for(let i=0;i<120;i++){
   const t=(i+.5)*span/120
   const r=angle*Math.min(t/arc,1,(span-t)/arc)
   table.push([cross,astern])
   cross+=cruise*span/120*Math.sin(r)
   astern+=cruise*span/120*(1-Math.cos(r))
 }
 table.push([cross,astern])
 return (age,minutes)=>{
   const u=Math.max(0,Math.min(120,120*age/span)),i=Math.min(Math.floor(u),119)
   const a=table[i],b=table[i+1],k=1-smooth(span,span+minutes,age)
   return [mix(a[0],b[0],u-i)*k,mix(a[1],b[1],u-i)*k]
 }
}
// Public identifiers are translated to file stations in battle-lines.mjs.
const emergency=new Map([
 [15,[2437,6,sheer(1,16,.209,.447)]], // Westfalen
 [1,[2602,22,sheer(6,15,.201,.224)]], // Grosser Kurfürst
 [0,[2603,24,sheer(5,15,.196)]], // König
 [16,[2604,25,sheer(4,15,.187)]], // Deutschland
 [17,[2607,28,sheer(6,15,.203,.278)]], // Hessen
 [14,[2610,30,sheer(8,15,.213)]], // Nassau
 [21,[2609,27,sheer(6,15,.194,.29)]], // Hannover
 [19,[2611,18,sheer(5,15,.175)]] // Schlesien
])
export function rearguard(night,t,i,p){
 if(t<at(2342))return p
 let slot=i,offset=0
 if(i===14){
   // Nassau is on the port side when Black Prince is recognised. She
   // loses way and later slips in between Hessen and Pommern.
   slot=1+3.4*phase(2346,2408,t)+13.6*phase(2408,2436,t)
   offset=.251*phase(2342,2351,t)*(1-phase(2430,2444,t))
   offset-=.128*phase(2415,2419,t)*(1-phase(2420,2425,t))
 }else if(i===18)slot+=phase(2402,2432,t)
 else if(i===21)slot-=phase(2353,2437,t)+phase(2619,2650,t)
 else if(i===19||i===20){
   // The two old ships lose their place near Rostock. They steam up
   // the port side from about 01:00 to regain station.
   slot+=5*phase(2347,2420,t)-3*phase(2500,2605,t)-phase(2619,2650,t)
   offset=.374*phase(2343,2351,t)*(1-phase(2411,2427,t))
   offset+=.428*phase(2456,2512,t)*(1-phase(2615,2639,t))
 }else slot=null
 if(slot!=null){
   const on=port(night(t-slot*1.12),offset)
   if(t>=at(2708)){
     const k=phase(2708,2716,t)*(1-phase(2731,2848,t))
     on[0]-=.72*k;on[1]-=.998*k
   }
   p=on
 }
 const q=emergency.get(i)
 if(!q||t<at(q[0])||t>at(2655))return p
 const [side,back]=q[2](t-at(q[0]),q[1])
 return port(port(p,-side),back,40)
}
