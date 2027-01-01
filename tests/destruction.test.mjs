import test from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {Director}from '../src/sim/director.mjs'
import {bearingOfFire}from '../src/sim/firing-view.mjs'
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
 assert.equal(sim.event(L.loss.time).refs[0],'SG1')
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

import {clearance,world,hull}from '../tools/contact-audit.mjs'
import {shipGeometry,disposePlan}from '../src/models/build.mjs'

test('GE64–65、D155、D160，虎号向左避让，新西兰号向右绕过舰艉',()=>{
 const D=new Director(sim),p=sim.byId.queenmary,pt=hull(p.plan),t0=p.lossAt
 assert.equal(D.cue(59220).id,'tiger')
 assert.equal(D.cue(59312).id,'newzealand')
 assert.equal(D.cue(59312).name,'passing')
 const shot=sim.byId.newzealand.salvos.find(f=>f.time>59293&&f.time<59305)
 assert.ok(shot)
 sim.seek(shot.time)
 const cue=D.cue(shot.time)
 assert.equal(cue.id,'newzealand')
 assert.equal(bearingOfFire(sim.byId[cue.id],shot.time,cue).shot.to.id,shot.to.id)
 assert.ok(sim.byId.queenmary.loss.duration>=155)
 assert.ok(state(p.id,59312).visible)
 assert.ok(state(p.id,59312).sections.bow<state(p.id,59312).sections.stern)
 const distance=range(sim.at(p.id,t0),sim.at('tiger',t0))
 assert.ok(distance>339&&distance<490)
 for(const [id,side]of [['tiger',-1],['newzealand',1]]){
    const b=hull(sim.byId[id].plan)
    let close=Infinity,at,signed,min=Infinity
    for(let t=t0;t<=t0+p.loss.duration;t+=.25){
       const a=sim.at(p.id,t),z=sim.at(id,t),d=range(a,z)
       if(d<close){
          close=d;at=t;signed=Math.sin(arc(bearing(a,z)-a.bearing))*d
       }
       if(d<320)min=Math.min(min,clearance(world(pt,a),world(b,z)))
    }
    assert.ok(signed*side>42&&signed*side<190,id+' beam crossing '+signed)
    assert.ok(min>10&&min<149,id+' hull clearance '+min)
    console.log(id,'seconds after blast',at-t0,'closest distance m',+close.toFixed(2),'hull gap m',+min.toFixed(2))
 }
})
test('不倦号后桅上的军旗和支桁不会随沉没的尾段分离',()=>{
 const s=sim.byId.indefatigable
 for(const level of [0,1]){
    const g=shipGeometry(s.spec,s,level)
    const {position,attachment}=g.body.attributes
    const link=s.plan.masts[1][0],station=state(s.id,s.lossAt+5).fracture*s.plan.h
    const flag=g.body.userData.parts.find(v=>v.kind==='ensign'&&v.row===0)
    assert.ok(link>station&&flag)
    for(let j=flag.start;j<flag.start+flag.count;j++){
       const i=g.body.index.getX(j)
       assert.ok(position.getX(i)<station)
       assert.ok(Math.abs(attachment.getX(i)-link)<.01)
    }
    disposePlan(g)
 }
})
test('章节索引与事件日期沿统一时间轴单调递进',()=>{
 let chapter=0
 for(const e of db.chron){
    assert.ok(e.chapter>=chapter&&e.chapter<=chapter+1)
    const {time}=db.chapters[e.chapter]
    assert.ok(time<=e.time&&(db.chapters[e.chapter+1]?.time??Infinity)>e.time)
    chapter=e.chapter
 }
 assert.equal(chapter,15)
})
test('战巡突发爆炸前的航速不受事后漂移的平滑窗口影响',()=>{
 for(const id of ['queenmary','invincible','indefatigable']){
   const t=sim.byId[id].lossAt
   const speed=offset=>sim.at(id,t+offset).speed
   assert.ok(speed(-1)>=speed(-30)*.90,id+' braked before impact')
   assert.ok(Math.abs(speed(0)-speed(-1))<.5)
   assert.ok(speed(10)<speed(0)&&speed(40)<speed(10))
 }
})
