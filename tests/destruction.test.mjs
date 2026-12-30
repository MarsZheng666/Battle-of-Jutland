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

import {shots}from '../data/storyboard.mjs'
import {range,NM,arc,DEG,bearing}from '../src/sim/geo.mjs'
import {torpedoAt}from '../src/sim/torpedo.mjs'
test('每个历史节点、预切与片尾都能选择有目标的镜头',()=>{
 const dir=new Director(sim)
 for(const e of db.chron){
   for(const t of [e.time-1,e.time,e.time+1,e.time+13, (e.time+(db.chron[e.id+1]?.time||db.end))*.5]){
     if(t<db.start||t>db.end)continue
     const c=dir.cue(t)
     assert.ok(sim.byId[c.id]&&(shots[c.name]||c.name==='chart')&&Number.isFinite(c.k),e.title+' '+t)
   }
 }
})
test('近距离交手中，英舰损管与德方救助艇各自作用',()=>{
 const ship=sim.byId.broke
 const actual=ship.mounts.filter(q=>q.shots.some(f=>f.time>88000))
 assert.deepEqual(actual.map(q=>q.part.name),['X'])
 const r=sim.byId.rostock
 const t0=sim.db.transfers.filter(q=>q.a===r.id)
 assert.deepEqual(t0.map(q=>q.b),['v71','v73'])
 for(let i=0;i<2;i++){
   for(const [t,dead]of [[101400,true],[92200,false],[90000,true],[87700,false],[86500,true]]){
      assert.equal(state('rostock',t).deadMachinery,dead)
   }
 }
 assert.ok(Math.abs(range(sim.at('dublin',101400),sim.at('rostock',101400))/NM-1)<.14)
 for(const x of ['v71','v73'])assert.ok(range(sim.at(x,95100),sim.at('rostock',95100))<2700)
})
test('SG1 信号 2015、2062，D225 近失与拖航',()=>{
 const L=sim.byId.lutzow
 assert.equal(L.loss.time,92700)
 const a=sim.combat.torpedoes.filter(f=>f.from==='g40'&&f.to==='champion')
 assert.equal(a.length,2)
 for(let i=0;i<a.length;i++){
    const f=a[i],s=sim.byId.champion
    let best=Infinity,station=0
    for(let t=f.start;t<f.finish;t+=.2){
       const ship=sim.at(s.id,t),pt=torpedoAt(f,t)
       const r=range(pt,ship),angle=arc(bearing(ship,pt)-ship.bearing)
       if(Math.abs(r*Math.sin(angle))<best){
          best=Math.abs(r*Math.sin(angle));station=r*Math.cos(angle)
       }
    }
    assert.ok(best<3&&station*(i?-1:1)>s.plan.h&&Math.abs(station)<s.plan.h+50)
 }
 const line=db.assists.find(q=>q.b==='g40')
 assert.equal(line.a,'g37')
 for(let t=line.time+200;t<db.end;t+=8){
    const p=sim.at(line.a,t),q=sim.at(line.b,t)
    assert.ok(Math.abs(range(p,q)-235)<14,t.toString())
    if(q.speed>3)assert.ok(Math.abs(arc(bearing(q,p)-q.bearing))<10*DEG,t.toString())
 }
})

test('GE191 汉诺威号目击的波美拉尼亚号断裂、首沉、翻艉与多段声源可逆',()=>{
 const p=sim.byId.pommern,dir=new Director(sim)
 assert.equal(p.lossAt,94200)
 const phases=bursts(p.loss)
 assert.deepEqual(phases.map(d=>d.kind),['underwater','blast','blast','blast'])
 const j=db.damage.indexOf(p.loss)
 for(const [i,b] of phases.entries()){
    const k=events.find(q=>q.key===b.kind+j+'.'+i)
    assert.ok(k&&k.time===94200+b.delay&&k.level>0)
    if(i)assert.ok(b.delay>phases[i-1].delay)
 }
 assert.ok(state(p.id,94200).sections)
 const q=state(p.id,94233).sections
 assert.ok(q.roll< -3&&q.bow<q.stern-40&&q.pitch<-.19)
 assert.equal(dir.cue(94233).name,'upturned')
 assert.equal(state(p.id,94259).visible,false)
 assert.equal(state(p.id,94100).sections,null)
 assert.deepEqual(state(p.id,94233).sections,q)
})
