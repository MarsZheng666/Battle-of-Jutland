import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const dest = s=>fileURLToPath(new URL(s,import.meta.url))
const flags=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']
const browser=await chromium.launch({channel:'chrome',headless:true,args:flags})
const page=await browser.newPage({viewport:{width:1600,height:900}})
const url='http://127.0.0.1:1918/?inspect=1&t=57119.5&speed=1'
const log={version:browser.version(),flags,url,steps:[],console:[],errors:[]}
page.on('console',m=>{if(['warning','error'].includes(m.type()))log.console.push([m.type(),m.text()])})
page.on('pageerror',e=>log.errors.push(String(e)))
page.on('response',r=>{if(r.status()>=400)log.errors.push([r.url(),r.status()])})
page.setDefaultTimeout(10000)
const key=k=>page.keyboard.press(k)
async function snap(label,picture=false){
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 const info=await page.evaluate(()=>{
 const a=window.jutland,d=a.director,q=d.shot,s=a.sim.byId[q.id].state
 const $=id=>document.getElementById(id)
 return {time:a.t,run:a.running,speed:a.speed,mode:d.mode,id:q.id,handle:d.handle?.id??null,cut:d.currentCut,pos:q.position.toArray(),look:q.look.toArray(),range:Math.hypot(q.position.x-s.x,q.position.z-s.z,q.position.y),ui:$('view').innerText,subject:$('subject').innerText,button:$('recover').hidden?null:[$('recover').innerText,$('recover').title,$('recover').getAttribute('aria-keyshortcuts')],held:[...d.keys],mouse:a.pointers.size}
 })
 log.steps.push({label,...info}); console.log(label,info.time,info.mode,info.id,info.handle,info.ui,info.button?.[0],info.range)
 if(picture)await page.screenshot({path:dest(label+'.jpg'),quality:88})
}
async function load(){
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.jutland?.director?.shot?.id,null,{timeout:30000})
 await page.locator('#loading').waitFor({state:'detached'})
}
async function drag(release){
 await page.mouse.move(830,425);await page.mouse.down()
 await page.mouse.move(1090,480,{steps:7});if(release)await page.mouse.up()
}
try{
 await load()
 await snap('01-before',true)
 await drag(true)
 await snap('02-drag',true)
 await page.mouse.wheel(0,-120)
 await snap('03-wheel')
 await key('Space')
 await page.waitForFunction(()=>window.jutland.t>=57120.15)
 await key('Space')
 await snap('04-cut',true)
 for(const k of ['a','s','d','w']){
 await key(k);await snap('free-'+k,k==='d')
 await key('r');await snap('reset-'+k)
 }
 await page.keyboard.down('w');await snap('held-w')
 await page.waitForTimeout(320);await snap('moving-w')
 await key('r');await page.keyboard.down('w');await snap('repeat-after-r')
 await page.keyboard.up('w')
 await drag(true);await snap('drag-again')
 await page.locator('#recover').click(); await snap('reset-button')
 await key('d');await page.locator('#recover').click();await snap('restore-button')
 await load()
 await drag(false)
 await snap('held-drag')
 await key('Space')
 await page.waitForFunction(()=>window.jutland.t>=57120.1)
 await key('Space');await snap('cut-while-held',true)
 await page.mouse.move(1140,520,{steps:3});await page.mouse.up();await snap('continued-drag')
 await key('r');await snap('reset-manual')
 await drag(true);await snap('pause-start')
 await page.waitForTimeout(5100);await snap('pause-end')
 await key('Space')
 await page.waitForTimeout(3200);await snap('auto-return-start')
 await page.waitForFunction(()=>!window.jutland.director.handle)
 await key('Space');await snap('auto-return-end')
 await key('h');await key('a');await snap('hidden-a');await key('r');await snap('hidden-r');await key('h')
 await key(','); console.log(await page.locator('#popup').innerText())
 if(await page.locator('[data-act="guide"]:visible').count()){
 await page.locator('[data-act="guide"]:visible').click()
 log.guide=await page.locator('#sheet').innerText()
 await page.waitForTimeout(550)
 await key('d');await snap('guide-d',true)
 }
}catch(e){log.failure=String(e);console.error(e);await page.screenshot({path:dest('error.jpg')}).catch(()=>{})}
finally{writeFileSync(dest('log.json'),JSON.stringify(log,null,2));console.log(log.errors,log.console);await browser.close()}
