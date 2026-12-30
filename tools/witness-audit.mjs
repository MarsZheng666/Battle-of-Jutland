import {flightPlot}from '../data/witnesses.mjs'
import fs from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {gmt,range,bearing,arc,DEG,KNOT,NM}from '../src/sim/geo.mjs'
import {witnessState,liftOff,alight}from '../src/sim/witnesses.mjs'
import {weather}from '../src/sim/weather.mjs'
import {sample}from '../src/sim/tracks.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
if(process.argv.includes('--fit')){
 const patrol=Array.from({length:601},(_,i)=>['frankfurt','elbing','pillau','wiesbaden'].map(id=>{
   const q=sim.at(id,liftOff+i*4)
   return [q.x/NM,-q.z/NM]
 }))
 fs.writeFileSync('output/tmp/air.json',JSON.stringify({flightPlot,patrol}))
}
const report={}
for(let s of sim.visitors){
 const result={},q=s.state,near={}
 report[s.id]=result
 let prev=0
 function ext(k,v,t,lo=false){
   if(!result[k]||(lo?v<result[k][0]:v>result[k][0]))result[k]=[+v.toFixed(3),gmt(t)]
 }
 for(let t=s.from;t<=s.to;t+=.5){
    witnessState(s,t,weather(t,q.x||0,q.z||0))
    ext('knots',q.speed,t)
    if(t>s.from)ext('turn',Math.abs(arc(q.bearing-prev))/DEG*2,t)
    prev=q.bearing
    if(s.airship||s.air&&t>=liftOff&&t<=alight){
       ext('altitude',q.altitude,t)
       ext('minKmH',q.speed*1.852,t,true)
       ext('maxKmH',q.speed*1.852,t)
       ext('roll',Math.abs(q.roll)/DEG,t)
       if(q.altitude>10&&Math.abs(q.roll)>22*DEG)ext('low',q.speed,t,true)
    }
    for(let a of sim.ships){
       const p=sim.at(a.id,t)
       const d=range(q,p)
       if(s.airship&&a.id==='revenge'&&t===99300)result.d86={metres:Math.round(d),yards:Math.round(d/.9144)}
       if(s.id==='short184'&&a.unit==='R2')ext('R2',d/NM,t,true)
       if(a.id==='galatea'&&t===51480&&s.id==='fjord')result.galatea={bearing:bearing(p,q)/DEG,rangeNM:d/NM}
       if(d>1100||q.altitude>48)continue
       const dx=q.x-p.x,dz=q.z-p.z,v=Math.cos(p.bearing),u=Math.sin(p.bearing)
       const h=Math.abs(dx*u-dz*v),w=Math.abs(dx*v+dz*u)
       const gap=Math.hypot(Math.max(0,h-a.spec.length/2),Math.max(0,w-a.spec.beam/2))-Math.hypot(s.spec.length,s.spec.beam)*.5
       if(!near[a.id]||near[a.id][0]>gap)near[a.id]=[+gap.toFixed(2),gmt(t),+h.toFixed(1),+w.toFixed(1)]
    }
 }
 result.near=near
}
console.log(JSON.stringify(report))
fs.writeFileSync('output/verification/witnesses.json',JSON.stringify(report,null,2))
