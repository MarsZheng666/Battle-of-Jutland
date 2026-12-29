import {execFileSync} from 'node:child_process'
import {save,start} from './common.mjs'
const get=path=>execFileSync('git',['show','68d202b:'+path],{encoding:'utf8'})
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const geodata=data(get('src/sim/geo.mjs'))
const {readTracks,sample}=await import(data(get('src/sim/tracks.mjs').replace('./geo.mjs',geodata)))
const {arc}=await import(geodata)
const source=new URL('data/',start)
const db=await(await fetch(source+'battle.json')).json()
const tracks=readTracks(await(await fetch(source+'tracks.bin')).arrayBuffer(),db.ships)
const entries=db.ships.map(s=>({...s,...db.classes[s.class],track:tracks[s.id],last:db.damage.find(x=>x.kind==='lost'&&x.ship===s.id)?.time??Number.POSITIVE_INFINITY,q:{},maxKn:0,maxRatio:0,maxYaw:0,maxAccel:0}))
const res={pairs:{},peaks:[],step:2,measures:0}
const chord=(p,a)=>{const dx=p.x-a.q.x,dz=p.z-a.q.z;return [Math.abs(dx*a.sin-dz*a.cos)/a.length,Math.abs(dx*a.cos+dz*a.sin)/a.beam]}
const fd=(a,b)=>{const q=chord(b.q,a);return q[0]<.3&&q[1]<.31}
for(let t=db.start;t<=db.end;t+=res.step){
 const grid=new Map()
 for(const e of entries){
   if(e.last<=t) continue
   const q=sample(e.track,t,e.q)
   res.measures++
   e.sin=Math.sin(q.bearing);e.cos=Math.cos(q.bearing)
   const turn=e.lastB===undefined?0:Math.abs(arc(q.bearing-e.lastB))*180/Math.PI/res.step
   const acceleration=e.lastS===undefined?0:Math.abs(e.lastS-q.speed)/res.step
   if(e.maxKn<q.speed){e.maxKn=q.speed;e.maxRatio=e.maxKn/e.speed;e.timeKn=t}
   if(e.maxYaw<turn&&Math.min(e.lastS,q.speed)>1){e.maxYaw=turn;e.timeYaw=t;e.turnKn=q.speed}
   if(e.maxAccel<acceleration){e.maxAccel=acceleration;e.timeAccel=t}
   e.lastB=q.bearing;e.lastS=q.speed
   const ix=Math.floor(q.x/300),iy=Math.floor(q.z/300),key=ix+iy*50000
   for(let a=-1;a<=1;a++)for(let b=-50000;b<=50000;b+=50000){
    let group=grid.get(key+a+b)
    if(!group)continue
    for(const j of group){
      if(Math.abs(e.q.x-j.q.x)>250||Math.abs(e.q.z-j.q.z)>250)continue
      const dist=Math.hypot(j.q.x-e.q.x,j.q.z-e.q.z)
      if(dist>(e.length+j.length)*.51)continue
      let deep=fd(e,j)||fd(j,e)
      const cross=[]
      for(let n=-7;n<=7&&!deep;n++){
        const u=n*.05*e.length
        const pt={x:e.q.x+e.sin*u,z:e.q.z-e.cos*u}
        const d=chord(pt,j)
        if(d[0]<=.35&&d[1]<=.22)deep=true
      }
      if(deep){
        const id=e.id+'+'+j.id
        const found=res.pairs[id]??={id,count:0,t0:t,min:1e10}
        found.t1=t;found.count++
        if(dist<found.min){found.min=dist;found.t=t;found.a={...e.q};found.b={...j.q}}
      }
    }
   }
   if(!grid.has(key))grid.set(key,[])
   grid.get(key).push(e)
 }
}
res.peaks=entries.map(({id,cn,speed,maxKn,maxRatio,timeKn,maxYaw,timeYaw,turnKn,maxAccel,timeAccel})=>({id,cn,speed,maxKn,maxRatio,timeKn,maxYaw,timeYaw,turnKn,maxAccel,timeAccel}))
save('motion',res)
console.log('measures',res.measures,'possible overlaps before loss',Object.keys(res.pairs).length,Object.values(res.pairs).sort((a,b)=>a.min-b.min).slice(0,6))
for(const k of ['maxRatio','maxYaw','maxAccel'])console.table(res.peaks.sort((a,b)=>b[k]-a[k]).slice(0,5))
