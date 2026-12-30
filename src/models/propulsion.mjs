import {col,tint}from './yard.mjs'
import {sternGear,steeringStations}from '../../data/stern-gear.mjs'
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
 const {layout,diameter,blades}=sternGear(p)
 const size=p.large?1:p.med?.784:p.type==='torpedo'?.486:.665
 const radius=Math.min(size*2.42,d*(p.large?.233:.263))
 const rows=n===2?[-1,1]:n===3?[-1,0,1]:[-2,-1,1,2]
 for(const i of rows){
    const u=Math.abs(i),hand=i<0?-1:1
    const x=-h*(n===3?(u?.796:.911):u===1?.864:.782)
    const z=w*(n===3?.472*i:n===2?.391*i:i*.261)
    const r=diameter?diameter*.5:radius*(n===3&&!i?1.07:u===2?.926:1)
    const v=-Math.min(d*(n===3&&!i?.732:u===2?.674:.716),d*.992-r*1.06)
    const braces=[]
    y.part('shaft',{x,z,r,blades,depth:v,braces})
    const point=f=>[x+r*f,v,z]
    const boss=point(.43),end=[x+h*(u===2?.349:.254),v-.058*d,z*.78]
    braces.push(end)
    y.tube(point(-.14),end,.126*r,col.ring,10,.205*r)
    y.tube(point(.25),boss,.216*r,col.copper,10,.209*r)
    if(i){
       for(const j of [-1,1]){
          const join=[x+h*.106,-.146*d,z*(j<0?.61:1.145)]
          braces.push(join);y.tube(boss,join,.103*r,col.copper,6,.149*r)
       }
    }
    y.tube(point(-.39),point(-.19),.051*r,tint(col.brass,.72),10,.21*r)
    y.tube(point(-.19),point(.214),.21*r,col.brass,12,.19*r)
    const first=y.tag.length
    for(let k=0;k<blades;k++)blade(y,x,v,z,r,k*TAU/blades,hand)
    for(let j=first;j<y.tag.length;j++){
       y.tag[j]=hand===1?20:21
       y.uv[2*j]=v;y.uv[2*j+1]=z
    }
 }
 for(const [pos,offset,chord,depth]of steeringStations(p)){
    const x=h*pos,z=w*offset,c=Math.min(chord*d,h*.079),stock=Math.min(.31*size,.073*c)
    const r=c*.064
    y.part('rudder',{layout,x,z,chord:c})
    y.tube([x,-d*.026,z],[x,-d*(depth-.091),z],stock*.93,col.ring,10,stock*.77)
    // The profile is thickest near the stock, with a short rounded nose
    // and a long tapered trailing edge. The heel and shoulder turn in.
    const foil=(u,scale,offset,b=1)=>{
       const f=(a,m)=>[x+c*(a*scale+offset),-d*u,z+r*m*scale*b]
       return [f(.234,0),f(.197,.53),f(.123,.872),f(-.02,1),f(-.35,.73),f(-.692,.292),f(-.749,.12),
          f(-.749,-.12),f(-.692,-.292),f(-.35,-.73),f(-.02,-1),f(.123,-.872),f(.197,-.53)]
    }
    const rings=[[depth,.71,-.011],[depth-.034,.903,-.012],[depth-.107,1,-.011],[.47,1,.001],[.34,.974,.002],[.304,.803,.017]]
    const profile=rings.map(a=>foil(...a))
    y.close(profile[0],tint(col.copper,.74),false)
    for(let i=1;i<profile.length;i++)y.band(profile[i-1],profile[i],i===1?0x472723:col.copper,true)
    y.close(profile.at(-1),col.ring,true)
    y.drum(x,-d*.308,z,stock*1.46,stock*.91,col.plate,10,stock*1.29)
    if(!y.level){
      for(const u of [.471,.622,.771])y.band(foil(u+.005,1.006,-.005,1.041),foil(u-.005,1.006,-.005,1.041),0x6e3b31,true)
    }
 }
}
