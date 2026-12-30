import {recognition}from '../data/high-seas.mjs'
import {deck}from '../src/models/hull.mjs'
import {emplacement}from '../src/models/gunnery.mjs'
import {davitPost}from '../src/models/seabridge.mjs'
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

test('GN 识别册页码、英尺换算及战前形态',()=>{
  for(const s of db.ships.filter(s=>s.fleet==='DE'&&recognition[s.class])){
    const p=plan(s.id),[page,fore,lower,freeboard,axes]=recognition[s.class]
    assert.equal(p.high.page,page)
    assert.equal(p.stacksPlan.length,p.stacks)
    assert.equal(p.stacksPlan[0][3],fore*.3048)
    assert.equal(p.masts[0][3],lower*.3048)
    assert.equal(p.masts[0][2],1)
    if(freeboard)for(const [j,x] of [p.h,0,-p.h].entries()){
       if(freeboard[j])assert.ok(Math.abs(deck(p,x)-.3048*freeboard[j])<.235,p.id+' deck '+j)
    }
    for(const [j,m]of p.tors.entries()){
       const station=emplacement(p,m)
       assert.ok(station.rim>station.foot+.214)
       if(axes?.[j])assert.ok(Math.abs(station.rim+station.pitchY-.3048*axes[j])<.878,p.id+' gun '+j)
    }
    const port=davitPost(p,-1),star=davitPost(p,1)
    assert.ok(port.z<0&&star.z>0)
    if(p.key==='Kaiser'){
       assert.ok(port.x>0&&star.x<0)
       assert.equal(p.high.diameter,26.75*.0254)
    }
  }
  const s=plan('seydlitz')
  assert.ok(deck(s,50)-deck(s,0)>2)
  assert.ok(deck(s,0)-deck(s,-58)>2)
})

import {silhouette}from '../data/model-notes.mjs'
import {shipGeometry,disposePlan}from '../src/models/build.mjs'
test('按单舰检查英军早期战巡 4 英寸炮及随翼炮塔旋转的安装状态',()=>{
 for(const [id,n,roof] of [['invincible',12,0],['inflexible',12,0],['indomitable',16,4],['newzealand',14,0],['indefatigable',12,0]]){
   const s=db.ships.find(s=>s.id===id),c=db.classes[s.class]
   const g=shipGeometry(c,s,0)
   const positions=m=>m.userData.parts.filter(h=>h.kind==='secondary'&&h.calibre===.102)
   const wing=g.guns.flatMap(q=>positions(q.shell))
   assert.equal(wing.length,roof,id)
   assert.ok(wing.every(v=>v.roof))
   assert.equal(positions(g.body).length+roof,n,id)
   assert.ok(silhouette({...s,spec:c}).includes(String(n)),id)
   disposePlan(g)
 }
 assert.ok(db.sources.IND16[1].includes(db.ships.find(s=>s.id==='indomitable').cn))
 assert.ok(db.sources.IF4[1].includes(db.ships.find(s=>s.id==='inflexible').cn))
})

import {anchorOutfit}from '../src/models/anchors.mjs'
import {sightSources}from '../data/optics.mjs'
test('炮位仪器、主锚与备用锚按舰级配置',()=>{
 for(const keys of Object.values(sightSources))for(const k of keys)assert.ok(db.sources[k]?.[2].startsWith('https://'),k)
 const rf=id=>plan(id).tors.filter(t=>t.rangeFinder).map(t=>t.name).join('')
 assert.equal(rf('lion'),'BX')
 assert.equal(rf('princessroyal'),'BX')
 assert.equal(rf('queenmary'),'ABQX')
 assert.equal(rf('indomitable'),'A')
 assert.equal(rf('newzealand'),'A')
 assert.equal(plan('warspite').tors[0].rangeFinder,15*.3048)
 for(const [id,side]of [['warspite',1],['helgoland',-1],['kaiser',-1],['lutzow',0],['derfflinger',0],['nassau',1],['invincible',-1]]){
   const a=anchorOutfit(plan(id))
   assert.equal(a.starboard-a.port,side,id)
 }
})
test('炮衣按炮塔序号分别作动，炮口端在全仰角下与轴线同移',()=>{
 for(const id of ['lion','tiger','invincible','lutzow','agincourt','kaiser','seydlitz','warspite']){
   const s=db.ships.find(s=>s.id===id),c=db.classes[s.class]
   const g=shipGeometry(c,s,0)
   for(const [j,t]of g.guns.entries()){
     const {surface,uv,position}=t.shell.attributes
     let max=0
     for(let k=0;k<surface.count;k++)if(surface.getX(k)===7){
        assert.equal(uv.getX(k),j,id)
        max=Math.max(max,uv.getY(k))
     }
     assert.ok(max>2.5&&max<t.length)
     for(const angle of [-2,1.6,3,9,16,20]){
       const grade=Math.tan(angle*Math.PI/180)
       let samples=0,centre=0
       for(let k=0;k<surface.count;k++)if(surface.getX(k)===7&&uv.getY(k)===max){
          const y=position.getY(k)+max*(grade-Math.tan(Math.PI/60))
          centre+=y-t.pitchY-(position.getX(k)-t.pivot)*grade
          samples++
       }
       assert.ok(samples===48&&Math.abs(centre/samples)<.0001,id)
     }
   }
   disposePlan(g)
 }
})
