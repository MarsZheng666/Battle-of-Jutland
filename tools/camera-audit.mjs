// Checks the actual ship and target projected by the cut list, not only the
// isolated firing-view helper. Browser drag and UI tests are in controls-audit.
import {Campaign}from '../src/sim/campaign.mjs'
import {Director}from '../src/sim/director.mjs'
import {DEG,bearing,arc,gmt}from '../src/sim/geo.mjs'
import {readFileSync,writeFileSync}from 'node:fs'
import {PerspectiveCamera,Vector3}from 'three'
const db=JSON.parse(readFileSync('public/data/battle.json'))
const sim=new Campaign(db,Uint8Array.from(readFileSync('public/data/tracks.bin')).buffer)
const d=new Director(sim)
const report={all:sim.combat.salvos.length,angles:[],misses:[],exceptions:[],screens:[]}
const angle=(q,o)=>Math.abs(arc(bearing(q.position,q.look)-bearing(q.position,o)))/DEG
const exceptions=new Set()
for(const [width,height]of [[1920,1080],[1366,768],[390,844],[320,884],[667,375]]){
 const cam=new PerspectiveCamera(36,width/height,.22,75000)
 d.aspect(width,height)
 let focusFrames=0,onMap=0,maxX=0,maxY=0,actors=new Set(),angles=[]
 const proj=new Vector3()
 for(const shot of sim.combat.salvos)for(const star of shot.stars){
   const t=star.start,cut=d.cue(t)
   if(cut.id!==shot.from.id)continue
   if(cut.name==='chart'){onMap++;continue}
   sim.seek(t,cut.id)
   const q=d.frame(t,cut,false)
   cam.position.copy(q.position);cam.fov=q.fov;cam.near=q.near;cam.updateProjectionMatrix()
   cam.lookAt(q.look);cam.updateMatrixWorld(true)
   const target=shot.to.state
   proj.set(target.x,shot.to.air?target.heave:shot.to.plan.top,target.z).project(cam)
   const dif=angle(q,target)
   maxX=Math.max(maxX,Math.abs(proj.x));maxY=Math.max(maxY,Math.abs(proj.y))
   const info={t,time:gmt(t),subject:shot.from.id,expected:shot.to.id,observed:q.aim,cut:cut.name,x:+proj.x.toFixed(3),y:+proj.y.toFixed(3),error:+dif.toFixed(2)}
   if(Math.max(Math.abs(proj.x),Math.abs(proj.y),Math.abs(proj.z))>1.0001||dif>10||!q.aim)report.misses.push({...info,width})
   if(q.aim!==shot.to.id&&!exceptions.has(shot.id)){
       exceptions.add(shot.id)
       report.exceptions.push(info)
   }
   focusFrames++;actors.add(q.id);angles.push(dif)
 }
 angles.sort((a,b)=>a-b)
 const p=f=>+angles[Math.floor((angles.length-1)*f)]?.toFixed(3)
 report.screens.push({width,height,subjects:actors.size,onMap,focusFrames,medianAngle:p(.5),p95:p(.95),maxAngle:p(1),maxX,maxY})
}
delete report.angles
console.log(report.screens[0],report.screens[2],report.misses.length,report.misses.slice(0,3),report.exceptions.slice(0,3))
writeFileSync('output/verification/camera-aim.json',JSON.stringify(report,null,2))
if(report.misses.length)process.exitCode=1
