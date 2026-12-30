import {col}from './yard.mjs'
import {TAU}from '../sim/geo.mjs'
// QF 4-inch Mark III on pedestal PI*. Part of the trainable wing turret.
// Stowed fore-and-aft on the gunhouse, not firing when big guns bear.
// The shafts, trunnions, fork, breech, sight and elevating handwheel are
// local to each mounting. Ammunition racks and men are omitted.
export function roofPair(y,t){
 const l=y.level
 if(l>1)return
 for(const s of [-1,1]){
    const x=-.904,b=t.h-.012,z=s*1.681
    const q=(a=0,h=0,j=0)=>[x+a,b+1.179+h+a*.038,z+j]
    y.part('secondary',{x,z,calibre:.102,roof:true})
    y.drum(x,b,z,.637,.132,col.ring,10,.599,col.bolt)
    y.drum(x,b+.087,z,.396,.697,col.plate,10,.25)
    y.drum(x,b+.743,z,.485,.133,col.bolt,10,.454,col.ring)
    for(const j of [-1,1])y.block(x,b+.828,z+j*.266,.732,.131,.538,col.plate,.374,.727,col.bolt)
    y.block(x-.523,b+.924,z,.887,.47,.493,col.ring,.26)
    y.tube(q(-.174),q(1.072),.184,col.gun,10,.148)
    y.tube(q(1.041),q(3.43),.153,col.plate,9,.091)
    y.tube(q(3.374),q(3.451),.119,col.gun,9,.108)
    y.tube(q(3.449),q(3.459),.061,col.black,9)
    if(!l){
      y.tube(q(-.232,.214),q(.931,.214),.078,col.bolt,8)
      y.tube(q(.028,0,-.378),q(.028,0,.378),.161,col.bolt,8)
      y.tube(q(-.481,-.044,.126),q(-.481,-.044,.527),.048,col.gun,6)
      const wheel=u=>q(-.481+.234*Math.cos(u*TAU/14),-.044+.234*Math.sin(u*TAU/14),.521)
      for(let j=0;j<14;j++){
        y.tube(wheel(j),wheel(j+1),.029,col.bolt,5)
        if(j%3===0)y.cable(wheel(j),q(-.481,-.044,.521),.017,col.bolt)
      }
      y.block(x-.288,b+1.272,z-.416,.181,.736,.166,col.plate)
      y.tube(q(-.547,.247,-.643),q(.318,.259,-.643),.066,col.brass,7)
      for(let j=0;j<10;j++)y.drum(x+.516*Math.sin(j*TAU/10),b+.127,z+.516*Math.cos(j*TAU/10),.032,.033,col.plate,6)
    }
 }
}