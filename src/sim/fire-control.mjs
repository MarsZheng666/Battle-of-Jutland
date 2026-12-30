import {caseStations}from '../models/batteries.mjs'
import {caseBattery}from '../../data/ordnance.mjs'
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
    const damage=s.damage.filter(d=>d.disabled.includes(part.name)||d.kind==='abandon'||d.kind==='lost')
    const fail=damage.find(d=>!d.recover)
    const g=setupMount(s.plan,part,fail?.time??Infinity,index)
    g.repairs=damage.filter(d=>d.recover)
    return g
 })
 if(s.windows.some(v=>v.secondary)){
   s.sideGun=caseBattery(s.spec)
   for(const part of caseStations(s.plan)){
     const fail=s.damage.find(d=>d.kind==='abandon'||d.kind==='lost'||d.disabled.includes(part.name))
     const g=setupMount(s.plan,part,fail?.time??Infinity,s.mounts.length)
     g.repairs=[];g.arm=part.upperTower?caseBattery(s.spec,true):s.sideGun;s.mounts.push(g)
   }
 }
 s.mountByName=Object.fromEntries(s.mounts.map(g=>[g.part.name,g]))
}
// A trapezoidal velocity profile with finite acceleration and a 12% ramp.
function eased(t){
 const u=.12
 return t<=u?t*t/(2*u*(1-u)):t>=1-u?1-(1-t)**2/(2*u*(1-u)):(t-u*.5)/(1-u)
}
function segment(g,a,b){
 return rise*Math.max(Math.abs(b.angle-a.angle)/(g.train*DEG),Math.abs(b.tilt-a.tilt)/(g.raise*DEG))
}
// Keep the muzzle above the opposite wing turret while crossing the waist.
// Training and elevation are bounded independently. No extra historical
// shots or artificial jumps are introduced by the intermediate attitudes.
function over(gun,a,b){
 if(a.lower!==b.lower&&(a.lower||b.lower)){
    const key=a.lower?a:b
    return [{angle:key.angle,tilt:1.6*DEG}]
 }
 if(!gun.overWing)return []
 const broad=gun.overWing!=='Invincible'
 const u=broad?(gun.part.z<0?[-248,-191]:[-72,-14]):gun.part.z<0?[-265,-214]:[-85,-34]
 const da=a.angle/DEG,db=b.angle/DEG
 if(Math.max(da,db)<=u[0]||Math.min(da,db)>=u[1])return []
 return (db>da?u:u.reverse()).filter(i=>i>Math.min(da,db)&&i<Math.max(da,db))
   .map(i=>({angle:i*DEG,tilt:13.48*DEG}))
}
function required(g,a,b,gun){
 let cost=0,p=a
 if(gun.overWing||a.lower||b.lower)for(const q of over(gun,a,b)){cost+=segment(g,p,q);p=q}
 return cost+segment(g,p,b)
}
function insertClearance(g,gun){
 if(!gun.overWing&&!gun.shots.some(s=>s.lower))return
 const route=gun.axis,points=[route[0]]
 for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],via=over(gun,a,b)
    if(via.length){
      const scale=(b.time-a.time)/required(g,a,b,gun)
      for(const q of via){
        const p=points.at(-1)
        q.time=p.time+segment(g,p,q)*scale
        points.push(q)
      }
    }
    points.push(b)
 }
 gun.axis=points
}
function neutral(gun,time){
 return {angle:gun.home,tilt:1.6*DEG,time}
}
function canMove(s,gun,key){
 const prev=gun.shots.at(-1)
 if(!prev)return true
 let work=key.time-prev.time
 // The current repair pose is pinned to the last shot. There is no
 // training credit for the interval from that shot to the damage.
 for(const d of gun.repairs)if(d.time>prev.time&&key.time>=d.recover)work=Math.min(work,key.time-d.recover)
 return work>=Math.max(3.8,(gun.arm||s.gun).cycle*.38,required(gun.arm||s.gun,prev,key,gun)+.24)
}
export function buildPaths(s){
 for(const gun of s.mounts){
    if(!gun.shots.length)continue
    const n=neutral(gun,0),axis=gun.axis
    let before=null
    for(const shot of gun.shots){
       const dt=Math.max(15,required(gun.arm||s.gun,n,shot,gun)+6)
       if(!before)axis.push(neutral(gun,shot.time-dt))
       else if(gun.repairs.some(d=>d.time>before.time&&d.recover<=shot.time)){
          // A temporary stoppage keeps the last firing solution until the
          // crew releases the mount. No return through neutral during repair.
          const d=gun.repairs.findLast(d=>d.time>before.time&&d.recover<=shot.time)
          axis.push({...before,time:d.recover})
          const travel=required(gun.arm||s.gun,before,shot,gun)+2
          if(shot.time-travel>d.recover+8)axis.push({...before,time:shot.time-travel})
       }else{
          const reset=Math.max(15,required(gun.arm||s.gun,before,n,gun)+6)
          if(before.time+reset+48<shot.time-dt){
             axis.push({...before,time:before.time+6},neutral(gun,before.time+reset+6),neutral(gun,shot.time-dt))
          }else if(shot.time-before.time>102){
             const travel=required(gun.arm||s.gun,before,shot,gun)+2
             if(travel+42<shot.time-before.time)axis.push({...before,time:shot.time-travel-16})
          }
       }
       axis.push(shot,{...shot,time:shot.time+.24})
       before=shot
    }
    const end=Math.max(before.time+4,before.windowEnd+4,...gun.repairs.filter(d=>d.time>before.time).map(d=>d.recover))
    axis.push({...before,time:end},neutral(gun,end+Math.max(19,required(gun.arm||s.gun,before,n,gun)+4)))
    insertClearance(gun.arm||s.gun,gun)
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
 const kick=age<2.28?smooth(0,.146,age)*(1-smooth(.26,2.28,age))*(gun.arm?.kick??s.spec.calibre*.002714):0
 return {angle,tilt,kick,side:last?.side??0}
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
export function align(s,gun,star,window,blocked){
 const g=gun.part,arm=gun.arm||s.gun,t=star.start
 if(t>=gun.halt||t>=window.end+.01||gun.repairs.some(d=>t>=d.time&&t<d.recover))return null
 const q=prepare(s,t)
 // A single-gun outage does not halt its twin. D392 records Tiger A-right.
 const right=q.disabled.includes(g.name+'右炮'),left=q.disabled.includes(g.name+'左炮')
 if(right&&left)return null
 if(right||left)star.side=right?-1:1
 const side=star.side*g.separation
 let yaw=arc(bearing(q,star)-q.bearing),tilt=.02,dt,pitch,azimuth,d
 for(let i=0;i<4;i++){
    const reach=g.pivot+(g.length+.066*g.k)*Math.cos(tilt)
    const x=g.x+reach*Math.cos(yaw)-side*Math.sin(yaw),z=g.z+reach*Math.sin(yaw)+side*Math.cos(yaw)
    B.set(x,g.rim+g.pitchY+(g.length+.066*g.k)*Math.sin(tilt),z).applyQuaternion(rot).add(A)
    d=range(B,star)
    if(d<26||d>arm.range+15)return null
    dt=star.hit?star.time-t:flight(arm,d)
    if(dt<.05)return null
    pitch=elevate(arm,d)+Math.atan2(star.y-B.y,d)
    azimuth=bearing(B,star)
    aim.set(Math.sin(azimuth)*Math.cos(pitch),Math.sin(pitch),-Math.cos(azimuth)*Math.cos(pitch))
    local.copy(aim).applyQuaternion(inverse)
    yaw=Math.atan2(local.z,local.x);tilt=Math.asin(clamp(local.y,-1,1))
 }
 if(!trainLimits(g,s.plan,yaw).fire||tilt<-.0874||tilt>arm.max*DEG+.002)return null
 const angle=gun.around+arc(yaw-gun.around)
 const key={time:t,angle,tilt,windowEnd:window.end,side:star.side,lower:window.aim==='screens'}
 if(!canMove(s,gun,key)||!clearToTrain(gun,key))return null
 const length=d/(dt*arm.velocity)
 const speed=arm.velocity*Math.cos(pitch)
 const drag=clamp(speed*dt/d-1,-.05,.997)
 // A single simultaneous save point drives muzzle flash, recoil, projectile,
 // splash, target effect and delayed stereo propagation.
 Object.assign(star,{mount:g.name,index:gun.index,muzzle:{x:B.x,y:B.y,z:B.z},time:t+dt,azimuth,pitch,drag,
   arc:(1+drag)*d*Math.tan(pitch)-(star.y-B.y),angle,tilt})
 if(blocked(star))return null
 gun.shots.push(key)
 return star
}

// A salvo may include both guns on a twin mounting. The companion round
// shares the firing instant, rotation and bore elevation. Its independent
// muzzle and small velocity dispersion produce a separate splash. A hit is
// never inserted here. The target and the screen retain physical clearance.
export function paired(s,star,blocked,target,sign){
 const gun=s.mounts[star.index],g=gun.part,arm=gun.arm||s.gun,t=star.start
 if(g.barrels!==2||!star.side)return null
 const key=gun.shots.at(-1),before=gun.shots.at(-2)
 if(!key||key.time!==t||before&&t-before.time<arm.cycle*.60)return null
 const q=prepare(s,t)
 if(q.disabled.includes(g.name+'右炮')||q.disabled.includes(g.name+'左炮'))return null
 const side=-star.side
 B.set(-Math.sin(star.angle),0,Math.cos(star.angle)).multiplyScalar(2*side*g.separation).applyQuaternion(rot)
 B.x+=star.muzzle.x;B.y+=star.muzzle.y;B.z+=star.muzzle.z
 const muzzle={x:B.x,y:B.y,z:B.z},r=range(star.muzzle,star)
 const dx=Math.sin(star.azimuth),dz=-Math.cos(star.azimuth)
 for(const dev of [sign,-sign,sign*1.75,-sign*1.75]){
    const d=r+dev*Math.min(146,Math.max(39,r*.008))
    if(d<40||d>arm.range+15)continue
    const dt=flight(arm,d),x=B.x+d*dx,z=B.z+d*dz,b=sample(target.track,t+dt)
    const u=(x-b.x)*Math.sin(b.bearing)-(z-b.z)*Math.cos(b.bearing)
    const w=(z-b.z)*Math.sin(b.bearing)+(x-b.x)*Math.cos(b.bearing)
    if(Math.abs(w)<target.spec.beam*.5+9&&Math.abs(u)<target.spec.length*.5+16)continue
    if(t+dt>target.lossAt)continue
    const drag=clamp(arm.velocity*Math.cos(star.pitch)*dt/d-1,-.05,.997)
    const arc=(1+drag)*d*Math.tan(star.pitch)+muzzle.y
    const companion={...star,muzzle,side,id:star.index+s.mounts.length,paired:true,hit:false,x,z,y:0,time:t+dt,arc,drag}
    if(blocked(companion))continue
    key.side=0
    return companion
 }
 return null
}
