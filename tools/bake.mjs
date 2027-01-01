/** Recompile the editable station constraints into compact seekable curves.
 * Work in metres, seconds, floating point, forward and backward passes.
 * No physical integration, approximation or accumulated drift is needed on a seek.
 */
import fs from 'node:fs'
import {solveTorpedo}from '../src/sim/torpedo.mjs'
import {hull,world,clearance,check}from './contact-audit.mjs'
import {planFor}from '../data/plans.mjs'
import db from './database.mjs'
import {constraints}from '../data/limits.mjs'
import {nightRule,nightStep,acceptedContact,contactPin} from '../data/contacts.mjs'
import {witnessesFor}from '../src/sim/witnesses.mjs'
import {createPaths} from '../data/stations.mjs'
import {clamp,KNOT,NM,DEG,arc,smooth,unproject,gmt} from '../src/sim/geo.mjs'
import {readTracks,hermite,sample,STRIDE} from '../src/sim/tracks.mjs'
const paths=createPaths(db)
const timeGrid=[]
for(let t=db.start;t<=db.end;){
 timeGrid.push(t)
 t+=t<13*3600?30:t<21*3600?10:t<28*3600?nightStep(t):t>=109440&&t<110400?10:30
}
const time=Float64Array.from(timeGrid),N=time.length,K=paths.length
const indices=new Map(time.map?Array.from(time,(t,i)=>[t,i]):[])
const x0=new Float64Array(K*N),z0=new Float64Array(K*N),x=new Float64Array(K*N),z=new Float64Array(K*N)
console.time('Bake')
for(const [j,o]of paths.entries()){
 const c=db.classes[o.s.class]
 o.index=j;o.constraint=nightRule(o.s.id)
 o.len=c.length
 o.speed=c.speed*KNOT*.992
 o.near=o.len*.5+15
 const ceilings=constraints[o.s.id]
 if(ceilings)o.ceiling=time.map(t=>ceilings.reduce((v,[a,b,speed])=>{
    const next=KNOT*speed*.987
    return v+(Math.min(next,v)-v)*smooth(a,b,t)
 },o.speed))
 o.dying*=60;o.lostAt*=60;o.endOfLife*=60;o.castOff*=60
 for(let i=0;i<N;i++){
   const [e,n]=o.path(time[i]/60),k=j*N+i
   const anchor=o.constraint?.at(time[i])
   x[k]=x0[k]=anchor?e*NM*(1-anchor.w)+anchor.x*anchor.w:e*NM
   z[k]=z0[k]=anchor?-n*NM*(1-anchor.w)+anchor.z*anchor.w:-n*NM
 }
}
const x1=new Float64Array(N),z1=new Float64Array(N)
// Both passes satisfy the speed cap everywhere, so any fixed convex combination also does.
function cap(p){
 const base=p.index*N
 x1[0]=x[base];z1[0]=z[base]
 for(let i=1;i<N;i++){
   const k=base+i,dx=x[k]-x1[i-1],dz=z[k]-z1[i-1],ds=dx*dx+dz*dz
   const l=(p.ceiling?.[i]??p.speed)*(time[i]-time[i-1]),f=ds>l*l?l/Math.sqrt(ds):1
   x1[i]=x1[i-1]+dx*f;z1[i]=z1[i-1]+dz*f
 }
 let u=x[base+N-1],v=z[base+N-1]
 for(let i=N-1;i>=0;i--){
   const k=base+i,dx=x[k]-u,dz=z[k]-v
   const l=(time[i+1]-time[i])*(p.ceiling?.[i+1]??p.speed),ds=dx*dx+dz*dz,f=ds>l*l?l/Math.sqrt(ds):1
   u+=dx*f;v+=dz*f
   x[k]=(u+x1[i])*.5;z[k]=(v+z1[i])*.5
 }
}
// Convolve on a uniform local clock even when stored samples go 30 → 10 s.
// Symmetric weights preserve every constant-speed line through a grid seam.
const kernels=new Map()
function stencil(sigma){
 if(kernels.has(sigma))return kernels.get(sigma)
 const ids=new Int32Array(N*25),factor=new Float64Array(N*25)
 const weights=Float64Array.from({length:25},(_,i)=>Math.exp(-.5*((i-12)/4)**2))
 const sum=weights.reduce((a,b)=>a+b)
 for(let i=0;i<N;i++){
    let j=i
    for(let d=0;d<25;d++){
       const t=clamp(time[i]+(d-12)*sigma*.25,time[0],time[N-1])
       while(j>0&&time[j]>t)j--
       while(j<N-2&&time[j+1]<t)j++
       j=Math.min(j,N-2)
       const k=25*i+d
       ids[k]=j;factor[k]=(t-time[j])/(time[j+1]-time[j])
    }
 }
 const obj={ids,factor,weights,sum}
 kernels.set(sigma,obj)
 return obj
}
function fair(p,radius){
 const {ids,factor,weights,sum}=stencil(radius)
 // For a sudden loss, a symmetric smoothing window must not see the
 // wreck drifting ahead of the fatal hit. Continue the incoming tangent
 // only inside the pre-hit filter. Actual drift is solved afterwards.
 const last=p.sudden?indices.get(p.lostAt):undefined
 const base=p.index*N
 x1.set(x.subarray(base,base+N));z1.set(z.subarray(base,base+N))
 for(let i=0;i<N;i++){
   let a=0,b=0
   for(let d=0;d<25;d++){
      const k=i*25+d,j=ids[k],f=factor[k]
      if(last&&i<=last&&j>=last){
        const u=(time[j]-time[last]+f*(time[j+1]-time[j]))/(time[last]-time[last-1])
        a+=weights[d]*(x1[last]+u*(x1[last]-x1[last-1]))
        b+=weights[d]*(z1[last]+u*(z1[last]-z1[last-1]))
        continue
      }
      a+=weights[d]*(x1[j]+f*(x1[j+1]-x1[j]))
      b+=weights[d]*(z1[j]+f*(z1[j+1]-z1[j]))
   }
   x[base+i]=a/sum;z[base+i]=b/sum
 }
}
function pin(p){
 if(!p.constraint)return
 const base=p.index*N
 let first=Infinity,last=-Infinity
 for(let i=0;i<N;i++){
   const a=p.constraint.at(time[i])
   if(!a)continue
   if(a.pin){first=Math.min(first,i);last=i}
   const f=a.w**4,k=base+i
   x[k]=x[k]*(1-f)+x0[k]*f;z[k]=z[k]*(1-f)+z0[k]*f
 }
 // Respect the pinned interval and spend distance on the approach/departure
 // side instead of moving the point of contact to satisfy the speed cap.
 function bound(i,j){
    const k=base+i,h=base+j,dx=x[k]-x[h],dz=z[k]-z[h],l=Math.abs(time[i]-time[j])*(p.ceiling?.[Math.max(i,j)]??p.speed)
    if(dx*dx+dz*dz>l*l){
       const f=l/Math.hypot(dx,dz)
       x[k]=x[h]+dx*f;z[k]=z[h]+dz*f
    }
 }
 if(last<0)return
 for(let i=first-1;i>=0;i--)bound(i,i+1)
 for(let i=last+1;i<N;i++)bound(i,i-1)
}
for(const p of paths){
 cap(p);fair(p,p.len>160?23:15);cap(p);pin(p)
}
const bucket=new Int32Array(1<<20).fill(-1),keys=new Int32Array(K),next=new Int32Array(K)
const mask=bucket.length-1,pairs=new Int32Array(K*K)
const mary=paths.findIndex(o=>o.s.id==='queenmary')
const followers=new Set(paths.filter(o=>o.s.id==='tiger'||o.s.id==='newzealand').map(p=>p.index))
// Segment to segment closest point at the SAME time. The hash uses segment midpoints.
function nearPairs(margin=0){
 const events=[]
 pairs.fill(-1)
 for(let i=1;i<N;i++){
   const t=time[i],dt=time[i]-time[i-1]
   for(let a=0;a<K;a++){
     const A=paths[a]
     if(t>A.endOfLife)continue
     const l=a*N+i,mx=(x[l]+x[l-1])*.5,mz=(z[l]+z[l-1])*.5
     const h=((Math.floor(mx/768)*1573+Math.floor(mz/768))&mask)
     for(let off=-1573;off<=1573;off+=1573)for(let d=-1;d<=1;d++){
       for(let b=bucket[(h+off+d)&mask];b!==-1;b=next[b]){
         const B=paths[b],j=b*N+i
         const dx=x[l]-x[j],dz=z[l]-z[j]
         if(Math.abs(dx)>1300||Math.abs(dz)>1300)continue
         const vx=x[l-1]-x[j-1]-dx,vz=z[l-1]-z[j-1]-dz
         const f=clamp(-(dx*vx+dz*vz)/(vx*vx+vz*vz||1))
         const px=dx+vx*f,pz=dz+vz*f,ds=px*px+pz*pz
         // GE64, D155: a following ship passing the broadside of a
         // wreck needs a transverse clearance, not two full half-lengths.
         // An independent continuous hull test covers the entire encounter.
         const pass=t>=59160&&t<=59360&&(a===mary&&followers.has(b)||b===mary&&followers.has(a))
         const rr=(pass?66:A.near+B.near)+margin
         if(ds>=rr*rr)continue
         const key=a*K+b,at=t-dt*f,dist=Math.sqrt(ds)
         if(acceptedContact(A.s.id,B.s.id,at))continue
         const e=events[pairs[key]]
         if(!e||e.end<at-100){
           pairs[key]=events.length
           events.push({a,b,i,at,rr,dist,px,pz,end:at})
         }else{
           if(e.dist>dist)Object.assign(e,{i,at,dist,px,pz})
           e.end=at
         }
       }
     }
     next[a]=bucket[h];bucket[h]=a;keys[a]=h
   }
   for(let j=0;j<K;j++)bucket[keys[j]]=-1
 }
 return events
}
function offset(a,at,i,dx,dz,width){
 const p=paths[a],sigma=width*(p.len>162?1.4:1),base=a*N
 for(let j=i;j>=0;j--){
   const u=(time[j]-at)/sigma
   if(u<-3.7)break
   const w=Math.exp(-.5*u*u)
   x[base+j]+=dx*w;z[base+j]+=dz*w
 }
 for(let j=i+1;j<N;j++){
   const u=(time[j]-at)/sigma
   if(u>3.7)break
   const w=Math.exp(-.5*u*u)
   x[base+j]+=dx*w;z[base+j]+=dz*w
 }
}
function resist(p,t){
 if(p.constraint&&contactPin(p.s.id,t))return .000001
 if(t<p.castOff||t>p.dying)return .001
 if(p.s.unit==='R1'||p.s.unit==='BC1'||p.s.unit==='BC0'||p.s.unit==='BC3')return 3
 return 315**2/p.len**2
}
for(let cycle=0;cycle<24;cycle++){
 const hits=nearPairs(cycle<8?17:5)
 console.log('pass',cycle+1,hits.length,hits[0]&&[gmt(hits[0].at),paths[hits[0].a].s.id,paths[hits[0].b].s.id,hits[0].dist.toFixed(1)])
 if(!hits.some(h=>h.dist<h.rr-4)&&cycle>=8)break
 const dirty=new Set()
 for(const {a,b,i,at,dist,px,pz,rr}of hits){
   // Long, distributed deviations with a small additional margin keep ships on
   // their correct side of one another even in a close encounter.
   if(contactPin(paths[a].s.id,at)&&contactPin(paths[b].s.id,at))continue
   const stop=Math.max(0,(rr-dist)),amount=stop*1.08+1.5
   const xoff=amount*(dist>0.00001?px/dist:1),zoff=amount*(dist>0.00001?pz/dist:0)
   const wa=resist(paths[a],at),wb=resist(paths[b],at)
   const w=wa/(wa+wb),width=cycle<8?122:76
   offset(a,at,i,xoff*w,zoff*w,width)
   offset(b,at,i,-xoff*(1-w),-zoff*(1-w),width)
   dirty.add(a);dirty.add(b)
 }
 for(let i of dirty){cap(paths[i]);pin(paths[i])}
}
// At the fatal hit, retain the solved position and incoming momentum. If the
// approach could not reach a requested station, forcing that station after
// the hit would make a wreck steam at half speed for several more minutes.
for(const p of paths){
 if(!p.loss||p.constraint||p.dying<p.lostAt)continue
 const k=indices.get(p.lostAt),o=p.index*N+k
 if(!k)continue
 const dt=time[k]-time[k-1]
 const vx=(x[o]-x[o-1])/dt,vz=(z[o]-z[o-1])/dt
 const T=p.loss.style==='double'?39:p.loss.style==='forward'?19:p.loss.style==='split'?16:Math.min(36,p.loss.duration*.29)
 const yaw=p.loss.style==='double'?-.26:p.loss.style==='forward'?.16:0
 for(let i=k+1;i<N;i++){
    const t=time[i]-time[k],u=T*(1-Math.exp(-t/T))
    const r=yaw*u/T
    x[o+i-k]=x[o]+u*(vx*Math.cos(r)-vz*Math.sin(r))
    z[o+i-k]=z[o]+u*(vz*Math.cos(r)+vx*Math.sin(r))
 }
}
// Bring G39 alongside the solved positions of the flagships, with the
// side chosen for clearance and explicitly inferred. Match heading alongside.
for(const q of db.transfers){
 const a=paths.find(p=>p.s.id===q.a).index*N,b=paths.find(p=>p.s.id===q.b).index*N
 for(let i=0;i<N;i++){
    const t=time[i],f=smooth(q.time-(q.ease??408),q.time,t)*(1-smooth(q.end,q.end+(q.castOff??q.ease??395),t))
    if(!f)continue
    const r=q.azimuth*DEG
    x[b+i]+=f*(x[a+i]+q.side*q.offset*Math.cos(r)+(q.fore||0)*Math.sin(r)-x[b+i])
    z[b+i]+=f*(z[a+i]+q.side*q.offset*Math.sin(r)-(q.fore||0)*Math.cos(r)-z[b+i])
 }
}
const near=nearPairs(-20)
const packed=[1916,K,STRIDE]
const errors=[]
for(const p of paths){
 const base=p.index*N,ux=new Float64Array(N),uz=new Float64Array(N),azimuth=new Float64Array(N)
 let ma=0,to=null,at=null
 for(let i=0;i<N;i++){
    const a=Math.max(0,i-1),b=p.sudden&&time[i]===p.lostAt?i:Math.min(i+1,N-1)
    ux[i]=(x[b+base]-x[a+base])/(time[b]-time[a]);uz[i]=(z[b+base]-z[a+base])/(time[b]-time[a])
    const r=Math.hypot(x[base+i]-x0[base+i],z[base+i]-z0[base+i])/NM
    if(r>ma&&time[i]<p.dying){ma=r;at=gmt(time[i]);to=time[i]}
 }
 const initial=ux.findIndex((u,i)=>Math.hypot(u,uz[i])>1.2)
 let angle=Math.atan2(ux[initial],-uz[initial])
 const rawAngle=new Float64Array(N)
 for(let i=0;i<N;i++){
    const speed=Math.hypot(ux[i],uz[i]),target=Math.atan2(ux[i],-uz[i])
    const guide=p.constraint?.at(time[i])
    const locked=guide&&guide.pin&&(
       (time[i]>84720&&time[i]<85450&&['sparrowhawk','broke','nassau','spitfire','posen','elbing'].includes(p.s.id))||
       (time[i]>110800&&['engadine','warrior','sparrowhawk'].includes(p.s.id))||
       (time[i]>112240&&['marksman'].includes(p.s.id)))
    const use=guide?locked?1:guide.w**2*clamp((1.85-speed)/1.34):0
    let wish=use?target+arc(guide.heading-target)*use:target
    // GE209. Hold the bow on its original bearing as the screws
    // reverse to unseat the grounded ship. Do not swing through the shoal.
    if(p.s.id==='seydlitz'){
       const T=time[i]
       if(T>=95940&&T<=97692)wish=160*DEG
       if(T>=118650&&T<=121310)wish=174*DEG
    }
    const tied=db.transfers.find(q=>(p.s.id===q.b||p.s.id===q.a)&&time[i]>=q.time-160&&time[i]<=q.end+160)
    if(tied){
       const snap=tied.snap??(tied.ease?Math.min(140,.8*tied.ease):160)
       const fade=tied.b==='g38'?smooth(tied.end+34,tied.end+119,time[i]):smooth(tied.end+14,tied.end+(tied.release??snap),time[i])
       const w=smooth(tied.time-snap,tied.time-Math.min(35,snap*.23),time[i])*(1-fade)
       wish+=w*arc(tied.azimuth*DEG-wish)
    }
    const jammed=p.s.id==='warspite'&&time[i]>65890&&time[i]<66780
    const turn=(i?time[i]-time[i-1]:30)*(jammed?.029:p.len>150?.016:p.len>105?.024:.042)
    if(speed>.3||guide?.pin||tied)angle+=clamp(arc(wish-angle),-turn,turn)
    azimuth[i]=arc(angle);rawAngle[i]=wish
 }
 // Steer into a very tight tender turn progressively. Symmetric heading
 // rate limits keep heading error on each side of the turn small.
 if(p.s.id==='fearless'){
    let back=azimuth[N-1]
    for(let i=N-2;i>0;i--){
       const d=(time[i+1]-time[i])*.024
       back+=clamp(arc(rawAngle[i]-back),-d,d)
       if(time[i]>97320&&time[i]<97740)azimuth[i]=arc(azimuth[i]+arc(back-azimuth[i])*.5)
    }
 }
 const knots=[0],q={}
 function fit(a,b){
   let worst=1,mid=-1
   for(let j=a+1;j<b;j++){
     const dt=time[b]-time[a],alpha=(time[j]-time[a])/dt
     hermite(q,alpha,x[base+a],z[base+a],ux[a],uz[a],x[base+b],z[base+b],ux[b],uz[b],dt)
     const dx=q.x-x[base+j],dz=q.z-z[base+j],du=q.vx-ux[j],dv=q.vz-uz[j]
     const da=arc(azimuth[a]+arc(azimuth[b]-azimuth[a])*alpha-azimuth[j])
     const precision=db.transfers.some(q=>(p.s.id===q.b||p.s.id===q.a)&&time[j]>=q.time-150&&time[j]<=q.end+150)||p.constraint&&((time[j]>=84720&&time[j]<85350)||time[j]>111600)&&contactPin(p.s.id,time[j])
     const err=Math.max((dx*dx+dz*dz)/(precision?.0016:2.25),(du*du+dv*dv)/(precision?.0004:.0225),da*da/(precision?.000002:.00047))
     if(err>worst){mid=j;worst=err}
   }
   if(mid<0)knots.push(b)
   else{fit(a,mid);fit(mid,b)}
 }
 const fatal=p.sudden&&indices.get(p.lostAt)
 if(fatal){fit(0,fatal);fit(fatal,N-1)}
 else fit(0,N-1)
 packed.push(knots.length)
 for(let j of knots)packed.push(time[j],x[base+j],z[base+j],ux[j],uz[j],azimuth[j])
 errors.push({id:p.s.id,ma:+ma.toFixed(3),at,to,size:knots.length})
}
const data=Float32Array.from(packed)
const tracks=readTracks(data,db.ships)
// L 11 is generated independently of the 250 surface combatants.
// Maintain ground distance in this inventory, as in the replay range tool.
witnessesFor({ships:db.ships,byId:{engadine:{track:tracks.engadine}},tracks})
const d=(s1,s2,t)=>{const a=sample(tracks[s1],t),b=sample(tracks[s2],t);return Math.hypot(a.x-b.x,a.z-b.z)}
const windows=db.gunfire.map(f=>({from:f.from,to:f.to,time:gmt(f.start),start:Math.round(d(f.from,f.to,f.start)),end:Math.round(d(f.from,f.to,f.end))}))
const actor=id=>{
 const ship=db.ships.find(s=>s.id===id)
 return {track:tracks[id],plan:planFor(db.classes[ship.class],ship),damage:db.damage.filter(d=>d.ship===id)}
}
const torps=db.torpedoes.map((f,i)=>{
 const q=solveTorpedo(f,actor(f.from),actor(f.to),i)
 return {from:f.from,to:f.to,time:gmt(q.finish),distance:Math.round(q.length),max:f.range,
    valid:q.length<=f.range+.1,launch:gmt(q.start),angle:Math.round(q.relative),gap:Math.round(q.launchRange)}
})
const losses=paths.filter(p=>p.loss).map(p=>{
 const q=sample(tracks[p.s.id],p.dying)
 const [lon,lat]=unproject(q.x,q.z)
 return {id:p.s.id,time:gmt(p.dying),lat:+lat.toFixed(4),lon:+lon.toFixed(4),e:+(q.x/NM).toFixed(3),n:+(-q.z/NM).toFixed(3)}
})
// A circle is a conservative broad phase. In a tight pass check the actual
// swept waterline footprint in the finished, quantized curves as well.
const close=near.map(v=>{
 const A=paths[v.a].s,B=paths[v.b].s
 const p=hull(planFor(db.classes[A.class],A)),q=hull(planFor(db.classes[B.class],B))
 let gap=1e9,t=v.at
 for(let u=v.at-66;u<v.end+66;u+=.25){
   if(acceptedContact(A.id,B.id,u))continue
   const d=clearance(world(p,sample(tracks[A.id],u)),world(q,sample(tracks[B.id],u)))
   if(d<gap){gap=d;t=u}
 }
 return {...v,metres:+gap.toFixed(2),nearest:gmt(t)}
})
const proof=close.filter(v=>v.metres<5)
const contacts=check(db,tracks)
fs.writeFileSync('output/verification/contacts.json',JSON.stringify(contacts,null,2))
const report={knots:(packed.length-3-K)/STRIDE,bytes:data.byteLength,grid:N,violations:proof.length,
 close:close.map(n=>[n.nearest,paths[n.a].s.id,paths[n.b].s.id,n.metres]),
 contacts:contacts.map(({trace,...c})=>c),
 pairs:proof.map(n=>[gmt(n.at),paths[n.a].s.id,paths[n.b].s.id,n.dist.toFixed(1)]),
 deviations:errors.sort((a,b)=>b.ma-a.ma),windows,torps,losses}
console.log('Output',data.byteLength,'bytes',report.knots,'knots. Unexpected passes in <5 m:',proof.length)
console.table(errors.slice(0,15));console.table(torps)
fs.mkdirSync('output/verification',{recursive:true})
fs.writeFileSync('output/verification/routes.json',JSON.stringify(report,null,2))
fs.writeFileSync('public/data/tracks.bin',new Uint8Array(data.buffer))
console.timeEnd('Bake')
