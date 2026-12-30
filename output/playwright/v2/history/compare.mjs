import {readTracks,sample} from '../../../../src/sim/tracks.mjs'
import {range,positionText,gmt,compass,bearing,arc,DEG} from '../../../../src/sim/geo.mjs'
import {weather} from '../../../../src/sim/weather.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
const get=async (a,type='json')=>(await fetch('http://127.0.0.1:1922/data/'+a))[type]()
const db=await get('battle.json'),tracks=readTracks(await get('tracks.bin','arrayBuffer'),db.ships)
const at=(id,t)=>sample(tracks[id],t),dist=(a,b,t)=>range(at(a,t),at(b,t))
const round=x=>+x.toFixed(3),log={}
const probe=JSON.parse(readFileSync(new URL('./probe.json',import.meta.url),'utf8'))
for(let t of [69720,69975,70080,70200]){
 let a=at('calliope',t)
 let obs=id=>[id,round(dist('calliope',id,t)/1000),compass(bearing(a,at(id,t)))]
 let torps=db.ships.filter(q=>db.classes[q.class].type==='TB'&&!db.damage.some(o=>o.ship===q.id&&o.kind==='lost'&&o.time<=t)).map(id=>obs(id.id)).sort((a,b)=>a[1]-b[1])
 log[gmt(t)]={point:[positionText(a.x,a.z),compass(a.bearing),round(a.speed)],near:torps.slice(0,6),chosen:['s51','s52','indomitable','kinggeorgev'].map(obs)}
}
for(let t of [59040,59160,59190,59220,59250,59280]){
 let a=at('queenmary',t)
 let obs=id=>[id,round(dist('queenmary',id,t)/1000),compass(bearing(a,at(id,t))),compass(at(id,t).bearing),round(at(id,t).speed)]
 log[gmt(t)]={point:[positionText(a.x,a.z),compass(a.bearing),round(a.speed)],near:['derfflinger','seydlitz','tiger','newzealand'].map(obs)}
}
log.torpedo=[]
for(let f of db.torpedoes.filter(o=>o.time>=69300&&o.time<=71400)){
 let tmin=Number.MAX_VALUE
 for(let i=Math.max(69900,f.time);i<=Math.min(70500,f.time+800);i+=5){let d=dist('calliope',f.from,i);if(d<tmin)tmin=d}
 log.torpedo.push([f.from,f.to,gmt(f.time),f.speed,f.range])
}
log.details=Object.fromEntries(['ironduke','princessroyal','tiger','kaiserin','prinzregentluitpold','friedrichdergrosse'].map(id=>[id,probe.stats.windows.filter(o=>o.from===id).map(q=>[gmt(q.start),gmt(q.end),q.to,q.secondary,q.shots])]))
log.impactWindows=probe.stats.windows.filter(o=>o.first-o.start>60).map(o=>[o.from,o.to,gmt(o.start),gmt(o.end),gmt(o.first),o.at,o.startKm,o.range])
log.deathDates=db.damage.filter(d=>['lost','turret','hit','disable'].includes(d.kind)&&['queenmary','indefatigable','invincible'].includes(d.ship)).map(d=>[d.ship,gmt(d.time),d.desc,d.style])
log.errors=probe.stats.windows.filter(o=>o.at>o.range/1000+0.5).map(o=>[o.from,o.to,gmt(o.start),gmt(o.end),gmt(o.first),o.at,o.startKm,o.range])
log.winds=[56880,59880,64800,65700,66600,72420,80580,94200,115200].map(t=>{let q=at('ironduke',t),w=weather(t,q.x,q.z);return [gmt(t),compass(w.wind),w.windSpeed,w.visibility,w.sun.altitude]})
console.log(JSON.stringify(log,null,0));writeFileSync(new URL('./compare.json',import.meta.url),JSON.stringify(log,null,2))
