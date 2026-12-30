import {chromium}from 'playwright'
import fs from 'node:fs'
const base=process.env.URL||'http://127.0.0.1:1916/',folder=process.env.SHOTS||'output/tmp/gallery/'
fs.mkdirSync(folder,{recursive:true})
const tasks=JSON.parse(process.argv[2])
const [width,height]=String(process.argv[3]||'1640x960').split('x').map(Number)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
const page=await browser.newPage({viewport:{width,height},locale:'zh-CN'})
page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-520))})
page.on('pageerror',e=>console.error(e))
try{
 await page.goto(base+'?inspect=1&quality=3')
 await page.waitForSelector('body[data-ready=true]',{timeout:29000})
 for(const row of tasks){
    const [name,time,mode='director',id,clean=true,extra={}]=row
    await page.evaluate(({time,mode,id,clean})=>{
       const a=window.jutland
       a.play(false);a.seek(time);a.mode(mode,id||a.sim.event(time).ship)
       if(clean!==!!a.clean)a.action('clean')
    },{time,mode,id,clean})
    await page.waitForTimeout(420)
    await page.evaluate(extra=>{
       const a=window.jutland
       Object.assign(a.director.manual,extra)
       a.seek(a.t)
    },extra)
    await page.waitForTimeout(390)
    await page.screenshot({path:folder+name+'.jpg',quality:95,animations:'disabled'})
    console.log(name,await page.evaluate(()=>[jutland.director.mode,jutland.focus.id,jutland.t]))
 }
}finally{await browser.close()}
