import fs from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {shipGeometry,disposePlan,geometryKey}from '../src/models/build.mjs'
import {checker}from './geometry-audit.mjs'
import {DEG,mix,gmt}from '../src/sim/geo.mjs'
import {gunPose}from '../src/sim/fire-control.mjs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const sim=new Campaign(db,Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer)
const args=process.argv.slice(2),justFiring=args.includes('--shots'),ids=args.filter(v=>!v.startsWith('--'))
const files={},hits=[],counts={fire:0,slew:0},cases={fire:0,slew:0}
const cache=new Map()
for(const s of sim.ships){
  if(!s.salvos.length||ids.length&&!ids.includes(s.id)&&!ids.includes(s.spec.key))continue
  let g=shipGeometry(s.spec,s,0)
  const key=geometryKey(s.spec,s,0)
  const check=checker(g.body)
  const list=[]
  for(const gun of s.mounts){
    const t=gun.part
    function inspect(a,stage){
      const h=key+'_'+t.name+'_'+Math.round(a.angle/DEG*20)+'_'+Math.round(a.tilt/DEG*20)
      let v=cache.get(h)
      if(!v){v=check(t,a.angle,a.tilt);cache.set(h,v)}
      cases[stage]++
      if(!v.length)return
      counts[stage]++
      for(const x of v){
        list.push({...x,pitch:+(a.tilt/DEG).toFixed(2),stage,time:gmt(a.time),t:a.time})
        const q=(files[s.spec.key]??={fire:new Set,slew:new Set})
        q[stage].add(x.gun+'/'+x.kind)
      }
    }
    for(const a of gun.shots)inspect(a,'fire')
    if(justFiring)continue
    for(let i=1;i<gun.axis.length;i++){
       const u=gun.axis[i-1],v=gun.axis[i]
       const n=Math.ceil(Math.max(Math.abs(u.angle-v.angle)/DEG/3,Math.abs(u.tilt-v.tilt)/DEG/1.5))
       if(u.time>=gun.halt)break
       for(let j=1;j<n;j++){
          const time=mix(u.time,v.time,j/n)
          if(time>=gun.halt)break
          inspect({...gunPose(s,t,time),time},'slew')
       }
    }
  }
  if(list.length)hits.push({id:s.id,key:s.spec.key,list})
  disposePlan(g)
}
const out={cases,counts,hits}
const report=ids.length?'output/tmp/transit.json':'output/verification/traverse.json'
fs.writeFileSync(report,JSON.stringify(out))
for(const [c,r]of Object.entries(files))console.log(c,[...r.fire].join(' '),'+',[...r.slew].filter(f=>!r.fire.has(f)).join(' '))
console.log(cases,counts)
