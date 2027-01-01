import {chromium}from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const [base='http://127.0.0.1:1916/',name='controls']=process.argv.slice(2)
const folder='output/tmp/'+name
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1640,height:960},locale:'zh-CN',hasTouch:true})
const report={base,when:new Date(),cases:[],warnings:[],errors:[]}
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,450));if(m.type()==='warning')report.warnings.push(m.text().slice(0,450))})
page.on('pageerror',e=>report.errors.push(e.message))
const pause=ms=>page.waitForTimeout(ms||196)
const click=async css=>{await page.locator(css).first().click({timeout:3700});await pause()}
const press=async k=>{await page.keyboard.press(k);await pause()}
const snap=async(id,ms)=>{
 await pause(ms)
 await page.screenshot({path:folder+'/'+id+'.jpg',quality:94,animations:'disabled'})
 const v=await page.evaluate(id=>{
    const a=jutland,d=a.director,ship=a.focus,s=ship.state,q=d.shot,m=q.position,c=a.chart
    const labels=c.labels.map(l=>l.size)
    return {id,t:a.t,mode:d.mode,ship:ship.id,heading:Math.atan2(m.x-s.x,s.z-m.z),radius:Math.hypot(m.x-s.x,m.y,m.z-s.z),
       pin:d.handle?.id||null,aim:q.aim,plot:{...c.plotted},labelCount:labels.length,
       minFont:labels.length?Math.min(...labels):null,depth:a.sea.renderer.getContext().getParameter(WebGL2RenderingContext.DEPTH_BITS)}
 },id)
 report.cases.push(v)
 console.log(id,v.ship,v.pin,v.plot,v.minFont)
 return v
}
const seek=async(t,mode='director',id)=>{await page.evaluate(([t,mode,id])=>{
    const a=jutland
    a.play(false);a.seek(t);a.mode(mode,id||a.focus.id)
 },[t,mode,id]);await pause()}
const check=async k=>click('[data-layer="'+k+'"] >> ..')
try{
 await page.goto(base+'?inspect=1&quality=3')
 await page.waitForSelector('body[data-ready=true]',{timeout:29000})
 const initial=await snap('hero',730)
 await page.mouse.move(751,474);await page.mouse.down()
 await page.mouse.move(1168,620,{steps:18});await page.mouse.up()
 const turned=await snap('orbit')
 assert.equal(turned.mode,'director');assert.equal(turned.ship,initial.ship)
 assert.equal(turned.pin,initial.ship)
 assert.ok(Math.abs(turned.heading-initial.heading)>1)
 assert.ok(Math.abs(turned.radius-initial.radius)<1e-3)
 await page.mouse.wheel(0,207)
 const wheel=await snap('orbital-zoom')
 assert.ok(wheel.radius>turned.radius&&wheel.pin===turned.pin)
 await press('r')
 const home=await snap('restored')
 assert.equal(home.pin,null);assert.ok(Math.abs(home.heading-initial.heading)<1e-6)
 assert.equal(await page.locator('#copy .mention').count(),2)
 assert.equal(await page.locator('#copy .sideTag').allTextContents().then(a=>a.join('/')),'德/英')
 await click('#copy [data-key=lion]')
 assert.equal(await page.evaluate(()=>jutland.archive.id),'lion')
 await snap('lion-file');await press('Escape')
 await seek(-17990)
 const commandMention=page.locator('#copy [data-key=杰利科]').first()
 await commandMention.click({timeout:2100});await pause()
 assert.equal(await page.evaluate(()=>jutland.archive.type),'officer')
 await snap('leader')
 await click('[data-act=pointOfView]')
 assert.equal(await page.evaluate(()=>jutland.director.mode),'command')
 await click('.wordmark')
 await click('#enhance')
 assert.ok((await snap('tags')).plot.shell)
 await seek(56891)
 await snap('salvo')
 await click('#layers')
 await snap('layers')
 await check('shell')
 assert.equal((await snap('no-shell')).plot.shell,0)
 await check('shell');await press('Escape')
 await seek(69920,'aerial','g41')
 const visible=await snap('torpedo-start')
 assert.ok(visible.plot.fishTips>0)
 await seek(70016,'aerial','g41')
 const spread=await snap('torpedoes')
 assert.ok(spread.plot.fish>0)
 await click('#layers');await check('fish')
 const clear=await snap('fish-off')
 assert.ok(clear.plot.shell>0&&!clear.plot.fish)
 await check('fish');await press('Escape')
 await seek(70016,'tactical','g41')
 const map=await snap('chart')
 assert.ok(map.minFont>=14&&map.plot.shell&&map.plot.fish)
 await seek(70016,'command')
 const partial=await snap('fog')
 assert.ok(!partial.plot.shell&&!partial.plot.fish)
 await seek(69850.8)
 await snap('pair')
 await page.setViewportSize({width:667,height:375});await pause()
 await snap('landscape')
 await click('#layers');await snap('horizontal-menu')
 await check('fish');await check('shell');await click('[data-act=defaults]');await press('Escape')
 await page.setViewportSize({width:390,height:844});await pause()
 await snap('portrait')
 await seek(56884.245)
 await snap('portrait-opening')
 await click('#layers');await snap('handset-menu');await press('Escape')
 await page.setViewportSize({width:1640,height:960})
 await click('#real');await seek(56887)
 await page.mouse.move(842,461);await page.mouse.down()
 await page.mouse.move(1050,371,{steps:12});await page.mouse.up()
 await page.evaluate(()=>{jutland.speed=1;jutland.slow=false;jutland.play(true)})
 assert.equal((await snap('hold',1250)).pin,'lion')
 assert.equal((await snap('automatic',4070)).pin,null)
 assert.equal(report.errors.length,0)
 report.ok=true
}finally{
 fs.writeFileSync('output/verification/'+name+'.json',JSON.stringify(report,null,2))
 await browser.close()
}
