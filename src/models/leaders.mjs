import {col,tint}from './yard.mjs'
import {hullPoint,deck}from './hull.mjs'
import {smooth,mix}from '../sim/geo.mjs'
export const leaders=p=>p.key==='Abdiel'||p.key==='Marksman'
// Screened afterdeck with rails and two stern exits. These are plausible
// positions inside the screen, not a transcription of Cammell Laird's plans.
export function trackZ(x,lane){
   const out=smooth(-39.3,-46.1,x)
   return (lane%2?1:-1)*mix(lane<2?.817:2.064,.859,out)
}
export function railY(p,x){return deck(p,Math.max(x,-48.3))+.247}
function screens(y,p){
   y.part('mineScreen')
   const count=y.level?14:34
   for(const a of [-1,1]){
      const post=(x,t,u=0)=>{
         const b=deck(p,x)
         const z=hullPoint(p,x,b,a)[2]
         return [x,b+t*(1.93+.23*smooth(-15,-34,x))-.027,a*Math.max(1.78,Math.abs(z)-.177+u)]
      }
      for(let i=0;i<count;i++){
         const x1=-15-i*33/count,x2=x1-33/count
         const A=post(x1,0),B=post(x1,1),C=post(x2,1),D=post(x2,0)
         const c=tint(0x819095,.94+.042*(i%3))
         if(y.level)y.face(A,B,C,D,c,0,a>0)
         else{
           const x=(x1+x2)/2
           const E=post(x,0,.025),F=post(x,.954,-.088)
           y.face(A,B,F,E,c,0,a>0)
           y.face(E,F,C,D,tint(c,.98),0,a>0)
           y.tube(A,B,.038,col.plate,5)
           y.cable(B,F,.034,col.bolt);y.cable(F,C,.034,col.bolt)
           if(!y.level&&i%4===0)y.cable(A,post(x2,1,-.16),.032,col.ring)
         }
      }
   }
   if(y.level>1)return
   y.part('rails')
   for(let l=0;l<4;l++)for(let side of [-1,1]){
      let prev
      for(let x of [-13.7,-20,-28,-37,-39.3,-41,-42,-43,-44,-45,-46.1,-47,-48,-50.29]){
         const v=railY(p,x),z=trackZ(x,l)+side*.325
         const to=[x,v,z]
         if(prev&&!(l>=2&&x< -46.1))y.tube(prev,to,.061,col.ring,6)
         prev=to
      }
   }
   for(let d of [-1,1]){
      for(let i=0;i<17;i++){
         const x=-14.21-1.984*i,b=railY(p,x)
         y.block(x,b-.26,d*(x< -43?.817:1.43),.11,x< -43?1.17:2.45,.229,col.plate)
      }
      y.block(-48.83,railY(p,-49)-.324,d*.844,3.27,1.22,.187,col.ring,.07,1,col.dark)
      for(let j=0;j<6;j++)y.tube([-49-j*.225,railY(p,-49)-.078,d*.894+.51],[-49-j*.225,railY(p,-49)-.078,d*.894-.51],.051,col.bolt,7)
   }
}
// Light leader gun platforms and boat davits
export function leaderDeck(y,p,boat){
   const mine=p.key==='Abdiel',l=y.level,b=p.side
   if(mine)screens(y,p)
   const aft=mine?-33.83:-28.3
   y.part('deckHouse')
   const roof=mine?b+2.18:b+1.84
   const size=mine?10:5.2
   if(!mine)y.block(aft,b,0,size,3.12,1.88,col.hull,.15)
   else{
      y.block(aft,b,0,size,.523,2.255,col.hull,.12)
      for(let i=-2;i<3;i++)for(let s of [-1,1])y.tube([aft+i*2,b,s*2.85],[aft+i*2,roof,s*2.85],.073,col.ring,6)
   }
   y.block(aft,roof,0,size+.27,mine?6:3.5,.139,col.gun,.19,1,col.plate)
   y.block(aft+.76,roof+.1,0,size*.54,2.66,.938,col.hull,.14,1,col.bolt)
   if(!l)for(let i of [-1,1]){
      const z=mine?2.94:1.72
      y.rail([[aft-2,roof+.18,i*z],[aft+2.51,roof+.18,i*z]],.83,1.6,y.wire)
      for(let j of [-1,1])y.tube([aft+j*1.51,roof+.571,1.31*i],[aft+j*1.51,roof+.571,1.376*i],.144,col.black,8)
   }
   for(let t of p.tors)if(t.lvl){
      y.block(t.x,b,0,2.37,3.1,1.02,col.plate,.24)
      y.drum(t.x,b+.936,0,1.74,.201,col.plate,l?10:18,1.74,col.dark)
   }
   if(l>=2)return
   for(let s of [-1,1]){
      const x=mine?8.83:13.4,z=s*3.585
      boat(y,x,b+.54,z,7.45,col.bolt)
      for(let u of [-1,1]){
         const x0=x+u*2.32
         y.tube([x0,b,2.473*s],[x0,b+1.59,2.48*s],.091,col.hull,6,.063)
         y.tube([x0,b+1.55,2.48*s],[x0,b+2.04,z],.064,col.plate,6)
         y.cable([x0,b+2.04,z],[x0,b+1.14,z])
      }
      const a=mine?-12.36:-7.5
      y.block(a,b,2.64*s,4.24,1.56,.61,col.ring,.111)
      boat(y,a,b+.73,2.64*s,4.56,col.bolt,true)
   }
}