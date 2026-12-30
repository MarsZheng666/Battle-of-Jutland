import './fixed.mjs'
import {shipGeometry,disposePlan,geometryKey}from '../../../../src/models/build.mjs'
import {createHash}from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath}from 'node:url'

const out=path.dirname(fileURLToPath(import.meta.url)),rev='4fa76f4'

const db=await(await fetch('http://127.0.0.1:1922/data/battle.json')).json()
const rows=[]
for(const s of db.ships){
 const c=db.classes[s.class],g=shipGeometry(c,s,0),p=g.p
 const h=createHash('sha256'),kinds={}
 for(const m of [g.body,...g.guns.flatMap(x=>[x.shell,x.barrelsGeometry]),...g.casemates.flatMap(x=>[x.shell,x.shield]),...g.banks.map(x=>x.shell)].filter(Boolean)){
  h.update(m.attributes.position.array);h.update(m.index.array)
  for(const item of m.userData.parts)kinds[item.kind]=(kinds[item.kind]??0)+1
 }
 h.update(JSON.stringify(g.guns.map(x=>[x.x,x.rim,x.z,x.home,x.pivot])))
 const details={id:s.id,class:c.key,type:c.type,key:geometryKey(c,s,0),guns:g.guns.reduce((a,v)=>a+v.barrels,0),expect:c.count,calibre:c.calibre,stacks:p.stacksPlan.length,nominal:c.stacks,shafts:p.shafts,rudders:kinds.rudder,casemates:g.casemates.length,static:kinds.secondary??0,secondary:c.secondary,mod:p.mod,hash:h.digest('hex'),kinds}
 rows.push(details)
 disposePlan(g)
}
const groups=Object.values(Object.groupBy(rows,r=>r.hash)).map(a=>a.map(r=>r.id)).sort((a,b)=>b.length-a.length)
const byType=Object.entries(Object.groupBy(rows,r=>r.type)).map(([type,a])=>[type,a.length,new Set(a.map(r=>r.class)).size,new Set(a.map(r=>r.hash)).size,new Set(a.map(r=>r.key)).size])
const diffs=rows.filter(r=>r.guns!==r.expect||r.stacks!==r.nominal).map(r=>[r.id,r.guns,r.expect,r.stacks,r.nominal])
const stats={total:rows.length,unique:groups.length,byType,duplicateGroups:groups.filter(r=>r.length>1).length,diffs}
console.log(stats,groups.slice(0,6),groups.filter(r=>r.includes('warspite')||r.includes('lion')||r.includes('friedrichdergrosse')))
fs.writeFileSync(path.join(out,'inventory.json'),JSON.stringify({stats,groups,rows},null,1))

