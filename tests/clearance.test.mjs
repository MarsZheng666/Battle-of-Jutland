import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {readTracks,sample}from '../src/sim/tracks.mjs'
import {planFor}from '../data/plans.mjs'
import {range,arc,DEG}from '../src/sim/geo.mjs'
import {hull,world,clearance}from '../tools/contact-audit.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const path=readTracks(Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer,db.ships)
const outline=id=>{
 const s=db.ships.find(s=>s.id===id)
 return hull(planFor(db.classes[s.class],s))
}
test('转旗、撤员和拖带结束后的并靠留有净距',()=>{
 const alongside=db.assists.filter(v=>v.along).map(v=>({...v,time:v.along,end:v.off}))
 for(const q of [...db.transfers,...alongside]){
   const a=outline(q.a),b=outline(q.b)
   let minimum=1e7,maxDuring=0
   for(let t=q.time-520;t<=q.end+520;t+=2){
     const u=sample(path[q.a],t),v=sample(path[q.b],t)
     if(range(u,v)>226){assert.ok(t<q.time||t>q.end);continue}
     const gap=clearance(world(a,u),world(b,v))
     minimum=Math.min(minimum,gap)
     if(t>=q.time&&t<=q.end){
        if(q.azimuth)assert.ok(Math.abs(arc(u.bearing-v.bearing))<2*DEG)
        maxDuring=Math.max(gap,maxDuring)
     }
   }
   assert.ok(minimum>1,q.a+' '+q.b+' '+minimum)
   assert.ok(maxDuring<10,q.b+' '+maxDuring)
 }
})
test('爆破筒号攻击、旗舰接员、两军以内侧舷对射的黎明雷击',()=>{
 const at=(id,t)=>sample(path[id],t)
 const p=at('seydlitz',61020)
 assert.ok(p.speed>17&&p.speed<27)
 const ship=at('pommern',94200),other=at('marvel',94130)
 assert.ok(Math.abs(arc(ship.bearing-130*DEG))<5*DEG)
 assert.ok(Math.abs(arc(other.bearing-310*DEG))<15*DEG)
 const escorts=db.transfers.filter(v=>v.a==='lutzow'&&v.time>86400)
 assert.equal(escorts.length,4)
 for(const t of [92900,93305]){
   const q=escorts.map(i=>({id:i.b,u:at(i.b,t)}))
   for(let j=0;j<q.length;j++)for(let k=0;k<j;k++){
      const u=q[j],v=q[k]
      assert.ok(clearance(world(outline(u.id),u.u),world(outline(v.id),v.u))>2)
   }
 }
})
