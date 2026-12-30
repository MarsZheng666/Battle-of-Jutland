import {col,tint}from './yard.mjs'
import {TAU}from '../sim/geo.mjs'
// A skewed pitched blade is lofted over radial sections. Port and
// starboard have opposite hands. Dimensions below water are indicative.
const stations=[
 [.05,-.21,.15,.098],[.24,-.32,.27,.081],[.51,-.37,.41,.057],
 [.76,-.33,.46,.036],[.91,-.18,.43,.023],[.982,-.012,.34,.012],[1,.121,.23,.004]
]
function blade(y,x,u,z,r,phase,hand){
  const sections=stations.map(([span,left,right,thick])=>{
     const tilt=.63-.38*span
     const point=(k,s)=>{
       const a=left+(right-left)*k,p=phase+.128*span*span*hand
       const chord=a*hand,d=(span+.048*Math.sin(k*Math.PI))*r
       return [x+r*(a*tilt+thick*s+.037*span),u+d*Math.cos(p)-r*chord*Math.sin(p),z+d*Math.sin(p)+r*chord*Math.cos(p)]
     }
     return [point(0,0),point(.29,-.65),point(.66,-.75),point(1,0),point(.68,1),point(.28,1.12)]
  })
  for(let i=1;i<sections.length;i++)y.band(sections[i-1],sections[i],i===1?0x79613e:0x9d804d,true,0,hand>0)
  y.close(sections.at(-1),col.brass,hand>0)
}
export function propulsion(y,p){
 const {h,w,draught:d,shafts:n}=p
 const size=p.large?1:p.med?.784:p.type==='torpedo'?.486:.665
 const radius=Math.min(size*2.42,d*(p.large?.233:.263))
 const rows=n===2?[-1,1]:n===3?[-1,0,1]:[-2,-1,1,2]
 for(const i of rows){
    const u=Math.abs(i),hand=i<0?-1:1
    const x=-h*(n===3?(u?.796:.889):u===1?.864:.782)
    const z=w*(n===3?.472*i:n===2?.391*i:i*.261)
    const v=-d*(n===3&&!i?.732:u===2?.674:.716)
    const r=radius*(n===3&&!i?1.07:u===2?.926:1)
    y.part('shaft',{x,z,r})
    const point=f=>[x+r*f,v,z]
    const boss=point(.43),end=[x+h*(u===2?.349:.254),v-.058*d,z*.78]
    y.tube(point(-.14),end,.126*r,col.ring,10,.205*r)
    y.tube(point(.25),boss,.216*r,col.copper,10,.209*r)
    if(i){
       for(const j of [-1,1])y.tube(boss,[x+h*.089,v+.32*d,z*(1+j*.32)],.103*r,col.copper,6,.149*r)
    }
    y.tube(point(-.39),point(-.19),.051*r,tint(col.brass,.72),10,.21*r)
    y.tube(point(-.19),point(.214),.21*r,col.brass,12,.19*r)
    for(let k=0;k<3;k++)blade(y,x,v,z,r,k*TAU/3,hand)
 }
 const twin=p.german&&p.large&&p.key!=='Deutschland'&&p.key!=='Braunschweig'||p.large&&p.calibre>=343
 y.part('rudder')
 for(const q of twin?[-1,1]:[0]){
    const x=-h*(n===3?.943:.916),z=w*q*.203
    y.tube([x,-d*.214,z],[x,-d*.831,z],.323*size,col.ring,9)
    y.block(x,-d*.93,z,.071*p.h,.49*size,d*.65,col.copper,.69,1.18)
    if(!y.level)for(let i of [.72,.59,.47])y.block(x,-i*d,z,.074*p.h,.556*size,.079*size,0x602f26,.6)
 }
}