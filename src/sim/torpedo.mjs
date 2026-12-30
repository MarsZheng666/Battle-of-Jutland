import {KNOT,DEG,clamp,bearing,range,arc}from './geo.mjs'
import {sample}from './tracks.mjs'
import {hullPoint}from '../models/hull.mjs'
// Straight-running torpedoes only. After firing, heading and speed stay fixed.
// Misses use *only* information available at release. Lead is based on the
// current target velocity. Dispersion in degrees is a labelled reconstruction.
const offset=(p,fwd,stbd)=>({
 ...p,x:p.x+Math.sin(p.bearing)*fwd+Math.cos(p.bearing)*stbd,
 z:p.z-Math.cos(p.bearing)*fwd+Math.sin(p.bearing)*stbd
})
const side=(p,q)=>Math.sin(bearing(p,q)-p.bearing)>0?1:-1
function release(ship,t,q,slot){
 const p=sample(ship.track,t)
 const sign=side(p,q)
 const trainable=ship.plan.banks.filter(b=>!b.fixed&&(!b.z||Math.sign(b.z)===sign))
 const bank=trainable[slot]??trainable[0]
 const angle=arc(bearing(p,q)-p.bearing)
 const aim=bank?bank.x+Math.cos(angle)*bank.length*.5:.08*ship.plan.h
 // Local launch station projected to the gunwale. Cruiser submerged tubes
 // start at the hull rather than the deck; the underwater arm is not drawn.
 const launch=offset(p,aim,hullPoint(ship.plan,aim,0,sign)[2])
 launch.bank=bank?.number??null
 return launch
}
export function torpedoAt(torp,t){
 const r=clamp(t-torp.start,0,torp.finish-torp.start)*torp.speedMS
 return {x:torp.origin.x+Math.sin(torp.heading)*r,z:torp.origin.z-Math.cos(torp.heading)*r}
}
function solveMiss(f,a,b){
 const start=f.time,speedMS=f.speed*KNOT,finish=start+f.range/speedMS
 const target=sample(b.track,start)
 const origin=release(a,start,target,f.slot),direct=bearing(origin,target)
 const across=target.vx*Math.cos(direct)+target.vz*Math.sin(direct)
 const lead=Math.asin(clamp(across/speedMS,-.94,.94))
 const baseline=f.launch==='abeam'?origin.bearing+side(origin,target)*Math.PI*.5:direct+lead
 const heading=baseline+DEG*(f.bias||0)
 const output={...f,start,origin,heading,finish,time:finish,speedMS,length:f.range}
 return {...output,end:torpedoAt(output,finish)}
}
function solveHit(f,a,b){
 const t=f.time
 const damage=b.damage.find(d=>d.time===t||d.time===t-f.delay)
 const x=(f.at??damage?.at??0)*b.plan.h
 const target=sample(b.track,t)
 const speedMS=f.speed*KNOT
 const point=sign=>offset(target,x,hullPoint(b.plan,x,0,sign)[2])
 let end=target,sign=0,dt
 for(let k=0;k<3;k++){
    const err=duration=>range(release(a,t-duration,end,f.slot),end)-duration*speedMS
    // Multiple intercepts can exist when a ship is faster than its weapon.
    // Bracket the shortest time of flight, then polish by bisection.
    for(dt=0;dt<=f.range/speedMS+1&&err(dt)>0;dt+=.5){}
    let hi=Math.min(dt,f.range/speedMS),lo=Math.max(0,hi-1.5)
    for(let i=0;i<22;i++){
       const m=(lo+hi)*.5
       if(err(m)>0)lo=m;else hi=m
    }
    dt=hi
    sign=side(target,sample(a.track,t-dt))
    end=point(sign)
 }
 const start=t-dt,origin=release(a,start,end,f.slot)
 const heading=bearing(origin,end),length=range(origin,end)
 if(Math.abs(length-dt*speedMS)>1)throw Error(f.from+' → '+f.to+' 雷击条件超限')
 return {...f,origin,heading,start,end,speedMS,length,finish:t,sign}
}
export function solveTorpedo(f,a,b,id){
 const q=f.result==='hit'?solveHit(f,a,b):solveMiss(f,a,b)
 return {...q,id,mount:q.origin.bank,launchRange:range(q.origin,sample(b.track,q.start)),
   relative:arc(q.heading-q.origin.bearing)/DEG}
}