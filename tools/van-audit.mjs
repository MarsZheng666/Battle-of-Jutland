// Compare the individual reports at the ships' own clocks, without
// fitting a constant offset to disguise disagreement between observers.
import fs from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {torpedoAt}from '../src/sim/torpedo.mjs'
import {arc,bearing,range,DEG,gmt}from '../src/sim/geo.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const unit=sim.ships.filter(s=>s.unit==='L4')
const metre=yard=>Math.round(yard*.9144),angle=a=>Math.round((a/DEG+360)%360)
const t0=19*3600,a=sim.byId.calliope
function measure(source,time,from,target,train,yards,ref,datum='true'){
 const p=sim.at(from,time),q=sim.at(target,time)
 const bearingRad=bearing(p,q)-(datum==='true'?0:p.bearing)
 return {source,at:gmt(time),from,target,ref,datum,train,yards,metres:yards&&metre(yards),bearing:angle(bearingRad),
   separation:Math.round(range(p,q)),errorDegrees:train==null?null:+(arc(bearingRad-train*DEG)/DEG).toFixed(1),
   errorMetres:yards?Math.round(range(p,q))-metre(yards):null}
}
const intercept=a.salvos.find(s=>s.time>=t0+22*60)
const observations=[
 measure('D385',t0,'calliope','kinggeorgev',22.5,2*1852/.9144,'station'),
 measure('D112',t0+9*60,'orion','lutzow',60,null,'Derfflinger class candidate','relative'),
 measure('D112',t0+10*60,'ajax','lutzow',null,19000,'same target?'),
 measure('D296',t0+15*60,'calliope','lutzow',270,null,'battlecruiser?'),
 measure('D296',t0+22*60,'calliope',intercept.to.id,326.25,null,'order'),
 measure('D296',intercept.time,'calliope',intercept.to.id,null,8500,'first reconstructed salvo, midpoint of 8000–9000 yards'),
 measure('D385',t0+28*60,'calliope','kinggeorgev',56.25,7000,'own fleet'),
 measure('D385',t0+28*60,'calliope','indomitable',135,2000,'own fleet'),
 measure('D385',t0+28*60,'calliope',intercept.to.id,326.25,8000,'approximate, half flotilla only'),
 measure('D161',t0+28*60,'newzealand','s50',80,17800,'destroyer?','relative'),
 measure('D386',t0+30*60,'constance','konig',95,12000,'midpoint of 80–110°','relative')
]
// D296 reports at least six tracks seen ahead or across the squadron's
// track. Record both the closest simultaneous approach and the first
// crossing of a recently sailed track. Neither proves a torpedo number.
const runs=[]
for(const f of sim.combat.torpedoes){
 if(f.start>t0+35*60||f.start<t0+24*60||sim.byId[f.from].fleet!=='DE')continue
 const r={id:f.id,from:f.from,toward:f.to,start:gmt(f.start),bearing:angle(f.heading),nearest:Infinity,astern:null}
 for(let t=Math.max(f.start,t0+25*60);t<=Math.min(f.finish,t0+35*60);t+=.5){
   const p=torpedoAt(f,t)
   for(const s of unit){
     const b=sim.at(s.id,t),d=range(p,b)
     if(d<r.nearest){
       r.nearest=d;r.ship=s.id;r.at=gmt(t);r.seconds=t
       const a=bearing(b,p)-b.bearing
       r.forward=Math.round(d*Math.cos(a));r.starboard=Math.round(d*Math.sin(a))
     }
   }
 }
 r.nearest=Math.round(r.nearest)
 // Look back as far as the start of the attack, with a two-second
 // sample interval. Crossing tolerance is one second's run plus beam.
 for(let t=f.start;t<=Math.min(f.finish,t0+35*60)&&!r.astern;t+=2){
   const p=torpedoAt(f,t)
   for(let u=t-10;u>=t0+22*60;u-=2){
     if(range(p,sim.at(a.id,u))<=20){r.astern={at:gmt(t),wakeAge:t-u};break}
   }
 }
 runs.push(r)
}
const report={source:'D296 D385 D386 D161 D112 GE131 G25 G26',observations,runs}
const dest=process.argv[2]||'output/verification/van.json'
fs.writeFileSync(dest,JSON.stringify(report,null,1)+'\n')
for(const r of observations)console.log(r.at,r.from,r.target,r.bearing+'°',r.separation+'m',r.errorMetres??'-')
console.log(runs.filter(r=>r.nearest<600||r.astern).map(r=>r.from+' '+r.at+' '+r.ship+' '+r.nearest+(r.astern?' at wake '+r.astern.at:'')).join('\n')||'No approaches <600 m or earlier crossings')
