import {run} from './run.mjs'
await run('performance',async({page,add,go,snap,click,esc,act,size,drag,jump,event,mode,state})=>{
 await go()
 await click('#speed');await act('rate',1)
 await click('#settings');await act('switch','stats');await esc()
 const sample=async(label,duration=3600)=>{
  await click('#play')
  const data=await page.evaluate(async duration=>{
    const j=jutland,canvas=document.querySelector('#sea'),frames=[],framesNow=[],trace=[]
    let first=performance.now(),prev=first,start=j.t,last
    while(performance.now()-first<duration) {
      let raf=await new Promise(s=>requestAnimationFrame(s)),now=performance.now()
      if(last!=null){frames.push(raf-last);framesNow.push(now-prev)}
      if(frames.length%72===0)trace.push([j.t,j.lastShot,j.level,j.sea.ratio,canvas.width,canvas.height,j.sea.stat?.calls,j.sea.stat?.triangles,j.mapping])
      last=raf;prev=now
    }
    const stats=f=>{const sorted=f.slice().sort((a,b)=>a-b),fps=1000*f.length/f.reduce((s,n)=>s+n,0);return {fps,p95:sorted[Math.floor(sorted.length*.95)],longest:sorted.at(-1),over17:f.filter(n=>n>17).length,over34:f.filter(n=>n>34).length}}
    return {view:[innerWidth,innerHeight],elapsedMs:performance.now()-first,displayedTime:j.t-start,steps:frames.length,start,last:j.t,quality:j.quality,Hud:document.querySelector('#fps').textContent,raf:stats(frames),wall:stats(framesNow),trace}
  },duration)
  add(label,data);console.log(label,data.wall.fps,data.Hud);await snap('perf-'+label);await click('#play')
 }
 await jump(66780);await sample('1080-turn')
 await size(2560,1440);await jump(59160);await sample('1440-explosion')
 await size(3840,2160);await jump(59160);await sample('2160-explosion')
 await click('#settings');await act('quality',3);await esc();await jump(59160);await sample('2160-max')
 await mode('tactical');await jump(66932);await sample('2160-map')
})
