import test from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import {Vector3,Object3D}from 'three'
import {Campaign}from '../src/sim/campaign.mjs'
import {DEG,arc,range}from '../src/sim/geo.mjs'
import {shellAt,torpedoAt}from '../src/sim/combat.mjs'
import {gunPose}from '../src/sim/fire-control.mjs'
import {acousticEvents}from '../src/audio/sound.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const salvos=sim.combat.salvos
test('命中时炮位冻结，不能再发射，开战主镜头与校准射次',()=>{
 const ind=salvos.filter(v=>v.from.id==='vondertann'&&v.to.id==='indefatigable')
 assert.equal(ind.length,13)
 assert.equal(ind.filter(v=>v.hit).length,2)
 const first=sim.byId.lion.salvos[0]
 assert.equal(first.time,56884)
 assert.equal(first.stars.length,4)
 for(const s of sim.ships){
   assert.equal(new Set(s.mounts.map(g=>g.part.name)).size,s.mounts.length,s.id)
   for(const g of s.mounts){
     if(!Number.isFinite(g.halt))continue
     assert.ok(g.shots.every(k=>k.time<g.halt),s.id)
     const at=t=>gunPose(s,g.part,g.halt+t)
     assert.ok(Math.abs(at(-.01).angle-at(.01).angle)<.002,s.id)
     assert.equal(at(0).angle,at(800).angle)
     assert.equal(at(0).tilt,at(800).tilt)
   }
 }
})
test('炮塔回旋与升降速率不超过炮座约束，弹道从发射管开始',()=>{
 const events=new Map(acousticEvents(sim).map(e=>[e.key,e]))
 for(const s of sim.ships)for(const g of s.mounts){
   for(let j=1;j<g.axis.length;j++){
     const a=g.axis[j-1],b=g.axis[j],dt=b.time-a.time
     assert.ok(dt>0&&Math.abs(a.angle-b.angle)/(.88*dt*DEG)<=s.gun.train+.001,s.id+' '+a.time)
     assert.ok(Math.abs(a.tilt-b.tilt)/(.88*dt*DEG)<=s.gun.raise+.001,s.id)
   }
 }
 for(const v of salvos)for(const [i,r]of v.stars.entries()){
    const gun=v.from.mounts[r.index],at=gunPose(v.from,gun.part,r.start)
    const a=shellAt(r,r.start),b=shellAt(r,r.time)
    const audio=events.get('gun'+v.id+'.'+i)
    assert.equal(at.angle,r.angle);assert.equal(at.tilt,r.tilt)
    assert.equal(audio.time,r.start);assert.equal(audio.x,a.x);assert.equal(audio.z,a.z)
    assert.equal(a.y,r.muzzle.y)
    assert.ok(range(r,b)<1e-5&&Math.abs(b.y-r.y)<1e-5&&r.arc>0)
    assert.ok(r.start<v.from.lossAt)
    assert.ok(gunPose(v.from,gun.part,r.start+.16).kick>0)
    if(r.hit)assert.equal(r.time,v.hit.time)
 }
})
test('从舰体、炮塔、摇架三层实景矩阵还原的炮口与弹道起点相符',()=>{
 const root=new Object3D(),turret=new Object3D(),barrel=new Object3D()
 root.add(turret);turret.add(barrel)
 let worst=0,error=0
 for(const v of salvos.filter((v,i)=>i%29===0||v.hit)){
   for(const r of v.stars){
     const s=v.from,q=sim.seek(r.start,s.id).byId[s.id].state,g=s.mounts[r.index].part
     root.position.set(q.x,q.heave-q.sink,q.z)
     root.rotation.set(q.roll+q.list,Math.PI*.5-q.bearing,q.pitch+q.trim,'YZX')
     turret.position.set(g.x,g.rim,g.z);turret.rotation.y=-r.angle
     barrel.position.set(g.pivot,g.pitchY,0);barrel.rotation.z=r.tilt
     root.updateMatrixWorld(true)
     const muzzle=barrel.localToWorld(new Vector3(g.length+.066*g.k,0,r.side*g.separation))
     const dir=new Vector3(1,0,0).transformDirection(barrel.matrixWorld)
     const a=shellAt(r,r.start)
     error=Math.max(error,dir.angleTo(new Vector3(a.vx,a.vy,a.vz))/DEG)
     worst=Math.max(worst,muzzle.distanceTo(r.muzzle))
   }
 }
 assert.ok(worst<.015&&error<.04,'worst '+worst+' m, '+error+'°')
})
test('所有雷迹由本舰位置出发，符合航程限制与命中时点',()=>{
 for(const f of sim.combat.torpedoes){
    assert.ok(f.length<=f.range+.001&&f.finish>f.start)
    assert.ok(range(torpedoAt(f,f.start),sim.at(f.from,f.start))<1e-3)
    if(f.result==='hit'){
       assert.ok(range(torpedoAt(f,f.finish),f.end)<.51)
       assert.ok(db.damage.find(d=>d.time===f.finish&&d.ship===f.to))
    }
 }
})