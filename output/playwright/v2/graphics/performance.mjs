import {open,save} from './helpers.mjs'
const {p,report,write,wait,act,seek,shot,close}=await open('performance')
const workload=[
 [1920,1080,-1,56882,1,7600,'opening-auto'],
 [1920,1080,2,56903,1,5200,'splash'],
 [1920,1080,2,59159,1,6500,'queen-explosion'],
 [1920,1080,2,80404,1,5100,'searchlight'],
 [1920,1080,2,66780,15,4900,'turn'],
 [1920,1080,3,59159,1,6000,'ultra-explosion'],
 [2560,1440,-1,59159,1,8400,'2k-auto'],
 [3840,2160,-1,59159,1,11500,'4k-auto'],
 [1920,1080,-1,59159,1,10300,'1080-auto'],
]
report.results=[]
try{
 for(const [width,height,q,t,speed,ms,name] of workload){
  await p.setViewportSize({width,height});await wait(120)
  await p.evaluate(([q,t,speed])=>{const a=window.jutland;a.action('quality',String(q));a.popup('');a.speed=speed;a.stats=true;a.seek(t)},[q,t,speed])
  await wait(450)
  const result=await p.evaluate(ms=>new Promise(resolve=>{
   const a=window.jutland;let t0=0,prev=0,frames=[],w=a.sea.canvas
   a.play(true)
   const step=now=>{
    if(!t0)t0=now
    if(prev)frames.push([+(now-t0).toFixed(1),+(now-prev).toFixed(2),+a.t.toFixed(3),a.level,w.width,w.height,a.sea?.stat.calls,a.sea?.stat.triangles,a.sea?.stat.onscreen,a.focus.id,a.sea.effects.plumes.n,a.sea.effects.spray.jet.count,a.sea.effects.shells.count])
    prev=now
    if(now-t0<ms){requestAnimationFrame(step);return}
    a.play(false)
    const summarize=arr=>{let d=arr.map(r=>r[1]).sort((a,b)=>a-b);return {n:d.length,fps:+(1000*d.length/d.reduce((a,b)=>a+b,0)).toFixed(1),p50:d[Math.floor(.5*d.length)],p95:d[Math.floor(.95*d.length)],max:d[d.length-1],over50:d.filter(i=>i>50).length,over100:d.filter(i=>i>100).length}}
    resolve({full:summarize(frames),last:summarize(frames.filter(r=>r[0]>ms-3000)),drawing:[w.width,w.height],endLevel:a.level,frames})
   };requestAnimationFrame(step)
  }),ms)
  save('fps-'+name,{width,height,q,t,speed,ms,name,...result});delete result.frames
  report.results.push({width,height,q,t,speed,ms,name,...result});write();console.log(name,result)
  if(['opening-auto','2k-auto','4k-auto','1080-auto'].includes(name))await shot('perf-'+name)
 }
}finally{await close()}
