import {Yard} from './yard.mjs'
import {buildHull} from './hull.mjs'
import {superstructure} from './superstructure.mjs'
import {armament,secondary} from './gunnery.mjs'
import {planFor} from '../../data/plans.mjs'
export function shipGeometry(c,s,level=0,dynamic=level<2){
 const p=planFor(c,s)
 const y=new Yard(level)
 buildHull(y,p)
 const guns=armament(y,p,dynamic)
 const bridge=superstructure(y,p)
 secondary(y,p)
 const body=y.geo()
 return {p,level,body,guns,bridge,dynamic}
}
export function geometryKey(c,s,level){
 const indiv=s.flag||['Lion','QE','IronDuke','Invincible','Indefatigable','Kaiser'].includes(c.key)
 return (indiv&&level<2?s.id:c.key)+'@'+level
}
export function disposePlan(data){
 data.body.dispose()
 if(data.dynamic)for(const g of data.guns){g.shell.dispose();g.barrelsGeometry.dispose()}
}