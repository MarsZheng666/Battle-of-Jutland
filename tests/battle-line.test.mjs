import test from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {arc,DEG,range}from '../src/sim/geo.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const by=sim.byId
const action=(id,side=false)=>by[id].salvos.filter(q=>!!q.window.secondary===side&&q.time>=18*3600&&q.time<21*3600)
const rounds=(id,side)=>action(id,side).flatMap(q=>q.stars)
test('D99 和 D127–129 依炮组核对。保留 D123 的不同总数',()=>{
 assert.equal(rounds('royaloak').length,39)
 assert.equal(rounds('royaloak',true).length,84)
 const detail=rounds('benbow').reduce((t,q)=>{t[q.mount]=(t[q.mount]||0)+1;return t},{})
 assert.deepEqual(detail,{A:12,B:12,Q:4,X:5,Y:5})
 assert.ok(action('benbow').filter(q=>q.time<19*3600+19*60).every(q=>q.stars.every(a=>['A','B'].includes(a.mount))))
 assert.ok(action('benbow',true).some(q=>q.time>=20*3600+57*60))
})
test('D101、D219 中的限时射击、炮组限制和交替射击',()=>{
 const ml=action('marlborough').filter(v=>v.to.id==='grosserkurfurst')
 assert.equal(ml.length,14)
 assert.ok(ml.every(q=>q.time>=69120&&q.time<=69480))
 const shots=rounds('malaya',true).filter(g=>g.start>19*3600)
 assert.ok(shots.length>=2)
 assert.equal(new Set(shots.map(a=>a.mount)).size,2)
 assert.ok(shots.every(a=>a.mount.startsWith('S')))
 assert.equal(action('malaya').filter(q=>q.to.id==='s51').length,2)
 assert.equal(action('revenge').filter(q=>q.time>=19*3600+300&&q.time<19*3600+1800).length,16)
})
test('GE126–129 德方旗舰向左回转，后两座炮塔分时退出',()=>{
 assert.ok(by.markgraf.order<by.kronprinz.order)
 const change=(id,a,b)=>arc(sim.at(id,b).bearing-sim.at(id,a).bearing)/DEG
 assert.ok(change('friedrichdergrosse',69380,69500)<-50)
 assert.ok(change('konig',69380,69500)>50)
 const state=t=>sim.seek(t,'derfflinger').byId.derfflinger.state.disabled
 assert.ok(state(69500).includes('Y')&&!state(69500).includes('X'))
 assert.ok(state(69780).includes('X'))
 assert.ok(!state(69779).includes('X'))
 assert.equal(by.grosserkurfurst.damage.filter(a=>a.time>=69300&&a.time<69420).length,4)
})
test('GE131–133 十一枚、二十枚及后续两次发射，S35 离艇在先',()=>{
 const totals={g41:2,g86:3,g87:3,v44:3,v28:1,v26:2,s51:1,s36:1,s52:3,s33:3,s34:3,s35:3,v30:3,s54:1,g88:1}
 for(const [id,n] of Object.entries(totals)){
   const a=by[id].releases.filter(r=>r.start>=69600&&r.start<71400)
   assert.equal(a.length,n,id)
   assert.ok(a.every(q=>q.start<by[id].lossAt&&q.result==='miss'))
   if(by[id].unit==='T9')assert.ok(a.every(q=>q.launchRange>=5900&&q.launchRange<7100),id)
 }
 const end=by.s35.lossAt
 assert.equal(sim.seek(end-2,'s35').byId.s35.state.split,0)
 assert.ok(sim.seek(end+17,'s35').byId.s35.state.split>.5)
})

test('极远距离射击按舰炮射程落在目标前方。所有窗口均有射击',()=>{
 for(const f of db.gunfire){
   const a=sim.combat.salvos.filter(q=>q.window===f)
   assert.ok(a.length>0,f.from+' → '+f.to+' '+f.start)
   if(f.count)assert.equal(a.length,f.count,f.from+' '+f.start)
   if(f.aim!=='short')continue
   assert.equal(a.length,({warrior:3,defence:3,collingwood:6,marlborough:10,ajax:1})[f.from])
   for(const q of a){
      const target=sim.at(f.to,q.time+q.dt)
      const distance=Math.hypot(q.a.x-target.x,q.a.z-target.z)
      for(const star of q.stars){
         assert.ok(!star.hit)
         const range=Math.hypot(q.a.x-star.x,q.a.z-star.z)
         assert.ok(range<q.arm.range&&range+200<distance)
      }
   }
 }
})
test('D307、D186、GE99 和 GE104 的前卫放雷，保留英方观察但不虚记命中',()=>{
 const firing=['acasta','falmouth','yarmouth','ophelia'].flatMap(id=>by[id].releases)
 assert.equal(firing.length,5)
 assert.ok(firing.every(r=>r.result==='miss'))
 const [r]=by.acasta.releases
 assert.equal(r.to,'lutzow')
 assert.ok(Math.abs(range(sim.at(r.from,r.start),sim.at(r.to,r.start))-4500*.9144)<150)
 assert.deepEqual(db.assists.filter(q=>q.b==='acasta').map(q=>[q.a,q.time,q.end]),[['galatea',68880,69000],['nonsuch',129540,129600]])
})
test('GE146 复原的两次中弹均由交战中的弹道到达，汉堡号只打一轮',()=>{
 const hits=['falmouth','yarmouth'].flatMap(id=>action(id).filter(q=>q.to.id==='munchen'&&q.stars.some(g=>g.hit)).map(q=>Math.round(q.time+q.dt)))
 assert.deepEqual(hits.sort((a,b)=>a-b),by.munchen.damage.filter(q=>q.time<21*3600).map(q=>q.time))
 assert.equal(hits.length,2)
 assert.equal(action('hamburg').length,1)
})
