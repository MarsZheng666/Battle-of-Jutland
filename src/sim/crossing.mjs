import {sample}from './tracks.mjs'
import {shellAt}from './ballistics.mjs'
import {clamp}from './geo.mjs'
import {deck,hullPoint}from '../models/hull.mjs'
// Prevent a *suggested* round from traversing an unrelated moving hull.
// Reconstructing the salvo display is done once, before playback. This
// geometric check gives no information to the commander or the fire-control
// solution. Event times and recorded results never depend on the camera.
const q={},p={}
function intersects(s,r){
 const dx=r.x-r.muzzle.x,dz=r.z-r.muzzle.z,dt=r.time-r.start
 let f=.5
 // Project toward the instant the shell passes abreast of this ship.
 for(let j=0;j<5;j++){
    const t=r.start+f*dt
    shellAt(r,t,p);sample(s.track,t,q)
    const denom=(p.vx-q.vx)*dx+(p.vz-q.vz)*dz
    const g=clamp(f+((q.x-p.x)*dx+(q.z-p.z)*dz)/(dt*denom))
    if(Math.abs(g-f)<.00002)break
    f=g
 }
 const mid=r.start+f*dt,plan=s.plan
 shellAt(r,mid,p);sample(s.track,mid,q)
 if((p.x-q.x)**2+(p.z-q.z)**2>(plan.h+6)**2)return false
 const speed=Math.hypot(p.vx,p.vz),span=(plan.h+7)/speed
 const end=Math.min(r.time,mid+span)
 for(let t=Math.max(r.start,mid-span);t<=end;t+=1.71/speed){
    shellAt(r,t,p)
    if(p.y>23)continue
    sample(s.track,t,q)
    const sn=Math.sin(q.bearing),cs=Math.cos(q.bearing)
    const x=(p.x-q.x)*sn-(p.z-q.z)*cs
    if(Math.abs(x)>=plan.h+1)continue
    const z=(p.x-q.x)*cs+(p.z-q.z)*sn
    const y=deck(plan,x),h=Math.min(y-.12,Math.max(0,p.y))
    if(p.y>y+3.08)continue
    if(Math.abs(z)<hullPoint(plan,x,h,1)[2]+.9)return true
 }
 return false
}
export function passingShips(fleet){
 const candidates=[],coarse=fleet.map(s=>({s,pt:{}}))
 let stamp=-Infinity
 return function screen(a,b,t,dt,from,to){
    const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)
    const sn=dx/L,cs=dz/L
    if(t<stamp||t>stamp+17){
       stamp=t
       for(const o of coarse)sample(o.s.track,t+9,o.pt)
    }
    const radius=490+(dt+10)*20
    candidates.length=0
    for(const {s,pt}of coarse){
       if(s===from||s===to||t>s.lossAt+(s.loss?.duration??0))continue
       const x=pt.x-a.x,z=pt.z-a.z
       if(Math.abs(x*cs-z*sn)>radius)continue
       const u=x*sn+z*cs
       if(u>=-radius&&u<=L+radius)candidates.push(s)
    }
    return r=>{
       for(const s of candidates)if(intersects(s,r))return s
    }
 }
}