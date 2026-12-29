import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
const dir=fileURLToPath(new URL('.',import.meta.url))
export async function run(tag,fn,opt={}) {
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
 const page=await browser.newPage({viewport:{width:1920,height:1080},locale:'zh-CN',...opt})
 page.setDefaultTimeout(4300)
 const record={browser:browser.version(),url:'http://127.0.0.1:1921/',version:'68d202b',events:[],console:[]}
 const save=()=>writeFileSync(dir+tag+'.json',JSON.stringify(record,null,2))
 const add=(key,d)=>{record.events.push({key,d});save()}
 page.on('console',m=>{if(['error','warning'].includes(m.type()))record.console.push([m.type(),m.text()])})
 page.on('pageerror',e=>record.console.push(['pageerror',String(e)]))
 page.on('response',r=>{if(r.status()>399)record.console.push(['response',r.status(),r.url()])})
 const go=async(q='')=>{const start=Date.now();await page.goto(record.url+'?inspect=1&'+q,{waitUntil:'domcontentloaded',timeout:30000});await page.locator('body[data-ready=true]').waitFor({timeout:35000}); const ready=Date.now()-start;await page.waitForTimeout(650)
 const hardware=await page.evaluate(()=>{const gl=document.querySelector('#sea').getContext('webgl2');const ext=gl?.getExtension('WEBGL_debug_renderer_info');return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),sea:!!jutland.sea,count:jutland.sim.ships.length,viewOpts:Object.keys(jutland.director),chapters:jutland.db.chapters.length,events:jutland.db.chron.length,links:Object.keys(jutland.db.sources).length,photos:jutland.sim.ships.filter(x=>x.photo).length,hasSameClass:jutland.sim.ships.filter(x=>jutland.archive.relate(x)).length,speech:jutland.audio.hasSpeech()}})
 add('load',{ready,hardware})}
 const click=async(sel)=>{await page.locator(sel).first().click();await page.waitForTimeout(95)}
 const act=async(name,key='',base='')=>click(base+' [data-act="'+name+'"]'+(key!==''?'[data-key="'+key+'"]':''))
 const esc=async()=>{await page.keyboard.press('Escape');await page.waitForTimeout(100)}
 const state=()=>page.evaluate(()=>{const a=jutland,s=a.focus.state;return {view:[innerWidth,innerHeight],t:a.t,ev:a.sim.now.id,step:a.speed,mode:a.director.mode,focus:a.focus.id,mapping:a.mapping,weather:a.sim.weather.period,ship:[s.x,s.z,s.bearing,s.speed,s.damage,s.lost,s.sinking],running:a.running,sheet:a.archive.type,menu:a.control,clean:a.clean,enhanced:a.enhanced,commander:a.commander,shot:a.lastShot,hour:document.querySelector('#hour').textContent,speed:document.querySelector('#shipSpeed')?.textContent,active:document.activeElement.id}})
 const snap=async(name,delay=150)=>{await page.waitForTimeout(delay); const s=await state(); const path=dir+name+'.jpg'; await page.screenshot({path,type:'jpeg',quality:91,timeout:17000}); if(s.view[0]>1200)await sharp(path).resize(1120).jpeg({quality:87}).toFile(dir+name+'-small.jpg');add(name,s);console.log(name,s.t,s.mode,s.focus)}
 const size=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(200)}
 const drag=async(x,y,x2,y2,steps=8)=>{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x2,y2,{steps});await page.mouse.up();await page.waitForTimeout(165)}
 const jump=async(t)=>{await click('#hour');await page.locator('#dateForm [name=date]').selectOption(''+Math.floor(t/86400));await page.locator('#dateForm [name=hour]').fill(new Date(t*1000).toISOString().slice(11,19));await click('#dateForm button')}
 const event=async(id)=>{const c=await page.evaluate(i=>jutland.db.chron[i].chapter,id);await click('#chapters');await act('chapter',c,'#popup');await act('event',id,'#popup')}
 const mode=async(k)=>{await click('#view');await act('mode',k,'#popup')}
 try{await fn({page,add,go,snap,click,esc,act,size,drag,jump,event,mode,state})}catch(e){record.exception=String(e.stack);console.error(e);await snap('error-'+tag).catch(()=>{});process.exitCode=1}finally{save();await browser.close()}
}
