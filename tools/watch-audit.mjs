// Views are checked in the ship frame. Roll and trim affect both the
// camera and the mesh together. A ladder or halyard may cut a few rays,
// but a compass or bulkhead must not hide most of the horizon.
import fs from 'node:fs'
import {MeshBVH}from 'three-mesh-bvh'
import {DoubleSide,Ray}from 'three'
import {shipGeometry,geometryKey,disposePlan}from '../src/models/build.mjs'
import {DEG}from '../src/sim/geo.mjs'
import {watch}from '../src/models/watch.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const args=process.argv.slice(2),seen=new Map(),rows=[],ray=new Ray()
for(const s of db.ships){
 if(args.length&&!args.includes(s.id)&&!args.includes(s.class))continue
 const key=geometryKey(db.classes[s.class],s,0)
 if(seen.has(key)){seen.get(key).ships.push(s.id);continue}
 const g=shipGeometry(db.classes[s.class],s,0),angles={},eye=watch(g.p)
 const row={key,ships:[s.id],eye,rays:0,blocked:0,near:0,closest:99,angles}
 if(eye.some((x,i)=>Math.abs(x-g.bridge[i])>.003))throw Error(key+' eye mismatch '+g.bridge+' and '+eye)
 const mesh=g.body,tree=new MeshBVH(mesh,{indirect:true})
 const tags=mesh.userData.parts
 ray.origin.fromArray(eye)
 for(let i=-7;i<=7;i+=.5)for(const a of [-1,0,1]){
   ray.direction.set(Math.cos(i*DEG),Math.sin(a*DEG),Math.sin(i*DEG)).normalize()
   const h=tree.raycastFirst(ray,DoubleSide,.072,200)
   row.rays++
   if(h){
     const tag=tags.find(t=>h.faceIndex*3>=t.start&&h.faceIndex*3<t.start+t.count)
     row.blocked++
     row.closest=Math.min(row.closest,Math.round(h.distance*100)/100)
     if(h.distance<1.5)row.near++
     angles[tag.kind]=(angles[tag.kind]??0)+1
   }
 }
 if(row.blocked>=24||row.near>=12||args.length)console.log(key,row.blocked,row.near,row.closest,angles)
 seen.set(key,row);rows.push(row)
 disposePlan(g)
}
const errors=rows.filter(r=>r.blocked>=24||r.near>=12).length
console.log(rows.length,'keys',rows.reduce((a,r)=>a+r.ships.length,0),'ships',errors,'flagged, fixed mesh only')
if(!args.length)fs.writeFileSync('output/verification/bridge.json',JSON.stringify(rows,null,1))
process.exitCode=errors?1:0
