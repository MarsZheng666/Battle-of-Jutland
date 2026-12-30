import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium}from 'playwright'
const [url='http://127.0.0.1:1916',root='output/tmp/stands']=process.argv.slice(2)
fs.mkdirSync(root,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1736,height:988},locale:'zh-CN'})
page.setDefaultTimeout(6500)
const errors=[],evidence=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
const save=async name=>{await page.waitForTimeout(160);await page.screenshot({path:root+'/'+name+'.jpg',quality:91,animations:'disabled'})}
const go=async q=>{await page.locator(q).click();await page.waitForTimeout(45)}
try{
  await page.goto(url+'/?inspect=1')
  await page.waitForFunction(()=>window.jutland?.sim?.byId?.lion,null,{timeout:35000})
  await page.waitForTimeout(640)
  const mark='[data-act=gauge]'
  for(const [id,width,height]of [['lutzow',1736,988],['warspite',1366,768],['helgoland',1024,768],['invincible',390,844],['lion',350,740]]){
     await page.setViewportSize({width,height})
     await page.evaluate(id=>jutland.archive.show('subject',id),id)
     await page.waitForFunction(()=>document.querySelector('#modelView canvas')&&jutland.archive.stand?.actor)
     await page.waitForTimeout(180)
     await go(mark)
     await page.evaluate(()=>{const n=document.querySelector('.rightText'),u=n.querySelector('.hullNotes');if(u&&innerWidth>1100)n.scrollTop=u.offsetTop-n.offsetTop-14})
     await save(id+'-side')
     const status=async()=>await page.evaluate(()=>{
       const gauge=document.querySelector('#modelView .gauge'),bar=gauge.querySelector('.unit')
       const buttons=document.querySelector('.standButtons'),a=jutland.archive.stand
       return {id:a.s.id,view:a.mode,mode:a.annotated,zoom:a.mag,n:gauge.querySelectorAll('circle').length,
          width:buttons.clientWidth,scroll:buttons.scrollWidth,metres:parseFloat(gauge.querySelector('.legend')?.textContent),
          px:bar?.getTotalLength(),scale:a.height*a.mag/(a.flat.top-a.flat.bottom)}
     })
     const side=await status()
     assert.equal(side.mode,true)
     assert.equal(side.view,'side')
     assert.equal(side.n,id==='helgoland'?6:4)
     assert.ok(side.scroll<=side.width+1,'stand controls overflow')
     await go('[data-act=stand][data-key=top]')
     await save(id+'-top')
     const top=await status()
     assert.equal(top.n,side.n)
     const box=await page.locator('#modelView').boundingBox()
     await page.mouse.move(box.x+.61*box.width,box.y+.5*box.height)
     await page.mouse.wheel(0,-540)
     await page.waitForTimeout(147)
     await page.mouse.down()
     await page.mouse.move(box.x+.69*box.width,box.y+.41*box.height,{steps:3})
     await page.mouse.up()
     const zoom=await status()
     await save(id+'-zoom')
     assert.ok(zoom.zoom>1.9)
     for(const q of [top,side,zoom])assert.ok(Math.abs(q.metres*q.scale-q.px)<.05)
     await go(mark)
     const last=await status()
     assert.equal(last.mode,false)
     assert.equal(last.zoom,zoom.zoom)
     await go('[data-act=stand][data-key=three]')
     console.log(id,side.n,top.n,zoom.metres)
     evidence.push({id,width,height,side,top,zoom})
  }
}finally{
  await browser.close()
  fs.writeFileSync(root+'/report.json',JSON.stringify({evidence,errors},null,1))
  if(errors.length){console.error(errors);process.exitCode=1}
}