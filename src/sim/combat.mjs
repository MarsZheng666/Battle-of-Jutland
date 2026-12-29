import {arc,clamp,mix,smooth,range,bearing,seed,KNOT,DEG,TAU,lastWhere} from './geo.mjs'
import {sample}from './tracks.mjs'
import {flight}from './ballistics.mjs'
import {align,buildPaths,initialiseControl}from './fire-control.mjs'
export {battery}from '../../data/ordnance.mjs'
export {flight,shellAt,elevate}from './ballistics.mjs'
const torpedoTypes=['torpedo','scuttle','capsize','magazine']
const hitTypes=['lost','disable','turret','hit','flood','steer','fire']
function findPair(ship,to,time){
 const A=sample(ship.track,time)
 let dt=flight(ship.gun,range(A,sample(to.track,time)))
 for(let k=0;k<3;k++)dt=flight(ship.gun,range(A,sample(to.track,time+dt)))
 return [A,sample(to.track,time+dt),dt]
}
function bindHit(f,d,ships){
 const a=ships[f.from],target=ships[d.ship]
 let start=d.time
 for(let j=0;j<4;j++)start=d.time-flight(a.gun,range(sample(a.track,start),sample(target.track,d.time)))
 return {start,f,d}
}
function cluster(v){
 const {time:t,from,to,window}=v,[a,b,dt]=findPair(from,to,t)
 const id=v.id+7,h=v.hit,hdg=bearing(a,b),side=Math.sin(hdg-b.bearing)
 const longAxisX=Math.sin(b.bearing),longAxisZ=-Math.cos(b.bearing)
 const stars=[],calibre=from.spec.calibre,ao=to.spec.length*.5,ac=to.spec.beam*.5
 const dist=range(a,b)
 if(dist>from.gun.range+from.plan.h||(!h&&t+dt>to.lossAt))return null
 for(const [j,gun]of from.mounts.entries()){
    const delta=seed(id*113+j*7.3)
    const hit=!!h&&!stars.length
    const start=t+j*.086
    let u=(seed(id*7.315+j*3.5)-.5)*(ao*1.73+Math.min(175,dist*.013))
    let w=(delta-.5)*(.017*dist+59)
    if(hit){
      u=ao*h.at;w=(h.style==='waterline'?.94:.21)*ac*-Math.sign(side)
    }else if(Math.abs(w)<ac+8&&Math.abs(u)<ao+17)w=Math.sign(w||1)*(ac+10+19*seed(id*1.7+j))
    const y=hit?h.style==='waterline'?0:to.plan.side:0
    const proposal={x:b.x+u*longAxisX-w*longAxisZ,z:b.z+u*longAxisZ+w*longAxisX,y,time:hit?h.time:t+dt,start,hit,id:j,
      side:gun.part.barrels===1?0:(v.ordinal+j)%2?1:-1}
    const star=align(from,gun,proposal,window)
    if(star)stars.push(star)
 }
 if(!stars.length)return null
 const time=stars[0].start
 return {...v,time,a,b,calibre,dt,stars,hdg}
}
function firingTimes(f,special,from){
 const cycle=from.gun.cycle
 // A (McCartney), citing Staff and the German report, records thirteen
 // salvos. Their exact timing and the allocation of the hits are uncertain.
 const opening=f.start===56880
 const von=opening&&f.from==='vondertann'&&f.to==='indefatigable'
 const initial=opening&&f.from==='lion'?4:opening&&f.from==='lutzow'?.65:seed(from.serial+f.start)*5.7
 const first=f.start+initial
 const times=[...special].sort((a,b)=>a.time-b.time)
 if(von){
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

function solveTorpedo(f,a,b,id){
 const target=sample(b.track,f.time),hit=f.result==='hit'
 const shift=hit?b.spec.length*(b.damage.find(e=>e.time===f.time)?.at||0)*.5:0
 const offset=hit?0:(id%2?1:-1)*(b.spec.beam*.5+104+seed(id)*160)
 const end={x:target.x+Math.sin(target.bearing)*shift+Math.cos(target.bearing)*offset,
   z:target.z-Math.cos(target.bearing)*shift+Math.sin(target.bearing)*offset}
 const speed=f.speed*KNOT
 // Search for the latest feasible solution. A fast destroyer may be faster than its projectile.
 const err=dt=>range(sample(a.track,f.time-dt),end)-dt*speed
 let dt=0
 for(;dt<=f.range/speed+1&&err(dt)>0;dt+=.5){}
 let hi=Math.min(dt,f.range/speed),lo=Math.max(0,hi-1.5)
 for(let i=0;i<21;i++){
   const m=(lo+hi)*.5
   if(err(m)>0)lo=m;else hi=m
 }
 const start=f.time-hi,origin=sample(a.track,start),length=range(origin,end)
 const heading=bearing(origin,end)
 if(hit&&Math.abs(length-hi*speed)>2)throw Error(f.from+' 雷击条件超限')
 return {...f,id,origin,heading,start,end,speedMS:speed,length:hit?length:f.range,finish:hit?f.time:start+f.range/speed}
}
export function torpedoAt(torp,t){
 const r=clamp(t-torp.start,0,torp.finish-torp.start)*torp.speedMS
 return {x:torp.origin.x+Math.sin(torp.heading)*r,z:torp.origin.z-Math.cos(torp.heading)*r}
}
export class Combat{
 constructor(db,ships){
   this.ships=ships
   this.torpedoes=db.torpedoes.map((f,i)=>solveTorpedo(f,ships[f.from],ships[f.to],i))
   this.salvos=[]
   const bound=new Map()
   for(const d of db.damage){
     if(!hitTypes.includes(d.kind)||torpedoTypes.includes(d.style)||['adrift','bow','flood'].includes(d.style)||['v4','lion'].includes(d.ship)&&d.kind==='fire'||this.torpedoes.some(f=>f.to===d.ship&&f.time===d.time))continue
     const options=db.gunfire.filter(f=>f.to===d.ship&&f.start<=d.time&&f.end>=d.time-48)
       .map(f=>bindHit(f,d,ships)).filter(x=>x.start>=x.f.start&&x.start<=x.f.end)
     if(options.length){
       const best=options.find(({f})=>f.from===({lion:'lutzow',queenmary:'derfflinger',invincible:'derfflinger',defence:'lutzow',warspite:'markgraf',wiesbaden:'invincible',blackprince:'thuringen'})[d.ship])||options[0]
       if(!bound.has(best.f))bound.set(best.f,[])
       bound.get(best.f).push({time:best.start,hit:d})
     }
   }
   const pending=[]
   for(const ship of Object.values(ships))initialiseControl(ship)
   for(const f of db.gunfire){
      const from=ships[f.from],to=ships[f.to]
      const times=firingTimes(f,bound.get(f)||[],from)
      for(const [ordinal,v]of times.entries()){
        if(v.time>=from.lossAt||v.time>=to.lossAt&&!v.hit)continue
        pending.push({...v,from,to,window:f,ordinal})
      }
   }
   pending.sort((a,b)=>a.time-b.time)
   for(const [id,v]of pending.entries()){
      const shot=cluster({...v,id})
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