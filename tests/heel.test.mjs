import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Vector3,Euler}from 'three'
import {Campaign}from '../src/sim/campaign.mjs'
import {turnHeel}from '../src/sim/heel.mjs'
import {arc,DEG}from '../src/sim/geo.mjs'

function crossing(sign,speed,drift=0){
 const track=new Float64Array([[0,-5],[25,-5],[35,5],[45,15],[120,15]].flatMap(([t,a])=>{
    const b=((a*sign+360)%360)*DEG
    return [t,0,0,Math.sin(b+drift)*speed,-Math.cos(b+drift)*speed,b]
 }))
 return {track,spec:{beam:26},lossAt:Infinity}
}
test('穿越正北的左右转弯对称，正车外倾，停车和横漂不倾',()=>{
 const r=crossing(1,12),l=crossing(-1,12)
 assert.equal(turnHeel(r,24),0)
 assert.ok(turnHeel(r,41)<-3*DEG)
 assert.ok(Math.abs(turnHeel(r,41)+turnHeel(l,41))<1e-12)
 assert.ok(turnHeel(r,41)<turnHeel(crossing(1,6),41))
 assert.ok(Math.abs(turnHeel(crossing(1,0),41))<1e-12)
 assert.ok(Math.abs(turnHeel(crossing(1,19,Math.PI/2),41))<1e-12)
 assert.ok(Math.abs(turnHeel(crossing(1,500),41))<=8.3*DEG)
})
test('出入弯角度和角速度连续，出弯后逐渐回正，沉没后撤去转向项',()=>{
 const ship=crossing(1,15),eps=.0001
 for(const t of [25,35,45]){
   const a=turnHeel(ship,t-eps),b=turnHeel(ship,t),c=turnHeel(ship,t+eps)
   assert.ok(Math.abs(a-c)<.00001)
   assert.ok(Math.abs((a+c-2*b)/eps)<1e-5)
 }
 assert.ok(Math.abs(turnHeel(ship,45))>Math.abs(turnHeel(ship,50)))
 assert.ok(Math.abs(turnHeel(ship,120))<1e-9)
 ship.lossAt=29
 assert.equal(turnHeel(ship,43),0)
 assert.equal(turnHeel({...ship,air:true},33),0)
})
test('巴勒姆与腓特烈大帝转向时外舷下沉，反向定位恢复波浪、外倾与战损',()=>{
 const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
 const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
 for(const [id,t]of [['barham',60976],['friedrichdergrosse',69606],['warspite',66294],['spitfire',84921]]){
    const ship=sim.byId[id]
    const sample=()=>{
       sim.seek(t,id)
       const {roll,heel,list,pitch,trim,bearing}=ship.state
       const yaw=arc(sim.at(id,t+2).bearing-sim.at(id,t-2).bearing)
       assert.ok(Math.abs(heel)>3*DEG&&heel*yaw<0,id)
       const rot=new Euler(roll+list,Math.PI/2-bearing,pitch+trim,'YZX')
       const outer=new Vector3(0,0,-Math.sign(yaw)*ship.spec.beam*.5).applyEuler(rot)
       assert.ok(outer.y<0,id)
       return [roll,heel,list,pitch,trim]
    }
    const first=sample()
    sim.seek(t+3600,id);sim.seek(t-1000,id)
    assert.deepEqual(sample(),first)
 }
})
