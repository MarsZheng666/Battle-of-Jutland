import {chromium} from 'playwright'
import {writeFileSync,appendFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
export const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
export const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
const log=process.argv[1].split(/[\\/]/).at(-1).split('.')[0]+'.jsonl'
writeFileSync(log,'')
export function record(tag,values){appendFileSync(log,JSON.stringify({tag,values})+'\n')}
page.setDefaultTimeout(15000)
page.on('console',m=>{if (['error','warning'].includes(m.type()))record('console-'+m.type(),m.text().slice(0,450))})
page.on('pageerror',e=>record('pageerror',String(e)))
page.on('response',r=>{if(r.status()>=400)record('http-'+r.status(),r.url())})
await page.goto('http://127.0.0.1:1922/?inspect=1')
await page.waitForSelector('body[data-ready=true]',{timeout:45000})
await page.waitForSelector('#loading',{state:'detached',timeout:45000})
record('start',await page.evaluate(()=>{const app=window.jutland,gl=app.sea?.renderer.getContext(),ext=gl?.getExtension('WEBGL_debug_renderer_info');return {webgl:!!gl,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,viewport:[innerWidth,innerHeight],version:navigator.userAgent,duration:app.director.tour.duration,defaultSpeed:app.speed,info:document.body.innerText}}))
export const wait=ms=>page.waitForTimeout(ms)
export const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
export const seek=async t=>{await page.evaluate(t=>{window.jutland.seek(t)},t);await frame()}
export const click=async(q,tag)=>{await page.locator(q).first().click({timeout:5000});await frame();if(tag)await state(tag)}
export const press=async(key)=>{await page.keyboard.press(key);await frame()}
export const inspect=()=>page.evaluate(()=>{
 const a=window.jutland,d=a.director,q=d.shot,s=a.focus.state,ft=a.sim.byId[q.aim]?.state,cam=a.sea?.camera,p=q.position,o=q.look
 const project=(s,y=0)=>{if(!s||a.mapping)return;const v=p.clone().set(s.x,y,s.z).sub(a.sea.base).project(cam);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,v.z]}
 const theta=ft?Math.atan2(ft.x-p.x,p.z-ft.z)-Math.atan2(o.x-p.x,p.z-o.z):null
 return {t:a.t,event:a.sim.now.id,title:a.sim.now.title,mode:d.mode,shot:d.cue(a.t).name,key:a.lastShot,id:a.focus.id,
 aim:q.aim,theta:ft?Math.atan2(Math.sin(theta),Math.cos(theta))*180/Math.PI:null,targetXY:project(ft,ft?.heave??0),hullXY:project(s,a.focus.air?s.heave:0),
 running:a.running,rate:a.rate,speed:a.speed,handle:d.handle?.id,clock:d.handle?.clock,radius:Math.hypot(p.x-s.x,p.z-s.z,p.y),position:p.toArray(),look:o.toArray(),
 x:s.x,z:s.z,bearing:s.bearing,speedKts:s.speed,sink:s.sink,roll:s.roll,trim:s.trim,list:s.list,lost:s.lost,sinking:s.sinking,
 weather:a.sim.weather.period,clean:a.clean,mapping:a.mapping,enhanced:a.enhanced,shell:a.layers.shell,fish:a.layers.fish,panel:a.control,archive:a.archive.type,stats:a.sea?.stat,level:a.level,ratio:a.ratio,fps:a.fps,comment:a.commentary,enabled:a.audio.enabled,soundFx:a.audio.shotCount}
})
export async function state(tag){const s=await inspect();record(tag,s);return s}
export async function shot(name){const t=await state(name);await page.screenshot({path:name+'.jpg',type:'jpeg',quality:88});console.log(name,t.t.toFixed(2),t.id,t.shot,t.mode,t.aim,t.theta?.toFixed(1),t.level,t.fps?.toFixed(1))}
export async function drag(x,y,dx,dy,n=14){await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:n});await page.mouse.up();await frame()}
