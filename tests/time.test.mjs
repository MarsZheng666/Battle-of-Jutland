import test from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import {Tour}from '../src/sim/director.mjs'
import {advance}from '../src/sim/time.mjs'
import {readTracks,sample}from '../src/sim/tracks.mjs'
import {gmt,arc}from '../src/sim/geo.mjs'
import {timeToX,xToTime,speeds}from '../src/ui/timeline.mjs'
import {check}from '../tools/contact-audit.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const losses=db.damage.filter(d=>d.kind==='lost')
const tracks=readTracks(Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer,db.ships)
test('导览时间双向定位与刻度尺',()=>{
 const tour=new Tour(db)
 for(let i=0;i<tour.parts.length;i++){
   const a=tour.parts[i]
   assert.ok(a.speed>0&&a.duration>0)
   if(i>0)assert.equal(a.start,tour.parts[i-1].end)
 }
 let T=-Infinity
 for(let t=db.start;t<=db.end;t+=3.439){
    const wall=tour.fromTime(t)
    assert.ok(wall>T&&Math.abs(tour.time(wall)-t)<1e-6)
    assert.ok(Math.abs(xToTime(timeToX(t))-t)<1e-6)
    T=wall
 }
 assert.equal(tour.time(tour.duration),db.end)
})
test('每一档手动倍率越过 25 艘损失舰慢放起止线',()=>{
 assert.equal(losses.length,25)
 for(const speed of speeds.filter(Number.isFinite))for(const {time,ship}of losses){
   for(const start of [time-3,time-3-.015*speed,time-3-1e-8,time+14.999,time+15]){
     let t=start
     for(let i=0;i<4;i++){
       const next=advance(t,.015,speed,losses,true)
       assert.ok(next.rate>0&&next.t>t&&Number.isFinite(next.t),ship+' '+speed+'× '+gmt(t))
       if(t===time-3)assert.ok(Math.abs(next.t-t-.015*Math.min(.4,speed))<1e-7)
       t=next.t
     }
   }
   let t=time-3
   while(t<time+15){
      const v=advance(t,1/24,speed,losses,true)
      assert.ok(v.t>t)
      t=v.t
   }
   assert.equal(advance(time,.01,speed,losses,false).rate,speed)
 }
})
test('碰撞时水线相接且有限侵入',()=>{
 const events=check(db,tracks)
 assert.equal(events.length,4)
 for(const c of events){
   assert.ok(Math.abs(c.begin)<1.5&&c.min<0&&c.min>-2.4,c.a+' '+c.b+' '+c.min)
   assert.ok(c.peak<=1.015)
   assert.ok(c.trace.at(-1).gap>1,c.a+' clear')
 }
})
test('航向插值双向一致且限制角速度',()=>{
 const v={}
 for(const ship of db.ships){
    const tr=tracks[ship.id]
    const tmax=Math.min(db.end,(losses.find(d=>d.ship===ship.id)?.time??Infinity))
    let prev=sample(tr,db.start).bearing
    for(let i=6;i<tr.length&&tr[i]<tmax;i+=6){
       const t=tr[i],a=sample(tr,t,v).bearing
       assert.ok(Math.abs(arc(a-prev))<=(t-tr[i-6])*.04201,ship.id+' '+gmt(t))
       assert.equal(a,sample(tr,t).bearing)
       prev=a
    }
 }
})