import {arc,clamp,KNOT} from './geo.mjs'
export const STRIDE=6
/** Return cubic position and analytic velocity. Each knot stores t, east, south, vx, vz, orientation. */
export function hermite(out,k,x0,z0,u0,v0,x1,z1,u1,v1,dt){
 const a=(x1-x0)/dt, b=(z1-z0)/dt
 const ax=3*a-u1-2*u0,az=3*b-v1-2*v0,bx=u0+u1-2*a,bz=v0+v1-2*b
 out.x=x0+dt*k*(u0+k*(ax+k*bx));out.z=z0+dt*k*(v0+k*(az+k*bz))
 out.vx=u0+k*(2*ax+3*k*bx);out.vz=v0+k*(2*az+3*k*bz)
 return out
}
export function legOffset(track,time){
 const n=track.length/STRIDE
 let l=0,h=n-1
 while(h-l>1){const m=(l+h)>>1;if(track[m*STRIDE]<=time)l=m;else h=m}
 return l*STRIDE
}
export function sample(track,time,out={}){
 const i=legOffset(track,time),j=i+STRIDE,dt=track[j]-track[i]
 const k=clamp((time-track[i])/dt)
 hermite(out,k,track[i+1],track[i+2],track[i+3],track[i+4],track[j+1],track[j+2],track[j+3],track[j+4],dt)
 const speed=Math.hypot(out.vx,out.vz)
 const course=track[i+5]+arc(track[j+5]-track[i+5])*k
 out.speed=speed/KNOT
 // Orientation and ground velocity are independent. Tugs, wrecks, ships
 // backing or immobilised against one another may move at an angle to the keel.
 out.bearing=course
 return out
}
export function readTracks(array,ships){
 const a=array instanceof Float32Array?array:new Float32Array(array)
 if(a[0]!==1916||a[1]!==ships.length||a[2]!==STRIDE)throw Error('航迹与舰艇名录版本不匹配')
 let ptr=3
 const tracks=Object.create(null)
 for(const s of ships){
   const n=a[ptr++]*STRIDE
   tracks[s.id]=a.subarray(ptr,ptr+n)
   ptr+=n
 }
 if(ptr!==a.length)throw Error('航迹文件缺损')
 return tracks
}
