import {clamp,DEG,mix}from './geo.mjs'
// Sparse period table anchors. Flight is interpolated independently from
// elevation to preserve the difference between arrival and departure angles.
function interpolate(gun,d,axis){
 const rows=gun.arc
 let j=0
 while(j<rows.length-1&&d>rows[j][0])j++
 const b=rows[j],a=rows[j-1]||[0,0,0],p=rows[j-2]||[0,0,0],n=rows[j+1]||b
 const length=b[0]-a[0],u=(d-a[0])/length
 const slope0=!j?(axis===1?1/gun.velocity:b[2]/b[0]*.855):(b[axis]-p[axis])/(b[0]-p[0])
 const slope1=(n[axis]-a[axis])/(n[0]-a[0])
 if(u>1)return b[axis]+(d-b[0])*slope1
 return mix(a[axis],b[axis],u*u*(3-2*u))+u*(1-u)*length*((1-u)*slope0-u*slope1)
}
export function flight(gun,d){
 if(gun.arc)return interpolate(gun,d,1)
 // Smooth empirical drag fit where no usable time of flight table survives
 // in the local dataset. Not a substitute for a ship's original range book.
 const atten=Math.max(.7,850/gun.velocity)
 return d/gun.velocity*(1+.000024*d*atten+.00000000038*d*d)
}
export function elevate(gun,d){
 if(gun.arc)return Math.min(gun.max,interpolate(gun,d,2))*DEG
 const progress=clamp(d/gun.range)
 const base=Math.atan2(9.81*flight(gun,d)**2*.5,Math.max(10,d))
 const maxBase=Math.atan2(9.81*flight(gun,gun.range)**2*.5,gun.range)
 return Math.min(gun.max*DEG,base+(gun.max*DEG-maxBase)*progress**2)
}
// Cubic flight with drag. Initial horizontal and vertical derivatives follow
// the barrel axis, endpoint and duration are the values saved with the shot.
export function shellAt(star,time,out={}){
 const r=star.muzzle,dt=star.time-star.start,u=clamp((time-star.start)/dt)
 const k=star.drag,v=u+u*(1-u)*k*(1-.53*u),d=1+k*(1-3.06*u+1.59*u*u)
 const h=star.arc
 out.x=mix(r.x,star.x,v);out.z=mix(r.z,star.z,v)
 out.y=mix(r.y,star.y,u)+h*u*(1-u)*(1-.112*u)
 out.vx=(star.x-r.x)*d/dt;out.vz=(star.z-r.z)*d/dt
 out.vy=((star.y-r.y)+h*(1-2.224*u+.336*u*u))/dt
 return out
}
// The shell still falls into the sea after passing the *bearing* of an
// airship. Invert shellAt at the estimated horizontal crossing range and
// find the least tabulated elevation which attains the requested height.
// If the battery cannot reach the elevation use its practical ceiling.
export function skySolution(arm,d,height,muzzle=11){
   const upper=arm.range-Math.max(216,.019*arm.range)
   const test=distance=>{
      const pitch=elevate(arm,distance)-Math.atan2(muzzle,distance),dt=flight(arm,distance)
      const k=clamp(arm.velocity*Math.cos(pitch)*dt/distance-1,-.05,.997)
      let a=0,b=1
      for(let j=0;j<17;j++){
         const u=(a+b)*.5
         if(distance*(u+u*(1-u)*k*(1-.53*u))<d)a=u
         else b=u
      }
      const u=(a+b)*.5
      const h=muzzle*(1-u)+((1+k)*distance*Math.tan(pitch)+muzzle)*u*(1-u)*(1-.112*u)
      return {distance,height:h,dt:dt*u}
   }
   if(d>=upper)return test(upper)
   let lo=d,hi=upper,q=test(hi)
   if(q.height<height)return q
   for(let i=0;i<17;i++){
     const mid=(lo+hi)/2
     q=test(mid)
     if(q.height<height)lo=mid
     else hi=mid
   }
   return q
}
