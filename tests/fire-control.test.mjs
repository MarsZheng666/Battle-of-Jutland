import test from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import {hullPoint}from '../src/models/hull.mjs'
import {checkRun}from '../tools/torpedo-audit.mjs'
import {bursts,emission}from '../src/sim/destruction.mjs'
import {Vector3,Object3D}from 'three'
import {Campaign}from '../src/sim/campaign.mjs'
import {DEG,arc,range}from '../src/sim/geo.mjs'
import {shellAt,torpedoAt}from '../src/sim/combat.mjs'
import {gunPose}from '../src/sim/fire-control.mjs'
import {acousticEvents}from '../src/audio/sound.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const salvos=sim.combat.salvos
test('命中时炮位冻结，不能再发射，开战主镜头与校准射次',()=>{
 const ind=salvos.filter(v=>v.from.id==='vondertann'&&v.to.id==='indefatigable')
 assert.equal(ind.length,13)
 assert.equal(ind.filter(v=>v.hit).length,2)
 const first=sim.byId.lion.salvos[0]
 assert.equal(first.time,56884)
 assert.equal(first.stars.length,4)
 for(const s of sim.ships){
   assert.equal(new Set(s.mounts.map(g=>g.part.name)).size,s.mounts.length,s.id)
   for(const g of s.mounts){
     if(!Number.isFinite(g.halt))continue
     assert.ok(g.shots.every(k=>k.time<g.halt),s.id)
     const at=t=>gunPose(s,g.part,g.halt+t)
     assert.ok(Math.abs(at(-.01).angle-at(.01).angle)<.002,s.id)
     assert.equal(at(0).angle,at(800).angle)
     assert.equal(at(0).tilt,at(800).tilt)
   }
 }
})
test('炮塔回旋与升降速率不超过炮座约束，弹道从发射管开始',()=>{
 const events=new Map(acousticEvents(sim).map(e=>[e.key,e]))
 for(const s of sim.ships)for(const g of s.mounts){
   for(let j=1;j<g.axis.length;j++){
     const a=g.axis[j-1],b=g.axis[j],dt=b.time-a.time
     assert.ok(dt>0&&Math.abs(a.angle-b.angle)/(.88*dt*DEG)<=(g.arm||s.gun).train+.001,s.id+' '+a.time)
     assert.ok(Math.abs(a.tilt-b.tilt)/(.88*dt*DEG)<=(g.arm||s.gun).raise+.001,s.id)
   }
 }
 for(const v of salvos)for(const [i,r]of v.stars.entries()){
    const gun=v.from.mounts[r.index],at=gunPose(v.from,gun.part,r.start)
    const a=shellAt(r,r.start),b=shellAt(r,r.time)
    const audio=events.get('gun'+v.id+'.'+i)
    assert.equal(at.angle,r.angle);assert.equal(at.tilt,r.tilt)
    assert.equal(audio.time,r.start);assert.equal(audio.x,a.x);assert.equal(audio.z,a.z)
    assert.equal(a.y,r.muzzle.y)
    assert.ok(range(r,b)<1e-5&&Math.abs(b.y-r.y)<1e-5&&r.arc>0)
    assert.ok(r.start<v.from.lossAt)
    assert.ok(gunPose(v.from,gun.part,r.start+.16).kick>0)
    if(r.hit)assert.equal(r.time,v.hit.time)
 }
})
test('从舰体、炮塔、摇架三层实景矩阵还原的炮口与弹道起点相符',()=>{
 const root=new Object3D(),turret=new Object3D(),barrel=new Object3D()
 root.add(turret);turret.add(barrel)
 let worst=0,error=0
 for(const v of salvos.filter((v,i)=>i%29===0||v.hit)){
   for(const r of v.stars){
     const s=v.from,q=sim.seek(r.start,s.id).byId[s.id].state,g=s.mounts[r.index].part
     root.position.set(q.x,q.heave-q.sink,q.z)
     root.rotation.set(q.roll+q.list,Math.PI*.5-q.bearing,q.pitch+q.trim,'YZX')
     turret.position.set(g.x,g.rim,g.z);turret.rotation.y=-r.angle
     barrel.position.set(g.pivot,g.pitchY,0);barrel.rotation.z=r.tilt
     root.updateMatrixWorld(true)
     const muzzle=barrel.localToWorld(new Vector3(g.length+.066*g.k,0,r.side*g.separation))
     const dir=new Vector3(1,0,0).transformDirection(barrel.matrixWorld)
     const a=shellAt(r,r.start)
     error=Math.max(error,dir.angleTo(new Vector3(a.vx,a.vy,a.vz))/DEG)
     worst=Math.max(worst,muzzle.distanceTo(r.muzzle))
   }
 }
 assert.ok(worst<.015&&error<.04,'worst '+worst+' m, '+error+'°')
})
test('所有雷迹由本舰位置出发，符合航程限制与命中时点',()=>{
 for(const f of sim.combat.torpedoes){
    assert.ok(f.length<=f.range+.001&&f.finish>f.start)
    const q=sim.at(f.from,f.start),p=torpedoAt(f,f.start),plan=sim.byId[f.from].plan
    const dx=p.x-q.x,dz=p.z-q.z,cs=Math.cos(q.bearing),sn=Math.sin(q.bearing)
    const x=dx*sn-dz*cs,w=dx*cs+dz*sn
    assert.ok(Math.abs(x)<plan.h)
    assert.ok(Math.abs(hullPoint(plan,x,0,Math.sign(w))[2]-w)<1e-4)
    assert.ok(Math.abs(f.relative)>=44.5&&Math.abs(f.relative)<136,f.from)
    assert.deepEqual(checkRun(f,sim).contacts,[],f.from+' → '+f.to)
    if(f.result==='hit'){
       assert.ok(range(torpedoAt(f,f.finish),f.end)<.51)
       const d=db.damage.find(d=>d.time+f.delay===f.finish&&d.ship===f.to)
       assert.ok(d)
       const stage=bursts(d).find(stage=>d.time+stage.delay===f.time)
       assert.ok(stage)
       const head=emission(sim.byId[f.to],d,stage)
       assert.ok(range(head,f.end)<1e-4)
       if(f.to==='seydlitz')assert.equal(f.sign,1)
       if(f.to==='pommern')assert.equal(f.sign,-1)
    }
 }
})

