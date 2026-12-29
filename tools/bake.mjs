/** Recompile the editable station constraints into compact seekable curves.
 * Work in metres, seconds, floating point, forward and backward passes.
 * No physical integration, approximation or accumulated drift is needed on a seek.
 */
import fs from 'node:fs'
import db from './database.mjs'
import {createPaths} from '../data/stations.mjs'
import {clamp,KNOT,NM,DEG,arc,unproject,gmt} from '../src/sim/geo.mjs'
import {readTracks,hermite,sample,STRIDE} from '../src/sim/tracks.mjs'
const paths=createPaths(db)
const timeGrid=[]
for(let t=db.start;t<=db.end;){
 timeGrid.push(t)
 t+=t<13*3600?30:t<21*3600?10:t<28*3600?15:30
}
const time=Float64Array.from(timeGrid),N=time.length,K=paths.length
const indices=new Map(time.map?Array.from(time,(t,i)=>[t,i]):[])
const x0=new Float64Array(K*N),z0=new Float64Array(K*N),x=new Float64Array(K*N),z=new Float64Array(K*N)
console.time('Bake')
for(const [j,o]of paths.entries()){
 const c=db.classes[o.s.class]
 o.index=j
 o.len=c.length
 o.speed=c.speed*KNOT*.992
 o.near=o.len*.5+15
 o.dying*=60;o.lostAt*=60;o.endOfLife*=60;o.castOff*=60
 for(let i=0;i<N;i++){
   const [e,n]=o.path(time[i]/60),k=j*N+i
   x[k]=x0[k]=e*NM;z[k]=z0[k]=-n*NM
 }
}
const x1=new Float64Array(N),z1=new Float64Array(N)
// Both passes satisfy the speed cap everywhere, so any fixed convex combination also does.
function cap(p){
 const base=p.index*N
 x1[0]=x[base];z1[0]=z[base]
 for(let i=1;i<N;i++){
   const k=base+i,dx=x[k]-x1[i-1],dz=z[k]-z1[i-1],ds=dx*dx+dz*dz
   const l=p.speed*(time[i]-time[i-1]),f=ds>l*l?l/Math.sqrt(ds):1
   x1[i]=x1[i-1]+dx*f;z1[i]=z1[i-1]+dz*f
 }
 let u=x[base+N-1],v=z[base+N-1]
 for(let i=N-1;i>=0;i--){
   const k=base+i,dx=x[k]-u,dz=z[k]-v
   const l=(time[i+1]-time[i])*p.speed,ds=dx*dx+dz*dz,f=ds>l*l?l/Math.sqrt(ds):1
   u+=dx*f;v+=dz*f
   x[k]=(u+x1[i])*.5;z[k]=(v+z1[i])*.5
 }
}
function fair(p,radius){
 // A time-weighted low pass removes kinks on both sides of a course change.
 const base=p.index*N
 for(let i=0;i<N;i++){
   let xx=0,zz=0,wt=0
   x1[i]=x[base+i]; z1[i]=z[base+i]
   for(let j=i;j>=0;j--){
     const t=time[i]-time[j]
     if(t>radius*2.8)break
     const w=Math.exp(-.5*(t/radius)**2)*(time[Math.min(N-1,j+1)]-time[Math.max(0,j-1)])
     xx+=x1[j]*w;zz+=z1[j]*w;wt+=w
   }
   for(let j=i+1;j<N;j++){
     const t=time[j]-time[i]
     if(t>radius*2.8)break
     const w=Math.exp(-.5*(t/radius)**2)*(time[Math.min(N-1,j+1)]-time[j-1])
     xx+=x[base+j]*w;zz+=z[base+j]*w;wt+=w
   }
   x[base+i]=xx/wt; z[base+i]=zz/wt
 }
}
for(const p of paths){
 cap(p);fair(p,p.len>160?23:15);cap(p)
}
const bucket=new Int32Array(1<<20).fill(-1),keys=new Int32Array(K),next=new Int32Array(K)
const mask=bucket.length-1,pairs=new Int32Array(K*K)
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
         const px=dx+vx*f,pz=dz+vz*f,rr=A.near+B.near+margin,ds=px*px+pz*pz
         if(ds>=rr*rr)continue
         const key=a*K+b,at=t-dt*f,dist=Math.sqrt(ds)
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
   const stop=Math.max(0,(rr-dist)),amount=stop*1.08+1.5
   const xoff=amount*(dist>0.00001?px/dist:1),zoff=amount*(dist>0.00001?pz/dist:0)
   const wa=resist(paths[a],at),wb=resist(paths[b],at)
   const w=wa/(wa+wb),width=cycle<8?122:76
   offset(a,at,i,xoff*w,zoff*w,width)
   offset(b,at,i,-xoff*(1-w),-zoff*(1-w),width)
   dirty.add(a);dirty.add(b)
 }
 for(let i of dirty)cap(paths[i])
}
const proof=nearPairs(-20)
const packed=[1916,K,STRIDE]
const errors=[]
for(const p of paths){
 const base=p.index*N,ux=new Float64Array(N),uz=new Float64Array(N),azimuth=new Float64Array(N)
 let ma=0,to=null,at=null
 for(let i=0;i<N;i++){
    const a=Math.max(0,i-1),b=Math.min(i+1,N-1)
    ux[i]=(x[b+base]-x[a+base])/(time[b]-time[a]);uz[i]=(z[b+base]-z[a+base])/(time[b]-time[a])
    const r=Math.hypot(x[base+i]-x0[base+i],z[base+i]-z0[base+i])/NM
    if(r>ma&&time[i]<p.dying){ma=r;at=gmt(time[i]);to=time[i]}
 }
 const initial=ux.findIndex((u,i)=>Math.hypot(u,uz[i])>1.2)
 let angle=Math.atan2(ux[initial],-uz[initial])
 for(let i=0;i<N;i++){
    if(Math.hypot(ux[i],uz[i])>.58){
       const delta=(i?time[i]-time[i-1]:30)*(p.len>150?.019:.038)
       angle+=clamp(arc(Math.atan2(ux[i],-uz[i])-angle),-delta,delta)
    }
    azimuth[i]=arc(angle)
 }
 const knots=[0],q={}
 function fit(a,b){
   let worst=1,mid=-1
   for(let j=a+1;j<b;j++){
     const dt=time[b]-time[a],alpha=(time[j]-time[a])/dt
     hermite(q,alpha,x[base+a],z[base+a],ux[a],uz[a],x[base+b],z[base+b],ux[b],uz[b],dt)
     const dx=q.x-x[base+j],dz=q.z-z[base+j],du=q.vx-ux[j],dv=q.vz-uz[j]
     const da=arc(azimuth[a]+arc(azimuth[b]-azimuth[a])*alpha-azimuth[j])
     const err=Math.max((dx*dx+dz*dz)/2.25,(du*du+dv*dv)/.0225,da*da/.0025)
     if(err>worst){mid=j;worst=err}
   }
   if(mid<0)knots.push(b)
   else{fit(a,mid);fit(mid,b)}
 }
 fit(0,N-1)
 packed.push(knots.length)
 for(let j of knots)packed.push(time[j],x[base+j],z[base+j],ux[j],uz[j],azimuth[j])
 errors.push({id:p.s.id,ma:+ma.toFixed(3),at,to,size:knots.length})
}
const data=Float32Array.from(packed)
const tracks=readTracks(data,db.ships)
const d=(s1,s2,t)=>{const a=sample(tracks[s1],t),b=sample(tracks[s2],t);return Math.hypot(a.x-b.x,a.z-b.z)}
const windows=db.gunfire.map(f=>({from:f.from,to:f.to,time:gmt(f.start),start:Math.round(d(f.from,f.to,f.start)),end:Math.round(d(f.from,f.to,f.end))}))
const torps=db.torpedoes.map(f=>{
 const b=sample(tracks[f.to],f.time)
 let dt=0
 for(let i=0;i<120;i++){
    const a=sample(tracks[f.from],f.time-dt)
    dt=Math.hypot(a.x-b.x,a.z-b.z)/(f.speed*KNOT)
 }
 const distance=Math.round(dt*f.speed*KNOT)
 return {from:f.from,to:f.to,time:gmt(f.time),distance,max:f.range,valid:distance<=f.range,launch:gmt(f.time-dt)}
})
const losses=paths.filter(p=>p.loss).map(p=>{
 const q=sample(tracks[p.s.id],p.dying)
 const [lon,lat]=unproject(q.x,q.z)
 return {id:p.s.id,time:gmt(p.dying),lat:+lat.toFixed(4),lon:+lon.toFixed(4),e:+(q.x/NM).toFixed(3),n:+(-q.z/NM).toFixed(3)}
})
const report={knots:(packed.length-3-K)/STRIDE,bytes:data.byteLength,grid:N,violations:proof.length,
 pairs:proof.map(n=>[gmt(n.at),paths[n.a].s.id,paths[n.b].s.id,n.dist.toFixed(1)]),
 deviations:errors.sort((a,b)=>b.ma-a.ma),windows,torps,losses}
console.log('Output',data.byteLength,'bytes',report.knots,'knots. Circles with <10 m separation:',proof.length)
console.table(errors.slice(0,15));console.table(torps)
fs.mkdirSync('output/verification',{recursive:true})
fs.writeFileSync('output/verification/routes.json',JSON.stringify(report,null,2))
fs.writeFileSync('public/data/tracks.bin',new Uint8Array(data.buffer))
console.timeEnd('Bake')