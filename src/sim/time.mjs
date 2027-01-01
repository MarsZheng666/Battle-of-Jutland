import {lastWhere}from './geo.mjs'
// Shorter emphasis at the instant of impact. The historical clock, shot
// times and the user's chosen manual rates remain independent of this.
export const impactPace=1.25
export const slowRate=.4*impactPace
// Consume elapsed wall time on each side of a slow-motion boundary. Reaching
// the boundary exactly must immediately enter the next half-open interval.
export function advance(t,dt,speed,losses,slow){
 if(!slow||speed<=slowRate)return {t:t+dt*speed,rate:speed}
 let ix=lastWhere(losses,'time',t-15)+1
 // A zero-length step also reports the actual rate for paused frames,
 // including an exact seek to the start or end of a loss.
 while(ix<losses.length){
   const begin=losses[ix].time-3,end=losses[ix].time+15
   if(t<begin){
     const wall=(begin-t)/speed
     if(dt<wall)return {t:t+dt*speed,rate:speed}
     dt-=wall;t=begin
   }
   if(t<end){
     const wall=(end-t)/slowRate
     if(dt<wall)return {t:t+dt*slowRate,rate:slowRate}
     dt-=wall;t=end
   }
   ix++
 }
 return {t:t+dt*speed,rate:speed}
}
