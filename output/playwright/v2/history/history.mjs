import {readTracks,sample} from '../../../../src/sim/tracks.mjs'
import {range,positionText,gmt,compass,bearing,arc,DEG} from '../../../../src/sim/geo.mjs'
import {weather} from '../../../../src/sim/weather.mjs'
import {writeFileSync} from 'node:fs'
const get=async (a,type='json')=>(await fetch('http://127.0.0.1:1922/data/'+a))[type]()
const db=await get('battle.json'),tracks=readTracks(await get('tracks.bin','arrayBuffer'),db.ships)
const at=(id,t)=>sample(tracks[id],t),dist=(a,b,t)=>range(at(a,t),at(b,t))
const groups=a=>Object.fromEntries([...new Set(a)].map(k=>[k,a.filter(s=>s===k).length]))
const round=x=>+x.toFixed(3),obs=(a,t)=>{const q=at(a,t);return [a,positionText(q.x,q.z),round(q.x/1852),round(-q.z/1852),compass(q.bearing),round(q.speed)]}
const report={fleet:groups(db.ships.map(v=>v.fleet+':'+db.classes[v.class].type)),loss:db.damage.filter(o=>o.kind==='lost').map(o=>[gmt(o.time),...obs(o.ship,o.time),o.style]),missingRefs:[],rangeGaps:[],windows:[],census:{},spots:[],formations:[],ships:{}}
for(let k of ['chron','damage','gunfire','torpedoes','searchlights','transfers','assists','contacts']){
 let missing=db[k].filter(o=>!o.refs?.length||o.refs.some(k=>!db.sources[k]))
 report.census[k]=[db[k].length,missing.length];report.missingRefs.push(...missing)
}
report.census.approx=db.chron.filter(o=>o.approx).length
report.census.interrupt=db.chron.filter((o,i,a)=>i>0&&o.chapter<a[i-1].chapter)
for(let v of db.gunfire.filter(o=>o.reportedKm&&tracks[o.from]&&tracks[o.to])){
 let km=dist(v.from,v.to,v.start)/1000
 report.windows.push([gmt(v.start),v.from,v.to,v.reportedKm,round(km),round(km-v.reportedKm),v.note])
}
for(let v of Object.values(db.ranges).flat().filter(r=>!!r.target&&!!r.yards)){
 let km=dist(v.ship,v.target,v.time)/1000
 let q=at(v.ship,v.time),q2=at(v.target,v.time),brg=arc(bearing(q,q2)-q.bearing)/DEG
 report.rangeGaps.push([gmt(v.time),v.ship,v.target,round(v.yards*.0009144),round(km),round(km-v.yards*.0009144),v.page,v.train,round(brg),v.note])
}
for(let [h,m,ids] of [[14,28,'galatea b109 b110 elbing'],[15,48,'lion princessroyal queenmary tiger newzealand indefatigable lutzow derfflinger seydlitz moltke vondertann barham valiant warspite malaya'],[16,1,'lion princessroyal queenmary tiger newzealand indefatigable vondertann'],[16,25,'lion princessroyal queenmary tiger newzealand derfflinger seydlitz'],[16,40,'lion konig southampton'],[16,47,'lion konig barham'],[16,55,'barham valiant warspite malaya konig'],[18,2,'kinggeorgev orion ironduke benbow colossus marlborough lion'],[18,5,'kinggeorgev orion ironduke benbow colossus marlborough lion'],[18,12,'kinggeorgev orion ironduke benbow colossus marlborough lion konig'],[18,15,'kinggeorgev orion ironduke benbow colossus marlborough lion konig'],[18,26,'kinggeorgev orion ironduke benbow colossus marlborough lion konig'],[18,30,'kinggeorgev orion ironduke benbow colossus marlborough lion konig invincible'],[19,15,'colossus derfflinger kinggeorgev ironduke'],[19,23,'kinggeorgev orion ironduke benbow colossus marlborough'],[19,27,'kinggeorgev orion ironduke benbow colossus marlborough'],[21,55,'g39 moltke'],[22,50,'kinggeorgev orion ironduke benbow colossus marlborough barham'],[27,42,'kinggeorgev orion ironduke benbow colossus marlborough barham'],[27,53,'kinggeorgev orion ironduke benbow colossus marlborough barham'],[30,13,'kinggeorgev orion ironduke benbow colossus barham'],[30,50,'kinggeorgev orion ironduke benbow colossus barham']]){
 let t=h*3600+m*60
 report.spots.push([gmt(t),...ids.split(' ').map(id=>obs(id,t))])
}
for(let t of [52080,56100,56700,66480,66780,66960,67140,68100,68340,69420,69540,69720,70080,72180,78500]){
 let ids=['G3','GF','G1','G2'].flatMap(k=>db.units[k].ids)
 report.formations.push([gmt(t),...ids.map((id,i)=>[id,compass(at(id,t).bearing),round(at(id,t).speed),i?Math.round(dist(id,ids[i-1],t)):null])])
}
for(let [id,start,end] of [['queenmary',58080,59220],['indefatigable',56880,57780],['invincible',66120,66600],['lion',55920,57300],['warspite',65820,66720],['ironduke',68580,70680],['moltke',78240,79500],['g39',78240,79500],['konig',66000,70380],['barham',59280,60960]]){
 let list=report.ships[id]=[]
 for(let t=start;t<=end;t+=30){let q=at(id,t);list.push([gmt(t),compass(q.bearing),round(q.speed),round(q.x/1852),round(-q.z/1852)])}
}
report.windowMissing=Object.fromEntries(db.ships.filter(s=>!db.gunfire.some(o=>o.from===s.id)).map(s=>[s.id,s.hits]))
report.windowOverlap=db.gunfire.flatMap((w,i)=>db.gunfire.slice(i+1).filter(o=>o.from===w.from&&o.to!==w.to&&!!o.secondary===!!w.secondary&&o.start<w.end&&o.end>w.start).map(o=>[w.from,w.to,gmt(w.start),gmt(w.end),o.to,gmt(o.start),gmt(o.end)]))
report.census.rangeN=Object.values(db.ranges).flat().length
report.census.references=Object.keys(db.sources).length
report.census.torpedoDetail=groups(db.torpedoes.map(o=>o.result))
report.census.noWindow=Object.keys(report.windowMissing).length
report.census.gaps=report.rangeGaps.length
report.census.over2=report.rangeGaps.filter(o=>Math.abs(o[5])>2).length
report.census.meanAbsolute=report.rangeGaps.reduce((r,o)=>r+Math.abs(o[5]),0)/report.rangeGaps.length
report.census.conflict=report.windowOverlap.length
report.census.noTorpFire=db.ships.filter(s=>!db.gunfire.some(o=>o.from===s.id)&&!db.torpedoes.some(o=>o.from===s.id)).length
writeFileSync(new URL('./history.json',import.meta.url),JSON.stringify(report,null,1))
console.log(report.census,report.fleet,report.loss.map(v=>v.slice(0,3).join(' ')).join('\n'))
for(let k of ['rangeGaps','windows'])console.log(k,report[k].sort((a,b)=>Math.abs(b[5])-Math.abs(a[5])).slice(0,5))

