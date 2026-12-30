import {col,oval,tint,WOOD,IRON,GLASS}from './yard.mjs'
import {legend}from './loft.mjs'
// N.J. Fjord. FJP broadside: the cargo hatches, two pairs of derricks,
// open bridge wings and aft boat deck are reconstructed from one elevation.
// Vertical stations run from the counter stern to the slightly raked stem.
const sides=[-1,1]
const cream=0xd6c9ac,skin=0xc4bda8,rust=0x994236,oak=0x896343,tar=0x302c27,blue=0x293137
const stations=[[-39.75,.18,3.99],[-39.36,1.73,3.95],[-38.6,2.81,3.921],[-37.27,3.54,3.857],[-35,4.12,3.764],[-32,4.504,3.651],[-29,4.827,3.55],[-25,5.045,3.45],[-21,5.16,3.39],[-17,5.2,3.35],[-12,5.2,3.324],[0,5.2,3.317],[12,5.2,3.34],[16,5.2,3.371],[20,5.125,3.413],[24,4.97,3.52],[28,4.57,3.71],[31,4.03,3.89],[34,3.07,4.148],[37,1.57,4.491],[39,.56,4.712],[39.75,.071,4.772]]
function shell(y,l){
 const rings=[[-4.32,.34,6.92,7.6],[-3.84,.71,6.27,4.6],[-2.74,.926,5.51,2.58],[-1.33,.978,4.29,1.08],[-.28,.998,3.94,.755],[.309,1,3.07,.661],[1.168,1,1.72,.473],[2.31,1,.72,.265],[0,1,0,0]]
 const profiles=rings.map(([h,r,stern,bow],i)=>stations.map(([x,w,v])=>{
    const a=Math.max(0,-x/39.75),b=Math.max(0,x/39.75)
    const y0=i===rings.length-1?v:h
    return [x+stern*a**6-bow*b**6,y0,w*Math.max(.04,r-(1-r)*1.94*a**7)]
 }))
 const mirror=(points,s)=>points.map(([x,v,w])=>[x,v,s*w])
 for(const s of sides){
    let last
    for(let j=0;j<profiles.length;j++){
       const ring=mirror(profiles[j],s)
       if(j>0){
         for(let k=1;k<ring.length;k++){
           const tone=j<5?tint(col.copper,.72+.057*j):j===5?col.boot:j===6?0x968b77:skin
           y.face(last[k-1],last[k],ring[k],ring[k-1],tone,IRON,s<0)
           if(j===8){
              y.tube(ring[k-1],ring[k],.119,tar,6)
              if(!l){
                 y.tube(last[k-1],last[k],.047,0x817b6d,5)
                 if(k<9||k>12){
                   const n=Math.ceil((ring[k][0]-ring[k-1][0])/.96)
                   for(let i=0;i<n;i++){
                      const [x,v,w]=last[k].map((a,j)=>a+(last[k-1][j]-a)*(i+.5)/n)
                      y.tube([x,2.652,w-s*.086],[x,2.652,w+s*.049],.094,blue,9)
                   }
                 }
              }
           }
         }
       }
       last=ring
    }
    y.rail(mirror(profiles[8],s),.863,1.98,.031)
 }
 for(const j of [0,8]){
    const a=profiles[j],b=mirror(a,-1)
    for(let k=1;k<a.length;k++)y.face(b[k-1],a[k-1],a[k],b[k],j?col.deck:col.copper,j?WOOD:IRON,j===0)
 }
 for(const k of [0,stations.length-1]){
    let prev
    for(let j=0;j<profiles.length;j++){
       const [x,v,w]=profiles[j][k]
       if(j)y.face(prev[0],prev[1],[x,v,w],[x,v,-w],j<5?col.copper:j===5?col.boot:skin,IRON,k>0)
       prev=[[x,v,-w],[x,v,w]]
    }
 }
 for(let s of sides){
   // Painted Danish neutrality crosses. White bands are left unpainted.
   for(let x of [-14.675,16.2])for(let k of sides)for(let v of [1.183,2.668]){
      const a=x+.223*k,b=x+(k===s?2.24:1.59)*k,w=s*5.224
      y.face([a,v-.591,w],[b,v-.591,w],[b,v+.591,w],[a,v+.591,w],0x9d4437)
   }
   if(!l){
      legend(y,'DANMARK',5.41,1.797,s*5.224,.908,s,tar,.458)
      legend(y,'N.J.FJORD',-30.977,5.243,s*3.109,.34,s,tar,.42)
      y.tube([38.41,3.418,s*.69],[38.137,3.267,s*1.212],.28,tar,11)
      y.tube([38.064,3.263,s*1.076],[37.791,2.264,s*1.361],.098,col.dark,6)
   }
 }
 if(l<2){
    y.tube([-36.711,-2.293,0],[-31.219,-2.293,0],.29,col.dark,10)
    for(let i=0;i<4;i++){
       const a=i*Math.PI/2,v=Math.sin(a),w=Math.cos(a)
       y.tube([-36.33,-2.293,0],[-36.33,-2.293+v*1.479,w*1.479],.183,col.brass,6,.265)
    }
    y.block(-37.136,-3.904,0,1.337,.195,4.821,col.copper,.5,.67)
 }
}
function boat(y,x,v,z,size){
 const n=y.level?10:22
 const ring=(r,h)=>oval(x,v+h,z,r*size,r*.277*size,n).map(([u,y,w])=>[u,y+.217*((u-x)/size)**2,w])
 const a=ring(.686,.06),b=ring(.95,.546),c=ring(1,.926)
 y.band(a,b,0x564533,true);y.band(b,c,cream,true)
 y.close(a,tar,false);y.close(c,0x604b38,true)
 if(!y.level){
    for(let i=-2;i<=2;i++)y.block(x+i*size*.289,v+.941,z,.163,size*.466,.045,oak)
    y.tube([x-size*.85,v+1.153,z],[x+size*.954,v+1.153,z],.051,0xa68d66)
 }
}
function deckhouse(y,x,v,w,d,h){
 y.block(x,v,0,w,d,h,cream,.122)
 y.block(x,v+h,0,w+.37,d+.53,.158,tar,.137,.99,col.deck,WOOD)
 for(const s of sides){
    const n=Math.floor(w/1.26)
    for(let i=0;i<n;i++){
       const a=x+w*((i+.5)/n-.5)
       if(i===n-2)y.block(a,v,s*(d*.5+.024),.728,.076,h-.237,oak,.015)
       y.block(a,v+h-.921,s*(d*.5+.074),.438,.111,.658,col.glass,.015,1,blue,GLASS)
    }
 }
}
function ventilator(y,x,v,z,h){
 const r=.276
 y.drum(x,v,z,r,h,0x534f41,9,.302)
 y.tube([x,v+h-.171,z],[x+.06,v+h+.214,z],.28,0x534f41,10,.339)
 y.tube([x+.06,v+h+.185,z],[x+.604,v+h+.39,z],.331,0x615743,10,.426)
 y.tube([x+.512,v+h+.35,z],[x+.639,v+h+.398,z],.357,0x38271f,10,.367)
}

