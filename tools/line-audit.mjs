// Inspect reconstructed rounds against *other* moving vessels.
// Flat-sea nominal waterlines and freeboards. A warning above the deck
// only means that superstructures in the way should be considered.
import fs from 'node:fs'
import {Campaign} from '../src/sim/campaign.mjs'
import {sample} from '../src/sim/tracks.mjs'
import {gmt} from '../src/sim/geo.mjs'
import {shellAt} from '../src/sim/ballistics.mjs'
import {deck,hullPoint} from '../src/models/hull.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const detail=process.argv.includes('--verbose')
const records=[],shots=[]
const q={},p={},at={}
const groups=new Map()
for(const v of sim.combat.salvos){
 const neighbors=[]
 const d=v.dt,t=v.time,b=v.a
 const dirX=v.b.x-b.x,dirZ=v.b.z-b.z
 const D=Math.hypot(dirX,dirZ),sn=dirX/D,cs=dirZ/D
 for(const s of sim.ships){
    if(s===v.from||s===v.to||t>s.lossAt+(s.loss?.duration||0))continue
    sample(s.track,t+d*.5,q)
    const dist=(q.x-b.x)*sn+(q.z-b.z)*cs
    const pad=620+d*12
    if(dist<-pad||dist>D+pad||Math.abs((q.z-b.z)*sn-(q.x-b.x)*cs)>pad)continue
    neighbors.push(s)
 }
 for(const r of v.stars){
   shots.push(r)
   const ox=r.muzzle.x,oz=r.muzzle.z,dx=r.x-ox,dz=r.z-oz
   const L=Math.hypot(dx,dz),dt=r.time-r.start
   for(const s of neighbors){
     let f=.5
     for(let j=0;j<5;j++){
       const time=r.start+f*dt
       shellAt(r,time,p);sample(s.track,time,q)
       const d=((q.x-p.x)*dx+(q.z-p.z)*dz)/((p.vx-q.vx)*dx+(p.vz-q.vz)*dz)
       f=Math.max(0,Math.min(1,f+d/dt))
     }
     const t0=r.start+f*dt
     shellAt(r,t0,p);sample(s.track,t0,q)
     const reach=Math.hypot(p.x-q.x,p.z-q.z)
     if(reach>s.plan.h+4)continue
     const spd=Math.hypot(p.vx,p.vz)
     const lead=(s.plan.h+5)/spd
     let closest
     for(let t=Math.max(t0-lead,r.start);t<=Math.min(r.time,t0+lead);t+=.76/spd){
       shellAt(r,t,at);sample(s.track,t,q)
       const sn=Math.sin(q.bearing),cs=Math.cos(q.bearing)
       const x=(at.x-q.x)*sn-(at.z-q.z)*cs
       if(Math.abs(x)>s.plan.h)continue
       const z=(at.x-q.x)*cs+(at.z-q.z)*sn
       const h=deck(s.plan,x),clearance=at.y-h
       if(clearance>12||Math.abs(z)>=hullPoint(s.plan,x,Math.max(0,Math.min(h-.35,at.y)),1)[2])continue
       if(closest&&closest.clearance<=clearance)continue
       closest={clearance,along:x,beam:z}
     }
     if(!closest)continue
     const key=`${v.from.id}→${v.to.id} via ${s.id}`
     const when=gmt(Math.round(r.start)),level=closest.clearance,hit=r.hit
     const row={key,time:r.start,when,level:+level.toFixed(2),mount:r.mount,hit,id:v.id}
     records.push(row)
     const msg=groups.get(key)||{key,min:level,n:0,worst:row}
     msg.n++
     if(level<msg.min){msg.min=level;msg.worst=row}
     groups.set(key,msg)
   }
 }
}
const count=level=>records.filter(r=>r.level<level).length
console.log(shots.length,'rounds:',count(0),'hull, within 3m',count(3),'within 12m',count(12))
if(detail)for(const o of [...groups.values()].sort((a,b)=>a.min-b.min).slice(0,40))console.log(o.key,o.n,o.worst.when,o.min.toFixed(2),o.worst.hit?'bound':'')
fs.writeFileSync('output/verification/clear-fire.json',JSON.stringify({shots:shots.length,records},null,1))