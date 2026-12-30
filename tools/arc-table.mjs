import {fitting}from '../data/destroyers.mjs'
// Offline angular clearance map for fixed fittings, derived from high
// detail geometry. Test a small bundle through the bore and its perimeter
// against both faces of the triangles. No web workers or GPU required.
import fs from 'node:fs'
import {MeshBVH}from 'three-mesh-bvh'
import {DoubleSide,Ray}from 'three'
import {shipGeometry,disposePlan}from '../src/models/build.mjs'
import {DEG}from '../src/sim/geo.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const ray=new Ray(),args=process.argv.slice(2)
function intersects(bvh,t,alpha,tilt){
 const s=Math.sin(alpha),c=Math.cos(alpha),si=Math.sin(tilt),co=Math.cos(tilt)
 ray.direction.set(c*co,si,s*co)
 const r=t.bore*1.133
 for(let i=0;i<5;i++){
   const pad=i===1?r:i===2?-r:0,v=i===3?-r:i===4?r:0
   for(let j=0;j<t.barrels;j++){
     const z=(j===0?1:-1)*t.separation+pad
     ray.origin.set(t.x+t.pivot*c-z*s,t.rim+t.pitchY+v,t.z+t.pivot*s+z*c)
     if(bvh.raycastFirst(ray,DoubleSide,t.d*.224,t.length+.06))return true
   }
 }
 return false
}
const bands=[-2,.5,1.6,3,6,9,13,16,20,24,30],out={bands,classes:{}}
const done=new Set()
for(const s of db.ships){
 if(args.length&&!args.includes(s.class))continue
 const key=fitting(db.classes[s.class],s)
 if(done.has(key))continue
 done.add(key)
 const g=shipGeometry(db.classes[s.class],s,0),bvh=new MeshBVH(g.body,{indirect:true})
 const result=out.classes[key]={}
 for(const t of [...g.guns,...g.casemates.filter(u=>u.six||u.bl||u.seventeen||u.cruiserHood)]){
   const ranges=result[t.name]=[]
   for(let i=0;i<360;i++){
      let mask=0
      for(let j=0;j<bands.length;j++)if(intersects(bvh,t,i*DEG,bands[j]*DEG))mask|=1<<j
      if(ranges.at(-1)!==mask)ranges.push(i,mask)
   }
 }
 console.log(key,Object.values(result).reduce((a,b)=>a+b.length,0)/2)
 disposePlan(g)
}
fs.writeFileSync(args.length?'output/tmp/training.json':'data/training.json',JSON.stringify(out))
