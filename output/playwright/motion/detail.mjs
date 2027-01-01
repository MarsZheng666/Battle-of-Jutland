import {chromium} from 'playwright'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('.',import.meta.url))
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1600,height:900}})
const errors=[],log=[]
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,220))})
const record=(id,data)=>{console.log(id,JSON.stringify(data));log.push({id,data})}
const shot=name=>p.screenshot({path:dir+name+'.jpg',quality:92})
const state=()=>p.evaluate(()=>{const a=jutland,d=a.director,q=a.focus.state;return {t:a.t,mode:d.mode,focus:a.focus.id,flight:d.flight?.elapsed,archive:a.archive.type,info:a.archive.id,speed:a.speed,scale:a.guideScale,rate:a.rate,playing:a.running,chart:a.mapping,distance:Math.hypot(q.x-d.shot.position.x,q.z-d.shot.position.z,d.shot.position.y),heading:q.bearing*180/Math.PI,slow:a.slow,heel:q.heel*180/Math.PI,roll:q.roll*180/Math.PI,shot:a.lastShot,speedUI:document.querySelector('#speed').innerText}})
try{
await p.goto('http://127.0.0.1:1918/?inspect=1&enhanced=1&t=60976&view=follow&ship=barham',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.jutland?.focus?.id==='barham',null,{timeout:40000})
record('initial',await state())
await p.locator('#loading').waitFor({state:'detached'})
const seek=async t=>{await p.evaluate(t=>jutland.seek(t),t);await p.waitForFunction(t=>jutland.t===t&&!jutland.frameWanted,t)}
const drag=async (x,y,dx,dy,button='left')=>{await p.mouse.move(x,y);await p.mouse.down({button});await p.mouse.move(x+dx,y+dy,{steps:9});await p.mouse.up({button});await p.waitForTimeout(180)}
await drag(900,500,-156,-16,'right')
record('right-drag',await state())
await p.mouse.wheel(0,-220);await p.waitForTimeout(250)
await shot('bow')
record('rotation',await p.evaluate(()=>{const a=jutland,d=a.director;const o=a.sea.fleet.ships.get(a.focus.id);return {camera:d.manual,roll:o.root.rotation.x,orientation:o.root.matrixWorld.elements,renderer:a.sea.renderer.getContext().getParameter(a.sea.renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}}))
await p.locator('#speed').click();await p.locator('[data-act="rate"][data-key="5"]').click()
await p.locator('#play').click()
for(const i of [0,1,2]){await p.waitForTimeout(340);record('underway',await state())}
await p.locator('#play').click()
await p.keyboard.press('r')
await p.keyboard.press('Digit0')
const hits=await p.evaluate(()=>jutland.db.chron.filter(q=>['impact','hit'].includes(q.shot)).map(q=>[q.time,q.ship,q.shot,jutland.director.cue(q.time).id,jutland.director.tour.current(q.time).speed]))
record('hits',hits)
const hit=hits.find(q=>q[1]===q[3]&&q[2]==='impact')??hits.find(q=>q[1]===q[3])
if(hit){await seek(hit[0]);await p.locator('#play').click();await p.waitForTimeout(850);record('hit-sample',await state());await shot('hit-sample');await p.locator('#play').click()}
await seek(57720)
await p.locator('#speed').click();await p.keyboard.press('Equal');await p.waitForTimeout(450);await shot('speed-popup')
await p.locator('[data-act="rate"][data-key="2"]').click()
await p.locator('#play').click()
for(const key of ['NumpadAdd','NumpadSubtract','Numpad0']){await p.keyboard.press(key);await p.waitForTimeout(120);record(key,await state())}
await p.locator('#play').click()
await drag(890,480,85,-20)
for(const key of ['Equal','Minus']){await p.keyboard.press(key);await p.waitForTimeout(150);record('drag+'+key,await p.evaluate(()=>[jutland.director.mode,jutland.director.handle?.angle,jutland.guideScale,jutland.t]))}
}finally{console.log(errors);fs.writeFileSync(dir+'detail.json',JSON.stringify({log,errors},null,2));await b.close()}
