import test from 'node:test'
import {strict as assert}from 'node:assert'
import {Campaign}from '../src/sim/campaign.mjs'
import {Director}from '../src/sim/director.mjs'
import {stillVisible}from '../src/sim/damage.mjs'
import fs from 'node:fs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const d=new Director(sim)
test('环舰和滚轮只调整当前镜头，持续拖动也不会错过切舰、海图或同舰换景',()=>{
 const dir=new Director(sim),automatic=new Director(sim)
 const render=t=>{
   const cue=dir.cue(t)
   sim.seek(t,cue.id)
   return dir.frame(t,cue)
 }
 let changed=0,charts=0
 for(let i=1;i<dir.takes.length;i++){
   const a=dir.takes[i-1],b=dir.takes[i]
   if(a.name==='chart')continue
   const t=b.in-.01
   const start=render(t).position.clone()
   assert.equal(dir.grab(),true)
   dir.orbit(61,-12)
   dir.wheel(124)
   dir.release(.01,true)
   assert.equal(render(t).id,a.id)
   assert.ok(start.distanceTo(dir.shot.position)>.1)
   assert.equal(dir.mode,'director')
   const shot=render(b.in)
   assert.equal(shot.id,b.id)
   assert.equal(dir.handle,null,b.key)
   const expected=automatic.frame(b.in,automatic.cue(b.in))
   assert.ok(shot.position.distanceTo(expected.position)<1e-6,b.key)
   assert.ok(shot.look.distanceTo(expected.look)<1e-6,b.key)
   if(a.id!==b.id)changed++
   if(b.name==='chart')charts++
 }
 assert.ok(changed>100&&charts>0)
})
test('自由观察从手动取景接管，回导演清空移动状态和偏转',()=>{
 const dir=new Director(sim),t=57119,cue=dir.cue(t)
 sim.seek(t,cue.id)
 const film=dir.frame(t,cue).position.clone()
 dir.grab();dir.orbit(146,20)
 const view=dir.frame(t,cue).position.clone()
 dir.set('free',cue.id)
 assert.ok(dir.frame(t,cue).position.distanceTo(view)<1e-6)
 dir.keys.add('KeyD');dir.move(.2)
 assert.ok(dir.frame(t,cue).position.distanceTo(view)>1)
 dir.set('director',cue.id)
 assert.equal(dir.keys.size,0)
 assert.equal(dir.handle,null)
 assert.ok(dir.frame(t,cue).position.distanceTo(film)<1e-6)
})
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
test('飞近远舰从当前眼位连续开始，暂停和播放都能跟到同一目标，落点与跟随相同',()=>{
 for(const playback of [0,1,60]){
   const dir=new Director(sim),t=56884.245,cue=dir.cue(t),id='lutzow'
   sim.seek(t,cue.id)
   dir.frame(t,cue)
   const start=dir.shot.position.clone(),look=dir.shot.look.clone()
   dir.set('follow',id);dir.approach()
   sim.seek(t,id);dir.frame(t,cue)
   assert.ok(dir.shot.position.distanceTo(start)<1e-6)
   assert.ok(dir.shot.look.distanceTo(look)<1e-6)
   const length=dir.flight.duration
   assert.ok(length>1&&length<2.4)
   let range=Infinity
   for(let n=1;n<=100;n++){
      const sec=t+playback*length*n/100
      sim.seek(sec,id)
      dir.fly(length/100)
      const {position:p,look:o}=dir.frame(sec,dir.cue(sec))
      const s=sim.byId[id].state,r=Math.hypot(p.x-s.x,p.y,p.z-s.z)
      assert.ok(p.y>2&&Number.isFinite(r)&&Number.isFinite(o.y))
      if(!playback)assert.ok(r<range)
      if(n>32)assert.ok(Math.hypot(o.x-s.x,o.z-s.z)<14)
      range=r
   }
   if(dir.flight)dir.fly(.01)
   const end=dir.shot.position.clone()
   assert.equal(dir.flight,null)
   assert.ok(range<360&&range>245)
   assert.ok(dir.frame(sim.time,dir.cue(sim.time)).position.distanceTo(end)<1e-6)
 }
})
test('飞行中可重新选舰、进入自由观察、恢复导演且不遗留相机状态',()=>{
 const dir=new Director(sim),t=56884,cue=dir.cue(t)
 sim.seek(t,cue.id);dir.frame(t,cue)
 for(const name of ['lutzow','lion']){
    const p=dir.shot.position.clone()
    dir.set('follow',name);dir.approach()
    assert.ok(dir.frame(t,cue).position.distanceTo(p)<1e-6)
    dir.fly(.5);dir.frame(t,cue)
 }
 const p=dir.shot.position.clone()
 dir.set('free')
 assert.equal(dir.flight,null)
 assert.ok(dir.frame(t,cue).position.distanceTo(p)<1e-6)
 dir.set('follow','lion');dir.approach()
 dir.set('director')
 assert.equal(dir.flight,null)
 assert.equal(dir.frame(t,cue).id,cue.id)
})
