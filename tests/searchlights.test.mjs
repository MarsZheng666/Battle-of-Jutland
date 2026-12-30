import {test}from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import * as T from 'three'
import {Campaign}from '../src/sim/campaign.mjs'
import {Searchlights}from '../src/scene/searchlights.mjs'
import {common}from '../src/scene/atmosphere.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const U=common({}),lights=new Searchlights(U,new T.Scene())
const sea={camera:new T.PerspectiveCamera(),base:new T.Vector3()}

function luminous(t){
 sim.seek(t)
 lights.update(sim,sea)
 const count=U.uLampCount.value
 assert.equal(lights.beams.filter(m=>m.visible).length,count)
 const beams=db.searchlights.filter(v=>t>=v.start&&t<v.end&&v.mode==='beam')
 assert.equal(beams.length,count)
 const pose=[]
 for(const [i,v] of beams.entries()){
    const q=sim.byId[v.to],p=q.state,d=U.uAim.value[i],e=U.uLamp.value[i]
    assert.ok(d.w>250&&d.w<4750&&e.w>=0&&e.w<=1)
    assert.ok(Math.abs(Math.hypot(d.x,d.y,d.z)-1)<1e-8)
    if(t-v.start>3){
       assert.ok(Math.hypot(p.x-e.x-d.x*d.w,p.z-e.z-d.z*d.w)<q.plan.h,v.from+' → '+v.to+' at '+t)
    }
    pose.push([...d.toArray(),...e.toArray()])
 }
 return [pose,lights.glints.filter(m=>m.visible).map(m=>m.position.toArray())]
}

test('夜战灯束与目标同步，灯位不随主摄像机视锥剔除',()=>{
 for(const v of db.searchlights){
   assert.ok(v.refs.length&&v.refs.every(k=>Object.hasOwn(db.sources,k)))
   const mid=(v.start+v.end)*.5
   luminous(v.start)
   const prev=luminous(mid)
   luminous(v.end)
   assert.deepEqual(prev,luminous(mid))
 }
 const [beams]=luminous(80421)
 assert.equal(beams.length,6)
 assert.equal(luminous(56884)[0].length,0)
 // GE190 states that the approaching dawn makes the lights ineffective.
 assert.equal(luminous(94341)[0].length,0)
})
test('D227 两红下一绿，先扫过鹈鹕号，再照定爆破筒号',()=>{
 assert.equal(luminous(88599)[1].length,4)
 const signals=lights.glints.slice(0,3)
 assert.ok(signals[0].position.y>signals[1].position.y&&signals[1].position.y>signals[2].position.y)
 assert.deepEqual(signals.map(m=>m.material.uniforms.tint.value.x===1),[true,true,false])
 assert.equal(luminous(88612)[1].length,2)
 assert.equal(luminous(88731)[0].length,0)
})
