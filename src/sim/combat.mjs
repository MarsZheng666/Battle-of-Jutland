import {arc,mix,smooth,range,bearing,seed,DEG,TAU,lastWhere} from './geo.mjs'
import {sample}from './tracks.mjs'
import {airshipAltitude}from './witnesses.mjs'
import {flight,skySolution}from './ballistics.mjs'
import {align,paired,buildPaths,initialiseControl}from './fire-control.mjs'
export {battery}from '../../data/ordnance.mjs'
export {flight,shellAt,elevate}from './ballistics.mjs'
const torpedoTypes=['torpedo','scuttle','capsize','magazine']
const hitTypes=['lost','disable','turret','hit','flood','steer','fire']
function findPair(ship,to,time,arm){
 const A=sample(ship.track,time)
 let dt=flight(arm,range(A,sample(to.track,time)))
 for(let k=0;k<3;k++)dt=flight(arm,range(A,sample(to.track,time+dt)))
 return [A,sample(to.track,time+dt),dt]
}
function airPair(a,to,t,dt,arm){
   let point,solution
   for(let i=0;i<5;i++){
      point=sample(to.track,t+dt)
      solution=skySolution(arm,range(a,point),airshipAltitude(t+dt))
      dt=solution.dt
   }
   return [point,solution]
}
function bindHit(f,d,ships){
 const a=ships[f.from],target=ships[d.ship]
 let start=d.time
 for(let j=0;j<4;j++)start=d.time-flight(f.secondary?a.sideGun:a.gun,range(sample(a.track,start),sample(target.track,d.time)))
 return {start,f,d}
}
import {passingShips}from './crossing.mjs'
// GE172 and D330 describe a non-detonating shell through the destroyer's
// bridge screens. Extend the turret-to-screen ray to the water outside
// both hulls. The bearing compensates for one tube's offset from the
// turret centre. The shell is never bound to an explosive impact.
function throughScreen(a,b,g,to,side){
 const forward=(p,x)=>({x:p.x+Math.sin(p.bearing)*x,z:p.z-Math.cos(p.bearing)*x})
 const axis=forward(a,g.x),point=forward(b,to.plan.bridge)
 point.x+=Math.cos(b.bearing)*to.plan.w*.787
 point.z+=Math.sin(b.bearing)*to.plan.w*.787
 const az=bearing(axis,point)-Math.asin(side*g.separation/range(axis,point))
 return {x:axis.x+Math.sin(az)*1520,z:axis.z-Math.cos(az)*1520,y:0}
}
function cluster(v,screen){
 const {time:t,from,to,window}=v
 const arm=window.secondary?from.sideGun:from.gun
 let [a,b,dt]=findPair(from,to,t,arm)
 let air
 if(to.airship){
    [b,air]=airPair(a,to,t,dt,arm)
    dt=air.dt
 }
 // A dispatch can record a check at extreme range: generate water impacts
 // without inventing a hit or displacing the distant target. WAR1, D15.
 if(window.aim==='short'&&!v.hit){
    const intent=Math.min(range(a,b)-Math.max(290,from.plan.h*1.9+to.plan.h+range(a,b)*.016),arm.range*.945)
    dt=flight(arm,intent)
    const q=sample(to.track,t+dt),k=intent/range(a,q)
    b={...q,x:mix(a.x,q.x,k),z:mix(a.z,q.z,k)}
 }
 // Salvo scatter belongs to one engagement. Adding an earlier dispatch
 // must not silently change later impacts or whether a gun can bear.
 const id=(from.serial*4999+window.start*17+v.ordinal*103+to.serial*97)%100000+7,h=v.hit,hdg=bearing(a,b),side=Math.sin(hdg-b.bearing)
 const longAxisX=Math.sin(b.bearing),longAxisZ=-Math.cos(b.bearing)
 const stars=[],calibre=arm.calibre||from.spec.calibre,ao=to.spec.length*.5,ac=to.spec.beam*.5
 const dist=range(a,b)
 if(dist>arm.range+from.plan.h||(!h&&t+dt>to.lossAt))return null
 const limit=window.salvo?.[v.ordinal]??Infinity
 const farPoint=d=>({x:a.x+Math.sin(hdg)*d,z:a.z-Math.cos(hdg)*d})
 const close=window.aim==='screens'
 const blocked=close?null:screen(a,air?farPoint(arm.range):b,t,air?flight(arm,arm.range):dt,from,to)
 for(const [j,gun]of from.mounts.entries()){
    if(stars.length>=limit)break
    if(!!gun.arm!==!!window.secondary)continue
    if(window.stations&&!window.stations.includes(gun.part.name))continue
    const delta=seed(id*113+j*7.3)
    const damage=v.hits?.[stars.length]||(!stars.length?h:null),hit=!!damage
    const start=t+(window.secondary?stars.length:j)*.086
    let u=(seed(id*7.315+j*3.5)-.5)*(ao*1.73+Math.min(175,dist*.013))
    let w=(delta-.5)*(.017*dist+59)
    const part=hit&&damage.kind==='turret'&&damage.disabled.length===1?to.mountByName[damage.disabled[0].replace(/[左右]炮$/,'')]?.part:null
    if(hit){
      u=part?part.x:ao*damage.at;w=part?part.z-ac*.104*Math.sign(side):(damage.style==='waterline'?.94:.21)*ac*-Math.sign(side)
    }else if(Math.abs(w)<ac+8&&Math.abs(u)<ao+17)w=Math.sign(w||1)*(ac+10+19*seed(id*1.7+j))
    if(hit&&damage.style==='barbette')w=-to.mountByName.X.part.w*.491
    const y=hit&&damage.style==='barbette'?to.plan.side+.305:part?part.rim+(part.secondary?0:.827)*part.h:hit?damage.style==='waterline'?0:to.plan.side:0
    const proposal={x:b.x+u*longAxisX-w*longAxisZ,z:b.z+u*longAxisZ+w*longAxisX,y,time:hit?h.time:t+dt,start,hit,id:j,
      side:gun.part.barrels===1?0:(v.ordinal+j)%2?1:-1}
    if(air){
       // No verified hit on L 11. Allow for lee drift and plotting error;
       // the impact point must not sit directly below the air target.
       const distance=air.distance-29-162*delta
       const error=(seed(id+4.22*j)>.5?1:-1)*(109+61*seed(id*1.618+j))/dist
       proposal.x=a.x+Math.sin(hdg+error)*distance
       proposal.z=a.z-Math.cos(hdg+error)*distance
    }
    if(close){
       proposal.side=1
       Object.assign(proposal,throughScreen(a,sample(to.track,t),gun.part,to,proposal.side))
       dt=flight(arm,range(a,proposal))
    }
    const star=align(from,gun,proposal,window,close?screen(a,proposal,t,dt,from,to):blocked)
    if(star)stars.push(star)
 }
 if(!stars.length)return null
 // Unspecified salvoes represent alternating half-salvo fire. A dispatch
 // total or firing log may justify additional rounds on the same bearing.
 if(window.paired&&limit>stars.length){
    const slots=stars.length
    for(let k=0;k<slots&&stars.length<limit;k++){
       const j=(k+v.ordinal)%slots
       const other=paired(from,stars[j],blocked,to,(j+v.ordinal)%2?1:-1)
       if(other)stars.push(other)
    }
    stars.sort((a,b)=>a.start-b.start)
 }
 const time=stars[0].start
 return {...v,time,a,b,arm,calibre,dt,stars,hdg}
}
function firingTimes(f,special,from){
 if(f.aim==='screens')return [{time:f.start}]
 // Twin mounts fire one gun per half-salvo. Bound the shorter interval
 // only when a dispatch supplies the number of salvoes (e.g. D101).
 const half=f.count&&!f.secondary&&from.plan.tors.every(t=>t.barrels===2)
 const cycle=(f.secondary?from.sideGun:from.gun).cycle*(half?.67:1)
 // A (McCartney), citing Staff and the German report, records thirteen
 // salvos. Their exact timing and the allocation of the hits are uncertain.
 const opening=f.start===56880
 const von=f.from==='vondertann'&&f.to==='indefatigable'
 const initial=opening&&f.from==='lion'?4:opening&&f.from==='lutzow'?.65:seed(from.serial+f.start)*5.7
 const first=f.start+initial
 const times=[...special].sort((a,b)=>a.time-b.time)
 if(f.count&&!times.length){
   const period=Math.min(Math.max(cycle,(f.end-first)/(f.count+.058)),cycle*3.62)
   for(let i=0;i<f.count;i++)times.push({time:first+i*period})
 }else if(f.count&&times.length){
   // A known salvo count can constrain an engagement even if strikes
   // are plotted within it. Keep the fixed impact times, fit the others.
   const period=(f.end-first)/Math.max(.001,f.count)
   for(let k=0;times.length<f.count&&k<15;k++){
      for(let j=0;j<f.count&&times.length<f.count;j++){
         const time=first+(j+k/15)*period
         if(times.every(v=>Math.abs(time-v.time)>=cycle*.73))times.push({time})
      }
   }
 }else if(von){
    const n=13-times.length
    const last=times[0]?.time||f.end
    for(let i=0;i<n;i++){
       const q=i/n
       times.push({time:mix(first,last,q+.116*q*(1-q))})
    }
 }else{
    for(let time=first;time<f.end-.1;time+=cycle*(.85+seed(from.serial+time)*.51)){
       if(special.every(v=>Math.abs(time-v.time)>cycle*.75))times.push({time})
    }
 }
 return times.sort((a,b)=>a.time-b.time)
}

