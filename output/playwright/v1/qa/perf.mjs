import {browser,logs,save,ready,info,waitFrame,snapshot,state} from './common.mjs'
const channel=process.argv[2]||'chrome'
const run=process.argv[3]||'main'
const name='perf-'+channel+'-'+run
const b=await browser(channel),p=await b.newPage({viewport:{width:1920,height:1080}})
let r={time:new Date().toISOString(),version:b.version(),sessions:[]}; logs(p,r)
try{
 r.readyMs=await ready(p,'&stats=1&speed=1')
 r.info=await info(p)
 console.log(r.info)
 await p.waitForSelector('#loading',{state:'detached'})
 const test=async(width,height,quality,t,mode,id,duration,warm=650)=>{
  const tag=[width,height,quality,t,mode,id].join('_')
  await p.setViewportSize({width,height});await p.evaluate(({quality,t,mode,id})=>{
    const j=jutland;j.play(false);j.action('quality',quality);j.popup('');j.mode(mode,id);j.seek(t);j.draw()
  },{quality,t,mode,id})
  await waitFrame(p,3);await p.locator('#play').click()
  await p.waitForTimeout(warm)
  const result=await p.evaluate(duration=>new Promise(resolve=>{
   const delta=[],ts=[],j=jutland;let last=null,start=0,first=0;const arr=[]
   const frame=now=>{
    if(last!=null)delta.push(now-last)
    else{first=now;start=j.t}
    last=now
    if(!ts.length||now-ts.at(-1)>=950){ts.push(now);arr.push({ms:Math.round(now-first),q:j.level,ratio:+j.sea.ratio.toFixed(3),size:[j.sea.canvas.width,j.sea.canvas.height],fps:+j.fps.toFixed(1),draw:j.sea.stat,heapMB:Math.round(performance.memory.usedJSHeapSize/1e6)})}
    if(now-first<duration)return requestAnimationFrame(frame)
    const elapsed=now-first,sort=delta.slice().sort((a,b)=>a-b)
    const quantile=q=>+sort[Math.ceil(q*sort.length)-1].toFixed(2)
    resolve({fps:+(1000*delta.length/elapsed).toFixed(2),p50:quantile(.5),p95:quantile(.95),p99:quantile(.99),max:quantile(1),over50:sort.filter(m=>m>50.2).length,over100:sort.filter(m=>m>100.2).length,t0:start,t1:j.t,elapsed,speedRatio:+((j.t-start)/elapsed*1000).toFixed(3),frames:delta.length,audio:[j.audio.enabled,j.audio.listening,j.audio.shotCount],arr,delta:delta.map(n=>+n.toFixed(2))})
   }
   requestAnimationFrame(frame)
  }),duration)
  await p.locator('#play').click()
  const s=await state(p)
  r.sessions.push({tag,mode,id,quality,duration,warm,...result,after:s});save(name,r)
  console.log(tag,result.fps,result.p95,result.max,result.over100,s.level,s.ratio,s.speed,s.mode)
  if(quality===-1)await snapshot(p,name+'-'+tag)
 }
 if(channel==='chrome'&&run==='main'){
   for(const q of [-1,0,1,2,3])await test(1920,1080,q,56884.245,'director','lion',q<0?10000:4200)
   await test(1920,1080,-1,59159,'director','queenmary',9000)
   await test(1920,1080,-1,66780,'aerial','friedrichdergrosse',8000)
   await test(1920,1080,-1,80100,'director','southampton',6000)
   await test(1920,1080,-1,66780,'tactical','friedrichdergrosse',4400)
   await test(2560,1440,-1,56884.245,'director','lion',11000)
   await test(3840,2160,-1,56884.245,'director','lion',13000)
   await test(3840,2160,3,56884.245,'director','lion',4500)
 }else{
    await test(1920,1080,-1,56884.245,'director','lion',9500)
    await test(2560,1440,-1,59159,'director','queenmary',10000)
    await test(3840,2160,-1,56884.245,'director','lion',12000)
 }
} catch(e){r.failure=e.stack; console.error(e)} finally{save(name,r);await b.close()}
