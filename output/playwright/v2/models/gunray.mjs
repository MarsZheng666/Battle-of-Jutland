import './fixed.mjs'
import{Campaign}from '../../../../src/sim/campaign.mjs'
import{gunPose}from '../../../../src/sim/fire-control.mjs'
import{shipGeometry,disposePlan}from '../../../../src/models/build.mjs'
import{Vector3,DoubleSide,Ray}from 'three'
import{MeshBVH}from 'three-mesh-bvh'
import fs from'node:fs'


const base='http://127.0.0.1:1922/data/'
const d=new Campaign(await(await fetch(base+'battle.json')).json(),await(await fetch(base+'tracks.bin')).arrayBuffer())
const result=[]
for(const id of 'lion queenmary invincible indefatigable warspite ironduke derfflinger lutzow seydlitz friedrichdergrosse shark onslow nestor g41 defence'.split(' ')){
 const ship=d.byId[id],g=shipGeometry(ship.spec,ship,0),parts=g.body.userData.parts
 const bvh=new MeshBVH(g.body,{indirect:true})
 const hits=[],count={rest:0,shot:0,move:0}
 for(const gun of g.guns){
 const m=ship.mountByName[gun.name]
 const test=(kind,time,a,e,side)=>{
   count[kind]++
   const s=Math.sin(a),c=Math.cos(a),z=side*gun.separation
   const start=new Vector3(gun.x+gun.pivot*c-z*s,gun.rim+gun.pitchY,gun.z+gun.pivot*s+z*c)
   const dir=new Vector3(c*Math.cos(e),Math.sin(e),s*Math.cos(e))
   const hit=bvh.raycastFirst(new Ray(start,dir),DoubleSide,gun.d*.354,gun.length)
   if(!hit)return
   const leaf=parts.find(x=>x.start<=3*hit.faceIndex&&x.start+x.count>3*hit.faceIndex)
   hits.push({name:gun.name,side,kind,time,angle:a,tilt:e,at:hit.distance,hit:leaf?.kind,loc:hit.point})
 }
 for(const s of (gun.barrels===2?[-1,1]:[0]))test('rest',null,gun.home,Math.PI/60,s)
 if(!m)continue
 for(const shot of m.shots){const p=gunPose(ship,gun,shot.time);test('shot',shot.time,p.angle,p.tilt,shot.side||0)}
 const a=m.axis||[]
 for(let i=1;i<a.length;i++)for(const k of [.25,.5,.75]){
   const t=a[i-1].time*(1-k)+a[i].time*k
   const p=gunPose(ship,gun,t)
   for(const s of (gun.barrels===2?[-1,1]:[0]))test('move',t,p.angle,p.tilt,s)
 }
 }
 result.push({id,count,hits});disposePlan(g)
 console.log(id,count,hits.length,[...new Set(hits.map(h=>h.kind+'-'+h.hit))])
}
fs.writeFileSync(new URL('gunray.json',import.meta.url),JSON.stringify(result,null,1))

