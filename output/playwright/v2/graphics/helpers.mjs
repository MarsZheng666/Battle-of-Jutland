import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
export const dir=fileURLToPath(new URL('./',import.meta.url))
export const base='http://127.0.0.1:1922/'
export function save(name,value){writeFileSync(dir+name+'.json',JSON.stringify(value,null,1))}
export async function open(task,options={}){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11']})
 const p=await b.newPage({viewport:{width:1920,height:1080},locale:'zh-CN'})
 p.setDefaultTimeout(7000)
 const report={task,version:'4fa76f4',base,chrome:b.version(),start:new Date(),console:[],failures:[],frames:[]}
 const write=()=>save(task,report)
 p.on('console',m=>{if(['warning','error'].includes(m.type()))report.console.push([m.type(),m.text().slice(0,320)])})
 p.on('pageerror',e=>report.failures.push(e.stack))
 p.on('response',r=>{if(r.status()>=400)report.failures.push([r.url(),r.status()])})
 const wait=async(ms=40)=>{await p.waitForTimeout(ms);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))}
 const click=async sel=>{await p.locator(sel).filter({visible:true}).first().click();await wait()}
 const act=(name,key)=>click('[data-act="'+name+'"]'+(key==null?'':'[data-key="'+key+'"]'))
 const drag=async(x0,y0,x1,y1,steps=8)=>{await p.mouse.move(x0,y0);await p.mouse.down();await p.mouse.move(x1,y1,{steps});await p.mouse.up();await wait()}
 const state=()=>p.evaluate(()=>{
  const a=window.jutland, d=a.director, s=a.focus?.state || {},o=d.shot
  const all=(v)=>Object.fromEntries(Object.entries(v||{}).filter(([k,val])=>typeof val==='number'||typeof val==='boolean'||typeof val==='string'))
  const w=a.sim.weather
  return{t:a.t,ship:a.focus.id,mode:d.mode,orbit:d.handle?.id,aim:o.aim,mapping:a.mapping,cut:a.lastShot,fov:o.fov,pos:o.position,look:o.look,event:a.sim.now.id,title:a.sim.now.title,state:all(s),weather:all(w),stats:a.sea?.stat,level:a.level,ratio:a.sea?.ratio,running:a.running,clean:a.clean,enhanced:a.enhanced,speed:a.speed}
 })
 const shot=async(name,delay=55)=>{
  await wait(delay)
  const meta=await state()
  const buf=await p.screenshot({type:'jpeg',quality:96,path:dir+name+'.jpg',timeout:20000})
  await sharp(buf).resize({width:960}).jpeg({quality:90}).toFile(dir+'thumb-'+name+'.jpg')
  const post=await p.evaluate(()=>window.jutland.t)
  report.frames.push({name,...meta,endT:post});write()
  console.log(name,meta.t.toFixed(3),meta.mode,meta.ship,meta.cut,meta.stats?.onscreen)
  return meta
 }
 const go=async(query='')=>{
   const start=Date.now()
   await p.goto(base+'?inspect=1'+query,{waitUntil:'domcontentloaded',timeout:30000})
   await p.waitForSelector('body[data-ready="true"]',{timeout:65000})
   report.readyMs=Date.now()-start
   await wait(650)
   report.device=await p.evaluate(()=>{const gl=document.querySelector('#sea').getContext('webgl2'),e=gl?.getExtension('WEBGL_debug_renderer_info');return{gl:gl?.getParameter(gl.VERSION),vendor:e&&gl.getParameter(e.UNMASKED_VENDOR_WEBGL),renderer:e&&gl.getParameter(e.UNMASKED_RENDERER_WEBGL),devicePixelRatio,cores:navigator.hardwareConcurrency,width:innerWidth,height:innerHeight}})
   write();console.log(report.device,report.readyMs)
 }
 const seek=async(t,mode,id)=>{await p.evaluate(([t,mode,id])=>{const a=window.jutland;a.play(false);if(mode)a.mode(mode,id);a.seek(t)},[t,mode,id]);await wait()}
 const close=async()=>{report.end=new Date();write();await b.close()}
 try{await go(options.query||'')}catch(e){await b.close();throw e}
 return{b,p,report,write,wait,click,act,drag,state,shot,seek,go,close}
}

