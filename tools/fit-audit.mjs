// Contact between actual meshes, independent of the barrel-axis test.
// Tangencies at mounting surfaces are reported for manual interpretation.
import fs from 'node:fs'
import {MeshBVH}from 'three-mesh-bvh'
import {Line3,Matrix4}from 'three'
import {Campaign}from '../src/sim/campaign.mjs'
import {shipGeometry,geometryKey,disposePlan}from '../src/models/build.mjs'
import {trainLimits}from '../src/models/gunnery.mjs'
import {gunPose}from '../src/sim/fire-control.mjs'
import {bearingOfBank}from '../data/outfit.mjs'
import {DEG,gmt}from '../src/sim/geo.mjs'
fs.mkdirSync('output/tmp',{recursive:true})
const args=process.argv.slice(2),ids=args.filter(x=>!x.startsWith('--'))
const runAtSea=args.includes('--sea'),verbose=args.includes('--verbose')
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const accuracy=+(args.find(x=>x.startsWith('--step='))?.split('=')[1]||6)
const line=new Line3(),matrix=new Matrix4()
function item(name,m,parent=''){
  const bvh=new MeshBVH(m,{indirect:true}),world=new Matrix4(),parts=m.userData.parts
  const names=parts.map(h=>h.kind+(h.name??h.i??h.number??''))
  const tag=new Uint16Array(m.index.count/3)
  parts.forEach((p,i)=>tag.fill(i,p.start/3,(p.start+p.count)/3))
  m.computeBoundingSphere()
  return {bvh,name,world,parent,last:new Matrix4(),base:m.boundingSphere,ball:m.boundingSphere.clone(),label:i=>names[tag[bvh.resolveTriangleIndex(i)]]??name}
}
const toList=pt=>pt.toArray().map(x=>+x.toFixed(3))
function collisions(obj,mobile,data,t){
   if(!obj.ball.intersectsSphere(mobile.ball)||!obj.moved&&!mobile.moved)return
   const match=obj.name==='Hull',id=mobile.name
   let n=0
   matrix.copy(obj.world).invert().multiply(mobile.world)
   obj.bvh.bvhcast(mobile.bvh,matrix,{intersectsTriangles:(a,b,i)=>{
      const label=match?obj.label(i):obj.name
      if(label==='mount'+mobile.parent||label==='tubeBank'+mobile.parent)return false
      if(!a.intersectsTriangle(b,line))return false
      const q=line.start.applyMatrix4(obj.world),key=id+'/'+label
      const rec=data[key]??={n:0,first:t,x:toList(q),min:[...toList(q)],max:[...toList(q)]}
      rec.n++
      for(let j=0;j<3;j++){
          const s=+q.getComponent(j).toFixed(2)
          rec.min[j]=Math.min(rec.min[j],s);rec.max[j]=Math.max(rec.max[j],s)
      }
      return ++n>285
   }})
}
function inspect(s){
  const g=shipGeometry(s.spec,s,0),body=item('Hull',g.body),items=[]
  const turrets=g.guns.map(t=>{
     const turret=item(t.name,t.shell,t.name),gun=item(t.name+'b',t.barrelsGeometry,t.name)
     items.push(turret,gun)
     return {t,turret,gun}
  })
  const side=(g.casemates||[]).map(v=>{
     const shell=item('G'+v.name,v.shell,v.name)
     const shield=v.shield?item('B'+v.name,v.shield,v.name):null
     items.push(shell)
     if(shield)items.push(shield)
     return {v,shell,shield}
  })
  const yaw=new Matrix4(),offset=new Matrix4()
  const torps=g.banks.filter(t=>!t.attached).map(b=>{
    const torp=item('TT'+b.number,b.shell,b.number)
    items.push(torp);return {b,torp}
  })
  const poses=new Set([null])
  if(runAtSea){
     for(const shot of s.salvos)poses.add(shot.time)
     for(const f of s.releases||[])for(let j=-30;j<28;j+=3)poses.add(f.start+j)
     if(args.includes('--sweep'))for(const g of s.mounts){
       for(let i=1;i<g.axis.length;i++){
         const a=g.axis[i-1],b=g.axis[i]
         const n=Math.ceil(Math.max(Math.abs(a.angle-b.angle),Math.abs(a.tilt-b.tilt))/DEG/accuracy)
         for(let j=1;j<n;j++)poses.add(a.time+(b.time-a.time)*(j/n))
       }
     }
  }
  // Synthetic angle sweeps are geometry checks only and do not enter
  // the battle's firing record. They exercise unfired CP mounts as well.
  if(args.includes('--cruiser-angles')&&g.p.med)for(const pitch of [1.6,14.9])for(let a=5;a<180;a+=accuracy)poses.add({a,pitch})
  const data={}
  let count=0
  for(const v0 of poses){
     const custom=typeof v0==='number'?null:v0,t=custom?null:v0
     for(const {t:v,turret,gun}of turrets){
       const a=t===null?{angle:v.home,tilt:3*DEG,kick:0}:gunPose(s,v,t)
       turret.world.makeRotationY(-a.angle).setPosition(v.x,v.rim,v.z)
       gun.world.makeRotationZ(a.tilt).setPosition(v.pivot-a.kick,v.pitchY,0).premultiply(turret.world)
     }
     for(const {v,shell,shield}of side){
       const a=t===null?{angle:v.home,tilt:1.6*DEG,kick:0}:gunPose(s,v,t)
       if(custom){
          const angle=custom.a*DEG*Math.sign(v.z)
          if(trainLimits(v,g.p,angle).fire){a.angle=angle;a.tilt=custom.pitch*DEG}
       }
       yaw.makeRotationY(-a.angle).setPosition(v.x,v.rim,v.z)
       if(shield)shield.world.copy(yaw)
       shell.world.makeRotationZ(a.tilt).premultiply(yaw).multiply(offset.makeTranslation(-a.kick,0,0))
     }
     for(const {b,torp}of torps)torp.world.makeRotationY(t===null?-b.home:-bearingOfBank(s,b,t)).setPosition(b.x,b.height,b.z)
     for(const a of [body,...items]){
        a.moved=!count||!a.world.equals(a.last)
        if(a.moved){
           a.last.copy(a.world)
           a.ball.copy(a.base).applyMatrix4(a.world)
        }
     }
     count++
     for(let i=0;i<items.length;i++){
        const a=items[i]
        collisions(body,a,data,t)
        for(let j=0;j<i;j++){
           const b=items[j]
           if(a.parent===b.parent)continue
           collisions(a,b,data,t)
        }
     }
  }
  disposePlan(g)
  return {key:s.spec.key,id:s.id,count,data}
}
const seen=new Set(),rows=[]
for(const s of sim.ships){
  if(ids.length&&!ids.includes(s.id)&&!ids.includes(s.spec.key))continue
  const key=geometryKey(s.spec,s,0)
  if(seen.has(key)&&!(runAtSea&&(s.salvos.length||s.releases?.length)))continue
  seen.add(key)
  const row=inspect(s),pairs=Object.keys(row.data)
  rows.push(row)
  if(pairs.length)console.log(s.id,pairs.map(k=>k+'('+row.data[k].n+')').join(' '))
  if(verbose)for(const k of pairs){
    const v=row.data[k];console.log(' ',k,v.first==null?'stand':gmt(v.first),v.min.join(','),'…',v.max.join(','))
  }
}
const where=ids.length?'detail':runAtSea?'motion':'stand'
fs.writeFileSync('output/tmp/fit-'+where+'.json',JSON.stringify(rows))
if(!ids.length&&runAtSea&&args.includes('--sweep')){
 fs.writeFileSync('output/verification/clearances.json',JSON.stringify({accuracy,rows},null,1))
}
console.log('meshes',rows.length,'configurations',rows.reduce((n,v)=>n+v.count,0),'with contacts',rows.filter(v=>Object.keys(v.data).length>0).length)
