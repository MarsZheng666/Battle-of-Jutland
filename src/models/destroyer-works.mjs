import {col,tint,oval,chamfer,IRON}from './yard.mjs'
import {deck}from './hull.mjs'
import {watch}from './watch.mjs'
const sides=[-1,1]
const casing=0x627078
// Open steering gallery with fabric screens over a lightweight frame.
// Do not carry a large ship's enclosed bridge and heavy spotting top on
// the torpedo craft. Fit the after columns to the lower deck independently.
export function boatBridge(y,p,{windows,ladder}){
 const x=p.bridge,v=deck(p,x),de=p.german,l=y.level
 const r=p.w*(de?.739:.821)
 const end=Math.max(x-5.168,p.stacksPlan[0][0]+1.794),d=x+1.759-end
 const u=end+d/2,h=3.274,top=v+h
 y.part('pilotHouse')
 // Steering cab with shallow facets, supported out to the aft edge.
 y.block(x-.173,v-.057,0,3.416,3.076,2.874,casing,.48,.974,col.gun)
 y.block(x-.183,v+1.631,0,3.616,3.193,.142,col.plate,.485,1,col.gun)
 y.block(x-.173,v+2.768,0,3.695,3.305,.311,col.plate,.49,.986,col.bolt)
 if(l<2)windows(y,p,x-.173,v+1.917,0,3.453,3.112,.735)
 const frame=(a,b,c,z)=>y.tube([a,b,z],[a,c,z],.085,col.gun,7)
 // Amid the frame an opening gives access to the compass platform.
 for(const a of [end+.589,x+.78]){
    const floor=deck(p,a)-.091
    for(const s of sides){
       const z=s*1.817
       frame(a,floor,top-.097,z)
       if(l>1)continue
       y.tube([a,top-2.04,z],[a,top-.087,s*(r-.147)],.085,col.plate,7)
       y.tube([a,floor+.18,z],[x-1.391,top-.659,z],.065,col.gun,6)
       y.tube([a,top-1.642,z],[x-.641,top-1.637,z],.081,col.gun,6)
    }
 }
 y.block(u,top-.267,0,d,2*r,.278,col.plate,.333,1,col.deck)
 if(l>1)return watch(p)
 const platform=chamfer(u,top+.039,0,d-.04,2*r-.143,.333)
 // A canvas screen has a visible inside, a turned upper edge and seams.
 const H=de?1.148:1.077
 const off=(a,t)=>[a[0]+(a[0]-u)*.009*t,top+t,a[2]*(1+.017*t)]
 for(let j=0;j<platform.length;j++){
    const a=platform[j],b=platform[(j+1)%platform.length]
    const c=de?0x626c71:p.pattern==='OriginalM'?0x818684:0x939790
    y.face(a,b,off(b,H),off(a,H),c,IRON)
    y.face(b,a,off(a,H),off(b,H),tint(c,.833),IRON)
    y.tube(off(a,H),off(b,H),.052,col.bolt,6)
    const span=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/1.101)
    for(let i=0;i<span;i++){
       const pt=a.map((f,k)=>f+(b[k]-f)*i/span)
       y.tube(pt,off(pt,H),.033,col.plate,5)
    }
 }
 // Compass, wheel, engine-order telegraphs and paired speaking tubes.
 y.drum(x-.046,top,0,.247,.8,col.ring,10,.192)
 y.drum(x-.046,top+.771,0,.281,.354,col.boat,12,.282,col.brass)
 y.drum(x-.046,top+1.115,0,.245,.024,col.glass,10)
 for(const s of sides){
    const tz=s*1.284
    y.drum(x+.168,top,tz,.159,.956,col.plate,8,.116,col.bolt)
    y.tube([x+.081,top+1.04,tz],[x+.244,top+1.04,tz],.211,col.brass,10)
    y.tube([x+.074,top+1.04,tz],[x+.087,top+1.04,tz],.165,col.canvas,10)
    y.tube([x+.039,top+.939,tz],[x+.033,top+1.29,tz+.065*s],.034,col.ring,5)
    y.tube([x-.638,top-.05,tz],[x-.638,top+.992,tz],.072,col.gun,6)
    y.tube([x-.638,top+.919,tz],[x-.556,top+1.151,tz+s*.034],.079,col.bolt,8,.108)
    const k=s*(r-.327)
    y.block(x+.87,top+.923,k,.276,.268,.209,col.plate,.249)
    y.drum(x+.87,top+1.131,k,.116,.19,s===1?0x47746a:0x80463a,8)
    y.drum(x+.87,top+1.315,k,.144,.036,col.ring,8)
    if(!l){
       ladder(y,x-1.892,v+.1,1.637*s,top)
       y.tube([x-.79,top-.493,s*2.347],[x-.76,top+.083,s*2.347],.057,col.ring,6)
       y.block(x-2.391,top,s*2.344,.921,.359,.544,col.ring,.067,.925,col.gun)
    }
 }
 // Forward chart table, covered panels and communication box.
 y.block(x-.996,top,-.197,.363,.613,.871,col.gun,.197,.967,col.plate)
 y.block(x-.996,top+.86,-.197,.643,.874,.082,col.ring,.148,1,col.boat)
 return watch(p)
}
export function destroyerDeck(y,p,{boat}){
 const l=y.level,v=p.side,k=p.german?.89:1
 // Separate casings follow the uptake forms so the waist remains open
 // for the intervening gun platform or tube. No false fanned-out stays.
 for(const [i,[x,d,b]]of p.stacksPlan.entries()){
    const beam=Math.min(b+.647,(p.german?.88:1.087)*p.w)
    y.part('trunk',{i})
    y.block(x,v-.06,0,d+.752,beam,.581*k,col.plate,.266,.968,col.gun)
    y.block(x,v+.469*k,0,d+.829,beam+.164,.109,col.ring,.313,1,col.plate)
    if(l>1)continue
    for(const s of sides){
       const z=(beam*.5)*s
       y.block(x,v+.122,z,d*.743,.095,.328,col.ring)
       if(!l)for(let j=0;j<3;j++)y.block(x,v+.156+j*.117,z,d*.721,.198,.048,col.bolt)
       const base=x-.424*d
       y.tube([base,v+.582,z*.87],[base,v+1.045,z*.87],.112,col.gun,7)
       y.tube([base,v+1.025,z*.87],[base+.357,v+1.31,z*.87],.115,col.bolt,9,.186)
       y.tube([base+.349,v+1.31,z*.87],[base+.373,v+1.329,z*.87],.157,col.dark,8)
    }
 }
 if(l>1)return
 y.part('skiffs')
 for(const s of sides){
   const at=p.key==='Acheron'?1:0
   const fp=p.stacksPlan[at]
   const z=p.w*(p.german?.786:.74)*s,x=fp[0]-(p.german?2.131:1.748)
   const h=v+(p.german?2.062:1.148)
   const size=p.german?5.547:6.062
   boat(y,x,h,z,size,s===1?col.bolt:col.white,p.german&&s<0)
   for(const j of sides){
      const a=x+j*size*.323,b=z*.76
      y.tube([a,v-.041,b],[a,h+1.268,b],.068,col.plate,7,.056)
      y.tube([a,h+1.223,b],[a,h+1.706,z],.067,col.bolt,6)
      y.tube([a,h+1.701,z],[a,h+1.698,z+.148*s],.054,col.ring,6)
      y.cable([a,h+1.694,z],[a,h+.421,z],.031)
      y.tube([a,h-.164,b],[a,h-.167,z+.292*s],.085,col.gun,6)
   }
 }
 // Aft vents, capstans and columns fit between the rotating banks.
 const rear=p.masts[1][0],r=deck(p,rear)
 for(const s of sides){
    const z=s*p.w*.642
    if(p.banks.some(t=>Math.hypot(t.x-rear,t.z-z)<3.82))continue
    y.drum(rear,r,z,.337,.866,col.plate,9,.246,col.plate)
    y.drum(rear,r+.834,z,.318,.179,col.ring,9,.342,col.bolt)
    y.tube([rear,r+.932,z],[rear-.291,r+1.083,z],.247,col.plate,8)
    y.tube([rear-.291,r+1.083,z],[rear-.317,r+1.095,z],.162,col.dark,7)
 }
}