import {bearingOfBank}from '../data/outfit.mjs'
import {obstructed}from '../src/sim/training.mjs'
test('艉轴与水上鱼雷管遵守舰型和单舰差异',()=>{
 const ships=sim.byId
 for(const [id,n]of Object.entries({prinzregentluitpold:2,kaiser:3,stettin:4,stuttgart:2,barham:4,onslaught:3,spitfire:2})){
    assert.equal(ships[id].plan.shafts,n,id)
 }
 assert.equal(ships.abdiel.plan.banks.length,0)
 for(const ship of sim.ships){
    for(const bank of ship.plan.banks){
       const shots=(ship.releases||[]).filter(q=>q.mount===bank.number)
       assert.ok(!bank.fixed||shots.length===0,ship.id)
       assert.ok(shots.length<=bank.mult,ship.id+' bank '+bank.number)
       for(const f of shots){
         assert.ok(Math.abs(arc(bearingOfBank(ship,bank,f.start)-f.relative*DEG))<1e-6,ship.id)
       }
    }
    for(const f of ship.releases||[])if(ship.plan.banks.length)assert.ok(Number.isInteger(f.mount)&&ship.plan.banks[f.mount])
 }
})
test('开火时炮管的方位和高度通过本级上层建筑遮蔽表',()=>{
 for(const q of salvos)for(const r of q.stars){
    const gun=q.from.mounts[r.index]
    assert.ok(!obstructed(gun.mask,r.angle,r.tilt),q.from.id+' '+gun.part.name+' '+r.start)
 }
})


