import {browser,logs,save,ready,info,waitFrame,snapshot,state} from './common.mjs'
const b=await browser(),p=await b.newPage({viewport:{width:1920,height:1080}}),r={}
logs(p,r)
try{
  r.ready=await ready(p,'&speed=1800&stats=1&event=0');r.info=await info(p);await p.waitForSelector('#loading',{state:'detached'})
  await p.locator('#play').click()
  r.run=await p.evaluate(()=>new Promise(done=>{
    const j=jutland,start=performance.now(),steps=[],events=[],times=[],lost=[],cuts=[];let last=start,id=-1,shot=''
    const frame=()=>{
      const now=performance.now(),ms=now-start,d=now-last
      times.push(d);last=now
      if(!steps.length||ms-steps.at(-1).ms>=1000)steps.push({ms,t:j.t,id:j.sim.now.id,mode:j.director.mode,map:j.mapping,q:j.level,ratio:j.sea?.ratio,fps:j.fps,visible:j.sea?.stat?.onscreen,heapMB:performance.memory.usedJSHeapSize/1e6})
      if(id!==j.sim.now.id){id=j.sim.now.id;events.push(id)}
      if(shot!==j.lastShot){shot=j.lastShot;cuts.push({shot,t:j.t,ms})}
      if(d>50)lost.push({ms,t:j.t,id,shot,d})
      if(!j.running||ms>125000){
         times.sort((a,b)=>a-b)
         done({ms,t:j.t,frames:times.length,fps:times.length*1000/ms,p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],p99:times[Math.floor(times.length*.99)],longest:times.at(-1),lost,events,steps,cuts,shots:j.audio.shotCount,enabled:j.audio.enabled})
      }else requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }))
  r.end=await state(p);await snapshot(p,'endToEnd');save('endToEnd',r)
  console.log('session',r.run.ms,r.run.frames,r.run.fps,r.run.p95,r.run.p99,r.run.longest,r.run.lost.length,r.run.events.length,r.end)
  const list=await p.evaluate(()=>jutland.sim.ships.map(s=>s.id))
  r.vessels=[]
  for(const id of list){
     const q=await p.evaluate(async id=>{
        const j=jutland,a=j.archive,t=performance.now()
        a.show('subject',id)
        await new Promise(done=>requestAnimationFrame(done))
        const img=document.querySelector('.gallery img')
        if(img)await img.decode().catch(()=>{})
        const inspect=a.stand
        const result={id,ms:performance.now()-t,photo:img?.alt||'',w:img?.naturalWidth||0,direct:!!a.sim.byId[id].photo,refs:document.querySelectorAll('.rightText .cites a').length,model:!!document.querySelector('#modelView canvas'),triangles:inspect?.r.info.render.triangles,parts:inspect?.actor?.turrets?.length,geo:inspect?.r.info.memory.geometries,heapMB:performance.memory.usedJSHeapSize/1e6}
        a.close(false);return result
     },id)
     r.vessels.push(q)
     if(r.vessels.length%25===0)save('endToEnd',r)
  }
  console.log('vessels',r.vessels.length,r.vessels.filter(v=>v.direct).length,r.vessels.filter(v=>!v.photo).length,r.vessels.filter(v=>!v.model||!v.triangles||!v.refs||v.photo&&!v.w).length)
} catch(e){r.error=e.stack;console.log(e)}finally{save('endToEnd',r);await b.close()}
