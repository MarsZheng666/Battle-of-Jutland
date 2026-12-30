import fs from 'node:fs'
import {readTracks,sample}from '../src/sim/tracks.mjs'
import {NM,arc,compass,DEG,gmt,range,bearing,unproject}from '../src/sim/geo.mjs'
import {minute}from '../data/stations.mjs'
import {world,clearance,hull}from './contact-audit.mjs'
import {planFor}from '../data/plans.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const tracks=readTracks(Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer,db.ships)
const p=(s,t,r)=>sample(tracks[s],t,r)
const round=n=>Math.round(n*100)/100
const targetPairs=[
 ['lutzow','derfflinger',1548,1610],['konig','grosserkurfurst',1548,1610,1640],
 ['warspite','warrior',1819,1821,1822,1824,1826,1828],
 ['warrior','engadine',1840,1935,2200,2615,3145,3159],
 ['invincible','lutzow',1820,1824,1826,1828,1830],['invincible','derfflinger',1824,1827,1830],
 ['lion','invincible',1835,1838,1839,1840],['ironduke','konig',1829,1833,1913,1916,1918],
 ['southampton','konig',1904],['colossus','derfflinger',1911,1912,1913,1914,1915,1916,1917,1918],
 ['kinggeorgev','ironduke',2118,2200,2330,2400],['ironduke','colossus',2200,2330,2400],
 ['colossus','barham',2200,2330],['colossus','marlborough',2200,2330],
 ['g39','moltke',2153,2155,2157],['g39','lutzow',1854,1900,1903],
 ['tipperary','westfalen',2330,2331],['faulknor','v48',1935],['dublin','stuttgart',2219,2220,2222],['southampton','dublin',2240,2400,2600,3200,3405],['blackprince','thuringen',2401,2409],
 ['southampton','frauenlob',2215,2220,2223],['marksman','sparrowhawk',3115,3150,3245,3310]]
const measures=targetPairs.map(([a,b,...times])=>({a,b,series:times.map(tt=>{
 const t=minute(tt)*60,from=p(a,t),to=p(b,t)
 const m=range(from,to)
 const rel=bearing(from,to)-from.bearing
 return {tt,metres:Math.round(m),yd:Math.round(m/.9144),relative:compass(rel),true:compass(from.bearing),speed:round(from.speed)}
})}))
if(process.argv.includes('--pairs'))for(let r of measures)console.log(r.a,r.b,r.series.map(q=>q.tt+'='+q.metres+'∠'+q.relative).join(' '))
const assists=[...db.assists,...db.transfers].map(f=>{
 const {a,b,time,end,along,off}=f
 let m=1e7,d=0,tm=0,gap=1e10,closest=''
 const poly=id=>{let s=db.ships.find(v=>v.id===id);return hull(planFor(db.classes[s.class],s))}
 const a1=poly(a),b1=poly(b)
 for(let t=time-(f.azimuth?525:250);t<=Math.min((off||end)+(f.azimuth?525:250),db.end);t+=f.azimuth?.33:1){
    const x=p(a,t),z=p(b,t),r=range(x,z)
    if(r<m){m=r;tm=t}
    if(r<240){
      const c=clearance(world(a1,x),world(b1,z))
      if(c<gap){gap=c;closest=gmt(t)}
    }
    if(t>=time&&t<=end)d=Math.max(d,r)
 }
 return {a,b,centres:round(m),when:gmt(tm),maxTow:round(d),gap:gap>1e9?null:round(gap),closest}
})
console.log(assists)
const dt=Number(process.argv.find(s=>s.startsWith('--step='))?.split('=')[1]||3)
const kinematics=[]
for(const s of db.ships){
 const c=db.classes[s.class],id=s.id,tr=tracks[id],last=db.damage.find(d=>d.ship===id&&d.kind==='lost')?.time||db.end
 const q=p(id,db.start),v={}
 const metrics={}
 for(let key of ['over','step','yaw','slip'])metrics[key]={n:0,at:0}
 let duration=0,max=0,off=0
 const measure=(key,n,t)=>{const r=metrics[key];if(n>r.n){r.n=n;r.at=t}}
 for(let t=db.start+dt;t<=last;t+=dt){
   sample(tr,t,v)
   const speed=v.speed
   measure('over',speed/c.speed,t)
   measure('step',Math.abs(speed-q.speed)/dt,t)
   measure('yaw',Math.abs(arc(v.bearing-q.bearing)/DEG)/dt,t)
   if(speed>3.4&&!(id==='sparrowhawk'&&t>=112500)){
     const angle=Math.abs(arc(v.bearing-Math.atan2(v.vx,-v.vz)))/DEG
     measure('slip',angle,t)
     if(angle>20){duration+=dt;off+=dt;max=Math.max(duration,max)}
     else duration=0
   }
   q.speed=speed;q.bearing=v.bearing
 }
 for(const r of Object.values(metrics)){r.n=round(r.n);r.time=gmt(r.at)}
 kinematics.push({id,max,off,...metrics})
}
const report={dt,measures,assists,kinematics}
for(const [key,limit]of [['over',1.02],['yaw',2.42],['step',.5],['slip',20]]){
 const types=kinematics.filter(q=>q[key].n>limit).sort((a,b)=>b[key].n-a[key].n)
 console.log(key,types.length,types.slice(0,7).map(q=>q.id+' '+q[key].n+'@'+q[key].time).join(' '))
}
console.log('slip >20 degrees',kinematics.sort((a,b)=>b.max-a.max).slice(0,6).map(q=>q.id+' '+q.max+' of '+q.off+'s').join('  '))
fs.writeFileSync('output/verification/kinematics.json',JSON.stringify(report,null,2))