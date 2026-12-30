import {witnesses,flightPlot,zeppelinPlot,airRaid,zeppelinFire}from '../../data/witnesses.mjs'
import {fjordPlot}from '../../data/scouting.mjs'
import {KNOT,NM,TAU,DEG,seed,clamp,arc,smooth,mix}from './geo.mjs'
import {sample}from './tracks.mjs'
import {seakeeping}from './weather.mjs'
import {damageState}from './damage.mjs'

// One clock for the hoists, motor, oscillations and projection onto the sea.
export const liftOff=54480,alight=56880
export const alongside=(track,t,side)=>{
 const q=sample(track,t),a=q.bearing,s=Math.sin(a),c=Math.cos(a)
 return {x:q.x-32*s+side*18.39*c,z:q.z+32*c+side*18.39*s,bearing:a}
}
const heading=(x,z)=>Math.atan2(x,-z)
function knots(points,limit){
 const a=[]
 for(let i=0;i<points.length;i++){
    const [t,x,z,vx,vz,b]=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(i+1,points.length-1)]
    const u=(next[1]-prev[1])/(next[0]-prev[0]),v=(next[2]-prev[2])/(next[0]-prev[0]),r=Math.hypot(u,v)
    const f=limit(i,t,r)/(r||1)
    a.push(t,x,z,vx??u*f,vz??v*f,b??heading(vx??u,vz??v))
 }
 return a
}
function merchant(){
 const curve=knots(fjordPlot.map(([k,x,y])=>[(Math.floor(k/100)*60+k%100)*60,x*NM,-y*NM]),(i,t,r)=>Math.min(14.25*KNOT,r))
 // Dense angular samples keep the bow tangent during the turn away.
 const p=[]
 for(let t=curve[0];t<=curve.at(-6);t+=6){
   const q=sample(curve,t)
   p.push(t,q.x,q.z,q.vx,q.vz,heading(q.vx,q.vz))
 }
 return new Float32Array(p)
}
const taxi=(a,t)=>[t,a.x,a.z]
function reconnaissance(tender){
 const start=alongside(tender,liftOff-48,1),end=alongside(tender,alight+448,-1)
 const point=(s,x,z,u,v)=>[liftOff+s,start.x+x,start.z+z,u,v]
 const q1=point(0,127,-341,5.18,-23.65)
 const nodes=[
   point(-48,0,0,.28,-.68),point(-25,43,-42,3.1,-3.91),q1,
   ...flightPlot.map(([minutes,e,n])=>[liftOff+minutes*60,e*NM,-n*NM]),
   [alight,-14.38*NM,1.25*NM,-21.9,-1.46],
   [alight+22,-14.515*NM,1.241*NM,-.48,-.05],
   [alight+89,-14.529*NM,1.24*NM,-.31,-.061],
   [alight+220,-14.637*NM,1.153*NM,-1.82,-1.51],
   [alight+318,-14.697*NM,1.034*NM,-.78,-1.14],
   [alight+389,-14.756*NM,1.012*NM,-.18,.14],
   taxi(end,alight+448)
 ]
 const curve=knots(nodes,(i,t,r)=>t<=alight?(t<alight-180?32:26):Math.min(r,2.69))
 const pos=t=>{
   if(t<=liftOff-48||t>=alight+448)return alongside(tender,t,t<liftOff?1:-1)
   return sample(curve,t)
 }
 const k=[]
 // Fit heading separately when drifting and being handled by the deck party.
 let prev=pos(54360).bearing
 for(let t=54360;t<=57604;t++){
   const q=pos(t),a=pos(t-1),b=pos(t+1),u=(b.x-a.x)*.5,v=(b.z-a.z)*.5
   const wish=t<=liftOff-48||t>=alight+448?q.bearing:heading(u,v)
   prev+=clamp(arc(wish-prev),-.091,.091)
   k.push(t,q.x,q.z,u,v,prev)
 }
 return new Float32Array(k)
}
function zeppelin(){
 const curve=knots(zeppelinPlot.map(([m,e,n])=>[97200+m*60,e*NM,-n*NM]),(i,t,r)=>Math.min(r,25.61))
 const p=[]
 for(let t=curve[0];t<=curve.at(-6);t+=3){
   const q=sample(curve,t)
   p.push(t,q.x,q.z,q.vx,q.vz,heading(q.vx,q.vz))
 }
 return new Float32Array(p)
}
export function airshipAltitude(t){
 const m=(t-97200)/60
 for(let i=1;i<zeppelinPlot.length;i++){
    const a=zeppelinPlot[i-1],b=zeppelinPlot[i]
    if(m<=b[0])return mix(a[3],b[3],smooth(a[0],b[0],m))
 }
 return zeppelinPlot.at(-1)[3]
}
export function witnessesFor(sim){
 return witnesses.map((w,i)=>{
    const serial=sim.ships.length+i,track=w.airship?zeppelin():w.air?reconnaissance(sim.byId.engadine.track):merchant()
    const s={...w,plan:{...w.plan,length:w.spec.length,draught:0},serial,visitor:true,track,damage:[],windows:[],salvos:[],state:{serial},gun:{range:0},lossAt:Infinity,
      formation:{ids:[w.id],title:w.sub,cn:w.sub,name:w.sub},flag:false}
    sim.byId[s.id]=s;sim.tracks[s.id]=track
    return s
 })
}
export function height(t){
   if(t<liftOff)return 5.72*(1-smooth(54366,54418,t))
   if(t>alight)return 5.72*smooth(57545,57603,t)
   const level=291+10*Math.sin((t-54733)*.018)+5.6*Math.cos(t*.043)
   const u=t-liftOff,v=alight-t
   // Climb to the reported cloud base. Last 300 ft includes the trailing
   // aerial being wound in. Short flare before touching the water.
   return level*Math.min(1,u/207)*(1-.292*(1-smooth(0,70,u)))*(1-smooth(150,231,u)*clamp(1-u/219))
     *Math.min(1,v/181)*(1-.57*(1-smooth(0,16,v)))
}
export function witnessState(s,t,w){
 const q=s.state
 damageState(s,t,q)
 q.visible=t>=s.from&&t<=s.to
 sample(s.track,t,q)
 q.salvo=q.target=q.window=null
 if(!q.visible){q.roll=q.pitch=q.heave=q.altitude=0;return}
 seakeeping(s,q,t,w)
 if(!s.air)return
 if(s.airship){
    q.heave=q.altitude=airshipAltitude(t)
    q.pitch=.006*Math.sin(t*.085)+.008*(airshipAltitude(t+1)-airshipAltitude(t-1))
    q.roll=.004*Math.sin(t*.12)+arc(sample(s.track,t+10).bearing-sample(s.track,t-10).bearing)*.031
    q.rpm=625;q.prop=TAU*((t*625/60)%1)
    return
 }
 const h=height(t),ascent=(height(t+1)-height(t-1))*.5,air=smooth(.15,6,h)
 const bank=arc(sample(s.track,t+3).bearing-sample(s.track,t-3).bearing)/6
 q.altitude=h
 q.rpm=1200*smooth(54427,54464,t)-400*smooth(56700,56704,t)-800*smooth(56879,56896,t)+505*smooth(56965,56979,t)*(1-smooth(57300,57330,t))
 // Exact primitive of the cubic smoothstep; reverse scrubbing has no phase memory.
 const rev=(a,b,s)=>{
   if(t<a)return 0
   if(t>b)return s*(t-(a+b)*.5)
   const u=(t-a)/(b-a)
   return (b-a)*s*u**3*(1-.5*u)
 }
 q.prop=TAU*((rev(54427,54464,1200)-rev(56700,56704,400)-rev(56879,56896,800)+rev(56965,56979,505)-rev(57300,57330,505))/60%1)+.31
 q.heave=h+q.heave*(1-air)
 const flying=t>=liftOff&&t<=alight
 q.pitch=mix(q.pitch*.84+.068*smooth(4,18,q.speed*KNOT),flying?.041+Math.atan2(ascent,q.speed*KNOT):0,air)
 q.roll=mix(q.roll,flying?Math.atan(bank*q.speed*KNOT/9.81)+.008*Math.sin(t*1.22):0,air)
}
// Smoke and audio share a single deterministic burst event.
export function flak(sim){
 const seq=[]
 const burst=(s,time,i)=>{
   const p=sample(s.track,time),id=i*7.25
   const roll=u=>seed(u)*2-1
   const offset=s.airship?1.32+roll(id+4)*1.791:time>=55488&&time<=55512?1.45+roll(id+4)*.766:roll(id+4)*1.881
   const theta=p.bearing+offset
   const d=s.airship?97+137*seed(id+3):48+29*seed(id+3)
   const x=p.x+Math.sin(theta)*d,z=p.z-Math.cos(theta)*d
   const y=s.airship?airshipAltitude(time)+roll(id+5)*88:height(time)+roll(id+5)*22
   seq.push({time,x,y,z,id,i,large:s.airship})
 }
 for(const [i,t]of airRaid.entries())burst(sim.byId.short184,t,i)
 let j=0
 for(const [a,b,n]of zeppelinFire)for(let i=0;i<n;i++){
    burst(sim.byId.l11,a+(b-a)*(i+.82*seed(++j+135))/n,j+100)
 }
 return seq
}
export function witnessStatus(s,t){
 if(!s.state.visible)return '超出复原时段'
 if(s.airship)return t<97800?'循烟搜索':t<98100?'跟踪 · 发报':t<102000?'受射击 · 侦察':t<102540?'脱离':t<102900?'穿雾下降':'失去接触'
 if(!s.air)return t<51120?'驶往丹麦':t<51720?'排汽受检':t<52080?'恢复航行':'离开接触海区'
 return t<54420?'吊放':t<54480?'水面滑跑':t<55200?'低云下搜索':t<56700?'侦察与发报':t<56880?'油管断裂 · 下降':t<56965?'水上检修':t<57545?'靠近母舰':'吊回机库'
}
