/** Residuals, not a statistical error model. Pass an optional git ref to
 * compare an earlier version of the geometry, using the SAME present readings.
 */
import fs from 'node:fs'
import {execFileSync}from 'node:child_process'
import {readTracks,sample as positionAt}from '../src/sim/tracks.mjs'
import {compareObservation}from '../src/sim/observations.mjs'
import {gmt}from '../src/sim/geo.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const observations=Object.values(db.ranges).flat().filter(r=>r.yards&&r.target)
const times=[0,16*3600+2640,17*3600+30*60,18*3600+16*60,19*3600,20*3600,86400]
const round=x=>Math.round(x*10)/10
function describe(series){
 const abs=series.map(r=>Math.abs(r.difference)).sort((a,b)=>a-b)
 if(!abs.length)return null
 const q=x=>{
     const p=x*(abs.length-1),lo=Math.floor(p)
     return round(abs[lo]+(abs[Math.ceil(p)]-abs[lo])*(p-lo))
 }
 return {count:abs.length,mean:round(abs.reduce((a,b)=>a+b)/abs.length),median:q(.5),p90:q(.9),max:q(1),over2km:abs.filter(x=>x>2000).length}
}
function study(file,ships=db.ships){
 // Replaying present-day torpedo and gun windows against former positions
 // would both bias the comparison and reject legitimate old track files.
 const track=readTracks(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),ships)
 const sim={at(id,time){if(!track[id])throw new Error('Missing comparative track for '+id)
   return positionAt(track[id],time)}}
 const series=observations.map(r=>compareObservation(sim,r))
 const sample=(a,b)=>series.filter(r=>r.time>=a&&r.time<b&&['tiger','newzealand','princessroyal'].includes(r.ship))
 const result={all:describe(series),runs:describe(sample(0,times[3]))}
 for(const [i,t]of times.slice(0,-1).entries())result[gmt(t,false)]=describe(sample(t,times[i+1]))
 for(const ship of Object.keys(db.ranges))result[ship]=describe(series.filter(r=>r.ship===ship))
 return result
}
const file='public/data/tracks.bin'
const version=process.argv[2]
const current=study(fs.readFileSync(file))
const historic=path=>execFileSync('git',['show',version+':'+path],{maxBuffer:16777216})
const before=version?study(historic(file),JSON.parse(historic('public/data/battle.json')).ships):null
console.table(Object.fromEntries(Object.keys(current).filter(k=>current[k]).map(k=>[k,{...current[k],priorMean:before?.[k]?.mean}])))
fs.writeFileSync('output/verification/record-residuals.json',JSON.stringify({
  unit:'m',method:'Absolute differences between fitted centre ranges and printed yard values for the selected comparison ships. Some of these observations contributed to the reconstruction. Not an independent verification of accuracy.',
  runs:'Princess Royal, New Zealand and Tiger before 18:16 GMT',baseline:version,before,current
},null,2))