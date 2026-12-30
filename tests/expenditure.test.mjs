import test from 'node:test'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {expenditureAt,ammunitionKeys}from '../src/sim/expenditure.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const by=sim.byId

test('藤本主力舰表逐栏复算，空栏和实报零发保留原意',()=>{
 const sums=Object.create(null)
 for(const s of sim.ships.filter(s=>s.figures)){
    const u=s.figures
    for(const [k,n] of [[s.spec.calibre,u.main],[u.calibre,u.secondary]]){
       if(n==null)continue
       const key=s.fleet+k
       sums[key]=(sums[key]??0)+n
    }
    for(const k of ammunitionKeys(s))assert.ok(db.sources[k],k)
 }
 assert.deepEqual({...sums},{GB381:1239,GB356:42,GB343:1533,GB305:1784,GB152:608,GB102:109,
    DE305:2445,DE280:1173,DE170:95,DE150:3134})
 assert.equal(sums.DE305-2424,21)
 assert.equal(by.erin.figures.main,0)
 assert.equal(by.pommern.figures.main,null)
 assert.equal(by.hercules.ammo.tubes,0)
 assert.equal(by.hercules.ammo.secondary,null)
 assert.equal(by.royaloak.figures.main,38);assert.equal(by.royaloak.ammo.main,39)
 assert.equal(by.stvincent.ammo.main,96);assert.equal(by.stvincent.figures.main,98)
})
test('早期无畏舰的炮位、报告和实际发射数逐舰对照',()=>{
 for(const [id,n,side] of [['bellerophon',12],['vanguard',14],['stvincent',14],['temeraire',12],
     ['collingwood',14,35],['colossus',16,16],['neptune',16,48],['hercules',16]]){
    const s=by[id],q=expenditureAt(s)
    assert.equal(s.plan.shelter.stations.length,n,id)
    assert.equal(+s.spec.secondary.split(' ')[0],n)
    assert.equal(q.main,s.ammo.main,id)
    if(side)assert.equal(q.secondary,side,id)
 }
})
test('出膛计数按时间而非播放方向累积。双管、入空、齐射与倒拖分别校验',()=>{
 const t=19*3600+19*60
 for(const s of sim.ships){
    const at=expenditureAt(s,t)
    const expected=s.salvos.flatMap(g=>g.stars).filter(star=>star.start<=t).length
    assert.equal(at.main+at.secondary,expected,s.id)
    assert.equal(Object.values(at.byMount).reduce((a,b)=>a+b,0),expected)
    assert.equal(expenditureAt(s,db.start).main,0)
    const end=expenditureAt(s)
    assert.ok(end.main>=at.main&&end.secondary>=at.secondary)
    assert.equal(end.tubes,sim.combat.torpedoes.filter(k=>k.from===s.id).length)
    assert.deepEqual(expenditureAt(s,t),at)
 }
 for(const g of sim.combat.salvos.filter(g=>g.window.paired)){
    const used=new Set()
    for(const star of g.stars){
       assert.ok(star.muzzle.y>0)
       const key=star.mount+':'+star.side
       assert.ok(!used.has(key),g.from.id+' '+key)
       used.add(key)
       const s=expenditureAt(g.from,star.start)
       assert.ok(s.byMount[star.mount]>0)
    }
 }
})