import {solveTorpedo}from './torpedo.mjs'
export {torpedoAt}from './torpedo.mjs'
export class Combat{
 constructor(db,ships){
   this.ships=ships
   this.torpedoes=db.torpedoes.map((f,i)=>solveTorpedo(f,ships[f.from],ships[f.to],i))
   for(const shot of this.torpedoes){
     const from=ships[shot.from],to=ships[shot.to]
     ;(from.releases??=[]).push(shot)
     if(shot.result==='hit')(to.strikes??=new Map()).set(shot.time,shot)
   }
   for(const ship of Object.values(ships))ship.releases?.sort((a,b)=>a.start-b.start)
   this.salvos=[]
   for(const ship of Object.values(ships))initialiseControl(ship)
   const bound=new Map()
   for(const d of db.damage){
     if(!hitTypes.includes(d.kind)||torpedoTypes.includes(d.style)||['adrift','bow','flood'].includes(d.style)||['v4','lion'].includes(d.ship)&&d.kind==='fire'||this.torpedoes.some(f=>f.to===d.ship&&f.time===d.time))continue
     const options=db.gunfire.filter(f=>f.to===d.ship&&f.start<=d.time&&f.end>=d.time-48)
       .map(f=>bindHit(f,d,ships)).filter(x=>x.start>=x.f.start&&x.start<=x.f.end)
     if(options.length){
       // The model binds a visible splash/strike to a plausible gun, not a
       // historical attribution. D193, D200, D218 limit the attacking groups.
       const prefer=d.shooter||{
         barham:'derfflinger',


         vondertann:({58140:'barham',58800:'tiger',58980:'tiger',69540:'revenge'})[d.time],
         malaya:({62400:'konig',62700:'markgraf',62820:'grosserkurfurst',63000:'kronprinz'})[d.time],
         lion:'lutzow',queenmary:'derfflinger',invincible:'derfflinger',defence:'lutzow',wiesbaden:'invincible',blackprince:'thuringen',warspite:d.kind==='hit'&&d.time<64800?'seydlitz':'grosserkurfurst'
       }[d.ship]
       const best=options.find(({f})=>f.from===prefer)||options[0]
       if(!bound.has(best.f))bound.set(best.f,[])
       const other=bound.get(best.f).find(v=>v.hit.time===d.time)
       // Same reported minute can contain two strikes on one ship. Their
       // assignment to one volley is an explicit reconstruction in the notes.
       if(other)other.hits.push(d)
       else bound.get(best.f).push({time:best.start,hit:d,hits:[d]})
     }
   }
   const pending=[]
   for(const f of db.gunfire){
      const from=ships[f.from],to=ships[f.to]
      const times=firingTimes(f,bound.get(f)||[],from)
      for(const [ordinal,v]of times.entries()){
        if(v.time>=from.lossAt||v.time>=to.lossAt&&!v.hit)continue
        pending.push({...v,from,to,window:f,ordinal})
      }
   }
   pending.sort((a,b)=>a.time-b.time)
   const screen=passingShips(Object.values(ships).filter(s=>!s.visitor))
   for(const [id,v]of pending.entries()){
      const shot=cluster({...v,id},screen)
      if(!shot)continue
      this.salvos.push(shot);shot.from.salvos.push(shot)
   }
   for(const s of Object.values(ships))buildPaths(s)


   this.salvos.sort((a,b)=>a.time-b.time)
   for(let s of Object.values(ships))s.salvos.sort((a,b)=>a.time-b.time)
 }
 active(t,back=59,ahead=0){
   return this.salvos.slice(lastWhere(this.salvos,'time',t-back)+1,lastWhere(this.salvos,'time',t+ahead)+1)
 }
 target(s,t){
   const i=lastWhere(s.salvos,'time',t)
   const prev=s.salvos[i],next=s.salvos[i+1]
   if(!next&&!prev)return null
   if(prev&&t-prev.time<8)return prev
   if(next&&next.time-t<=47)return next
   if(prev&&t-prev.time<=47)return prev
   return null
 }
}
