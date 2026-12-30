import { chromium } from 'playwright'
import { writeFile, appendFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
const dir=dirname(fileURLToPath(import.meta.url))
export const save=(key,data)=>writeFile(join(dir,key+'.json'),JSON.stringify(data,null,2))
export const launch=async({width=1920,height=1080,log='log'}={})=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
  const page=await browser.newPage({viewport:{width,height},locale:'zh-CN'})
  page.setDefaultTimeout(8000)
  const logMessage=(k,v)=>appendFile(join(dir,log+'.txt'),new Date().toISOString()+' '+k+' '+v+'\n')
  page.on('console',m=>logMessage('console '+m.type(),m.text().slice(0,600)))
  page.on('pageerror',m=>logMessage('pageerror',m.message))
  page.on('response',r=>r.status()>=400&&logMessage('http '+r.status(),r.url()))
  page.on('requestfailed',r=>logMessage('failed '+r.failure()?.errorText,r.url()))
  await logMessage('launch',browser.version()+' '+width+'x'+height)
  const go=async(q='',ms=850)=>{
    await page.goto('http://127.0.0.1:1922/'+q,{waitUntil:'load'})
    await page.waitForTimeout(ms)
  }
  const snap=async(name,ms=220,clip=null)=>{
    if(ms)await page.waitForTimeout(ms)
    await page.screenshot({path:join(dir,name+'.jpg'),quality:91,clip:clip||undefined,timeout:18000})
  }
  const info=async()=>page.evaluate(()=>({text:document.body.innerText,api:Object.keys(window.jutland||{}),buttons:[...document.querySelectorAll('button,input,select,a,[role=button]')].filter(el=>el.getClientRects().length).map(el=>[el.id,el.className,el.innerText.slice(0,60),el.title,el.getAttribute('aria-label'),el.type,el.value,el.getAttribute('min'),el.getAttribute('max')])}))
  const btn=(name)=>page.getByRole('button',{name,exact:true})
  const click=async(name,ms=100)=>{await btn(name).click();if(ms)await page.waitForTimeout(ms)}
  const drag=async(x1,y1,x2,y2,steps=12)=>{await page.mouse.move(x1,y1);await page.mouse.down();await page.mouse.move(x2,y2,{steps});await page.mouse.up()}
  return {browser,page,go,snap,info,btn,click,drag}
}
