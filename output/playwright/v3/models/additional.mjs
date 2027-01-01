import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const out=fileURLToPath(new URL('.', import.meta.url))
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
try {
const p=await b.newPage({viewport:{width:1920,height:1080}})
p.setDefaultTimeout(5500)
p.on('pageerror',e=>console.error('ERROR',e))
p.on('console',c=>{if(c.type()==='error')console.log('ERROR',c.text())})
await p.goto('http://127.0.0.1:1923/?t=57718&speed=1&inspect=1',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>!!window.jutland,null,{timeout:25000})
const snap=async(name,loc=p)=>{await p.waitForTimeout(350); await loc.screenshot({path:out+name+'.jpg',quality:91});console.log(name)}
const hit=async(a,v)=>p.locator('[data-act="'+a+'"]'+(v?'[data-key="'+v+'"]':'')).first().click()
await hit('play')
const stats=await p.evaluate(async()=>{
const a=jutland.audio,n=a.ctx.createAnalyser();a.out.connect(n)
const ar=new Float32Array(2048),times=[],amps=[]
const st=performance.now()
while(performance.now()-st<3500){
await new Promise(requestAnimationFrame);times.push(performance.now());n.getFloatTimeDomainData(ar);amps.push(Math.max(...ar.map(Math.abs)))
}
const delta=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
return {fps:1000*(times.length-1)/(times.at(-1)-times[0]),p95:delta[Math.floor(delta.length*.95)],peak:Math.max(...amps),audio:a.ctx.state,current:jutland.t}
})
await hit('play')
const r=await p.locator('#rail').boundingBox()
for(const k of [.75,.26]){
await p.mouse.move(r.x+r.width*.4,r.y+r.height*.5);await p.mouse.down();await p.mouse.move(r.x+r.width*k,r.y+r.height*.5,{steps:5});await p.mouse.up()
console.log(await p.evaluate(()=>jutland.t))
}
await p.evaluate(()=>jutland.seek(57723));await snap('restore1080')
await hit('archive')
for(const [i,id] of ['lion','ironduke','queenmary','seydlitz','friedrichdergrosse'].entries()){
if(i)await hit('backSheet')
await p.locator('.vesselRow[data-key="'+id+'"]').click()
const frame=p.locator('#modelView')
await snap(id+'1080',frame)
await hit('stand','side');await hit('gauge')
await snap(id+'1080-side',frame)
await hit('stand','top');await snap(id+'1080-top',frame)
}
console.log(stats)
await writeFile(out+'metrics.json',JSON.stringify(stats,null,2))
}finally{await b.close()}
