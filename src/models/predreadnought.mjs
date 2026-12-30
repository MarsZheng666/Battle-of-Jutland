// ONI 15 plates 6/7 and pp 22/26. Last six German pre-dreadnoughts
// at Jutland. Four elevated 17 cm positions and ten battery-deck ports.
// The four high positions are revolving gunhouses only on Hessen.
import {Yard,col,tint,IRON,oval,GLASS}from './yard.mjs'
import {addAt}from './gunnery.mjs'
import {deck,hullPoint}from './hull.mjs'
import {flat,vent,louvres,ringBuoy,chests,skylight}from './deckwork.mjs'
import {DEG,TAU}from '../sim/geo.mjs'

const grey=0x828d8f,slate=0x657279,belt=0x727f84,lid=0x464f53
const depth=2.547,hand=[-1,1]

export function oldStations(p){
 const early=p.key==='Braunschweig'
 const list=[]
 for(let s of hand)for(const [j,x] of p.second.entries()){
    const high=j>=5,tower=early&&high,front=x>0
    const b=hullPoint(p,x,deck(p,x),1)[2]
    const rim=high?p.side+1.387:deck(p,x)-1.288
    const z=s*(high?early?8.547:8.52:b+.805)
    const angles=high?(front?[3,94,28]:[86,177,152]):
       j===0?[12,97,39]:j===4?[83,168,141]:[47,133,97+(j-2)*8]
    const name=(s<0?'P':'S')+(j+1)+'-17'
    list.push({name,x,z,rim,home:s*angles[2]*DEG,pitchY:0,pivot:0,k:.498,d:tower?4.1:6.32,
      low:angles[0],high:angles[1],h:2.359,length:5.59,barrels:1,separation:0,bore:.17,
      secondary:true,seventeen:true,upperTower:tower,highCase:high&&!tower,order:j})
 }
 return list
}
function barrel(level){
 const y=new Yard(level),n=level?7:12
 y.tube([-.059,0,0],[1.56,0,0],.311,col.dark,n,.293)
 y.tube([1.535,0,0],[2.16,0,0],.303,slate,n,.228)
 y.tube([2.12,0,0],[5.58,0,0],.239,col.plate,n,.148)
 if(level<2){
   y.tube([2.14,0,0],[2.244,0,0],.254,col.gun,n)
   y.tube([5.42,0,0],[5.62287,0,0],.164,slate,n,.165)
   y.tube([5.621,0,0],[5.624,0,0],.089,col.black,n)
 }
 return y
}
function pivotShield(l,tower){
 const y=new Yard(l),n=l?10:23
 if(tower){
    // Drh L C/01, flattened front, long rear curve, single roof hood
    // and a fixed return outboard of the armoured lower ring.
    const stations=[[1.664,.625],[1.225,1.532],[.646,1.963],[-.92,1.953],[-1.68,1.58],[-2.31,.711]]
    flat(y,stations,-.926,1.797,grey,slate)
    flat(y,stations.map(([x,r])=>[x*.99,r*.98]),.851,.122,lid,col.ring)
    flat(y,stations.map(([x,r])=>[x*.875,r*.871]),.97,.125,col.gun,lid)
    y.drum(0,-1.138,0,1.828,.216,col.dark,n,1.9,col.ring)
    y.block(.73,1.066,.236,1.156,.998,.462,col.plate,.51,.86,lid)
    y.block(1.257,1.198,.234,.164,.719,.177,col.black)
    if(l<2)for(let s of hand){
       y.block(-1.12,.149,s*1.917,.478,.163,.787,slate,.12,.988,col.ring)
       y.tube([-1.13,.163,s*1.967],[-1.13,.616,s*1.967],.034,col.bolt,5)
       y.tube([-2.286,-.12,.164],[-2.362,-.12,.164],.152,col.black,n)
    }
 }else{
    y.drum(0,-.986,0,.663,1.883,slate,n,.668,col.ring)
    y.drum(0,.849,0,.681,.179,col.gun,n)
 }
 const u=tower?1.686:.658
 y.block(u,-.624,0,.196,.762,1.421,col.ring,.17,.905)
 y.block(u+.098,-.552,0,.099,.574,1.237,col.black,.14,.95)
 for(let s of hand)y.tube([u+.149,-.55,s*.311],[u+.128,.731,s*.322],.044,slate,5)
 return y
}
function port(y,t){
 const {x,z,rim:v,order:j}=t,s=Math.sign(z)
 const apex=v+1.096,b=v-1.123
 const high=t.highCase,n=y.level?8:15
 const outward=(q,e,r)=>[x+q,e,z+s*r]
 const f=high?1:0
 // Two outward-facing cheeks on the clear middle guns, one on each
 // end gun. At the ends the opening wraps onto the short face.
 const face=(j===0||j===5)?1:(j===4||j===6)?-1:0
 y.drum(x,v-1.301,z-(.85+.23*f)*s,1.812,.255,slate,n,1.76,grey)
 if(!high){
   y.block(x,v-1.26,z-.39*s,4.251,1.856,.23,col.ring,.22,1,slate)
   y.block(x,v+1.023,z-.34*s,4.334,1.877,.258,grey,.281,.985,slate)
 }
 for(let k of hand){
    const rear=face!==k
    const xl=k*(rear?1.384:1.874)
    const r=rear?.573:-.986
    const edge=k*(rear?3.107:3.874)
    const top=[outward(xl,apex,r),outward(edge,apex,-.775-f*.753),outward(xl,apex,-1.192-f*.97)]
    y.face(top[0],outward(xl,b,r),outward(edge,b,-.775-f*.753),top[1],belt,IRON,k*s<0)
    if(rear)y.face(outward(xl,apex,-1.296),outward(xl,b,-1.296),outward(xl,b,r),top[0],col.ring,IRON,s*k<0)
    y.tri(...top,grey)
    if(y.level<2){
       y.cable(top[0],top[1],.054,col.bolt)
       if(rear)y.cable(outward(xl,b,r),top[0],.056,slate)
    }
 }
 if(high){
    const ring=oval(x,v+1.238,z,1.86,1.67,n)
    y.band(oval(x,apex,z,1.86,1.67,n),ring,grey,true)
    y.close(ring,lid)
    const aft=x-face*2.312
    y.block(aft,b-.166,z-1.674*s,2.812,2.997,depth+.122,belt,.65,1.011,col.plate)
    y.block(x,v+1.231,z-s*1.036,4.975,3.721,.224,slate,.58,.981,col.plate)
    if(!y.level)y.rail([outward(-1.388,v+1.44,.49),outward(.006,v+1.44,.62),outward(1.36,v+1.44,.49)],.83,1.33,.026)
 }
}
export function oldBattery(y,p,mobile){
 const parts=[]
 for(const t of oldStations(p)){
   const {name,x,z,rim}=t
   y.part(mobile?'mount':'secondary',{name,x,z,calibre:.17,inside:!t.upperTower})
   if(t.upperTower){
      y.drum(x,rim-1.568,z,2.08,.362,slate,y.level?10:25,2.031,col.ring)
      y.drum(x,rim-1.223,z,1.88,.103,col.dark,y.level?10:24)
   }else if(y.level<2)port(y,t)
   if(y.level===3)continue
   const m=barrel(y.level),a=pivotShield(y.level,t.upperTower)
   if(mobile)parts.push({...t,shell:m.geo(),shield:a.geo()})
   else{
      addAt(y,m,x,rim,z,t.home,.0279)
      addAt(y,a,x,rim,z,t.home)
   }
 }
 return parts
}
// Shared features recorded in the 1917 recognition book. Small boats,
// lifebuoys, the lights of stokeholds and handrails are interpretative.
export function mainDeck(y,p){
 y.part('batteryArmour')
 const hessen=p.key==='Braunschweig'
 const flank=hessen
   ?[[24.16,2.86],[19.21,5.37],[15.49,5.746],[9.09,5.693],[6.64,8.841],
     [-6.65,8.841],[-12.49,5.73],[-18.52,5.732],[-22,5.46],[-25.6,3.648]]
   :[[24.41,2.91],[20.065,6.21],[16.806,6.58],[11.238,7.377],[8.93,8.28],
     [-12.56,8.29],[-16.79,7.6],[-22.417,6.585],[-25.31,4.125],[-26.47,2.741]]
 const b=p.side,roof=b+2.71
 flat(y,flank,b-.291,2.975,slate)
 flat(y,flank.map(([x,w])=>[x,w+.131]),roof-.13,.239,col.bolt,grey)
 for(let s of hand){
    const fp=hessen?[10.72,-14.165]:[12.774,-17.581]
    for(let x of fp){
       y.block(x,b+.42,s*(hessen?4.917:5.314),6.217,1.68,2.071,belt,.59)
       if(y.level<2)for(let i=0;i<4;i++)y.tube([x-1.531+i,b+1.59,s*(hessen?5.636:6.05)],[x-1.531+i,b+1.59,s*(hessen?5.83:6.187)],.156,col.glass,8)
    }
    // A small armoured rangefinder hood overlooking the battery.
    const x=hessen?1.22:-6.98,z=s*9.95
    y.drum(x,b-.086,z,.965,.971,belt,14,.693,lid)
    y.tube([x-1.025,b+.693,z],[x+1.025,b+.693,z],.243,col.plate,9)
    y.block(x,b+.011,z,.355,1.61,.56,col.gun,.11)
    if(y.level>1)continue
    for(let [i,u]of (hessen?[4.88,1.06,-2.61,-5.11]:[6.98,.91,-3.211,-9.16]).entries()){
       const side=s*(hessen?8.905:8.335)
       louvres(y,u,b+.585,side,2.147,1.255,s,.736)
       if(!y.level)for(let k of hand)y.cable([u+1.377*k,b+.115,side],[u+1.377*k,roof,side],.049,col.bolt)
    }
    const v=roof+.12
    const a=hessen?6.43:8.47,d=hessen?-6.64:-12.49,w=hessen?8.913:8.32
    y.rail([[a,v,w*s],[.47,v,s*w],[d,v,s*w]],.937,1.42,.038)
    for(const x of [4.266,-8.55]){
       y.block(x,v-.146,s*6.25,2.98,2.678,.341,slate,.546,1,lid)
       if(!y.level)skylight(y,x,v+.216,s*6.248,1.043)
    }
    for(const j of [-1,1]){
       const x=j>0?6.911:-9.176
       y.drum(x,v-.15,3.354*s,.568,1.375,slate,12,.517)
       vent(y,x,v+.954,3.354*s,.881,s)
    }
    for(let u of [-1.965,4.084]){
       y.block(u,roof-.137,s*7.07,.451,2.779,1.39,col.plate,.323,.832,col.bolt)
       y.tube([u,roof+1.35,s*6.201],[u,roof+1.35,s*8.213],.068,col.ring,6)
       if(!y.level)chests(y,u+.881,roof+.113,s*5.88,s)
    }
    if(!y.level)ringBuoy(y,1.238,roof+.593,s*(w+.082),.867)
 }
}
// The lead ship used an additional protected navigation floor. The
// four sisters used a lateral control tube aft of the conning tower.
export function directorHouse(y,p,x,h,r){
   if(p.key!=='Deutschland')return
   y.part('conning')
   if(p.id==='deutschland'){
      const rim=(v,u)=>oval(x,v,0,r*.811*u,r*u,24)
      for(let [a,b,k,u,paint]of [[-3.05,-2.861,.966,.972,col.bolt],[-2.861,-2.567,.963,.974,col.glass],[-2.567,-2.416,1.01,1.011,col.bolt]]){
         y.band(rim(h+a,k),rim(h+b,u),paint,true)
      }
      if(!y.level)for(let k=0;k<20;k++){
         const t=TAU*k/20,a=x+Math.cos(t)*r*.782,b=Math.sin(t)*r*.966
         y.tube([a,h-2.972,b],[a,h-2.48,b],.119,grey,7)
      }
   }else{
      const d=x-2.219
      y.block(d,h-2.1,0,2.425,8.064,1.308,slate,.531,.99)
      y.block(d,h-.799,0,2.243,7.971,.23,col.glass,.68,.993)
      y.block(d,h-.588,0,2.431,8.184,.339,grey,.579,.982,lid)
      if(!y.level)for(const s of hand)y.tube([d-1.44,h-.756,3.326*s],[d+1.289,h-.756,s*3.326],.103,grey,8)
   }
   y.part('bridge')
}
