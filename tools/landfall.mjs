// Ray crossing test on the very rings rendered by the chart.
// Checks centre positions, not depth or the extent of an anchorage.
import fs from 'node:fs'
import {sample,readTracks}from '../src/sim/tracks.mjs'
import {gmt,NM}from '../src/sim/geo.mjs'
const shore=JSON.parse(fs.readFileSync('public/data/coast.json'))
const db=JSON.parse(fs.readFileSync('public/data/battle.json'))
const tracks=readTracks(Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer,db.ships)
const z0=z=>Math.floor(z/666),section=new Map()
for(const [r,lines]of shore.entries()){
  for(let i=0,j=lines.length-2;i<lines.length;j=i,i+=2){
     let a=lines[i],b=lines[i+1],x=lines[j],z=lines[j+1]
     if(b===z)continue
     if(b>z){[a,x]=[x,a];[b,z]=[z,b]}
     for(let k=z0(b);k<=z0(z);k++){
        if(!section.has(k))section.set(k,[])
        section.get(k).push({a,b,x,z,s:(x-a)/(z-b),r})
     }
  }
}
export function land(x,z){
 let odd=false
 for(const e of section.get(z0(z))||[]){
    if(e.b<=z&&e.z>z&&e.a+(z-e.b)*e.s>x)odd=!odd
 }
 return odd
}
const step=+(process.argv[2]||10),list=[],p={},beam=process.argv.includes('--beam')
let count=0,checks=0
const mark=(x,z)=>{checks++;return land(x,z)}
for(const s of db.ships){
  const d=db.damage.find(v=>v.ship===s.id&&v.kind==='lost')
  const c=db.classes[s.class],h=.5*c.length,b=c.beam*.5
  let now=null
  for(let t=db.start;t<=Math.min(db.end,d?.time??Infinity);t+=step){
     sample(tracks[s.id],t,p)
     count++
     const ax=Math.sin(p.bearing),az=-Math.cos(p.bearing)
     const test=(x,z)=>mark(p.x+x*ax-z*az,p.z+x*az+z*ax)
     if(!mark(p.x,p.z)&&(!beam||(!test(h,0)&&!test(-h,0)&&!test(0,b)&&!test(0,-b)))){now=null;continue}
     if(!now){
        now={s:s.id,unit:s.unit,t,clock:gmt(t),east:+(p.x/NM).toFixed(2),north:+(-p.z/NM).toFixed(2)}
        list.push(now)
     }
     now.end=t;now.until=gmt(t)
  }
}
fs.writeFileSync('output/verification/landfall.json',JSON.stringify({count,step,checks,beam,list},null,1))
let summary={}
for(const v of list)summary[v.unit]=(summary[v.unit]||0)+1
console.log(count,list.length,JSON.stringify(summary))
const seen=new Set()
for(const v of list){
 if(seen.has(v.unit))continue
 seen.add(v.unit)
 console.log(v.s,v.unit,v.clock,v.t,v.until,v.east,v.north)
}