test('虎号同一分钟内的两座炮塔中弹，各按恢复窗口停用',()=>{
 const s=sim.byId.tiger,t=15*3600+55*60
 const hit=salvos.find(v=>v.to===s&&v.hit?.time===t)
 assert.equal(hit.stars.filter(v=>v.hit).length,2)
 assert.equal(hit.hits.length,2)
 const disabled=time=>sim.seek(time,'tiger').byId.tiger.state.disabled.join('')
 for(const [time,want]of [[t-1,''],[t,'QX'],[t+600,'QX'],[t+1200,''],[t+904,'QX'],[t+905,'Q'],[t+1199,'Q'],[t-1,'']])assert.equal(disabled(time),want)
 for(const name of ['Q','X']){
   const g=s.mountByName[name],until=name==='X'?905:1200
   assert.ok(g.shots.some(k=>k.time<t))
   assert.ok(g.shots.some(k=>k.time>t+1200))
   assert.ok(!g.shots.some(k=>k.time>=t&&k.time<t+until))
   const a=gunPose(s,g.part,t)
   assert.equal(a.angle,gunPose(s,g.part,t+until).angle)
   assert.equal(a.tilt,gunPose(s,g.part,t+until).tilt)
 }
 assert.equal(s.salvos.filter(v=>v.window.start===16*3600+50*60).length,2)
})

test('射击记录、单炮故障、恢复及约二十八分钟的超远程设定可回溯',()=>{
 const {tiger,queenmary,newzealand,princessroyal,vondertann}=sim.byId
 for(const [s,barrel,from,remain]of [[tiger,'A',17*3600+585,-1],[queenmary,'Q',58800,-1],[princessroyal,'A',58200,1]]){
    const x=s.mountByName[barrel].shots.filter(o=>o.time>=from)
    assert.ok(x.length&&x.every(o=>o.side===remain),s.id)
    const g=gunPose(s,s.mountByName[barrel].part,x[0].time+.16)
    assert.equal(g.side,remain)
 }
 sim.seek(62300)
 assert.deepEqual([...vondertann.state.disabled].sort(),['A','P','Q','Y'])
 sim.seek(68900)
 assert.ok(!vondertann.state.disabled.includes('Q'))
 const time=18*3600+360
 assert.equal(newzealand.salvos.filter(f=>f.window.start===time).length,3)
 assert.equal(newzealand.salvos.filter(f=>f.window.start===70080).length,2)
 assert.equal(princessroyal.salvos.filter(f=>f.to.id==='regensburg').length,4)
 assert.ok(newzealand.mountByName.X.shots.some(q=>q.time>59160))
 const er=sim.combat.torpedoes.find(v=>v.from==='princessroyal')
 assert.ok(er&&Math.abs(er.relative-90)<.01&&er.length>15000&&er.speed===18)
})

test('暮光中分开主、副炮，追击射界、弹数与弹着互相校验',()=>{
 const salvoOf=(id,to)=>salvos.filter(a=>a.from.id===id&&a.to.id===to)
 assert.equal(salvoOf('kaiser','calliope').length,2)
 assert.equal(salvoOf('prinzregentluitpold','calliope').length,1)
 for(const [shooter,id,calibre] of [['calliope','g11',102],['comus','v4',102],['markgraf','calliope',150]]){
   const a=salvoOf(shooter,id)
   assert.ok(a.length>0)
   for(const shot of a){
     assert.equal(shot.calibre,calibre)
     for(const star of shot.stars){
       const g=shot.from.mounts[star.index]
       assert.equal(g.part.secondary,true)
       assert.ok(star.start<g.halt)
     }
   }
 }
 const fire=salvoOf('westfalen','caroline')
 assert.equal(fire.length,5)
 assert.equal(fire.reduce((n,v)=>n+v.stars.length,0),7)
 assert.ok(fire.every(a=>a.time>=76080&&a.time<76224))
 for(const d of db.damage.filter(a=>a.shooter)){
   const a=salvoOf(d.shooter,d.ship).find(v=>v.hits?.includes(d))
   assert.ok(a&&a.stars.some(r=>r.hit&&Math.abs(r.time-d.time)<.01),d.ship+' '+d.time)
 }
})
