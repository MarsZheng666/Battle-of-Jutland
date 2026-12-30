import fs from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Campaign}from '../src/sim/campaign.mjs'
import {range,arc,bearing,DEG}from '../src/sim/geo.mjs'
import {compareObservation}from '../src/sim/observations.mjs'
const data=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const sim=new Campaign(data,fs.readFileSync('public/data/tracks.bin').buffer)
test('保留原表钟点、原有次序与空读数',()=>{
 const {tiger,newzealand}=data.ranges
 assert.equal(tiger.length+newzealand.length,256)
 const i=tiger.findIndex(x=>x.clock==='4.23.50')
 assert.equal(tiger[i+1].clock,'4.23.05')
 assert.equal(tiger[i].time-tiger[i+1].time,45)
 assert.equal(newzealand[0].yards,null)
 assert.equal(newzealand[3].time,15*3600+51*60)
 assert.equal(newzealand[4].time-newzealand[3].time,30)
 assert.equal(newzealand[6].time-newzealand[5].time,15)
 assert.equal(newzealand.find(r=>r.clock==='8.24').offset,0)
 for(const [ship,records]of Object.entries(data.ranges))for(const r of records){
   assert.equal(r.ship,ship)
   assert.ok(data.sources[r.page]?.[2]?.includes('#page='))
   const v=compareObservation(sim,r)
   if(r.target)assert.ok(v.model>=0&&v.model<100000&&Math.abs(v.azimuth)<=180)
   else assert.equal(v.model,null)
   if(r.yards!==null&&r.target)assert.ok(Math.abs(r.yards*.9144+v.difference-v.model)<.00001)
   else assert.equal(v.difference,null)
 }
})
test('18 时 59 分两艘战巡已随新西兰号重新列队',()=>{
 const t=18*3600+59*60
 const line=['newzealand','inflexible','indomitable'].map(k=>sim.at(k,t))
 for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],d=range(a,b)
   assert.ok(d>450&&d<1050)
   assert.ok(Math.abs(arc(bearing(b,a)-a.bearing)/DEG)<15)
 }
})
test('黄昏德国第二分舰队在战巡与英国追兵之间掩护',()=>{
 const t=20*3600+33*60
 const a=sim.at('tiger',t),b=sim.at('seydlitz',t),c=sim.at('schleswigholstein',t)
 assert.ok(range(a,c)<range(a,b))
 assert.ok(range(a,c)<12500&&range(a,c)>6700)
 assert.ok(Math.abs(arc(bearing(a,c)-bearing(a,b))/DEG)<20)
 const r=data.ranges.tiger.find(v=>v.clock==='8.22.30')
 const v=compareObservation(sim,r)
 assert.ok(Math.abs(v.difference)<1200)
 assert.ok(Math.abs(v.azimuth-v.train)<25)
})

test('信号 293 与 306 两次转向分开，希佩尔向右回转',()=>{
 const head=(id,t)=>sim.at(id,(Math.floor(t/100)*60+t%100)*60).bearing
 const check=(id,time,b,tol)=>assert.ok(Math.abs(arc(head(id,time)-b*DEG)/DEG)<tol,id+' '+time)
 check('lion',1426,358,10)
 check('lion',1437,144,12)
 check('barham',1437,358,10)
 check('barham',1447,144,10)
 check('lion',1525,32,12)
 check('lion',1540,77,9)
 check('lutzow',1525,315,15)
 check('lutzow',1540,130,17)
 check('lutzow',1809,198,20)
 check('lutzow',1815,60,18)
 for(const id of ['lion','barham','lutzow','newzealand','indefatigable']){
   const end=id==='indefatigable'?57720:66600
   for(let t=14*3600;t<=end;t+=4){
     const p=sim.at(id,t)
     if(p.speed>5)assert.ok(Math.abs(arc(Math.atan2(p.vx,-p.vz)-p.bearing)/DEG)<20,id+' '+t)
   }
 }
})
test('受档案约束的沉没海区与投影距离',()=>{
 for(const [id,e,n]of [['indefatigable',-10.96,-5.53],['queenmary',-6.53,-16.90]]){
   const ship=sim.byId[id],p=sim.at(id,ship.lossAt)
   assert.ok(Math.hypot(p.x-e*1852,p.z+n*1852)<950,id)
 }
 const p=sim.at('derfflinger',57120),q=sim.at('princessroyal',57120)
 assert.ok(Math.abs(range(p,q)-11900)<970)
 const records=['tiger','princessroyal','newzealand'].flatMap(k=>data.ranges[k]).filter(r=>r.yards&&r.target&&r.time<65760)
 const mean=records.reduce((a,r)=>a+Math.abs(compareObservation(sim,r).difference),0)/records.length
 assert.ok(records.length>=190&&mean<1200,'mean printed vs reconstructed '+mean)
})
test('复仇号 D382 与 D85 两种目标假说，按原刊时刻独立对读',()=>{
 const [first,last]=data.ranges.revenge.map(v=>compareObservation(sim,v))
 assert.deepEqual([first.target,first.alternate,last.target,last.alternate],['konig','derfflinger','kronprinz','vondertann'])
 for(const v of [first,last]){
    assert.equal(v.alternateModel,range(sim.at('revenge',v.time),sim.at(v.alternate,v.time)))
    assert.equal(v.alternateDifference,v.alternateModel-v.metres)
    assert.ok(v.model!==v.alternateModel)
 }
})
