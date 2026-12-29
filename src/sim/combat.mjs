import {arc,clamp,mix,smooth,range,bearing,seed,KNOT,DEG,TAU,lastWhere} from './geo.mjs'
import {sample}from './tracks.mjs'
const torpedoTypes=['torpedo','scuttle','capsize','magazine']
const hitTypes=['lost','disable','turret','hit','flood','steer','fire']
export function battery(c){
 const mm=c.calibre
 if(mm>365)return {range:22200,velocity:749,cycle:34}
 if(mm>335)return {range:21300,velocity:759,cycle:34}
 if(mm>300)return {range:c.belt>=300?19400:17200,velocity:c.belt>=300?847:824,cycle:30}
 if(mm>265)return {range:18900,velocity:880,cycle:28}
 if(mm>180)return {range:15200,velocity:848,cycle:24}
 if(mm>=140)return {range:13700,velocity:807,cycle:15.5}
 return {range:11000,velocity:755,cycle:11.2}
}
// Empirical flight-time approximation, corrected for loss of velocity. Not a historical firing table.
export const flight=(gun,distance)=>distance/gun.velocity*(1+.000024*distance+.00000000038*distance**2)
export const elevate=(gun,distance)=>Math.atan2(9.81*flight(gun,distance)**2*.5,Math.max(10,distance))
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
function cluster(s,v){
 const t=v.time,from=v.from,to=v.to
 const [a,b,dt]=findPair(from,to,t)
 const id=v.id+7,h=v.hit,hdg=bearing(a,b),side=Math.sin(hdg-b.bearing)
 const longAxisX=Math.sin(b.bearing),longAxisZ=-Math.cos(b.bearing)
 const n=Math.min(6,Math.max(1,Math.ceil(from.spec.count*.5)))
 const stars=[]
 const calibre=from.spec.calibre
 const ao=to.spec.length*.5,ac=to.spec.beam*.5
 for(let j=0;j<n;j++){
   const delta=seed(id*113+j*7.3)
   const hit=!!h&&j===Math.floor(n*.47)
   let u=(seed(id*7.315+j*3.5)-.5)*(ao*2+210)
   let w=(delta-.5)*(.021*range(a,b)+77)
   if(hit){
     u=ao*h.at;w=(h.style==='waterline'?.94:.36)*ac*-Math.sign(side)
   }else if(Math.abs(w)<ac+12&&Math.abs(u)<ao+17)w=Math.sign(w||1)*(ac+16+19*seed(id*1.7+j))
   const stagger=hit?0:j*.088+seed(id+j)*.11
   const impact=hit?h.time:t+dt+stagger+(seed(id+13*j)-.5)*1.04
   stars.push({x:b.x+u*longAxisX-w*longAxisZ,z:b.z+u*longAxisZ+w*longAxisX,y:hit?to.plan.side:0,time:impact,start:t+stagger,hit,id:j})
 }
 return {...v,a,b,calibre,dt,stars,hdg}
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
     if(!hitTypes.includes(d.kind)||torpedoTypes.includes(d.style)||['v4','lion'].includes(d.ship)&&d.kind==='fire'||this.torpedoes.some(f=>f.to===d.ship&&f.time===d.time))continue
     const options=db.gunfire.filter(f=>f.to===d.ship&&f.start<=d.time&&f.end>=d.time-48)
       .map(f=>bindHit(f,d,ships)).filter(x=>x.start>=x.f.start&&x.start<=x.f.end)
     if(options.length){
       const best=options.find(({f})=>f.from===({lion:'lutzow',queenmary:'derfflinger',invincible:'derfflinger',defence:'lutzow',warspite:'markgraf',wiesbaden:'invincible',blackprince:'thuringen'})[d.ship])||options[0]
       if(!bound.has(best.f))bound.set(best.f,[])
       bound.get(best.f).push({time:best.start,hit:d})
     }
   }
   let index=0
   for(const [j,f]of db.gunfire.entries()){
      const from=ships[f.from],to=ships[f.to]
      const special=bound.get(f)||[]
      const cycle=from.gun.cycle
      // Include the opening of fire. For each following salvo, a historically plausible interval.
      for(let time=f.start+(j===9?4:j===4?.65:seed(j+2)*6);time<f.end-.1;time+=cycle*(.84+seed(index+time)*.53)){
        if(special.every(v=>Math.abs(time-v.time)>cycle*.75))special.push({time})
      }
      special.sort((a,b)=>a.time-b.time)
      for(let i=0;i<special.length;i++){
        const v=special[i],time=v.time
        if(time>=from.lossAt||time>=to.lossAt)continue
        const shot=cluster(ships,{...v,id:index++,from,to,window:f})
        if(time+shot.dt>to.lossAt+2&&!v.hit)continue
        if(range(shot.a,shot.b)>from.gun.range*1.015)continue
        this.salvos.push(shot);from.salvos.push(shot)
      }
   }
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