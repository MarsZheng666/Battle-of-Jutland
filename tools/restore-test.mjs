// Compare paused ocean and ship pixels across a WebGL2 context restoration.
import {chromium}from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
const [base='http://127.0.0.1:1916/',out='output/tmp/sea-restore.json',channel='chrome']=process.argv.slice(2)
const browser=await chromium.launch({channel:channel==='bundled'?undefined:channel,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const result={base,date:new Date(),version:browser.version(),errors:[]}
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080},locale:'zh-CN'})
 p.on('pageerror',e=>result.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,240))})
 await p.goto(base+'?inspect=1&quality=2&clean=1&t=56913')
 await p.waitForFunction(()=>window.jutland&&!document.getElementById('loading'))
 const pixels=async()=>{
   await p.waitForFunction(()=>{const a=window.jutland;return a.sea&&!a.frameWanted&&!a.mapping&&a.t===56913})
   await p.waitForFunction(()=>!document.body.classList.contains('awake')&&!document.querySelector('#message.show'))
   await p.waitForTimeout(500)
   return sharp(await p.screenshot()).removeAlpha().raw().toBuffer()
 }
 const diff=(a,b,start,end)=>{
   let sum=0,max=0,changed=0
   for(let i=start*1920*3;i<end*1920*3;i++){
      const v=Math.abs(a[i]-b[i]);sum+=v;max=Math.max(v,max);if(v)changed++
   }
   return {mae:sum/((end-start)*1920*3),max,changed}
 }
 const before=await pixels()
 await p.evaluate(()=>{window.ext=window.jutland.sea.renderer.getContext().getExtension('WEBGL_lose_context');window.ext.loseContext()})
 await p.waitForFunction(()=>window.jutland.mapping&&!window.jutland.sea)
 await p.waitForTimeout(240)
 await p.evaluate(()=>window.ext.restoreContext())
 await p.waitForFunction(()=>!!window.jutland.sea)
 await p.keyboard.press('d')
 const after=await pixels()
 await p.keyboard.press('ArrowLeft')
 await p.waitForFunction(()=>window.jutland.t!==56913&&!window.jutland.frameWanted)
 await p.keyboard.press('ArrowRight')
 const redrawn=await pixels()
 if(process.env.PICTURE_DIFF){
   for(const [name,b] of [['before',before],['after',after],['diff',before.map((x,i)=>Math.min(255,Math.abs(x-after[i])*3))]])await sharp(b,{raw:{width:1920,height:1080,channels:3}}).jpeg({quality:95}).toFile('output/tmp/restore-'+name+'.jpg')
 }
 result.afterSeek=diff(after,redrawn,0,1080)
 result.water=diff(before,after,810,1080)
 result.sky=diff(before,after,0,200)
 result.full=diff(before,after,0,1080)
 result.replay=diff(before,redrawn,0,1080)
 console.log(result)
 if(result.errors.length||result.water.mae>0.1||result.full.mae>0.1||result.replay.mae>0.1)process.exitCode=1
}finally{
 fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n')
 await browser.close()
}
