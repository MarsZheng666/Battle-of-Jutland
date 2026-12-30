import test from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import {Vector3}from 'three'
import {Campaign}from '../src/sim/campaign.mjs'
import {Laying}from '../src/scene/laying.mjs'
import {lightvessel}from '../src/sim/barrier.mjs'
import {NM,range,DEG,bearing,arc,project}from '../src/sim/geo.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const {start,end,count,variation,vyl,offset}=db.operationM
const state=(id,t)=>sim.at(id,t)
const log=t=>state('abdiel',t)
const angle=(d,w)=>Math.abs(arc(d-w*DEG)/DEG)
test('柯蒂斯 D298 · 灯船方位、两段磁航向、布放间距和退出路线',()=>{
 const [x,z]=project(...vyl),a=log(start),b=log((start+end)*.5),c=log(end)
 assert.ok(angle(bearing(log(88200),lightvessel),101.25+variation)<1)
 assert.ok(Math.abs(range(a,{x,z})/NM-offset)<.05)
 assert.ok(angle(bearing({x,z},a),215)<.17)
 assert.ok(angle(bearing(a,b),171+variation)<1.5)
 assert.ok(angle(bearing(b,c),214+variation)<1.5)
 assert.ok(Math.abs(sim.barrier.length/NM-8)<.07)
 assert.equal(sim.barrier.drops.length,80)
 assert.equal(sim.oldMine.time,105600)
 let nearest=1e9
 const drops=sim.barrier.drops
 for(let i=0;i<count;i++){
   const d=drops[i]
   if(i)assert.ok(Math.abs(range(d,drops[i-1])-NM/10)<2)
   nearest=Math.min(nearest,range(d,sim.oldMine))
   assert.ok(d.time>=start&&d.time<=end)
   for(let t=end+60;t<end+1400;t+=5)assert.ok(range(log(t),d)>150)
 }
 assert.ok(nearest>10*NM)
})
test('布放前后及中间帧逆向定位，轨道余量和下水动画可重现',()=>{
 const drops=sim.barrier.drops
 const gear=new Laying({})
 const sea={base:new Vector3(),camera:{position:new Vector3()},fleet:{ships:new Map([['abdiel',1]])}}
 const stock=t=>{
   const s=sim.seek(t,'abdiel').byId.abdiel
   sea.base.set(s.state.x,0,s.state.z)
   gear.update(sim,sea,{add:()=>{}})
   return [sim.laid,gear.mesh.count,...gear.mesh.instanceMatrix.array.slice(0,gear.mesh.count*16)]
 }
 assert.deepEqual(stock(end).slice(0,2),[80,0])
 assert.deepEqual(stock(start).slice(0,2),[0,80])
 const t=drops[35].time+.319
 const at=stock(t)
 assert.deepEqual(at.slice(0,2),[36,45])
 for(let i=count-1;i>=0;i--){
   const {time}=drops[i]
   assert.deepEqual(stock(time+3).slice(0,2),[i+1,count-i-1])
   assert.deepEqual(stock(time-.4).slice(0,2),[i,count-i])
 }
 assert.deepEqual(stock(t),at)
 gear.mesh.geometry.dispose();gear.mesh.material.dispose();gear.mesh.dispose()
})
test('GE169 · 毛奇号三次左舷接触与塞德利茨号的可疑纵队',()=>{
 for(const t of [81000,82500,84000]){
    const m=state('moltke',t),b=state('thunderer',t)
    assert.ok(range(m,b)<5600&&arc(bearing(m,b)-m.bearing)<0)
 }
 const s=state('seydlitz',85500)
 for(const id of ['revenge','hercules','agincourt']){
    const q=state(id,85500)
    assert.ok(arc(bearing(s,q)-s.bearing)<0&&Math.abs(range(s,q)-1500)<440)
 }
})
test('GE209 · 两次触浅后倒车脱困，13 m 舰艏吃水与尾舱注水',()=>{
 const ship=sim.byId.seydlitz
 const q=t=>sim.seek(t,'seydlitz').byId.seydlitz.state
 for(const [halt,back]of [[96300,97080],[119400,120490]]){
    assert.ok(q(halt).speed<.42)
    const p=q(back)
    assert.ok(Math.abs(arc(Math.atan2(p.vx,-p.vz)-p.bearing))>Math.PI*.87)
    assert.ok(angle(p.bearing,q(halt).bearing/DEG)<4)
 }
 const draught=t=>{
    const p=q(t)
    return ship.spec.draught+p.sink-ship.plan.h*Math.sin(p.trim)
 }
 assert.ok(Math.abs(draught(118800)-13)<.1)
 assert.ok(draught(122000)<draught(118800)-.38)
})