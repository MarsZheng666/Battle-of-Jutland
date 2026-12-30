import {open,save} from './base.mjs'
const {page:p,browser,failures,messages,env,frame,watch,snap,click,press,drag,seek}=await open({w:1440,h:810})
try{
 const audit=await p.evaluate(()=>{
 const a=jutland,d=a.director,s=a.sim,db=a.db,all=s.ships
 const inventory={ships:all.length,classes:Object.keys(db.classes).length,photos:all.filter(q=>q.photo).length,related:all.filter(q=>!q.photo&&a.archive.relate(q)).length,noPhoto:all.filter(q=>!a.archive.relate(q)).map(q=>q.id),sources:Object.keys(db.sources).length,events:db.chron.length,chapters:db.chapters.length,unreferenced:db.chron.filter(q=>!q.refs?.length).map(q=>q.id),salvos:s.combat.salvos.length,torpedoes:s.combat.torpedoes.length,clock:d.tour.duration,contacts:db.contacts}
 const times=[...new Set(db.chron.map(q=>q.time).concat([56884.245,57600.1,57721.3,57768,57844,59162,59175,59221,59225,65951.5,66624.1,66687,69845,70308,72424,80442,84783.5,86420,92738,94214,97803]))]
 const exceptions=[],frames=[],mismatch=[]
 function state(t,pass){
   const cue=d.cue(t);s.seek(t,cue.id);const shot=d.frame(t,cue),e=s.now
   const cv=q=>[q.x,q.z,q.vx,q.vz,q.speed,q.bearing,q.heave,q.pitch,q.roll,q.adrift,q.blast,q.foregone,q.stern,q.water,q.deadMachinery,q.disabled,q.damage?.time,q.fires.map(v=>v.time),q.sinking,q.lost,q.visible,q.charred,q.trim,q.list,q.sink,q.sections,q.split,q.fracture,q.gap,q.severity,q.cap,q.progress,q.salvo?.id,q.window?.start,q.target?.id]
   const utc=t,weather=s.weather,model=all.map(q=>cv(q.state)),active=s.active.map(q=>q.id),fish=s.torpedoes.map(q=>[q.start,q.from,q.to])
   if(pass===0){
      if(t<db.chapters[e.chapter].time||t>=(db.chapters[e.chapter+1]?.time??Infinity))exceptions.push({t,error:'outside chapter',id:e.id,chapter:e.chapter,interval:[db.chapters[e.chapter].time,db.chapters[e.chapter+1]?.time]})
      if(model.some(q=>q.some(x=>typeof x==='number'&&!isFinite(x))))exceptions.push({t,error:'numeric'})
      if(Math.abs(d.tour.time(d.tour.fromTime(t))-t)>.0001)exceptions.push({t,error:'tour inversion'})
      if(!s.byId[cue.id].state.visible&&cue.name!=='chart')exceptions.push({t,error:'hidden focus',cue:cue.name,id:cue.id})
      frames.push({t,ev:e.id,cue:cue.name,focus:cue.id,aim:shot.aim,visible:model.filter(q=>q[20]).length,active:active.length,fish:fish.length,period:s.weather.period})
   }
   return JSON.stringify({utc,model,weather,active,fish,laid:s.laid,shot})
 }
 const first=times.map(t=>state(t,0))
 for(let i=times.length-1;i>=0;i--){const v=state(times[i],1);if(first[i]!==v)mismatch.push(times[i])}
 let counts=0,withDirector=0,worst=0,aimbad=[],maxangle=null,duplicates=0
 for(const fire of s.combat.salvos){
  for(const star of fire.stars){
   counts++;const t=star.start,cue=d.cue(t)
   if(cue.id!==fire.from.id||cue.name==='chart')continue
   withDirector++;s.seek(t,cue.id);const q=d.frame(t,cue),o=q.look,f=q.position,target=fire.to.state
   const diff=Math.atan2(o.x-f.x,f.z-o.z)-Math.atan2(target.x-f.x,f.z-target.z)
   const err=Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))*180/Math.PI
   const halfFov=Math.atan(Math.tan(q.fov*.5*Math.PI/180)*d.width/d.height)*180/Math.PI
   const entry={t,from:fire.from.id,to:fire.to.id,aim:q.aim,angle:err,halfFov,cue:cue.name}
   if(err>worst){worst=err;maxangle=entry}
   if(err>halfFov||!q.aim)aimbad.push(entry)
   if(q.aim!==fire.to.id)duplicates++
  }
 }
 return {inventory,frames,exceptions,mismatch,counts,withDirector,maxangle,aimbad,duplicates}
 })
 save('audit',{...audit,env,messages,failures});console.log({...audit.inventory,contacts:'...',noPhoto:audit.inventory.noPhoto.length},audit.exceptions,audit.mismatch,audit.counts,audit.withDirector,audit.maxangle,audit.aimbad.slice(0,5),audit.duplicates)
 const tracks=await p.evaluate(()=>{
  const a=jutland,s=a.sim,ships=s.ships,db=a.db
  const rows=ships.map(k=>({id:k.id,l:k.spec.length*.5,w:k.spec.beam*.5,limit:k.lossAt+(k.loss?.duration||0),speedLimit:k.spec.speed,top:0,topTime:0}))
  const intrusions=new Map(),mismatches=new Map()
  let min={distance:1e7},samples=0
  const arc=r=>Math.abs(Math.atan2(Math.sin(r),Math.cos(r)))*180/Math.PI
  const extent=(u,p,q)=>Math.abs(u.c*p+u.s*q)*u.l+Math.abs(u.c*q-u.s*p)*u.w
  for(let t=db.start;t<=db.end;t+=8){
   const bins=new Map()
   for(const u of rows){
    if(u.limit<=t)continue
    samples++;s.at(u.id,t,u)
    if(u.speed>u.top){u.top=u.speed;u.topTime=t}
    u.c=Math.sin(u.bearing);u.s=-Math.cos(u.bearing)
    const err=arc(u.bearing-Math.atan2(u.vx,-u.vz))
    if(u.speed>8&&err>25){
      const old=mismatches.get(u.id);if(!old||old.angle<err)mismatches.set(u.id,{id:u.id,angle:err,t,speed:u.speed})
    }
    const x=Math.floor(u.x/275),z=Math.floor(u.z/275)
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
     const arr=bins.get((x+i)*1e5+(z+j));if(!arr)continue
     for(const v of arr){
      const dx=v.x-u.x,dz=v.z-u.z,d2=dx*dx+dz*dz
      if(d2<min.distance**2)min={t,a:u.id,b:v.id,distance:Math.sqrt(d2)}
      if(d2>(u.l+v.l+5)**2)continue
      const slack=(p,q)=>extent(u,p,q)+extent(v,p,q)-Math.abs(dx*p+dz*q)
      const inset=Math.min(slack(u.c,u.s),slack(-u.s,u.c),slack(v.c,v.s),slack(-v.s,v.c))
      if(inset>0){
       const key=u.id+':'+v.id,old=intrusions.get(key)
       if(!old||inset>old.inset)intrusions.set(key,{a:u.id,b:v.id,inset,t,distance:Math.sqrt(d2),angle:arc(v.bearing-u.bearing)})
      }
     }
    }
    const key=x*1e5+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(u)
   }
  }
  return {samples,min,intrusions:[...intrusions.values()].sort((a,b)=>b.inset-a.inset),mismatches:[...mismatches.values()].sort((a,b)=>b.angle-a.angle),speed:rows.map(({id,speedLimit,top,topTime})=>({id,speedLimit,top,topTime})).sort((a,b)=>b.top-a.top)}
 })
 save('tracks',{...tracks,messages,failures});console.log(tracks.samples,tracks.min,tracks.intrusions.slice(0,5),tracks.mismatches.slice(0,6),tracks.speed.slice(0,5))
}finally{await browser.close()}
