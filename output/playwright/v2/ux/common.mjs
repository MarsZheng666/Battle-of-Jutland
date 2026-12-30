import { chromium } from "playwright"
import { writeFileSync, appendFileSync } from 'node:fs'
import {fileURLToPath} from 'node:url'
export const folder=fileURLToPath(new URL('.', import.meta.url))
export const base='http://127.0.0.1:1922/?inspect=1'
export const save=(name,value)=>writeFileSync(folder+name, typeof value==='string'?value:JSON.stringify(value,null,2))
export const run=async(name,fn,viewport={width:1600,height:900},opt={})=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
 const page=await browser.newPage({locale:'zh-CN',viewport,...opt})
 const log=[], errors=[]
 const record=(token,details)=>{const item={token,utc:new Date().toISOString(),details}; log.push(item); save(name+'.json',{log,errors});console.log(token,JSON.stringify(details)?.slice(0,185))}
 page.on('pageerror',e=>errors.push('pageerror '+e.message)); page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.type()+': '+m.text().slice(0,400))});page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText))
 page.setDefaultTimeout(6000)
 const wait=ms=>page.waitForTimeout(ms)
 const load=async(q='',loading=false)=>{
  const t=Date.now()
  await page.goto(base+q,{waitUntil:'domcontentloaded',timeout:50000})
  if(loading) await page.screenshot({path:folder+'loading.jpg'})
  await page.waitForSelector('body[data-ready=true]',{timeout:60000})
  const s=Date.now()-t
  await wait(750)
  const info=await page.evaluate(()=>{const c=window.jutland,g=document.getElementById('sea').getContext('webgl2'),d=g?.getExtension('WEBGL_debug_renderer_info');return {url:location.href,view:[innerWidth,innerHeight,devicePixelRatio],ua:navigator.userAgent,gpu:d&&g.getParameter(d.UNMASKED_RENDERER_WEBGL),sea:!!c.sea,mode:c.director.mode,t:c.t,current:c.sim.now.title,chapter:c.sim.chapter.title,focus:c.focus.id}})
  record('load', {...info,ms:s,version:browser.version()})
 }
 const shot=async(id,delay=220)=>{if(delay) await wait(delay);const state=await page.evaluate(()=>{const a=window.jutland;return {viewport:[innerWidth,innerHeight],t:a.t,id:a.sim.now.id,mode:a.director.mode,current:a.sim.now.title,subject:a.focus.id,map:a.mapping,pinned:a.director.handle?.id,play:a.running,speed:a.speed,weather:a.sim.weather.period,archive:a.archive.type,popup:a.control}}); await page.screenshot({path:folder+id+'.jpg',type:'jpeg',quality:92,timeout:20000}); record(id,state)}
 const act=(a,k,root='')=>page.locator(root+' [data-act="'+a+'"]'+(k==null?'':'[data-key="'+k+'"]')).filter({visible:true}).first()
 const click=async(a,k,root='')=>{await act(a,k,root).click(); await wait(120)}
 const press=async(k)=>{await page.keyboard.press(k);await wait(125)}
 const drag=async(x,y,tx,ty,steps=10)=>{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(tx,ty,{steps});await page.mouse.up();await wait(185)}
 const time=async(t)=>{await click('calendar');await page.locator('#dateForm select').selectOption(String(Math.floor(t/86400)));await page.locator('#dateForm input').fill(new Date((t+86400)*1000).toISOString().slice(11,19));await page.locator('#dateForm button').click();await wait(240)}
 const view=async(mode)=>{await click('view');await click('mode',mode,'#popup')}
 const size=async(width,height)=>{await page.setViewportSize({width,height});await wait(215)}
 const app=async(task,data)=>await page.evaluate(task,data)
 const perf=async(ms)=>await page.evaluate(async ms=>{let a=window.jutland,t=a.t,s=performance.now(),prev=s,dt=[];let levels=[];while(prev-s<ms){await new Promise(resolve=>requestAnimationFrame(resolve));let now=performance.now();dt.push(now-prev);prev=now;levels.push([a.level,a.sea?.ratio,a.mapping,a.focus.id])}dt.sort((x,y)=>x-y);return {start:t,end:a.t,frames:dt.length,millis:prev-s,mean:1000*dt.length/(prev-s),p50ms:dt[Math.floor(dt.length*.5)],p95ms:dt[Math.floor(dt.length*.95)],maxms:dt.at(-1),changes:levels.filter((v,i)=>!i||JSON.stringify(v)!==JSON.stringify(levels[i-1]))}},ms)
 try{await fn({page,wait,load,record,shot,act,click,press,drag,time,view,size,app,perf})}
 catch(err){record('FAILED',String(err));await page.screenshot({path:folder+name+'-failure.jpg'}).catch(()=>{});console.error(err);process.exitCode=1}
 finally{save(name+'.json',{log,errors});await browser.close()}
}
