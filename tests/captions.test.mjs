import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {captionSlices,subtitlePage}from '../src/ui/captions.mjs'
import {stillVisible}from '../src/sim/damage.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
test('short mobile captions keep every sentence in order and seek at exact boundaries',()=>{
 for(const {detail}of db.chron)for(const budget of [24,31,44,52,Infinity]){
    const rows=captionSlices(detail,budget)
    assert.equal(rows.join(''),detail)
    let n=0
    rows.forEach((s,i)=>{
        assert.ok(s.length>0)
        assert.equal(subtitlePage(rows,detail.length,n),i)
        assert.equal(subtitlePage(rows,detail.length,n+s.length-.001),i)
        n+=s.length
    })
    assert.equal(subtitlePage(rows,detail.length,n+1),rows.length-1)
 }
})
test('a followed loss leaves a visible subject until its last exposed section disappears',()=>{
 for(const loss of db.damage.filter(d=>d.kind==='lost')){
    const ship={loss,lossAt:loss.time}
    const gone=loss.time+(loss.style==='split'?3400:loss.duration)
    assert.ok(stillVisible(ship,gone-.01))
    assert.equal(stillVisible(ship,gone),loss.style==='adrift')
 }
})
