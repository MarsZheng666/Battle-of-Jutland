import {lastWhere}from './geo.mjs'
// Consume elapsed wall time on each side of a slow-motion boundary. Reaching
// the boundary exactly must immediately enter the next half-open interval.
export function advance(t,dt,speed,losses,slow){
 if(!slow||speed<=.4)return {t:t+dt*speed,rate:speed}
 let ix=lastWhere(losses,'time',t-15)+1
 while(ix<losses.length&&dt>0){
   const begin=losses[ix].time-3,end=losses[ix].time+15
   if(t<begin){
     const wall=(begin-t)/speed
     if(dt<wall)return {t:t+dt*speed,rate:speed}
     dt-=wall;t=begin
   }
   if(t<end){
     const wall=(end-t)/.4
     if(dt<wall)return {t:t+dt*.4,rate:.4}
     dt-=wall;t=end
   }
   ix++
 }
 return {t:t+dt*speed,rate:speed}
}