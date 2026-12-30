import {fitting}from '../../data/destroyers.mjs'
import {airship}from './l11.mjs'
import {seaplane}from './short184.mjs'
import {packet}from './fjord.mjs'
import {Yard} from './yard.mjs'
import {buildHull,ramBow} from './hull.mjs'
import {superstructure} from './superstructure.mjs'
import {armament,torpedoTubes} from './gunnery.mjs'
import {secondary} from './batteries.mjs'
import {planFor} from '../../data/plans.mjs'
export function shipGeometry(c,s,level=0,dynamic=level<2){
 const y=new Yard(level)
 if(s.visitor)return (s.airship?airship:s.air?seaplane:packet)(y,s,level)
 const p=planFor(c,s)
 buildHull(y,p)
 const guns=armament(y,p,dynamic)
 const bridge=superstructure(y,p)
 const casemates=secondary(y,p,dynamic)||[]
 const banks=torpedoTubes(y,p,dynamic)
 if(p.med)ramBow(y,p)
 const body=y.geo()
 return {p,level,body,guns,casemates,banks,bridge,dynamic}
}
export function geometryKey(c,s,level){
 const indiv=s.flag||s.id==='revenge'||s.id==='stettin'||['Bellerophon','StVincent','Colossus','Lion','QE','IronDuke','Invincible','Indefatigable','Kaiser','Deutschland'].includes(c.key)
 return (indiv&&level<2?s.id:fitting(c,s))+'@'+level
}
export function disposePlan(data){
 for(const b of data.casemates||[]){b.shell.dispose();b.shield?.dispose()}
 data.body.dispose();data.prop?.dispose()
 for(const b of data.banks)b.shell?.dispose()
 if(data.dynamic)for(const g of data.guns){g.shell.dispose();g.barrelsGeometry.dispose()}
}
