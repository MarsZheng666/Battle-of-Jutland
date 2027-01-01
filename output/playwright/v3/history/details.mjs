import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import sharp from 'sharp'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1536,height:864}})
try{
 await p.goto('http://127.0.0.1:1923/?inspect=1&speed=1&t=59159',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('body[data-ready=true]',{timeout:60000})
 await p.locator('[data-act=play]').first().click()
 const r=await p.evaluate(async()=>{const j=window.jutland;const a=j.audio;await a.ready; const meters=Object.entries(a.live).map(([id,n])=>{const m=a.ctx.createAnalyser();n.connect(m);return {id,m,buf:new Float32Array(m.fftSize),peak:0}});const t0=performance.now();let frames=0;while(performance.now()-t0<2400){await new Promise(requestAnimationFrame);frames++;for(const e of meters){e.m.getFloatTimeDomainData(e.buf);for(const v of e.buf)e.peak=Math.max(e.peak,Math.abs(v))}}
 return {peaks:meters.map(e=>[e.id,e.peak]),buffers:Object.keys(a.buffers),fps:frames*1000/(performance.now()-t0),audio:[a.enabled,a.ctx?.state,a.loops?.length,Object.keys(a)],sample:[59100,59130,59145,59150,59155,59159,59160,59162,59170].map(t=>[t,...['queenmary','tiger','princessroyal'].map(id=>j.sim.at(id,t).speed)]),gunranges:['derfflinger','seydlitz'].map(id=>{const a=j.sim.at(id,59159),q=j.sim.at('queenmary',59159);return Math.hypot(a.x-q.x,a.z-q.z)/.9144})}})
 await p.locator('[data-act=play]').first().click()
 await p.evaluate(()=>{const j=window.jutland;j.seek(92702);j.mode('director','lutzow');j.draw()})
 await p.locator('#notes').click({timeout:3000});await p.waitForTimeout(480)
 await sharp(await p.screenshot({path:'notes.jpg',type:'jpeg',quality:90})).resize(970).toFile('notes-sm.jpg')
 r.notes=await p.locator('#sheet').innerText();writeFileSync('details.json',JSON.stringify(r,null,2));console.log(r.peaks,r.buffers,r.fps)
}finally{await b.close()}
