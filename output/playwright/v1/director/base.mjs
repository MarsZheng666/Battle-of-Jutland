import {chromium} from 'playwright';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
export const dir='http://127.0.0.1:1921/?inspect=1';
export async function theatre(name,w=1920,h=1080,suffix=''){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
 const p=await browser.newPage({viewport:{width:w,height:h},locale:'zh-CN'})
 p.setDefaultTimeout(8000)
 const log=(what,item)=>{fs.appendFileSync(name+'.ndjson',JSON.stringify([what,item])+'\n')}
 fs.writeFileSync(name+'.ndjson','')
 p.on('pageerror',e=>log('pageerror',e.stack))
 p.on('console',m=>{if(['error','warning'].includes(m.type()))log(m.type(),m.text())})
 p.on('requestfailed',r=>log('reqfault',[r.url(),r.failure()]))
 p.on('response',r=>{if(r.status()>=400)log('http_error',[r.url(),r.status()])})
 const start=Date.now()
 await p.goto(dir+suffix,{waitUntil:'domcontentloaded'})
 await p.waitForSelector('body[data-ready=true]',{timeout:60000})
 await p.waitForSelector('#loading',{state:'detached'})
 log('browser',await p.evaluate(()=>{const gl=document.querySelector('#sea').getContext('webgl2');return [navigator.userAgent,innerWidth,innerHeight,gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),!!window.jutland.sea]}))
 log('ready',Date.now()-start)
 await p.evaluate(()=>{
  window.dstate=()=>{const a=window.jutland,d=a.director,s=a.focus.state,q=d.shot,e=a.sim.now,l=document.getElementById('lens');
   return {ts:performance.now(),t:a.t,mode:d.mode,e:e.id,event:e.title,focus:a.focus.id,shot:d.cue(a.t).name,cut:a.lastShot,fg:getComputedStyle(l).opacity,bearing:s.bearing,position:[s.x,s.z],sink:s.sink,lost:s.lost,cam:q.position.toArray(),look:q.look.toArray(),lens:q.fov,period:a.sim.weather.period,level:a.level,ratio:a.ratio,fps:a.fps,rate:a.rate,mapping:a.mapping,running:a.running,enhanced:a.enhanced,clean:a.clean}
  };
 })
 const snap=async name=>{log('snap',[name,await p.evaluate(()=>dstate())]);await p.screenshot({path:name+'.jpg',quality:91})}
 const seek=async t=>{await p.evaluate(async t=>{const a=window.jutland;a.play(false);a.seek(t);await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))},t)}
 const click=async s=>p.locator(s).first().click()
 return {browser,p,log,snap,seek,click}
}
