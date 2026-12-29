import {browser,logs,save,ready,info,waitFrame,snapshot,state} from './common.mjs'
const r={}
for(const path of ['normal','deep']){
 const b=await browser(),p=await b.newPage({viewport:{width:1920,height:1080}})
 try{
    const row=r[path]={};logs(p,row)
    row.ready=await ready(p,path==='normal'?'':'&t=-13500');row.info=await info(p);await p.waitForSelector('#loading',{state:'detached'})
    if(path==='normal'){await p.locator('#chapters').click();await p.locator('[data-act="begin"]').click()}else await p.locator('#play').click()
    row.result=await p.evaluate(()=>new Promise(done=>{
      const j=jutland,start=performance.now(),cuts=[],lost=[];let shot='',frames=0,prev=start
      const frame=()=>{
         const now=performance.now(),dt=now-prev,ms=now-start;prev=now;frames++
         const c={shot:j.lastShot,t:j.t,dt,ms,map:j.mapping}
         if(shot!==j.lastShot){cuts.push(c);shot=j.lastShot}
         if(dt>45)lost.push(c)
         if(ms>48000||!j.running||(!j.mapping&&cuts.length&&ms-cuts.at(-1).ms>2100)){done({ms,frames,fps:frames*1000/ms,cuts,lost,speed:j.speed});return}
         requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    }))
    row.after=await state(p);await snapshot(p,'guide-'+path);console.log(path,row.result)
 }catch(e){r[path].error=e.stack;console.log(e)}finally{await b.close();save('guide',r)}
}
