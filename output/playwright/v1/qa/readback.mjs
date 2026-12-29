import {browser,logs,save,ready,info,waitFrame,snapshot,state} from './common.mjs'
const channel=process.argv[2]||'chrome',name='readback-'+channel
const b=await browser(channel),p=await b.newPage({viewport:{width:1920,height:1080}})
const r={time:new Date().toISOString(),browser:b.version(),sessions:[]};logs(p,r)
try{
 r.ready=await ready(p,'&stats=1&speed=1');r.info=await info(p);await p.waitForSelector('#loading',{state:'detached'})
 if(!r.info.gpu){await snapshot(p,name+'-no-gpu');throw Error('No WebGL2')}
 for(const [width,height,q,t]of [[1920,1080,-1,56884.245],[2560,1440,-1,59160],[3840,2160,-1,56884.245],[3840,2160,3,56884.245]]){
  await p.setViewportSize({width,height});await p.evaluate(({q,t})=>{const j=jutland;j.play(false);j.action('quality',q);j.popup('');j.mode('director');j.seek(t);j.draw()},{q,t});await waitFrame(p,4)
  await p.locator('#play').click();await p.waitForTimeout(650)
  const result=await p.evaluate(()=>new Promise(done=>{
    const j=jutland,g=j.sea.renderer.getContext(),bytes=new Uint8Array(4);const times=[],cost=[],colors=new Set(),r=[]
    const run=now=>{
       const pre=performance.now()
       g.readPixels(g.drawingBufferWidth>>1,g.drawingBufferHeight>>1,1,1,g.RGBA,g.UNSIGNED_BYTE,bytes)
       const time=performance.now()
       colors.add(bytes.join('-'))
       times.push(time);cost.push(time-pre)
       if(!r.length||time-r.at(-1).time>1000)r.push({time,fps:j.fps,ratio:j.sea.ratio,quality:j.level,pixels:[g.drawingBufferWidth,g.drawingBufferHeight],draw:j.sea.stat})
       if(time-times[0]<5400)return requestAnimationFrame(run)
       const ms=time-times[0],delta=times.slice(1).map((n,i)=>n-times[i]).sort((a,b)=>a-b),q=(arr,n)=>+arr[Math.floor((arr.length-1)*n)].toFixed(2)
       done({fps:+(delta.length/ms*1000).toFixed(2),p50:q(delta,.5),p95:q(delta,.95),p99:q(delta,.99),max:q(delta,1),ms,frames:delta.length,meanReadMs:+(cost.reduce((s,a)=>s+a,0)/cost.length).toFixed(3),colors:colors.size,r})
    }
    requestAnimationFrame(run)
  }))
  await p.locator('#play').click()
  const s=await state(p);r.sessions.push({width,height,q,t,result,after:s});save(name,r)
  console.log(channel,width,q,result.fps,result.p95,result.max,result.meanReadMs,s.level,s.ratio,result.colors)
 }
 await snapshot(p,name+'-4k')
} catch(e){r.failure=e.stack;console.error(e)} finally{save(name,r);await b.close()}
