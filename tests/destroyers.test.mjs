import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import db from '../public/data/battle.json' with {type:'json'}
import {planFor}from '../data/plans.mjs'
import {geometryKey,shipGeometry,disposePlan}from '../src/models/build.mjs'
import {Campaign,damageState}from '../src/sim/campaign.mjs'
import {battery}from '../data/ordnance.mjs'
import {silhouette}from '../data/model-notes.mjs'
const ship=id=>db.ships.find(o=>o.id===id)
const spec=s=>db.classes[s.class]
const get=id=>planFor(spec(ship(id)),ship(id))

test('驱逐舰设计特例独立缓存，第二炮和鱼雷管并非同一顺序',()=>{
 const sets=new Map()
 for(const s of db.ships){
   const c=spec(s)
   if(!['TB','ML','DL','DD'].includes(c.type))continue
   const p=get(s.id)
   assert.equal(p.stacks,p.stacksPlan.length)
   assert.ok(db.sources[p.boatGun])
   const b=battery(c,s)
   assert.equal(b.source,p.boatGun)
   assert.ok(silhouette({...s,plan:p,spec:c}).includes('模型采用'))
   const tag=geometryKey(c,s,1)
   const list=[p.tors.map(t=>[t.x,t.z,t.lvl]),p.stacksPlan,p.masts,p.boatGun]
   if(sets.has(tag))assert.deepEqual(list,sets.get(tag),s.id)
   sets.set(tag,list)
 }
 assert.equal(get('ardent').stacks,2)
 assert.equal(get('lydiard').stacks,3)
 assert.equal(get('liberty').stacks,2)
 assert.equal(get('spitfire').boatGun,'NB4B')
 assert.equal(get('shark').boatGun,'NB4Q')
 for(const id of ['acasta','spitfire','shark','garland']){
    const p=get(id),[a,b]=p.banks
    assert.ok(a.x<p.stacksPlan[1][0]&&a.x>p.stacksPlan[2][0])
    assert.ok(b.x>p.tors[1].x)
 }
 for(const id of ['fortune','ardent','lydiard','onslow']){
    const p=get(id)
    assert.ok(p.stacksPlan.at(-1)[0]<p.tors[1].x&&p.tors[1].x<p.stacksPlan.at(-2)[0])
    assert.ok(p.banks[0].x<p.stacksPlan.at(-1)[0])
 }
})
test('轻炮分开建模耳轴架与炮身，艉部单炮保留操作空间',()=>{
 for(const id of ['shark','fortune','v48','lydiard','b98','chester']){
    const s=ship(id),g=shipGeometry(spec(s),s,0)
    try{
       for(const t of g.guns){
          assert.equal(t.big,false)
          assert.equal(t.shell.userData.parts[0].kind,'fork')
          assert.equal(t.barrelsGeometry.userData.parts[0].kind,'ordnance')
          t.barrelsGeometry.computeBoundingBox()
          assert.ok(t.barrelsGeometry.boundingBox.min.x<-.78,'breech '+id)
       }
       if(id==='shark')assert.deepEqual(g.guns.map(a=>a.shielded),[true,false,false])
    }finally{disposePlan(g)}
 }
})
test('鲨鱼号先失去艏炮，再失去艉炮，还击只用中炮，倒带可以恢复',()=>{
 const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
 const s=sim.byId.shark
 assert.ok(s.salvos.length>0)
 assert.ok(s.salvos.every(w=>w.stars.every(g=>g.mount==='P')))
 const at=t=>damageState(s,t,{}).disabled
 assert.deepEqual(at(18*3600+7*60),['A','X'])
 assert.deepEqual(at(18*3600+4*60),['A'])
 assert.deepEqual(at(18*3600+3*60),[])
 assert.deepEqual(at(18*3600+58*60),['A','X'])
})

test('轻型舰艇采用防滑铺面，喷火号的 41 与同级舰分开，幸运号舰艏外飘',()=>{
 const bounds={}
 for(const id of ['spitfire','acasta','fortune','v48']){
   const s=ship(id),g=shipGeometry(spec(s),s,0)
   try{
     const {surface,position}=g.body.attributes
     assert.ok(surface.array.includes(9))
     const P=g.body.userData.parts
     const section=k=>P.find(p=>p.kind===k).start
     const ix=g.body.index.array.slice(section('plating'),section('fittings'))
     const nose=g.body.index.array.slice(section('hull'),section('plating')).filter(i=>Math.abs(position.getY(i))<.56)
     bounds[id]=[ix.length,Math.max(...Array.from(nose,i=>Math.round(position.getX(i)*100)))]
   }finally{disposePlan(g)}
 }
 assert.notEqual(bounds.spitfire[0],bounds.acasta[0])
 assert.ok(bounds.fortune[1]<bounds.acasta[1]-82)
})

import {shellAt}from '../src/sim/ballistics.mjs'
import {Director}from '../src/sim/director.mjs'
import {Object3D,Mesh,Vector3,MeshBasicMaterial,Raycaster,DoubleSide}from 'three'
import {arc,bearing,DEG,range}from '../src/sim/geo.mjs'
test('喷火号先后两管放雷。拿骚号前炮穿过右舷围屏，射线不触发弹药爆炸',()=>{
 const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
 const s=sim.byId.spitfire
 assert.deepEqual(s.releases.map(q=>q.mount),[1,0])
 assert.ok(s.releases[1].start-s.releases[0].start>2&&s.releases[1].start-s.releases[0].start<11)
 const q=sim.combat.salvos.find(q=>q.window.aim==='screens')
 assert.ok(q&&!q.hit)
 const star=q.stars[0],t=star.start
 assert.equal(star.mount,'A')
 assert.equal(star.hit,false)
 assert.ok(star.tilt>=-6*DEG&&star.tilt<0)
 assert.ok(q.from.id==='nassau'&&q.to===s)
 sim.seek(t+.009,s.id)
 const heel=sim.byId.nassau.state.list
 assert.ok(heel>DEG*5&&heel<DEG*10)
 const ship=shipGeometry(s.spec,s,0)
 const a=star.muzzle,b=shellAt(star,t+.009)
 const root=new Object3D(),mat=new MeshBasicMaterial({side:DoubleSide}),mesh=new Mesh(ship.body,mat)
 const r=s.state
 root.add(mesh)
 root.position.set(r.x,r.heave-r.sink,r.z)
 root.rotation.set(r.roll+r.list,Math.PI*.5-r.bearing,r.pitch+r.trim,'YZX')
 root.updateMatrixWorld(true)
 const o=new Vector3(a.x,a.y,a.z)
 const axis=new Vector3(b.x,b.y,b.z).sub(o).normalize()
 const cast=new Raycaster(o,axis,0,18)
 const cuts=cast.intersectObject(mesh).map(p=>root.worldToLocal(p.point))
 try{
   assert.ok(cuts.some(p=>p.z>3.13&&p.y>7.31&&Math.abs(p.x-s.plan.bridge)<2.4),JSON.stringify(cuts))
 } finally{mat.dispose();disposePlan(ship)}
 const d=new Director(sim)
 d.set('follow',s.id)
 const pose=d.frame(t,d.cue(t))
 assert.ok(arc(bearing(r,pose.position)-r.bearing)>0)
 assert.ok(range(r,pose.position)>s.plan.length)
})
