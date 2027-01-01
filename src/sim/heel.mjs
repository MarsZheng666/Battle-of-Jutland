import {arc,clamp,DEG,smooth}from './geo.mjs'
import {legOffset,STRIDE}from './tracks.mjs'

// Local +X points forward, +Z to starboard. Positive roll lowers starboard.
// Heading increases clockwise, so a right turn at speed lowers the port side.
// Response times and stability ratios are visual estimates, not inclining tests.
const profiles=new WeakMap()
function compile(track,beam){
 const size=clamp((beam-7)/22)
 const tau=1.35+1.75*size,limit=(8.3-2.9*size)*DEG
 const gain=(5.65-.65*size)/9.81
 const coefficients=new Float64Array(4*(track.length/STRIDE-1))
 // Use speed along the keel. Drifting broadside or pivoting at anchor
 // must not produce the same heel as a fast turn under way.
 const surge=i=>track[i+3]*Math.sin(track[i+5])-track[i+4]*Math.cos(track[i+5])
 let v=surge(0),angle=0,rate=0
 for(let i=0,k=0;i+STRIDE<track.length;i+=STRIDE,k+=4){
   const j=i+STRIDE,dt=track[j]-track[i],next=surge(j)
   const yaw=arc(track[j+5]-track[i+5])/dt
   const a=-limit*Math.tanh(gain*v*yaw/limit)
   const b=-limit*Math.tanh(gain*next*yaw/limit)
   // Exact critically damped response to a linear target over this leg.
   // Cache the coefficients so any seek recovers the same roll and rate.
   const slope=(b-a)/dt,p=a-2*tau*slope,A=angle-p,B=rate-slope+A/tau
   coefficients[k]=p;coefficients[k+1]=slope;coefficients[k+2]=A;coefficients[k+3]=B
   const decay=Math.exp(-dt/tau),rest=(A+B*dt)*decay
   angle=p+slope*dt+rest
   rate=slope+B*decay-rest/tau
   v=next
 }
 return {coefficients,tau}
}
export function turnHeel(ship,t){
 const tr=ship.track
 if(!tr||ship.air||t<=tr[0]||t>=ship.lossAt+14)return 0
 let profile=profiles.get(tr)
 if(!profile){
   profile=compile(tr,ship.spec.beam)
   profiles.set(tr,profile)
 }
 const {coefficients:c,tau}=profile
 const i=legOffset(tr,t),k=i/STRIDE*4,u=Math.min(t,tr[i+STRIDE])-tr[i]
 const heel=c[k]+u*c[k+1]+(c[k+2]+u*c[k+3])*Math.exp(-u/tau)
 return t>ship.lossAt?heel*(1-smooth(0,14,t-ship.lossAt)):heel
}
