import fs from 'node:fs'
import {chromium}from 'playwright'
const [url='http://127.0.0.1:1916',folder='output/tmp/models',names='lion indefatigable seydlitz konig vondertann g38 engadine',modes='three side top']=process.argv.slice(2)
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1770,height:1026},deviceScaleFactor:1.25})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,560))})
try{
  await page.goto(url+'/?inspect=1')
  await page.waitForFunction(()=>window.jutland?.sim?.byId.lion,null,{timeout:26000})
  await page.waitForTimeout(700)
  await page.locator('[data-act=archive]:visible').first().click()
  await page.waitForTimeout(260)
  for(const id of names.split(' ')){
    await page.evaluate(id=>jutland.archive.show('subject',id),id)
    await page.waitForFunction(()=>document.querySelector('#modelView canvas')&&jutland.archive.stand?.actor,null,{timeout:13000})
    await page.waitForTimeout(170)
    for(const mode of modes.split(' ')){
       const [view,zoom,px,py]=mode.split('/')
       await page.evaluate(({view,zoom,px,py})=>{
         const d=jutland.archive.stand
         d.view(view)
         if(zoom){
            d.mag=+zoom;d.px=+px||0;d.py=+py||0
            d.draw()
         }
       },{view,zoom,px,py})
       await page.waitForTimeout(52)
       await page.locator('#modelView').screenshot({path:folder+'/'+id+'-'+view+(zoom||'')+'.png',animations:'disabled'})
    }
    console.log(id)
  }
}finally{
  if(errors.length){console.error(errors);process.exitCode=1}
  await browser.close()
}