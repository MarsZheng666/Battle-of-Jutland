// Study the unbaked station curves independently of the route solver.
// Distances in metres, angular differences in degrees, GMT.
import fs from 'node:fs'
import {createPaths,minute}from '../data/stations.mjs'
import {gmt,NM,DEG,arc}from '../src/sim/geo.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const [units='G1 G2 G3 GF R1 BC0 BC1 BC2 BC3',from=1920,to=2200,m=364,n=15]=process.argv.slice(2)
const a=createPaths(db).filter(o=>units.split(' ').includes(o.s.unit)&&o.endOfLife>minute(+from))
const M=new Map(),V=new Map()
let prev=null
for(let t=minute(+from);t<minute(+to);t+=.1){
  const P=a.map(v=>v.path(t))
  if(prev){
    const hdg=P.map(([x,y],j)=>Math.atan2(x-prev[j][0],y-prev[j][1]))
    for(let j=0;j<a.length;j++){
       const id=a[j].s.id
       const speed=Math.hypot(P[j][0]-prev[j][0],P[j][1]-prev[j][1])*600
       const ratio=speed/db.classes[a[j].s.class].speed
       if(ratio>1.035&&ratio>(V.get(id)?.ratio||0))V.set(id,{ratio,t,speed})
       for(let i=j+1;i<a.length;i++){
         const d=Math.hypot(P[j][0]-P[i][0],P[j][1]-P[i][1])*NM
         if(d>=m)continue
         const key=id+' '+a[i].s.id
         if(!M.has(key)||M.get(key).d>d)M.set(key,{key,d,t:gmt(Math.round(t*60)),a:Math.round(arc(hdg[j]-hdg[i])/DEG)})
       }
    }
  }
  prev=P
}
const V0=Array.from(V.entries()).sort((a,b)=>b[1].ratio-a[1].ratio)
console.log('stations',a.length,'input violations',V.size,V0.slice(0,12).map(([k,v])=>k+':'+v.speed.toFixed(1)+'@'+gmt(Math.round(v.t*60))).join(' '),'pairs',M.size)
for(const row of Array.from(M.values()).sort((a,b)=>a.d-b.d).slice(0,n))console.log(row.key,Math.round(row.d),row.t,row.a)