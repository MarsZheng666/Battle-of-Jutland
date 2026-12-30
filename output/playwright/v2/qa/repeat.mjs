import {execFileSync} from 'node:child_process'
import {open,save} from './base.mjs'
const gpu=()=>execFileSync('nvidia-smi',['--query-gpu=utilization.gpu,memory.used,temperature.gpu','--format=csv,noheader,nounits'],{windowsHide:true,encoding:'utf8'}).trim()
const baseline=gpu()
const {page:p,browser,failures,messages,env,frame,watch,snap,click,press,drag}=await open({extra:'&stats=1&speed=1'})
const runs=[]
try{
 for(const [w,h,quality,t,mode,name,duration=6500] of [
 [1920,1080,2,59159,'director','lossCold',7200],
 [1920,1080,2,59159,'director','lossWarm',7200],
 [1920,1080,2,66780,'aerial','turnMain'],
 [3840,2160,3,56883,'director','ultraAgain',8200],
 [3840,2160,-1,56883,'director','autoAgain',12400],
 [1920,1080,2,56883,'director','highAgain'],
 ]){
 const background=gpu() 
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
 runs.push({baseline,background,w,h,quality,t,mode,name,...out})
 console.log(name,out.meanFPS.toFixed(1),out.p95.toFixed(1),out.max.toFixed(1),out.over100,out.values.at(-1))
 save('repeat',{env,runs,failures,messages})
 if(['2k','4kUltra','4kAuto','turn','midnight'].includes(name))await watch('perf-'+name)
 }
}finally{await browser.close()}

