import {open,save} from './base.mjs'
const {page:p,browser,failures,messages,env,frame,watch,snap,click,press,drag}=await open({extra:'&stats=1&speed=1'})
const runs=[]
try{
 for(const [w,h,quality,t,mode,name,duration=5400] of [
 [1920,1080,-1,56883,'director','opening',11000],
 [1920,1080,2,59159,'director','loss',6300],
 [1920,1080,2,66779,'aerial','turn'],
 [1920,1080,2,72417,'director','dusk'],
 [1920,1080,2,86680,'director','midnight'],
 [1920,1080,2,69780,'tactical','chart'],
 [2560,1440,2,56883,'director','2k'],
 [3840,2160,3,56883,'director','4kUltra'],
 [3840,2160,-1,56883,'director','4kAuto',13800],
 [1920,1080,0,56883,'director','low'],
 [1920,1080,1,56883,'director','medium'],
 [1920,1080,2,56883,'director','high2'],
 ]){
 await p.setViewportSize({width:w,height:h})
 await p.evaluate(([quality,t,mode])=>{const a=jutland;a.action('quality',''+quality);a.popup('');a.seek(t);a.mode(mode,a.sim.event(t).ship)},[quality,t,mode])
 await frame();await p.waitForTimeout(750)
 const out=await p.evaluate(async duration=>{
  const a=jutland,values=[],delays=[],mem=performance.memory?.usedJSHeapSize
  let first,last,mark=0,previous=-1
  const now=()=>new Promise(done=>requestAnimationFrame(done))
  first=last=await now();a.play(true)
  do{
   const t=await now(),elapsed=t-first
   if(t>last)delays.push(t-last)
   last=t
   if(elapsed>mark){values.push([Math.round(elapsed),a.t,a.level,sea.width,sea.height,a.sea?.stat?.calls,Math.round(a.sea?.stat?.triangles/1000),a.fps,a.focus.id]);mark+=900}
  }while(last-first<duration)
  a.play(false)
  const sorted=[...delays].sort((a,b)=>a-b),n=delays.length
  return {n,elapsed:last-first,meanFPS:1000*n/(last-first),p50:sorted[Math.floor(n*.5)],p95:sorted[Math.floor(n*.95)],p99:sorted[Math.floor(n*.99)],max:sorted.at(-1),over50:sorted.filter(d=>d>50.4).length,over100:sorted.filter(d=>d>100.4).length,values,delays:delays.map(d=>+d.toFixed(1)),mem,memEnd:performance.memory?.usedJSHeapSize}
 },duration)
 runs.push({w,h,quality,t,mode,name,...out})
 console.log(name,out.meanFPS.toFixed(1),out.p95.toFixed(1),out.max.toFixed(1),out.over100,out.values.at(-1))
 save('performance'+(process.env.QA_SUFFIX||''),{env,runs,failures,messages})
 if(['2k','4kUltra','4kAuto','turn','midnight'].includes(name))await watch('perf-'+name)
 }
}finally{await browser.close()}
