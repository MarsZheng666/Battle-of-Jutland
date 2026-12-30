import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {planFor}from '../data/plans.mjs'
import {sternGear,steeringStations}from '../data/stern-gear.mjs'
import {Yard}from '../src/models/yard.mjs'
import {propulsion}from '../src/models/propulsion.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const plan=s=>planFor(db.classes[s.class],s)
const find=id=>plan(db.ships.find(s=>s.id===id))
test('战巡舵组有并排和前后两种布局，单舰轴数优先于舰级',()=>{
 for(const id of ['invincible','indefatigable','vondertann','ironduke','lion']){
   const [[x,z],[a,b]]=steeringStations(find(id))
   assert.equal(x,a);assert.equal(b,-z);assert.ok(b>0)
 }
 for(const id of ['lutzow','derfflinger','moltke','seydlitz']){
   const [[x,z],[a,b]]=steeringStations(find(id))
   assert.ok(x>a);assert.equal(z,0);assert.equal(b,0)
 }
 assert.equal(find('prinzregentluitpold').shafts,2)
 assert.equal(sternGear(find('prinzregentluitpold')).diameter,4)
 assert.equal(find('kaiser').shafts,3)
 assert.equal(sternGear(find('helgoland')).blades,4)
})
test('桨叶绕各自轴心转动，轮机支架不参与，出典键必须可回查',()=>{
 const seen=new Set()
 let armoured=0
 for(const s of db.ships){
    const p=plan(s),k=s.class+'/'+p.shafts
    if(p.med){assert.equal(p.masts[0][2],1);armoured++}
    if(seen.has(k))continue
    seen.add(k)
    const b=sternGear(p)
    if(b.ref)assert.ok(db.sources[b.ref],k)
    const y=new Yard(0)
    propulsion(y,p)
    const g=y.geo(),a=g.attributes.surface.array,uv=g.attributes.uv.array
    const shafts=g.userData.parts.filter(t=>t.kind==='shaft')
    assert.equal(shafts.length,p.shafts)
    for(const t of shafts){
       const vertices=new Set(g.index.array.subarray(t.start,t.start+t.count))
       let rotating=0
       for(const i of vertices){
          if(a[i]!==20&&a[i]!==21)continue
          assert.equal(a[i],t.z<0?21:20)
          assert.ok(Math.abs(uv[2*i]-t.depth)<1e-5&&Math.abs(uv[2*i+1]-t.z)<1e-5)
          rotating++
       }
       assert.ok(rotating>100&&rotating<vertices.size)
    }
    g.dispose()
 }
 assert.equal(armoured,8)
})
