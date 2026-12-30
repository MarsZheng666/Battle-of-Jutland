import './fixed.mjs'
import {shipGeometry,disposePlan}from '../../../../src/models/build.mjs'
import {planFor}from '../../../../data/plans.mjs'
import {deck}from '../../../../src/models/hull.mjs'
import * as T from 'three'
import fs from 'node:fs'
const d=await(await fetch('http://127.0.0.1:1922/data/battle.json')).json()
const hits=[]
for(const s of d.ships){
 const c=d.classes[s.class],p=planFor(c,s)
 for(const [idx,[x,h,legs,spot,sign=-1]] of p.masts.entries()){
  if(legs!==3)continue
  const k=p.large?1:p.med?.855:p.type==='torpedo'?.509:.712
  const dz=p.key==='Invincible'&&idx?4.03:p.shelter?(idx===0?3.93:4.36):p.med?4.76:6.61
  const xf=x+sign*6.44*k,v=deck(p,x)
  const low=deck(p,xf)
  if(v-low<.6)continue
  const g=shipGeometry(c,s,0),body=g.body
  const m=new T.Mesh(body,new T.MeshBasicMaterial({side:T.DoubleSide}))
  for(const side of [-1,1]){
   const z=side*dz*k
   const ray=new T.Raycaster(new T.Vector3(xf,v+.1,z),new T.Vector3(0,-1,0))
   const h=ray.intersectObject(m,false).map(t=>[body.userData.parts.find(r=>r.start<=t.faceIndex*3&&r.start+r.count>t.faceIndex*3)?.kind,t.point.y])
   const below=h.find(t=>t[0]!=='mast')
   hits.push({id:s.id,class:s.class,idx,xf,z,v,low,below,clearance:v-below?.[1]})
  }
  m.material.dispose();disposePlan(g)
 }
}
console.log(hits.length,hits.filter(r=>r.clearance>.5).map(r=>[r.id,r.clearance.toFixed(2)]))
fs.writeFileSync(new URL('feet.json',import.meta.url),JSON.stringify(hits,null,1))

