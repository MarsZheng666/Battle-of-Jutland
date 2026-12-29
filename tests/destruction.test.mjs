import test from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {Director}from '../src/sim/director.mjs'
import {Hawsers}from '../src/scene/assistance.mjs'
import {bursts,emission,secondBlast,slowCues}from '../src/sim/destruction.mjs'
import {acousticEvents,propagation}from '../src/audio/sound.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const state=(id,t)=>sim.seek(t,id).byId[id].state
const events=acousticEvents(sim)
test('首尾爆炸的时间与发声位置一致，弃舰和修复没有爆炸',()=>{
 const ind=sim.byId.indefatigable
 const [a,b]=bursts(ind.loss)
 assert.equal(b.delay,secondBlast)
 assert.ok(b.delay>=30&&a.at<0&&b.at>0)
 for(const [j,d]of db.damage.entries()){
    if(d.kind==='repair'||d.kind==='abandon'||d.style==='adrift')assert.equal(bursts(d).length,0)
    for(const [i,stage]of bursts(d).entries()){
       const v=events.find(e=>e.key===stage.kind+j+'.'+i)
       const p=emission(sim.byId[d.ship],d,stage)
       assert.equal(v.x,p.x);assert.equal(v.z,p.z);assert.equal(v.time,d.time+stage.delay)
       const k=propagation(v,{x:p.x+3430,z:p.z},0)
       assert.ok(Math.abs(k.arrival-v.time-10)<1e-6)
    }
 }
 assert.equal(state(ind.id,ind.lossAt+secondBlast).lost,false)
 assert.ok(state(ind.id,ind.lossAt+120).speed<1.1)
 assert.ok(slowCues(db).some(d=>d.time===ind.lossAt+secondBlast))
 const dir=new Director(sim)
 for(let sec=-1;sec<5;sec++)assert.equal(dir.cue(ind.lossAt+secondBlast+sec).id,ind.id)
})
test('弃舰漂浮、碰撞及两处断裂可逆',()=>{
 let w=state('warrior',db.end)
 assert.ok(w.adrift&&w.visible&&!w.sinking&&!w.lost)
 assert.equal(w.fires.length,0)
 assert.equal(state('warrior',116099).adrift,false)
 const a=state('sparrowhawk',109000)
 assert.equal(a.stern,1);assert.equal(a.foregone,1)
 assert.equal(state('sparrowhawk',108299).foregone,0)
 assert.equal(state('sparrowhawk',85250).stern,0)
 assert.equal(state('sparrowhawk',85265).stern,1)
 assert.equal(state('spitfire',85023).blast,1)
 assert.equal(state('spitfire',85018).blast,0)
 assert.ok(state('elbing',86700).list>.08)
})
test('所有损失过程前进、倒回相同帧，得到相同姿态与状态',()=>{
 const frame=(s,t)=>{
   const q=state(s.id,t)
   return [q.visible,q.lost,q.adrift,q.sinking,q.trim,q.list,q.sink,q.split,q.roll,q.pitch,q.heave,q.x,q.z,q.bearing,q.stern,q.blast,q.foregone]
 }
 for(const s of sim.ships.filter(s=>s.loss)){
    const times=[s.lossAt-.05,s.lossAt+1,s.lossAt+s.loss.duration*.47,Math.min(db.end,s.lossAt+s.loss.duration)]
    const actual=times.map(t=>frame(s,t))
    for(let j=times.length-1;j>=0;j--)assert.deepEqual(frame(s,times[j]),actual[j])
 }
})
test('拖缆和靠帮系索跟随实际舰位，在撤离后脱离',()=>{
 const h=new Hawsers()
 for(const tow of db.assists){
   const ships=new Set([tow.a,tow.b])
   for(const t of [tow.time-1,tow.time+60,tow.end-30,...(tow.off?[tow.along+25,tow.off+60]:[])]){
      sim.seek(t,tow.b)
      h.update(sim,{fleet:{ships},base:sim.byId[tow.a].state})
      assert.equal(h.mesh.visible,t>=tow.time&&t<=(tow.off||tow.end),tow.a+' at '+t)
      assert.ok(h.mesh.instanceMatrix.array.every(Number.isFinite))
   }
 }
})