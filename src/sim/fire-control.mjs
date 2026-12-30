import {setupMount,clearToTrain}from './training.mjs'
import {Vector3,Quaternion,Euler}from 'three'
import {emplacement,trainLimits}from '../models/gunnery.mjs'
import {sample}from './tracks.mjs'
import {weather,seakeeping}from './weather.mjs'
import {damageState}from './damage.mjs'
import {flight,elevate}from './ballistics.mjs'
import {arc,bearing,clamp,mix,range,lastWhere,smooth,DEG,TAU}from './geo.mjs'
const A=new Vector3(),B=new Vector3(),local=new Vector3(),aim=new Vector3()
const rot=new Quaternion(),inverse=new Quaternion(),euler=new Euler()
const rise=1.14
export function initialiseControl(s){
 s.mounts=s.plan.tors.map((gun,index)=>{
    const part=emplacement(s.plan,gun)
    const fail=s.damage.find(d=>d.disabled.includes(part.name)||d.kind==='abandon'||d.kind==='lost')
    return setupMount(s.plan,part,fail?.time??Infinity,index)
 })
 s.mountByName=Object.fromEntries(s.mounts.map(g=>[g.part.name,g]))
}
// A trapezoidal velocity profile with finite acceleration and a 12% ramp.
function eased(t){
 const u=.12
 return t<=u?t*t/(2*u*(1-u)):t>=1-u?1-(1-t)**2/(2*u*(1-u)):(t-u*.5)/(1-u)
}
function required(g,a,b){
 return rise*Math.max(Math.abs(b.angle-a.angle)/(g.train*DEG),Math.abs(b.tilt-a.tilt)/(g.raise*DEG))
}
function neutral(gun,time){
 return {angle:gun.home,tilt:1.6*DEG,time}
}
function canMove(s,gun,key){
 const prev=gun.shots.at(-1)
 if(!prev)return true
 return key.time-prev.time>=Math.max(3.8,s.gun.cycle*.38,required(s.gun,prev,key)+.24)
}
export function buildPaths(s){
 for(const gun of s.mounts){
    if(!gun.shots.length)continue
    const n=neutral(gun,0),axis=gun.axis
    let before=null
    for(const shot of gun.shots){
       const dt=Math.max(15,required(s.gun,n,shot)+6)
       if(!before)axis.push(neutral(gun,shot.time-dt))
       else{
          const reset=Math.max(15,required(s.gun,before,n)+6)
          if(before.time+reset+48<shot.time-dt){
             axis.push({...before,time:before.time+6},neutral(gun,before.time+reset+6),neutral(gun,shot.time-dt))
          }else if(shot.time-before.time>102){
             const travel=required(s.gun,before,shot)+2
             if(travel+42<shot.time-before.time)axis.push({...before,time:shot.time-travel-16})
          }
       }
       axis.push(shot,{...shot,time:shot.time+.24})
       before=shot
    }
    const end=Math.max(before.time+4,before.windowEnd+4)
    axis.push({...before,time:end},neutral(gun,end+Math.max(19,required(s.gun,before,n)+4)))
 }
}
export function gunPose(s,g,t){
 const gun=s.mountByName[g.name],axis=gun?.axis
 if(!axis?.length)return {angle:gun?.home??g.home,tilt:1.6*DEG,kick:0}
 const when=Math.min(gun.halt,t),i=lastWhere(axis,'time',when)
 if(i<0||i>=axis.length-1)return {angle:gun?.home??g.home,tilt:1.6*DEG,kick:0}
 const a=axis[i],b=axis[i+1],v=eased((when-a.time)/(b.time-a.time))
 const angle=mix(a.angle,b.angle,v),tilt=mix(a.tilt,b.tilt,v)
 const last=gun.shots[lastWhere(gun.shots,'time',t)],age=t-(last?.time??-Infinity)
 const kick=age<2.28?smooth(0,.146,age)*(1-smooth(.26,2.28,age))*(s.spec.calibre*.002714):0
 return {angle,tilt,kick}
}
function prepare(s,t){
 const q=sample(s.track,t,{serial:s.serial})
 seakeeping(s,q,t,weather(t,q.x,q.z))
 damageState(s,t,q)
 rot.setFromEuler(euler.set(q.roll+q.list,Math.PI*.5-q.bearing,q.pitch+q.trim,'YZX'))
 inverse.copy(rot).invert()
 A.set(q.x,q.heave-q.sink,q.z)
 return q
}
// Solve for one physical tube. Every origin includes the turret's azimuth,
// the rotating trunnion, separation of paired tubes and the ship's attitude.
export function align(s,gun,star,window){
 const g=gun.part,t=star.start
 if(t>=gun.halt||t>=window.end+.01)return null
 const q=prepare(s,t)
 const side=star.side*g.separation
 let yaw=arc(bearing(q,star)-q.bearing),tilt=.02,dt,pitch,azimuth,d
 for(let i=0;i<4;i++){
    const reach=g.pivot+(g.length+.066*g.k)*Math.cos(tilt)
    const x=g.x+reach*Math.cos(yaw)-side*Math.sin(yaw),z=g.z+reach*Math.sin(yaw)+side*Math.cos(yaw)
    B.set(x,g.rim+g.pitchY+(g.length+.066*g.k)*Math.sin(tilt),z).applyQuaternion(rot).add(A)
    d=range(B,star)
    if(d<26||d>s.gun.range+15)return null
    dt=star.hit?star.time-t:flight(s.gun,d)
    if(dt<.05)return null
    pitch=elevate(s.gun,d)+Math.atan2(star.y-B.y,d)
    azimuth=bearing(B,star)
    aim.set(Math.sin(azimuth)*Math.cos(pitch),Math.sin(pitch),-Math.cos(azimuth)*Math.cos(pitch))
    local.copy(aim).applyQuaternion(inverse)
    yaw=Math.atan2(local.z,local.x);tilt=Math.asin(clamp(local.y,-1,1))
 }
 if(!trainLimits(g,s.plan,yaw).fire||tilt<-.0874||tilt>s.gun.max*DEG+.002)return null
 const angle=gun.around+arc(yaw-gun.around)
 const key={time:t,angle,tilt,windowEnd:window.end}
 if(!canMove(s,gun,key)||!clearToTrain(gun,key))return null
 const length=d/(dt*s.gun.velocity)
 const speed=s.gun.velocity*Math.cos(pitch)
 const drag=clamp(speed*dt/d-1,-.05,.997)
 // A single simultaneous save point drives muzzle flash, recoil, projectile,
 // splash, target effect and delayed stereo propagation.
 Object.assign(star,{mount:g.name,index:gun.index,muzzle:{x:B.x,y:B.y,z:B.z},time:t+dt,azimuth,pitch,drag,
   arc:(1+drag)*d*Math.tan(pitch)-(star.y-B.y),angle,tilt})
 gun.shots.push(key)
 return star
}