import {deck}from './hull.mjs'
import {watch}from './watch.mjs'
import {col,oval,chamfer}from './yard.mjs'
const side=[-1,1]
// A light gallery around a separate, armoured conning tower. The
// outboard CP mountings occupy much of the width under its wings.
export function cruiserWorks(y,p,{windows,ladder,finder,boat}){
 const {bridge:x,armour:a,side:v,top}=p,l=y.level,ct=a.conning
 const mast=p.masts[0][0],aft=p.masts[1][0],peak=top+5.06
 const back=mast-1.42
 const house=(x,z,h,d,w,r)=>{
    y.block(x,h,z,d,w,r,0x657279,.317,.987,col.plate)
    y.block(x,h+r-.031,z,d+.18,w+.22,.138,col.plate,.317,1,col.deck)
 }
 const c=x+.481
 const edge=ct-2.16
 house((edge+back)/2,0,v-.073,edge-back,6.18,top-v+.082)
 house(x,0,top,5.49,5.39,2.548)
 for(const s of side){
    y.tube([x-1.61,top+.06,2.39*s],[x-1.97,top+2.65,4.058*s],.089,col.plate,6)
    y.tube([x-1.61,top+2.54,2.4*s],[x-1.94,peak,s*6.36],.118,col.plate,6)
    y.tube([x+.91,top+2.54,2.4*s],[x+.76,peak,s*6.49],.118,col.plate,6)
    if(!l)y.tube([x+.17,top+2.62,s*2.534],[x+.13,peak,s*4.83],.097,col.bolt,6)
 }
 y.block(x-.276,top+2.59,0,6.438,8.386,.212,col.plate,.43,.979,col.deck)
 house(x-.2,0,top+2.781,4.98,4.864,2.061)
 y.drum(ct,top-.213,0,2.367,3.35,col.gun,l?12:24,2.298)
 y.drum(ct,top+3.11,0,2.236,.348,col.shadow,l?12:24)
 y.drum(ct,top+3.45,0,2.412,.311,col.plate,l?12:24,2.204,col.bolt)
 y.block(x-.369,peak-.21,0,5.526,13.78,.231,col.ring,.28,1,col.deck)
 house(c-.361,0,peak,3.145,5.635,2.124)
 if(l<2){
    // The navigation hut and flying galleries have their own stays.
    for(const s of side){
      const u=(back+edge)*.5
      y.tube([x-1.836,v+.06,s*3.24],[x-1.836,top+2.707,s*3.24],.109,col.plate,7)
      y.tube([x-1.836,top+.19,s*3.24],[x+.931,top+2.69,s*3.98],.074,col.bolt,7)
      for(const h of [.518,.937,1.364,1.801,2.242]){
        y.tube([ct+.3,top+h,s*2.373],[ct+1.78,top+h,s*1.643],.027,col.edge,6)
      }
      const pts=oval(ct,top+3.799,0,2.191,2.191,18)
      if(s<0)y.rail([...pts,pts[0]],.895,1.42,y.wire)
      if(!l){
        for(const r of [-1,1]){
           y.drum(ct+.113*r,top+3.782,s*.974,.236,.802,col.ring,7,.212,col.gun)
           y.tube([ct+.113*r,top+4.526,s*.974],[ct+.337+r*.113,top+4.526,s*.974],.086,col.brass,8)
        }
        for(let j=-1;j<2;j++){
           const a=u+j*1.43
           y.tube([a,v+1.815,s*3.009],[a,v+1.815,s*3.158],.181,col.ring,8)
           y.tube([a,v+1.815,s*3.154],[a,v+1.815,s*3.163],.145,col.glass,8)
        }
      }
    }
    for(const [u,h,d,b]of [[x,top+1.318,5.52,5.45],[x-.2,top+3.817,5,4.92],[c-.361,peak+1.239,3.21,5.71]])windows(y,p,u,h,0,d,b,.642)
    for(const s of side){
       y.rail([[x+2.04,peak,s*2.82],[x+2.04,peak,s*6.23],[x+1.22,peak,s*6.862],[x-2.076,peak,s*6.862],[x-3.014,peak,s*5.519],[x-3.014,peak,s*.28]],.971,1.156,.049,true)
       y.rail([[x-3.237,top+2.815,2.732*s],[x-3.237,top+2.815,3.873*s],[x+2.138,top+2.815,4.121*s],[x+2.822,top+2.815,2.894*s]],.988,1.414,.045)
       ladder(y,x-2.735,top+.11,2.861*s,peak)
       y.drum(x+.748,peak,4.92*s,.214,1.1,col.ring,9,.32,col.brass)
       for(let i=0;i<4;i++){
         const r=i*.63
         y.tube([ct+2.191*Math.sin(r),top+3.086,s*2.191*Math.cos(r)],[ct+2.207*Math.sin(r),top+3.512,s*2.207*Math.cos(r)],.092,col.plate,5)
       }
    }
    finder(y,p,x,peak+2.291,0,.73,3.16)
 }
 y.part('afterStation')
 const upper=v+3.092
 house(aft,0,v-.05,7.318,5.498,3.056)
 y.block(aft+.175,upper-.051,0,8.998,8.242,.207,col.plate,.409,1,col.deck)
 house(aft-.42,0,upper+.155,4.703,4.854,1.992)
 if(l<2){
   windows(y,p,aft-.42,upper+1.22,0,4.774,4.917,.485)
   const out=chamfer(aft+.175,upper+.175,0,8.926,8.265,.409)
   y.rail([...out,out[0]],.936,1.73,y.wire)
 }
 // Boat skids stand inboard of every outboard training circle. Coal
 // chutes, ventilator trunks and grilles sit beneath the longitudinal walk.
 const skids=v+3.486
 const x0=aft+3.69,x1=mast-1.32
 y.part('boatDeck')
 y.block((x0+x1)*.5,skids-.239,0,x1-x0,5.02,.26,col.plate,.081,1,col.deck)
 if(l<2){
   for(const s of side){
      const z=s*2.261
      y.rail([[x0,skids+.021,z],[x1,skids+.021,z]],.893,1.754,y.wire)
      y.tube([x0,v+.08,z],[x0,skids-.008,z],.106,col.ring,8)
      y.tube([x1,v+.08,z],[x1,skids-.008,z],.106,col.ring,8)
      for(let u=x0+3;u<x1-2;u+=4.723){
         y.tube([u,v+.014,z],[u,skids-.16,z],.081,col.plate,6)
         y.tube([u,v+2.111,z],[u+1.41,skids-.156,z],.068,col.bolt,6)
      }
   }
 }
 for(const [u,d]of p.stacksPlan){
    y.block(u,v-.037,0,d+2.31,5.703,2.582,col.plate,.467,.959,col.gun)
    if(l<2)for(const s of side){
      for(let off of [-.358,.358]){
         y.block(u+off*d,v+1.134,2.81*s,1.47,.126,.995,col.ring,.082)
         if(!l)for(let i=1;i<=5;i++)y.block(u+off*d,v+1.227+.153*i,2.88*s,1.37,.139,.051,col.bolt)
      }
    }
 }
 if(l<2)for(const s of side)for(const [i,[u,length]]of a.boats.entries()){
   const z=3.73*s
   for(const j of side){
      const k=u+j*.31*length
      y.tube([k,v-.05,2.942*s],[k,skids-.06,2.942*s],.103,col.bolt,6)
      y.tube([k,v+1.044,2.942*s],[k,skids-.14,4.855*s],.084,col.plate,6)
      y.block(k,skids-.189,s*3.516,.296,3.43,.222,col.plate,.19)
   }
   boat(y,u,skids+.226,z,length,i%2?col.white:col.bolt,(i+(s>0))%2===1)
 }
 if(l<2){
   y.part('boom')
   const vents=[aft-6.13,aft-8.614,-p.h*.791]
   for(const u of vents)for(const s of side){
      const v=deck(p,u),z=s*(u===vents[2]?2.02:2.282)
      if(p.tors.some(t=>Math.abs(t.x-u)<6.42))continue
      y.drum(u,v,z,.481,.941,col.gun,12,.412,col.plate)
      y.drum(u,v+.698,z,.531,.145,col.plate,12,.548)
      y.drum(u,v+.806,z,.553,.332,col.bolt,12,.457,col.plate)
      if(!l)y.tube([u-.451,v+.981,z],[u-.557,v+.981,z],.191,col.dark,8)
   }
   const base=aft+.29
   const end=[base+18.53,upper+6.931,0]
   y.tube([base,upper+4.011,0],end,.257,col.plate,9,.167)
   y.cable([base,upper+14.891,0],end,.081,col.gun)
   y.cable(end,[end[0],upper+3.778,0],.041)
   y.drum(end[0],upper+3.497,0,.136,.296,col.ring,7)
   for(const s of side)y.cable([base+15.528,upper+6.471,0],[base+6.27,v+.259,s*2.548],.039)
 }
 return watch(p)
}
export function lightTop(y,p,x,top,k){
 const n=y.level?8:16
 const r=p.key==='Minotaur'?1.94:1.495
 y.drum(x,top-1.429,0,.471,1.481,col.ring,n,r)
 y.drum(x,top-.038,0,r+.081,.241,col.bolt,n,r+.105,col.deck)
 if(y.level<2){
   const q=oval(x,top+.211,0,r,r,n)
   y.rail([...q,q[0]],.838,1.14,.041,true)
   y.drum(x+.714,top+.149,0,.263,.816,col.ring,8,.34,col.bolt)
   for(const s of side)y.tube([x,top-2.598,0],[x,top-.004,s*1.337],.087*k,col.plate,6)
 }
}
