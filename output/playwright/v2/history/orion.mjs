import {readTracks,sample} from '../../../../src/sim/tracks.mjs'
import {range,gmt,compass,bearing,arc,DEG} from '../../../../src/sim/geo.mjs'
import {writeFileSync} from 'node:fs'
const get=async (a,type='json')=>(await fetch('http://127.0.0.1:1922/data/'+a))[type]()
const db=await get('battle.json'),tracks=readTracks(await get('tracks.bin','arrayBuffer'),db.ships)
let report=[]
for(let [ship,t] of [['orion',68940],['ajax',69000],['orion',69300]]) {
 let u=sample(tracks[ship],t)
 for(let id of ['lutzow','derfflinger','seydlitz','moltke','vondertann']){
  let v=sample(tracks[id],t)
  report.push([gmt(t),ship,id,Math.round(range(u,v)),Math.round(arc(bearing(u,v)-u.bearing)/DEG),compass(v.bearing)])
 }
}
console.log(report)
writeFileSync(new URL('./orion.json',import.meta.url),JSON.stringify(report,null,2))
