// Measure first use and immediate replay in a fresh browser per scene.
import {chromium}from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
const [base='http://127.0.0.1:1916/',out='output/tmp/startup.json',times='59160,66600,80427',q='2',channel='chrome']=process.argv.slice(2)
const report={date:new Date(),base,channel,quality:+q,viewport:{width:1920,height:1080},runs:[]}
fs.mkdirSync(path.dirname(out),{recursive:true})
for(const target of times.split(',').map(Number)){
 const result={target,errors:[],warnings:[]}
 const browser=await chromium.launch({channel:channel==='bundled'?undefined:channel,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
 try{
   report.version=browser.version()
   const p=await browser.newPage({viewport:report.viewport,locale:'zh-CN',deviceScaleFactor:1})
   p.on('pageerror',e=>result.errors.push(e.message))
   p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,320));if(m.type()==='warning')result.warnings.push(m.text().slice(0,200))})
   await p.addInitScript(()=>{
     const obs=new MutationObserver(()=>{
       if(document.body?.dataset.ready==='true'){window.readyAt=performance.now();obs.disconnect()}
     })
     obs.observe(document,{subtree:true,attributes:true,attributeFilter:['data-ready']})
   })
   await p.goto(base+'?inspect=1&speed=1&quality='+q+'&t='+(target-2))
   await p.waitForFunction(()=>window.readyAt&&window.jutland,null,{timeout:60000})
   Object.assign(result,await p.evaluate(()=>{
     const r=window.jutland.sea.renderer,g=r.getContext(),i=g.getExtension('WEBGL_debug_renderer_info')
     return {ready:Math.round(window.readyAt),graphics:i&&g.getParameter(i.UNMASKED_RENDERER_WEBGL),programs:r.info.programs.length}
   }))
   await p.waitForTimeout(520)
   for(const phase of ['first','second']){
     await p.evaluate(t=>window.jutland.seek(t-1),target)
     await p.waitForTimeout(300)
     result[phase]=await p.evaluate(target=>new Promise(resolve=>{
       const a=window.jutland,b=a.sea,rows=[]
       let prev=0,start=performance.now()
       a.play(true)
       const frame=now=>{
         if(prev)rows.push({t:+a.t.toFixed(4),ms:+(now-prev).toFixed(1),programs:b.renderer.info.programs.length,smoke:b.effects.plumes.n})
         prev=now
         if(a.t<target+3.8&&now-start<20000)return requestAnimationFrame(frame)
         a.play(false)
         const peak=arr=>arr.reduce((x,y)=>x.ms>y.ms?x:y)
         const i=rows.findIndex(r=>r.smoke>0),j=i>=0?i:rows.findIndex(r=>r.t>=target)
         const spike=peak(rows),k=rows.indexOf(spike)
         const sorted=rows.map(r=>r.ms).sort((a,b)=>a-b)
         const near=rows.slice(Math.max(0,j-2),j+4)
         resolve({frames:rows.length,end:rows.at(-1).t,ms95:sorted[Math.floor(sorted.length*.95)],peak:spike,around:rows.slice(Math.max(0,k-1),k+2),firstTail:peak(near),near})
       }
       requestAnimationFrame(frame)
     }),target)
   }
   console.log(target,'ready',result.ready,'ms, first',result.first.peak.ms,'ms, second',result.second.peak.ms,'ms, programs',result.programs,'to',result.first.peak.programs,'errors',result.errors.length)
 }finally{
   report.runs.push(result)
   fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n')
   await browser.close()
 }
}
if(report.runs.some(r=>r.errors.length||!r.second||r.second.end<r.target+3.79))process.exitCode=1
