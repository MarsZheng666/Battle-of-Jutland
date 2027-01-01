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
await shot('turn')
for(const t of [60961,60973,60976,60979,60991]){await seek(t);record('turn',await state())}
await seek(60976)
const labels=()=>p.evaluate(()=>{const a=jutland,q=a.director.shot.position;return a.chart.labels.filter(l=>l.id!==a.focus.id).map(l=>{const s=a.sim.byId[l.id].state,x=l.x+l.w/2,y=l.y+l.h/2;return {id:l.id,x,y,distance:Math.hypot(s.x-q.x,s.z-q.z),element:document.elementFromPoint(x,y).id}}).sort((a,b)=>b.distance-a.distance)})
const far=(await labels())[0]
record('far',far)
if(far){
await p.mouse.move(far.x,far.y);await p.waitForTimeout(200);await shot('hover')
await p.mouse.click(far.x,far.y,{button:'right'});await p.waitForTimeout(500);record('right',await state());await shot('archive')
await p.keyboard.press('Escape');await p.waitForTimeout(400)
await p.mouse.click(far.x,far.y);await p.waitForTimeout(100);record('left',await state())
await p.waitForTimeout(430);record('flight',await state());await shot('flight')
await p.waitForFunction(()=>!jutland.director.flight,null,{timeout:15000});record('arrived',await state());await shot('arrived')
}
await p.keyboard.press('r');await seek(57720)
await p.locator('#play').click()
await p.waitForTimeout(950);record('impact',await state());await shot('impact')
for(const key of ['Shift+Equal','Minus','Minus','Digit0']){await p.keyboard.press(key);await p.waitForTimeout(150);record(key,await state())}
await p.locator('#play').click()
await p.locator('#speed').click();await p.keyboard.press('Equal');record('popup-key',await state());await shot('speed-popup')
await p.locator('[data-act="rate"][data-key="2"]').click()
record('speed2',await state())
await p.keyboard.press('Comma');await p.locator('[data-act="switch"][data-key="slow"]').click({timeout:3000})
await p.keyboard.press('Escape');await seek(57720)
await p.locator('#play').click();await p.waitForTimeout(850);record('slow',await state());await shot('manual')
await p.locator('#play').click()
await p.keyboard.press('Digit0')
const hit=await p.evaluate(()=>jutland.db.chron.find(q=>q.shot==='hit')?.time)
if(hit){await seek(hit);await p.locator('#play').click();await p.waitForTimeout(800);record('hit',await state());await shot('hit')}
}finally{console.log(errors);fs.writeFileSync(dir+'observations.json',JSON.stringify({log,errors},null,2));await b.close()}
