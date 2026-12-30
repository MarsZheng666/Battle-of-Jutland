import {chromium} from 'playwright'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
export const out=path.dirname(fileURLToPath(import.meta.url))
export function save(f,o){fs.writeFileSync(path.join(out,f+'.json'),JSON.stringify(o,null,1))}
export async function launch(w=1920,h=1080,dpr=1){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:dpr,locale:'zh-CN'})
 const errors=[]
 page.setDefaultTimeout(6000)
 page.on('pageerror',e=>errors.push(['pageerror',e.message]))
 page.on('requestfailed',r=>errors.push(['request',r.url(),r.failure().errorText]))
 page.on('console',e=>{if(['warning','error'].includes(e.type()))errors.push([e.type(),e.text().slice(0,300)])})
 const boot=performance.now()
 await page.goto('http://127.0.0.1:1922/?inspect=1')
 await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:60000})
 const env=await page.evaluate(()=>{
 const gl=document.querySelector('#sea').getContext('webgl2'),ex=gl?.getExtension('WEBGL_debug_renderer_info')
 return {ua:navigator.userAgent,gpu:ex&&gl.getParameter(ex.UNMASKED_RENDERER_WEBGL),sea:!!jutland.sea,t:jutland.t,view:[innerWidth,innerHeight,devicePixelRatio]}
 })
 env.ready_ms=Math.round(performance.now()-boot)
 env.chrome=browser.version()
 const shot=async(f,s)=>{await (s?page.locator(s):page).screenshot({path:path.join(out,f+'.jpg'),quality:94,type:'jpeg',timeout:20000})}
 const click=async(a,k)=>(page.locator('[data-act="'+a+'"]'+(k===undefined?'':'[data-key="'+k+'"]')+':visible')).first().click()
 const snap=()=>page.evaluate(()=>[...document.querySelectorAll('button,input,select,[role="slider"]')].filter(x=>x.offsetWidth&&x.offsetHeight).map(x=>[x.id,x.dataset.act,x.dataset.key,x.ariaLabel||x.title||x.innerText.slice(0,36),x.tagName]))
 const stable=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 const close=()=>browser.close()
 await page.waitForTimeout(620)
 return {browser,page,env,errors,shot,click,snap,stable,close}
}
