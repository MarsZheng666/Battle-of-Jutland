// Signed minimum translation for the two horizontal hull envelopes. Positive
// values mean clear water. Uses the plan's actual waterline station offsets.
import fs from 'node:fs'
import {pathToFileURL}from 'node:url'
import {readTracks,sample}from '../src/sim/tracks.mjs'
import {arc,DEG,compass,KNOT,range,gmt}from '../src/sim/geo.mjs'
import {planFor}from '../data/plans.mjs'
import {nightRule}from '../data/contacts.mjs'
import {hullPoint}from '../src/models/hull.mjs'
export function hull(plan){
 const poly=[]
 for(const side of [-1,1])for(let j=0;j<=60;j++){
   const u=side*(1-j/30),x=u*plan.h
   poly.push([x, hullPoint(plan,x,0,side)[2]])
 }
 return poly
}
export function world(poly,q){
 const a=Math.sin(q.bearing),b=Math.cos(q.bearing)
 return poly.map(([x,z])=>[q.x+x*a+z*b,q.z-x*b+z*a])
}
export function clearance(A,B){
 let depth=-Infinity
 for(const sides of [A,B])for(let i=0,j=sides.length-1;i<sides.length;j=i++){
   const dx=sides[i][0]-sides[j][0],dz=sides[i][1]-sides[j][1],len=Math.hypot(dx,dz)
   if(!len)continue
   const x=-dz/len,y=dx/len
   let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
   for(let k=0;k<A.length;k++){
     let p=x*A[k][0]+y*A[k][1]
     if(p<a)a=p;if(p>b)b=p
   }
   for(let k=0;k<B.length;k++){
     let p=x*B[k][0]+y*B[k][1]
     if(p<c)c=p;if(p>d)d=p
   }
   depth=Math.max(depth,c-b,a-d)
 }
 return depth
}
const round=n=>Math.round(n*100)/100
export function check(db,tracks,raw=false){
 const plan=id=>{const s=db.ships.find(s=>s.id===id);return planFor(db.classes[s.class],s)}
 const at=(id,t)=>{
   if(!raw)return sample(tracks[id],t)
   const f=nightRule(id),a=f.at(t),b=f.at(t+.005)
   return {...a,bearing:a.heading,speed:range(a,b)/(.005*KNOT)}
 }
 return db.contacts.map(({a,b,time,until,side})=>{
   const pa=plan(a),pb=plan(b),p=hull(pa),r=hull(pb)
   let atMin=0,min=1e5,begin=null,end=null,peak=0,atPeak
   const trace=[]
   for(let i=-170;i<=Math.round((until-time+20)*10);i++){
     const t=time+i*.1,u=at(a,t),v=at(b,t)
     const gap=clearance(world(p,u),world(r,v))
     const dx=u.x+Math.sin(u.bearing)*pa.h-v.x,dz=u.z-Math.cos(u.bearing)*pa.h-v.z
     const station=(dx*Math.sin(v.bearing)-dz*Math.cos(v.bearing))/pb.h
     const right=dx*Math.cos(v.bearing)+dz*Math.sin(v.bearing)
     if(gap<min){min=gap;atMin=round(t-time)}
     if(gap<=.5){begin??=round(t-time);end=round(t-time)}
     if(Math.max(u.speed/pa.speed,v.speed/pb.speed)>peak){peak=Math.max(u.speed/pa.speed,v.speed/pb.speed);atPeak=round(t-time)}
     if(i%10===0)trace.push({dt:i/10,gap:round(gap),metres:round(range(u,v)),station:round(station),right:round(right),
       headings:[compass(u.bearing),compass(v.bearing)],knots:[round(u.speed),round(v.speed)]})
   }
   const strike=trace.find(r=>r.dt===0)
   return {a,b,time:gmt(time),begin,end,atMin,min:round(min),peak:round(peak),atPeak,strike,trace}
 })
}
if(import.meta.url===pathToFileURL(process.argv[1]||'.').href){
 const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
 const tracks=readTracks(Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer,db.ships)
 const out=check(db,tracks,process.argv.includes('--raw'))
 for(const {trace,strike,...s} of out){
   console.log(JSON.stringify(s),JSON.stringify(strike))
   const line=trace.filter(v=>v.dt>=-1&&v.dt<11)
   console.log('separation -1..+10 s: ',line.map(p=>p.gap).join(' '))
 }
 if(!process.argv.includes('--raw'))fs.writeFileSync('output/verification/contacts.json',JSON.stringify(out,null,2))
}