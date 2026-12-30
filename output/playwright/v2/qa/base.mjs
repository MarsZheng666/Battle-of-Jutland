import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
export const file=name=>fileURLToPath(new URL(name,import.meta.url))
export const save=(name,obj)=>writeFileSync(file(name+'.json'),JSON.stringify(obj,null,2))
export const url=process.env.QA_URL||'http://127.0.0.1:1922/'
export async function open({w=1920,h=1080,extra='',browserName='chrome',opts={},setup,channelArgs=[],deviceScaleFactor=1}={}){
 const browser=await chromium.launch({channel:browserName,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist',...channelArgs]})
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor,...opts})
 page.setDefaultTimeout(7000)
 const failures=[],messages=[]
 page.on('console',msg=>{if(['error','warning'].includes(msg.type()))messages.push([msg.type(),msg.text().slice(0,1000)])})
 page.on('pageerror',err=>failures.push(String(err)))
 page.on('requestfailed',req=>failures.push([req.url(),req.failure()?.errorText]))
 page.on('response',r=>{if(r.status()>=400)failures.push([r.url(),r.status()])})
 if(setup)await setup(page)
 const started=Date.now()
 await page.goto(url+'?inspect=1'+extra,{waitUntil:'domcontentloaded',timeout:60000})
 await page.waitForSelector('body[data-ready=true]',{timeout:45000})
 const ready=Date.now()-started
 await page.waitForTimeout(650)
 const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 const watch=async(name,params={})=>{await frame();await page.screenshot({path:file(name+'.jpg'),type:'jpeg',quality:91,...params})}
 const snap=()=>page.evaluate(()=>{const a=window.jutland,d=a.director,q=d.shot,s=a.focus.state
 return {t:a.t,mode:d.mode,ship:a.focus.id,period:a.sim.weather.period,chapter:a.sim.now.chapter,event:a.sim.now.id,title:a.sim.now.title,play:a.running,speed:a.speed,rate:a.rate,panel:a.archive.type,control:a.control,aim:q.aim,held:d.handle?.id,cam:q.position.toArray(),look:q.look.toArray(),xyz:[s.x,s.heave,s.z],fov:q.fov,mapping:a.mapping,enhanced:a.enhanced,quality:a.quality,level:a.level,canvas:[sea.width,sea.height],stats:a.sea?.stat}})
 const click=async sel=>{await page.locator(sel).click();await frame()}
 const press=async k=>{await page.keyboard.press(k);await frame()}
 const seek=async t=>{await page.evaluate(t=>window.jutland.seek(t),t);await frame()}
 const drag=async (x,y,X,Y,steps=8)=>{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(X,Y,{steps});await page.mouse.up();await frame()}
 const env=await page.evaluate(()=>{const a=window.jutland,gl=a.sea?.renderer.getContext(),e=gl?.getExtension('WEBGL_debug_renderer_info');return {source:document.querySelector('script[type=module]').src,ua:navigator.userAgent,gpu:e&&gl.getParameter(e.UNMASKED_RENDERER_WEBGL),width:innerWidth,height:innerHeight,dpr:devicePixelRatio,content:performance.getEntriesByType('resource').reduce((v,r)=>v+r.transferSize,0),nav:performance.getEntriesByType('navigation')[0].toJSON()}})
 return {page,browser,failures,messages,env:{...env,ready},frame,watch,snap,click,press,seek,drag}
}
