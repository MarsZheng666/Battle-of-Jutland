import {chromium}from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
const [base='http://127.0.0.1:1916/',name='night']=process.argv.slice(2)
const folder='output/tmp/'+name
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const report={base,when:new Date(),cases:[],warnings:[],errors:[]}
const page=await browser.newPage({viewport:{width:1920,height:1080},locale:'zh-CN'})
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,540));if(m.type()==='warning')report.warnings.push(m.text().slice(0,360))})
page.on('pageerror',e=>report.errors.push(e.message))
const pause=ms=>page.waitForTimeout(ms||295)
const click=async css=>{await page.locator(css).first().click({timeout:3900});await pause()}
async function snap(id,t,mode='director',ship,manual,clean=false){
 if(t)await page.evaluate(({t,mode,ship,clean,manual})=>{
    const a=window.jutland
    a.play(false);a.seek(t);a.mode(mode,ship||a.sim.event(t).ship)
    if(clean!==!!a.clean)a.action('clean')
    if(manual)Object.assign(a.director.manual,manual)
    a.seek(t)
 },{t,mode,ship,clean,manual})
 await pause(510)
 await page.screenshot({path:folder+'/'+id+'.jpg',quality:95,animations:'disabled'})
 const data=await page.evaluate(id=>{
    const {sea,focus,director,t}=jutland,l=sea.effects.lights
    return {id,t,subject:focus.id,shot:director.mode,event:jutland.sim.event(t).id,
       lights:l.beams.filter(m=>m.visible).length,points:l.glints.filter(m=>m.visible).length,
       aim:sea.U.uAim.value.slice(0,sea.U.uLampCount.value).map(x=>x.toArray().map(q=>+q.toFixed(5))),
       tile:sea.U.uLampTile.value,screen:!!jutland.archive.type,gl:sea.renderer.getContext().getError()}
 },id)
 report.cases.push(data)
 console.log([data.id,data.t,data.subject,data.lights,data.points].join('  '))
 assert.equal(data.gl,0)
 return data
}
try{
 await page.goto(base+'?inspect=1&quality=3')
 await page.waitForSelector('body[data-ready=true]',{timeout:29000})
 const lit=await snap('cross',80432)
 assert.equal(lit.lights,6)
 await snap('after',80481)
 await snap('flank',80444,'follow','southampton',{angle:1.61,dist:1.237,alt:.148},true)
 await snap('fourth',84641)
 await snap('collision',85201)
 await snap('challenge',86685)
 const sw=await snap('signal',88599,'follow','westfalen',{angle:1.5,dist:1.11,alt:.125},true)
 assert.equal(sw.points-sw.lights,3)
 await snap('last-pair',88614,'follow','petard',{angle:-1.73,dist:1.43,alt:.12},true)
 await snap('ablaze',88640)
 await snap('broke',89560,'follow','broke',{angle:1.53,dist:1.251,alt:.216})
 assert.equal((await snap('shock',94202.8)).lights,0)
 await snap('screws',94231)
 assert.equal((await snap('daybreak',94348)).lights,0)
 const back=await snap('return',80432)
 assert.deepEqual(back.aim,lit.aim)
 const pixels=async f=>sharp(folder+'/'+f+'.jpg').removeAlpha().raw().toBuffer()
 const orig=await pixels('cross'),replay=await pixels('return')
 let delta=0
 // Exclude the HUD. The compass and caption have transitions in real time.
 for(let y=170;y<804;y++)for(let x=420*3;x<1620*3;x++){
     const k=y*1920*3+x
     delta+=Math.abs(orig[k]-replay[k])
 }
 report.avgReplayChannelError=delta/(634*1200*3)
 assert.ok(report.avgReplayChannelError<.87)
 await page.evaluate(()=>jutland.action('inspect','westfalen'))
 await click('[data-act=folio][data-key=service]')
 const signal=page.locator('button.jump').filter({hasText:'识别灯'}).first()
 await signal.scrollIntoViewIfNeeded()
 await snap('evidence')
 await signal.click()
 const folio=await snap('signal-jump')
 assert.equal(folio.t,88595)
 assert.equal(folio.shot,'follow')
 assert.equal(folio.subject,'westfalen')
 assert.equal(folio.screen,false)
 assert.equal(report.errors.length,0)
 report.ok=true
}finally{
 fs.writeFileSync('output/verification/'+name+'.json',JSON.stringify(report,null,2))
 await browser.close()
}
