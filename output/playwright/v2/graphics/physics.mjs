import {open,save} from './helpers.mjs'
const {p,wait,shot,seek,act,report,close}=await open('physics',{query:'&clean=1&quality=2'})
const measure=()=>p.evaluate(()=>{
 const a=window.jutland,s=a.sim,z=a.sea,f=z.effects,ship=a.focus,o=z.fleet.ships.get(ship.id),w=z.U
 const target=s.byId[a.director.shot.aim]
 const arr=f.spray.jet.attrs[0].array
 const allSplash=[];for(let i=0;i<f.spray.jet.count;i++)allSplash.push(Math.hypot(arr[i*4]+z.base.x-ship.state.x,arr[i*4+2]+z.base.z-ship.state.z))
 const m=ship.mounts?.find(q=>q.part.name==='Q')
 const last=s.combat.salvos.find(u=>u.from.id==='lion'&&u.time>56880),star=last.stars[0]
 const active=s.active.flatMap(u=>u.stars).filter(r=>a.t>=r.start&&a.t<r.time)
 const idx=active.indexOf(star),r=idx*16,l=f.shells.instanceMatrix.array
 const round=idx<0?null:[l[r+12]+z.base.x,l[r+13],l[r+14]+z.base.z]
 return{t:a.t,ship:ship.id,disabled:ship.state.disabled,visible:ship.state.visible,aim:a.director.shot.aim,
  targetXY:target&&z.project(target.state.x,target.state.heave+(target.airship?0:10),target.state.z),
  active:active.length,round,idx,instances:f.shells.count,
  grade:Array.from(o?.U.gunGrade.value||[]),kick:Array.from(o?.U.gunKick.value||[]),
  guns:o?.turrets.map(t=>[t.t.name,t.m.rotation.y,t.gun.rotation.z]),
  sprayCount:f.spray.jet.count,nearSpray:allSplash.filter(d=>d<ship.plan.h+30).length,wakeIndices:f.wake.k,
  plumes:f.plumes.n,lamps:w.uLampCount.value,
  speed:ship.state.speed,bearing:ship.state.bearing,roll:ship.state.roll,pitch:ship.state.pitch,heave:ship.state.heave,
  level:z.fleet.visible.find(o=>o.ship===ship)?.level,shadow:w.uShadows.value,spectrum:w.uSpectrum.value,
  origin:[ship.state.x,ship.state.z],state:[ship.state.sink,ship.state.split,ship.state.list,ship.state.trim]}
})
try{
 report.samples=[]
 report.facts=await p.evaluate(()=>{
   const a=window.jutland,s=a.sim,d=a.db,q=s.combat.salvos.find(v=>v.from.id==='lion'&&v.time>56880),r=q.stars[0]
   const refs=k=>(k.refs||[]).filter(id=>!Object.hasOwn(d.sources,id))
   const records=['chron','damage','gunfire','torpedoes','searchlights'].map(k=>[k,d[k].length,d[k].filter(v=>!v.refs?.length).length,d[k].flatMap(refs).length])
   return{shipCount:s.ships.length,chapters:d.chapters.length,records,sources:Object.keys(d.sources).length,ordnance:s.combat.salvos.length,
   torps:s.combat.torpedoes.slice(0,2),sample:{time:q.time,from:q.from.id,to:q.to.id,calibre:q.calibre,count:q.stars.length,muzzle:r.muzzle,start:r.start,x:r.x,y:r.y,z:r.z,end:r.time,dt:r.time-r.start,angle:r.angle,tilt:r.tilt}}
 })
 const fire=report.facts.sample
 const age=[-.5,0,.15,.3,.6,1.5,2.5,fire.dt*.25,fire.dt*.5,fire.dt*.75,fire.dt-.01,fire.dt+.02]
 for(const u of age){await seek(fire.start+u,'bridge','lion');report.samples.push(await measure());if([-.5,.15,.6,2.5].includes(u))await shot('kick-'+u)}
 const cases={
  queenmary:[59160.7,59173,59183,59194,59202,59208,59216],
  invincible:[66600.8,66613,66624,66634,66646,66660,66684],
  indefatigable:[57721,57736,57753,57766.4,57785,57814],
  pommern:[94218,94229,94239],
  friedrichdergrosse:[66780,66820,66860,66900,66940],
  lion:[57601,57608,57645,57706,57980],nestor:[59149,59157,59169],
  dublin:[80402,80415,80424],s35:[70186,70197],g40:[99121,99125],spitfire:[85018,85020,85021.3,85025]}
 for(const [id,times] of Object.entries(cases)){
  for(const t of times){
   const mode=['friedrichdergrosse','nestor','spitfire'].includes(id)?'aerial':'follow'
   await seek(t,mode,id);report.samples.push(await measure());await shot('close-'+id+'-'+t)
  }
 }
 const alignment=await p.evaluate(()=>{
  const a=window.jutland,d=a.director,s=a.sim,ships=s.byId,rows=[]
  d.set('director')
  for(const u of s.combat.salvos){
    const t=u.time+.03,c=d.cue(t)
    if(c.id!==u.from.id||c.name==='chart')continue
    s.seek(t,c.id)
    const q=d.frame(t,c,true),v=u.to.state
    const cam=q.position,look=q.look,angle=(x,z)=>Math.atan2(x-cam.x,cam.z-z)
    const rx=angle(q.look.x,q.look.z),tx=angle(v.x,v.z),diff=Math.atan2(Math.sin(tx-rx),Math.cos(tx-rx))
    const vf=q.fov*Math.PI/180/2,hf=Math.atan(Math.tan(vf)*innerWidth/innerHeight)
    const dy=Math.atan2(v.heave+(u.to.airship?0:10)-cam.y,Math.hypot(v.x-cam.x,v.z-cam.z))-Math.atan2(look.y-cam.y,Math.hypot(look.x-cam.x,look.z-cam.z))
    rows.push({t,from:c.id,to:u.to.id,aim:q.aim,shot:c.name,yaw:diff*180/Math.PI,halfHFOV:hf*180/Math.PI,pitch:dy*180/Math.PI,halfVFOV:q.fov/2,inFrame:Math.abs(diff)<hf&&Math.abs(dy)<vf})
  }
  return rows
 })
 save('alignment',alignment);report.alignment={n:alignment.length,outside:alignment.filter(v=>!v.inFrame),other:alignment.filter(v=>v.aim!==v.to)}
}finally{await close()}