function rigging(y,l){
 for(const [x,h]of [[23.437,19.85],[-15.787,23.26]]){
    const v=3.371,top=[x-1.695,h,0]
    y.tube([x,v,0],top,.269,oak,l?7:10,.131)
    y.tube([x-1.644,h-.331,0],top,.211,tar)
    y.drum(x,v,0,.49,1.42,blue,10,.357)
    for(const s of sides){
       const a=[x+s*5.391,s>0?11.86:9.041,s*.553]
       y.tube([x,v+1.841,0],a,.163,oak,7,.094)
       if(l<2){
           y.tube(top,[x+s*11.41,3.966,s*1.65],.022,col.cable)
           y.tube([x-1.115,h*.764,0],a,.026,tar)
           y.tube(a,[x-1.22,h*.77,0],.016,col.ring)
           y.tube(a,[a[0],a[1]-3.38,a[2]],.015,tar)
           for(let k=0;k<3;k++)y.tube([x-k*.861,3.74,s*3.884],[x-1.35,h*.848,0],.021,tar)
           y.drum(x+s*1.604,3.501,s*1.611,.359,.461,col.dark)
           y.drum(x+s*1.604,3.961,s*1.611,.44,.202,tar)
       }
    }
 }
 if(l<2)y.cable([21.721,19.826,0],[-17.461,23.186,0],.024,col.cable,1)
 const x=-38.165,h=9.773
 y.tube([x+1.741,3.957,0],[x,h,0],.087,0x77634a,8,.052)
 const r=39.75*.064
 const make=(i,j)=>{
    const u=i/17,v=j/12
    return y.vertex([x+.464*v-r*u,h-v*r*.758-.134*u,.049*Math.sin(9*u+v*2)],0xffffff,8,u,v)
 }
 for(let j=0;j<12;j++)for(let i=0;i<17;i++){
   const a=make(i,j),b=make(i+1,j),c=make(i+1,j+1),d=make(i,j+1)
   y.index.push(a,b,c,a,c,d)
 }
}
export function packet(y,s,l){
 y.part('hull')
 shell(y,l)
 y.part('holds')
 for(let x of [-21.59,-10.131,18.642,28.678]){
    const v=x>23?3.55:3.297
    y.block(x,v,0,5.517,4.32,1.174,tar,.069,.969,oak,WOOD)
    if(l<2)for(let k=-2;k<=2;k++)y.block(x+k*1.055,v+1.174,0,.115,4.2,.082,tar,.15)
 }
 y.part('boat deck')
 deckhouse(y,4.273,3.306,17.207,7.32,2.444)
 deckhouse(y,-30.884,3.571,8.837,6.171,2.262)
 deckhouse(y,11.78,5.888,4.83,5.41,2.447)
 y.block(11.83,8.495,0,5.15,10.132,.197,blue,.18,.98,col.deck,WOOD)
 for(let s of sides){
    y.rail([[9.73,8.692,s*4.948],[14.128,8.692,s*4.948],[14.128,8.692,0]],1.017,1.47,.037,true)
    y.rail([[-34.769,5.993,3.011*s],[-26.939,5.993,s*3.011]],.911,1.514,.036)
    for(let [x,v,z,w]of [[-.14,6.323,4.41,4.21],[8.732,6.181,4.526,3.653],[-30.754,6.679,2.341,3.243]]){
      boat(y,x,v,z*s,w)
      if(l<2)for(let end of sides){
         const dx=x+end*w*.858
         y.tube([dx,v-1.093,(z-.844)*s],[dx,v+1.646,(z-.844)*s],.061,blue)
         y.tube([dx,v+1.646,(z-.844)*s],[dx,v+2.06,(z-.194)*s],.061,blue)
         y.tube([dx,v+2.06,(z-.194)*s],[dx,v+.638,z*s],.032,tar)
      }
    }
    for(const x of [-3.628,-1.287,.822,2.561,4.619,6.933,8.667,10.591,12.451]){
       y.tube([x,3.325,4.7*s],[x,6.114,4.218*s],.073,cream)
       if(!l)y.tube([x,5.116,4.427*s],[x-.725,5.918,4.389*s],.053,cream)
    }
    for(let x of [1.693,8.223])ventilator(y,x,5.99,2.26*s,4.674)
    ventilator(y,-5.261,3.327,s*2.262,3.341)
 }
 y.block(10.967,8.681,0,2.44,3.64,1.42,oak,.11,.91,tar)
 y.block(12.125,9.093,0,.168,3.561,.764,blue,.08,.91,col.dark,GLASS)
 y.tube([13,8.871,0],[13,11.353,0],.087,tar)
 y.part('uptake')
 let last
 for(const [v,r,c] of [[5.914,1.598,tar],[7.142,1.598,tar],[7.867,1.412,0x483831],[14.826,1.412,0x533b32],[17.071,1.413,0x845748],[19.139,1.413,0x201e1e],[19.26,1.474,tar]]){
   const a=oval(3.92+(19.26-v)*.163,v,0,r,r,l?12:22)
   if(last)y.band(last,a,c,true)
   last=a
 }
 y.close(last,0x151415)
 for(let sign of sides){
   if(!l)y.tube([4.244,17.733,sign*1.412],[.217,6.118,sign*3.457],.018,col.cable)
   y.tube([7.106,6.091,sign*.861],[5.086,17.037,sign*.861],.089,0x5b4940)
 }
 y.part('derricks')
 rigging(y,l)
 return {p:s.plan,level:l,body:y.geo(),guns:[],banks:[],dynamic:false}
}