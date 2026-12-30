import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {readTracks,sample}from '../src/sim/tracks.mjs'
import {range,arc,DEG,NM}from '../src/sim/geo.mjs'
import {commandFlag}from '../data/colours.mjs'
import {reports}from '../data/commands.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const path=readTracks(Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer,db.ships)
const at=(id,t)=>sample(path[id],t)
test('伯尼转移与换旗，D68、D243 和 6 月 1 日信号按日期区分',()=>{
 for(const r of Object.values(reports).flat())if(r.signals.length){
   assert.ok(r.refs.includes(r.t>=86400?'SG1':'SG31'))
 }
 for(const t of [96303,96420,96660,97770,97800,97824]){
   assert.equal(commandFlag('marlborough',t),t<96480)
   assert.equal(commandFlag('revenge',t),t>=97800)
 }
 for(let t=96200;t<97950;t+=2){
   const b=at('fearless',t)
   assert.ok(b.speed<=25*1.01)
   if(b.speed>3.4)assert.ok(Math.abs(arc(b.bearing-Math.atan2(b.vx,-b.vz)))<20*DEG)
 }
 const f=at('fearless',101400)
 assert.ok(range(f,at('marlborough',101400))<1300)
})
test('搜索转向的队形与舰距，D26–27，R1163、1344、1469',()=>{
 const a=['kinggeorgev','ironduke','colossus']
 for(const t of [94800,99200,103500]){
   const [k,i,c]=a.map(key=>at(key,t))
   const sep=(u,v)=>range(u,v)/NM
   const A=Math.abs(k.x-i.x)/NM,B=Math.abs(k.z-i.z)/NM
   if(t===99200){
     assert.ok(k.z<i.z&&i.z<c.z&&B>A)
     assert.ok(sep(k,i)>1.45&&sep(i,c)>1.45)
   }else{
     assert.ok(k.x<i.x&&i.x<c.x&&A>B)
     const centers=t===94800?[k,i,c]:[k,at('orion',t),i,at('benbow',t),c]
     for(let j=1;j<centers.length;j++)assert.ok(Math.abs(sep(centers[j-1],centers[j])-1)<.2)
   }
 }
 const report=at('ironduke',103500)
 assert.ok(Math.hypot(report.x/NM-1.12,report.z/NM-91)<1.3)
})

test('D5–6 出港、前卫间隔与会合。第五战列舰分队稍后出发',()=>{
 for(const [id,m]of [['ironduke',-150],['lion',-120],['kinggeorgev',-120],['barham',-80]]){
   assert.ok(at(id,(m-3)*60).speed<.5,id)
   assert.ok(at(id,(m+8)*60).speed>3,id)
 }
 const p=at('minotaur',21600),g=at('ironduke',21600),h=at('hampshire',21600)
 assert.ok(Math.abs(range(p,g)/NM-10)<1.5)
 assert.ok(Math.abs(range(p,h)/NM-5)<.6)
 const c=at('ironduke',40500)
 assert.ok(Math.hypot(c.x/NM+105.9,c.z/NM+73.6)<2.3)
})
test('GE165–167 两次接近与英方的 16 点回转',()=>{
 const m=(a,b,t,d)=>assert.ok(Math.abs(range(at(a,t),at(b,t))-d)<450,[a,b,t])
 m('garland','s24',79080,1040)
 m('castor','frankfurt',79260,1000)
 m('castor','elbing',79500,1700)
 assert.ok(Math.abs(arc(at('garland',79260).bearing-at('garland',79080).bearing))>2.58)
})