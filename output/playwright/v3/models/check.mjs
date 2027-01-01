import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const out=fileURLToPath(new URL('.', import.meta.url))
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
try {
const p=await b.newPage({viewport:{width:1680,height:945}})
p.setDefaultTimeout(5500)
p.on('pageerror',e=>console.error('ERROR',e))
p.on('console',c=>{if(c.type()==='error')console.log('ERROR',c.text())})
await p.goto('http://127.0.0.1:1923/?t=57300&inspect=1',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>!!window.jutland,null,{timeout:25000})
const snap=async(name,loc=p)=>{await p.waitForTimeout(350); await loc.screenshot({path:out+name+'.jpg',quality:91});console.log(name)}
const hit=async(a,v)=>p.locator('[data-act="'+a+'"]'+(v?'[data-key="'+v+'"]':'')).first().click()
await snap('start')
console.log(await p.evaluate(()=>Object.keys(window.jutland.sim.byId).slice(0,120)))
await hit('archive')
for(const [i,id] of ['lion','invincible','lutzow','warspite','acasta','derfflinger','indefatigable'].entries()){
if(i)await hit('backSheet')
await p.locator('.vesselRow[data-key="'+id+'"]').click()
const frame=p.locator('#modelView')
await snap(id,i===0?p:frame)
if(i===0){
const r=await frame.boundingBox()
await p.mouse.move(r.x+r.width*.5,r.y+r.height*.5)
await p.mouse.down();await p.mouse.move(r.x+r.width*.61,r.y+r.height*.6,{steps:5});await p.mouse.up();await p.mouse.wheel(0,-650)
await snap('lion-zoom',frame)
}
await hit('stand','side');await hit('gauge')
await snap(id+'-side',frame)
await hit('stand','top');await snap(id+'-top',frame)
}
await hit('follow','indefatigable')
for(const [name,t] of [['damage',57723],['explosion',57768],['sinking',57820],['dusk',72720],['night',84600]]){
await p.evaluate(t=>{const a=window.jutland;a.seek(t);if(t>70000)a.mode('director',a.sim.now.ship);a.play(true)},t)
await snap(name);console.log(await p.evaluate(()=>[jutland.t,jutland.fps,jutland.director.focus]))
}
}finally{await b.close()}
