import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Campaign}from '../src/sim/campaign.mjs'
import {Director}from '../src/sim/director.mjs'
import {shipGeometry,disposePlan}from '../src/models/build.mjs'
import {range,NM}from '../src/sim/geo.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const {fjord,short184:plane}=sim.byId
test('Neutral steamer and RNAS aircraft remain outside the ordinary 250-vessel roll',()=>{
 assert.equal(sim.ships.length,250);assert.equal(sim.actors.length,252)
 assert.ok(!sim.ships.includes(fjord)&&!sim.ships.includes(plane))
 for(const s of sim.visitors){
   assert.ok(s.refs.every(id=>db.sources[id]))
   for(let l=0;l<4;l++){
      const a=shipGeometry(s.spec,s,l)
      a.body.computeBoundingBox()
      const {min,max}=a.body.boundingBox
      assert.ok(Math.abs((max.x-min.x)/s.spec.length-1)<.09)
      assert.ok(Math.abs((max.z-min.z)/s.spec.beam-1)<.12)
      assert.ok(a.body.index.count>1200)
      disposePlan(a)
   }
 }
})
test('Witnesses obey the time limits, motor failure, height and restoration constraints',()=>{
 const d=new Director(sim)
 sim.seek(51480)
 assert.ok(fjord.state.visible&&!plane.state.visible)
 const r=range(fjord.state,sim.byId.galatea.state)/NM
 assert.ok(r>11&&r<13)
 assert.equal(d.cue(51600).id,'fjord')
 sim.seek(55494,plane.id)
 const b={...plane.state}
 assert.ok(b.altitude>251&&b.altitude<310)
 assert.ok(Math.abs(range(b,sim.byId.frankfurt.state)/NM-1.5)<.15)
 assert.equal(b.rpm,1200)
 const c=d.frame(55494,d.cue(55494))
 assert.equal(c.id,plane.id)
 assert.ok(c.look.y>=b.heave&&c.look.y<b.heave+7)
 sim.seek(56718);assert.equal(plane.state.rpm,800)
 sim.seek(56890);assert.equal(plane.state.altitude,0)
 sim.seek(57999);assert.equal(plane.state.visible,false)
 sim.seek(55494,plane.id);assert.deepEqual(plane.state,b)
})
test('Every point in the flight and steamer tracks lies below the nominal maximum speed',()=>{
 for(const s of sim.visitors){
   for(let t=s.from;t<=s.to;t+=.5)assert.ok(sim.at(s.id,t).speed<s.spec.speed)
 }
})