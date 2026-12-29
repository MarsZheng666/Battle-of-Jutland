import {browser,logs,save,ready,info,waitFrame,snapshot,state} from './common.mjs'
const r={}
for(let n=0;n<3;n++){
 const b=await browser(),p=await b.newPage({viewport:{width:1920,height:1080}})
 try{
  const row=r[n]={};logs(p,row);row.ready=await ready(p,'&speed=1800&stats=1&t=-15500')
  row.info=await info(p);await p.waitForSelector('#loading',{state:'detached'})
  row.before=await state(p)
  await p.locator('#play').click()
  row.test=await p.evaluate(()=>new Promise(done=>{
    const j=jutland,start=performance.now(),lost=[],cuts=[],times=[];let last=start,prev=''
    const frame=()=>{
       const now=performance.now(),elapsed=now-start,d=now-last;last=now
       if(j.lastShot!==prev){cuts.push({shot:j.lastShot,elapsed,t:j.t,d});prev=j.lastShot}
       if(d>42)lost.push({shot:j.lastShot,elapsed,t:j.t,d})
       times.push(d)
       if(elapsed<6400)return requestAnimationFrame(frame)
       done({cuts,lost,frames:times.length,elapsed,fps:times.length*1000/elapsed})
    }
    requestAnimationFrame(frame)
  }))
  await p.locator('#play').click();console.log(n,row.test)
  if(n===2){
    const cdp=await p.context().newCDPSession(p)
    await p.evaluate(()=>{jutland.seek(72420);jutland.speed=1;jutland.draw()})
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:16});await p.locator('#play').click()
    row.cpu16x=[]
    for(let k=0;k<7;k++){await p.waitForTimeout(1550);row.cpu16x.push(await p.evaluate(()=>{let j=jutland;return {t:j.t,fps:j.fps,level:j.level,ratio:j.sea.ratio,visible:j.sea.stat.onscreen}}))}
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await snapshot(p,'cold-throttle')
    console.log('cpu',row.cpu16x)
  }
 }catch(e){r[n].error=e.stack;console.error(e)}finally{await b.close();save('cold',r)}
}
