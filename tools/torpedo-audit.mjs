import fs from 'node:fs'
import {pathToFileURL}from 'node:url'
import {Campaign}from '../src/sim/campaign.mjs'
import {solveTorpedo,torpedoAt}from '../src/sim/torpedo.mjs'
import {sample}from '../src/sim/tracks.mjs'
import {arc,DEG,gmt,range}from '../src/sim/geo.mjs'
import {hullPoint}from '../src/models/hull.mjs'
// Check every waterline profile. Use an inflated broad phase then 0.08 s
// horizontal checks within 180 m. Vertical running depth is not reconstructed.
export function checkRun(q,sim,detail=false){
 const contacts=[],v={},angle=Math.round(q.relative),length=Math.round(q.length)
 let nearest=null,best=1e9
 for(let t=q.start;t<=q.finish+2;t+=4){
   const p=torpedoAt(q,t)
   for(const s of sim.ships){
     if(t>s.lossAt+(s.loss?.duration||0)+2||t<q.start+3&&s.id===q.from)continue
     sample(s.track,t,v)
     const r=(p.x-v.x)**2+(p.z-v.z)**2
     if(r>215**2)continue
     for(let u=Math.max(q.start+.3,t-2);u<=Math.min(q.finish,t+2);u+=.08){
       const z=torpedoAt(q,u)
       sample(s.track,u,v)
       const sn=Math.sin(v.bearing),cs=Math.cos(v.bearing)
       const dx=z.x-v.x,dz=z.z-v.z
       const forward=dx*sn-dz*cs,abeam=dx*cs+dz*sn
       if(Math.abs(forward)>=s.plan.h+50)continue
       const gap=Math.max(Math.abs(forward)-s.plan.h,Math.abs(abeam)-hullPoint(s.plan,forward,0,1)[2])
       if(q.result==='hit'&&q.to===s.id&&u>=q.finish-1.75)continue
       if(s.id!==q.from&&gap<best){
          best=gap
          nearest=s.id+' '+gmt(u)+' '+gap.toFixed(1)
       }
       if(gap<0&&!contacts.includes(s.id))contacts.push(s.id)
     }
   }
 }
 return {id:q.id,ship:q.from,target:q.to,release:gmt(q.start),distance:Math.round(q.launchRange),angle,
   length,arrival:gmt(q.finish),side:q.sign??0,contacts,nearest}
}
export function audit(sim){
 return sim.combat.torpedoes.map(q=>checkRun(q,sim))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
 const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
 const rows=audit(sim)
 fs.writeFileSync('output/verification/torpedoes.json',JSON.stringify(rows,null,2))
 for(const q of rows)if(process.argv.includes('--all')||q.contacts.length||Math.abs(q.angle)<45||Math.abs(q.angle)>135)
    console.log(q.id,q.ship,q.release,q.distance,q.angle,q.contacts.join('/'),q.nearest)
}