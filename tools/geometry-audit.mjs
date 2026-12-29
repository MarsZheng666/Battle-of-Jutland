import fs from 'node:fs'
import {strict as assert}from 'node:assert'
import {shipGeometry,geometryKey,disposePlan} from '../src/models/build.mjs'
import db from './database.mjs'
const keys=new Set(),stats=[]
for(const s of db.ships){
 const c=db.classes[s.class]
 for(let lv=0;lv<4;lv++){
   const key=geometryKey(c,s,lv)
   if(keys.has(key))continue
   keys.add(key)
   const g=shipGeometry(c,s,lv)
   const pieces=[g.body,...(g.dynamic?g.guns.flatMap(t=>[t.shell,t.barrelsGeometry]):[])]
   const sum=g.guns.reduce((n,t)=>n+t.barrels,0)
   assert.equal(g.p.stacksPlan.length,c.stacks,s.id+' funnels')
   assert.equal(sum,c.count,s.id+' tubes')
   let triangles=0,bytes=0
   for(const mesh of pieces){
     triangles+=mesh.index.count/3
     const n=mesh.attributes.position.count
     for(const attr of Object.values(mesh.attributes)){
       assert.equal(attr.count,n,key)
       assert(attr.array.every(Number.isFinite),key)
       bytes+=attr.array.byteLength
     }
     bytes+=mesh.index.array.byteLength
     assert(!mesh.index.array.some(i=>i>=n),key)
   }
   g.body.computeBoundingBox()
   const bb=g.body.boundingBox
   assert(bb.max.x>=c.length*.49&&bb.min.x<=-c.length*.49,s.id+' length')
   stats.push({id:s.id,key,type:c.type,level:lv,triangles,bytes,beam:c.beam,geometricBeam:bb.max.z-bb.min.z,length:c.length,extents:[bb.min.x,bb.max.x,bb.min.y,bb.max.y]})
   disposePlan(g)
 }
}
fs.writeFileSync('output/verification/hulls.json',JSON.stringify(stats,null,2))
console.log(keys.size,'geometry combinations tested')
for(let i=0;i<4;i++){
 let group=stats.filter(s=>s.level===i),count=group.length
 console.log('LOD'+i,count,Math.round(group.reduce((a,s)=>a+s.triangles,0)/count),'mean triangles,',Math.round(group.reduce((a,s)=>a+s.bytes,0)/count/1024),'mean KiB')
}