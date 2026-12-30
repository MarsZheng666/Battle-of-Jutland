import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {commandFlag,atlasRows,atlasUV} from '../data/colours.mjs'
import {planFor} from '../data/plans.mjs'
import {sourceKeys} from '../data/outfit.mjs'
import {lightStations} from '../src/models/illumination.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const plan=id=>{
  const s=db.ships.find(s=>s.id===id)
  return planFor(db.classes[s.class],s)
}
test('舰型索引引用已入库的资料',()=>{
  for(const [key,index]of Object.entries(sourceKeys)){
    assert.ok(db.classes[key],key)
    for(const ref of index)assert.ok(db.sources[ref]?.[2],ref)
  }
})
test('转移期间旗舰将旗收起，无第 3 面将旗',()=>{
  for(const [t,id]of [[68399,'lutzow'],[68400,null],[78899,null],[78900,'moltke']]){
    for(const unit of ['lutzow','g39','moltke'])assert.equal(commandFlag(unit,t),unit===id,unit+' at '+t)
  }
  for(let row=0;row<atlasRows;row++){
    for(let v of [1,0])assert.equal(Math.floor(atlasUV(row,0,v)[1]*atlasRows),row)
  }
})
test('无敌级翼炮塔和德舰剪影的识别点',()=>{
  const [A,P,Q,X]=plan('invincible').tors
  assert.ok(P.z<0&&Q.z>0&&P.x>Q.x&&A.x>P.x&&X.x<Q.x)
  assert.equal(P.home,0)
  assert.equal(Q.home,Math.PI)
  assert.equal(plan('regensburg').tors.length,12)
  assert.equal(plan('rostock').stacksPlan.length,4)
  assert.equal(plan('wiesbaden').tors.length,8)
  for(const id of ['seydlitz','moltke','derfflinger','lutzow']){
    const p=plan(id)
    const spots=lightStations(p)
    assert.equal(spots.length,8,id)
    assert.equal(spots.filter(a=>a.z>0).length,4,id)
    const wing=p.tors.filter(a=>a.z)
    if(wing.length)assert.ok(wing[0].x>p.stacksPlan[1][0]&&p.stacksPlan[1][0]>wing[1].x)
  }
})


test('第五战列舰分队与两级无畏舰的炮廓和露天炮位',()=>{
  for(const [id,n,x]of [['ironduke',5,16.53],['revenge',6,6.97],['warspite',6,-14.47]]){
    const p=plan(id)
    assert.equal(p.battery.ports.length,n)
    assert.equal(p.battery.deck[0],x)
    assert.equal(p.second.length,n+1)
    assert.equal(parseInt(db.classes[p.key].secondary),p.second.length*2)
    assert.ok(p.recess.slice(1).every(([a],i)=>a<p.recess[i][0]))
  }
  const beam=id=>lightStations(plan(id)).length
  assert.equal(beam('barham'),beam('warspite')+2)
  assert.equal(beam('valiant'),beam('malaya'))
})