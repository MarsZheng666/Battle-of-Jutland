import test from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {expenditureAt}from '../src/sim/expenditure.mjs'
import {oldStations}from '../src/models/predreadnought.mjs'
import {range,arc,bearing}from '../src/sim/geo.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const by=sim.byId
const at=(id,t)=>sim.at(id,t)
const count=(id,other)=>by[id].salvos.filter(w=>w.to.id===other).reduce((n,g)=>n+g.stars.length,0)
test('德国第二分队四座高位副炮的炮廓与炮塔，按舰核对发数',()=>{
 let main=0,secondary=0
 for(const s of sim.ships.filter(x=>x.unit==='G2')){
    const mounts=oldStations(s.plan)
    assert.equal(mounts.length,14)
    assert.equal(mounts.filter(g=>g.upperTower).length,s.id==='hessen'?4:0)
    assert.equal(mounts.filter(g=>g.highCase).length,s.id==='hessen'?0:4)
    const q=expenditureAt(s)
    if(s.figures.main!=null)assert.equal(q.main,s.figures.main,s.id)
    if(s.figures.secondary!=null)assert.equal(q.secondary,s.figures.secondary,s.id)
    main+=q.main;secondary+=q.secondary
 }
 assert.deepEqual([main,secondary],[23,95])
 const ship=by.schleswigholstein
 assert.ok(ship.salvos.every(g=>g.stars.every(v=>v.mount!=='P3-17')))
 assert.equal(ship.salvos[1].hit.ship,'onslaught')
 for(const [i,m]of [[0,1500],[1,1000]]){
   const g=ship.salvos[i]
   assert.ok(Math.abs(range(g.a,g.b)-m)<250)
 }
})
test('临时领舰与夜战补位，记录损失后不倒转敌我次序',()=>{
 for(const [t,sign]of [[64800,-1],[75000,1],[81000,-1]]){
    const a=at('hessen',t),q=at('hannover',t)
    assert.ok(sign*Math.cos(arc(bearing(a,q)-a.bearing))>.91)
 }
 const rear='hessen nassau pommern hannover'.split(' ').map(k=>at(k,93900))
 for(const [j,v]of rear.slice(1).entries()){
    assert.ok(Math.abs(range(rear[j],v)-520)<70)
    assert.ok(Math.cos(arc(bearing(rear[j],v)-rear[j].bearing))<-.96)
 }
 assert.ok(at('schleswigholstein',93900).z<at('hannover',93900).z)
})
test('两舷副炮、队尾损失、被挡的射界与发射次序',()=>{
 assert.equal(count('westfalen','petard'),13)
 assert.equal(count('westfalen','turbulent'),19)
 assert.equal(count('thuringen','blackprince'),10+27)
 const times=id=>by[id].damage.find(g=>g.kind==='lost').time
 assert.ok(times('blackprince')<times('turbulent')&&times('turbulent')<times('pommern'))
 const all=sim.combat.torpedoes
 const fired=id=>all.filter(f=>f.from===id&&f.start>86400)
 assert.equal(fired('mindful').length,0)
 assert.deepEqual(fired('maenad').map(f=>Math.sign(f.relative)),[-1,1,1])
 assert.deepEqual(fired('onslaught').map(f=>f.speed),[44,44,29,29])
 assert.deepEqual(fired('obedient').map(f=>f.start),[93900,94200])
 assert.equal(fired('moresby')[0].start,95820)
 assert.ok(fired('moresby')[0].start>times('v4'))
})
