import {page,browser,record,shot,press,click,frame,wait,state,seek,drag} from './session.mjs'
try{
 const result=await page.evaluate(()=>{
 const a=window.jutland,d=a.director,sim=a.sim,T=d.tour,shots=[],angles=[],shoot=[],dialog=[],counts={},torps=[]
 let last=null
 for(let j=0;j<Math.ceil(T.duration*20);j++){
   const u=j/20,t=T.time(u),c=d.cue(t),e=sim.event(t)
   if(c.key===last?.key){last.len=+(u-last.u+.05).toFixed(2);last.end=t; continue}
   last={u,t,end:t,len:.05,key:c.key,shot:c.name,id:c.id,event:e.id,subject:e.ship}
   shots.push(last);counts[c.name]=1+(counts[c.name]||0)
 }
 const arc=x=>Math.atan2(Math.sin(x),Math.cos(x))*180/Math.PI
 for(const v of sim.combat.salvos){
   for(const star of v.stars){
    const t=star.start,c=d.cue(t),s=sim.byId[c.id]
    if(c.name==='chart'||!s.salvos.includes(v))continue
    sim.seek(t,c.id)
    const frame=d.frame(t,c),p=frame.position,o=frame.look,ft=v.to.state,phi=Math.atan2(o.x-p.x,p.z-o.z)
    const delta=arc(Math.atan2(ft.x-p.x,p.z-ft.z)-phi)
    const vertical=arc(Math.atan2((ft.heave||0)-p.y,Math.hypot(ft.x-p.x,ft.z-p.z))-Math.atan2(o.y-p.y,Math.hypot(o.x-p.x,o.z-p.z)))
    const fov=frame.fov,hfov=Math.atan(Math.tan(fov*Math.PI/360)*innerWidth/innerHeight)*180/Math.PI
    shoot.push({t,ev:sim.now.id,shot:c.name,from:c.id,to:v.to.id,aim:frame.aim,delta,vertical,fov,hfov,inFrame:Math.abs(delta)<hfov&&Math.abs(vertical)<fov*.5,dist:Math.hypot(ft.x-s.state.x,ft.z-s.state.z),volley:v.time})
   }
 }
 for(let i=0;i<a.db.chron.length-1;i++){
   const e=a.db.chron[i],dur=T.fromTime(a.db.chron[i+1].time)-T.fromTime(e.time)
   dialog.push({id:e.id,time:e.time,title:e.title,len:e.detail.length,dur,cps:e.detail.length/dur})
 }
 for(const b of sim.combat.torpedoes)torps.push([b.start,b.finish,b.from?.id,b.to?.id])
 const s=shots.map(q=>q.len).sort((a,b)=>a-b)
 return {counts,shots,shoot,dialog,torps,total:T.duration,median:s[s.length>>1],sum:s.reduce((a,x)=>a+x,0),all:sim.combat.salvos.length}
 })
 record('analysis',result)
 console.log('duration',result.total,'median',result.median,'count',result.shots.length,result.counts)
 console.log('sub second',result.shots.filter(x=>x.len<1))
 console.log('salvos',result.all,new Set(result.shoot.map(x=>x.from+x.volley)).size,result.shoot.length,result.shoot.filter(x=>!x.inFrame).length,'top',result.shoot.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)).slice(0,5))
 console.log('cps>5',result.dialog.filter(q=>q.cps>5).length,'fastest',result.dialog.sort((a,b)=>b.cps-a.cps).slice(0,4))
 console.log('torpedo',result.torps.slice(0,10))
}finally{await browser.close()}
