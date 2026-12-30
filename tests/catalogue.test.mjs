import test from 'node:test'
import {strict as assert}from 'node:assert'
import {readFileSync}from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {mentions,annotated}from '../src/ui/mentions.mjs'
import {shipyard,commander,gunnery,liveSummary,sections}from '../src/ui/ship-report.mjs'
const read=name=>readFileSync('public/data/'+name)
const db=JSON.parse(read('battle.json'))
const sim=new Campaign(db,read('tracks.bin').buffer)
const ships=sim.byId

test('每条建造、校勘、动力资料及此后舰历均有来源，且本役损失不重复记录',()=>{
 let after=0
 for(const s of sim.ships){
    const {build:b,id,later}=s
    assert.ok(b.yard&&b.yardCN&&b.machinery&&b.hp[0]&&b.unit,id)
    assert.equal(new Date(b.launched).toISOString().slice(0,10),b.launched)
    for(const ref of [b.source,b.compare,b.powerSource,...(later?.refs||[])].filter(Boolean)){
        assert.ok(db.sources[ref]?.[2]?.startsWith('http'),id+' '+ref)
    }
    assert.notEqual(!!s.loss,!!later,id)
    assert.ok(shipyard(s,db).includes(b.launched))
    if(later)after++
 }
 assert.equal(after,225)
 assert.ok(ships.opal.later.note.includes('1 月 12 日'))
 assert.match(ships.frankfurt.later.note,/7 月 18 日/)
 assert.match(ships.falmouth.later.note,/20 日/)
 assert.match(ships.v189.build.machinery,/蒸汽轮机/)
 assert.match(ships.v44.later.note,/拖滩/)
 assert.doesNotMatch(commander(ships.lutzow),/哈德尔/)
 assert.match(commander(ships.lutzow),/希佩尔/)
})
test('解说识别相同后缀、非海军船只与数字艇号，不混淆国别',()=>{
 const line='乔治五世国王号与国王号。杰利科、舍尔、V44、G101、G10、G1011、G88。'
 assert.deepEqual(mentions(sim,line).map(a=>[a.key,a.fleet]),[
    ['kinggeorgev','GB'],['konig','DE'],['杰利科','GB'],['舍尔','DE'],['v44','DE'],['g101','DE'],['g10','DE'],['g88','DE']])
 assert.match(annotated(sim,'<希佩尔>'),/&lt;.*>德<\/i>希佩尔.*&gt;/)
 assert.doesNotMatch(annotated(sim,'贝蒂指挥狮号。',false),/button|data-act/)
 assert.ok(!sections(true).includes('战斗'))
 for(const event of db.chron)for(const text of Object.values(event).filter(v=>typeof v==='string')){
    for(const m of mentions(sim,text)){
       if(m.action==='inspect')assert.equal(ships[m.key].fleet,m.fleet)
    }
 }
})
test('火控页按时钟恢复方位和炮塔停用状态',()=>{
 const s=ships.lion
 const look=t=>{sim.seek(t,'lion');return gunnery(sim,s,t)}
 const clear=look(56884.25)
 assert.match(liveSummary(sim,s,56884.25),/lutzow/)
 assert.doesNotMatch(clear,/停用/)
 assert.match(look(57607),/Q<small>×2.*?停用/)
 assert.equal(look(56884.25),clear)
})
