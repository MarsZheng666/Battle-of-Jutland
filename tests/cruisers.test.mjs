import test from 'node:test'
import assert from 'node:assert/strict'
import {shipGeometry,disposePlan}from '../src/models/build.mjs'
import {sourceKeys}from '../data/outfit.mjs'
import {caseBattery,battery}from '../data/ordnance.mjs'
import {sideCalibre}from '../src/sim/expenditure.mjs'
import db from '../public/data/battle.json' with {type:'json'}

test('八艘装甲巡洋舰的翼炮和 1916 年改装状态',()=>{
 let n=0
 for(const s of db.ships){
    const spec=db.classes[s.class]
    if(spec.type!=='CA')continue
    n++
    const g=shipGeometry(spec,s,0),q=g.p,k=spec.key
    const single=k==='Devonshire'||k==='Edinburgh',C=single?152:190
    const parts=g.body.userData.parts
    assert.equal(q.masts[0][2],1)
    assert.equal(g.casemates.length,{Minotaur:10,Warrior:4,Devonshire:6,Edinburgh:6}[k])
    assert.equal(parts.filter(t=>t.kind==='platedPort').length,{Minotaur:0,Warrior:0,Devonshire:4,Edinburgh:10}[k])
    assert.equal(new Set(g.casemates.map(g=>g.name)).size,g.casemates.length)
    for(const t of g.casemates){
       assert.equal(Math.round(t.bore*1000),C)
       assert.ok(Math.abs(t.z)>q.w*.617)
       if(!t.inCase)assert.ok(t.shield?.index.count>120)
       assert.ok(t.shell.index.count>72)
    }
    assert.equal(sideCalibre({spec}),C)
    assert.equal(caseBattery(spec).calibre,C)
    for(const x of [caseBattery(spec).source,battery(spec).source,...sourceKeys[k]])assert.ok(db.sources[x],x)
    if(k==='Devonshire'){
       assert.equal(g.casemates.filter(t=>t.inCase).length,2)
       for(const t of q.tors.filter(t=>t.z))assert.ok(Math.abs(t.x-q.masts[0][0])<2)
    }
    if(k==='Minotaur'){
       assert.equal(q.tors.length,2)
       assert.ok(Math.abs(g.casemates[0].z)<Math.abs(g.casemates[2].z)-1)
    }
    disposePlan(g)
 }
 assert.equal(n,8)
})
