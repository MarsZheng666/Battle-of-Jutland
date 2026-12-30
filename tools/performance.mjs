// Browser frame callbacks with an optional synchronous WebGL readback.
// Window compositor and the physical monitor are outside the measurement.
import {chromium}from 'playwright'
import fs from 'node:fs'
const [base='http://127.0.0.1:1916/',out='output/tmp/perf.json',channel='chrome',suite='smoke',duration='2600']=process.argv.slice(2)
const report={date:new Date(),base,out,channel,suite,errors:[],warnings:[],cases:[]}
const browser=await chromium.launch({channel:channel==='bundled'?undefined:channel,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,locale:'zh-CN'})
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,420));else if(m.type()==='warning')report.warnings.push(m.text().slice(0,350))})
page.on('pageerror',e=>report.errors.push(e.message))
const save=()=>fs.writeFileSync(out,JSON.stringify(report,null,2))
const main=[
 [1920,1080,2,56884.241,'follow','lion'],
 [1920,1080,2,59158.66,'director','queenmary'],
 [1920,1080,3,66598,'director','invincible'],
 [1920,1080,2,85140,'director','broke'],
 [1920,1080,2,69481,'bridge','ironduke']
]
const vfx=[
 [1920,1080,2,66601,'director','invincible'],
 [1920,1080,3,66601,'follow','invincible'],
 [1920,1080,3,59160,'director','queenmary'],
 [1920,1080,2,69330,'follow','derfflinger'],
 [1920,1080,3,86940,'director','blackprince'],
 [1920,1080,2,84904,'follow','spitfire'],
 [2560,1440,3,59160,'follow','queenmary'],
 [3840,2160,3,66603,'follow','invincible']
]
const night=[
 ...[0,1,2,3].map(q=>[1920,1080,q,80426,'director','dublin']),
 [1920,1080,3,84621,'director','tipperary'],
 [1920,1080,3,86685,'director','thuringen'],
 [1920,1080,3,88622,'follow','petard'],
 [1920,1080,3,94229,'director','pommern'],
 [2560,1440,3,80437,'director','dublin'],
 [3840,2160,3,80437,'director','dublin'],
 [3840,2160,-1,80437,'director','dublin',false]
]
// In contrast to a forced GPU readback, this run follows normal frame scheduling.
const playback=night.map(([w,h,q,t,m,id])=>[w,h,q,t,m,id,false])
const full=[
 [1920,1080,-1,56884.241,'director','lion',false],
 ...[0,1,2,3].map(q=>[1920,1080,q,56884.241,'follow','lion']),
 ...main.slice(1),
 [1920,1080,2,69330,'tactical','ironduke',false],
 [2560,1440,2,59158.66,'director','queenmary'],
 [2560,1440,3,66653,'director','invincible'],
 [3440,1440,2,66653,'director','invincible'],
 [3840,2160,3,56884.241,'follow','lion'],
 [3840,2160,-1,56884.241,'follow','lion',false]
]
try{
  const start=Date.now()
  await page.goto(base+'?inspect=1')
  await page.waitForSelector('body[data-ready=true]',{timeout:29000})
  report.readyMs=Date.now()-start
  report.runtime=await page.evaluate(()=>{
    const r=jutland.sea.renderer,g=r.getContext(),d=g.getExtension('WEBGL_debug_renderer_info')
    return {gpu:d&&g.getParameter(d.UNMASKED_RENDERER_WEBGL),ua:navigator.userAgent,fft:jutland.sea.seaField?.enabled,
        dpr:devicePixelRatio,resources:performance.getEntriesByType('resource').reduce((a,v)=>a+v.transferSize,0)}
  })
  console.log(report.runtime.gpu,report.readyMs)
  for(const [width,height,quality,t,mode,id,read=true]of (suite==='full'?full:suite==='vfx'?vfx:suite==='night'?night:suite==='playback'?playback:main)){
     await page.setViewportSize({width,height})
     const item={width,height,quality,t,mode,id,read}
     const data=await page.evaluate(async({quality,t,mode,id,read,ms})=>{
        const a=jutland,r=a.sea.renderer,gl=r.getContext(),pix=new Uint8Array(4)
        a.play(false)
        a.action('quality',String(quality));a.popup('')
        a.mode(mode,id);a.speed=1;a.slow=false;a.seek(t)
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
        const sync=()=>gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix)
        await frame();await frame()
        let t0=performance.now()
        a.play(true)
        await frame()
        if(read)sync()
        const first=performance.now()-t0
        while(performance.now()-t0<664)await frame()
        const times=[],wait=[],tri=[],calls=[],sizes=[]
        let last=t0=performance.now()
        while(last-t0<ms){
           await frame()
           const w=performance.now()
           if(read)sync()
           const now=performance.now()
           times.push(now-last);wait.push(now-w);last=now
           if(!a.mapping){calls.push(a.sea.stat.calls);tri.push(a.sea.stat.triangles)}
           const s=[a.level,gl.drawingBufferWidth,gl.drawingBufferHeight].join('/')
           if(s!==sizes.at(-1))sizes.push(s)
        }
        a.play(false)
        const p=(A,f)=>A.length?A.sort((a,b)=>a-b)[Math.min(A.length-1,Math.floor(A.length*f))]:null
        const delta=last-t0
        return {first,delta,n:times.length,fps:1000*times.length/delta,median:p(times,.5),p95:p(times,.95),p99:p(times,.99),worst:p(times,1),over33:times.filter(v=>v>33.34).length,
           over100:times.filter(v=>v>100).length,readback:p(wait,.5),tri:p(tri,.5),calls:p(calls,.5),sizes,final:a.t,chart:a.mapping}
     },{...item,ms:Number(duration)})
     console.log(width,quality,id,mode,data.fps.toFixed(1),data.p95.toFixed(1),data.worst.toFixed(1),data.calls,data.tri)
     report.cases.push({...item,...data});save()
  }
}finally{await browser.close();save()}
