import fs from 'node:fs'
import {readTracks,sample}from '../src/sim/tracks.mjs'
import {minute}from '../data/stations.mjs'
import {NM,compass}from '../src/sim/geo.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8')), buffer=fs.readFileSync('public/data/tracks.bin')
const tracks=readTracks(new Float32Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/4),db.ships)
const times=process.argv[2].split(',').map(Number)
for(let h of times){
 const t=minute(h)*60
 console.log(h,process.argv.slice(3).map(k=>{
 const q=sample(tracks[k],t)
 return k+' '+(q.x/NM).toFixed(1)+','+(-q.z/NM).toFixed(1)+'@'+q.speed.toFixed(1)+'/'+compass(q.bearing)
 }).join('   '))
}