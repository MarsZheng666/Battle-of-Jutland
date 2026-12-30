import test from 'node:test'
import {strict as assert}from 'node:assert'
import {Campaign}from '../src/sim/campaign.mjs'
import {Director}from '../src/sim/director.mjs'
import {stillVisible}from '../src/sim/damage.mjs'
import fs from 'node:fs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const d=new Director(sim)
test('the cut list has no sub-second flashes and every historical instant belongs to one take',()=>{
 let end=db.start
 for(const take of d.takes){
   const {id,key,duration}=take
   assert.equal(take.in,end)
   assert.ok(duration>=2.45,key+' · '+id+' · '+duration)
   for(const t of [take.in,take.out-.00001,(take.in+take.out)*.5]){
     const c=d.cue(t)
     assert.equal(c.key,key)
     assert.ok(c.k>=0&&c.k<=1)
     if(c.name!=='chart'){
       const s=sim.byId[id]
       // The director intentionally holds the wreck site for a few seconds after loss.
       const wake=take.loss&&take.loss.ship===s.id&&take.name==='wideLoss'&&t<=s.lossAt+s.loss.duration+15
       assert.ok((stillVisible(s,t)||wake)&&(!s.visitor||s.from<=t&&t<=s.to),key+' · '+id+' · '+t)
     }
   }
   end=take.out
 }
 assert.equal(end,db.end)
})
test('the two critical reversals get tactical inserts and the camera stays with the S35 action',()=>{
 for(const t of [59844,69789]){
    const c=d.cue(t)
    assert.equal(c.name,'chart')
    assert.ok(d.tour.fromTime(c.out)-d.tour.fromTime(c.in)>5)
 }
 assert.equal(d.cue(70199.78).name,'hit')
 assert.equal(d.cue(70200).name,'debris')
 for(const e of db.chron.slice(0,-1)){
   const next=db.chron[e.id+1]
   assert.ok(d.tour.fromTime(next.time)-d.tour.fromTime(e.time)>=Math.min(26,e.detail.length*.25+1)-.0001)
 }
})
