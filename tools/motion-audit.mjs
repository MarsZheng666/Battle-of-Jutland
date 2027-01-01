// Run against the built exhibition. Browser inputs use CSS pixels.
import {chromium}from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [base='http://127.0.0.1:1918/',name='motion-input']=process.argv.slice(2)
const folder='output/tmp/'+name
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true,
 args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
const page=await browser.newPage({viewport:{width:1600,height:925},locale:'zh-CN',hasTouch:true})
const report={base,browser:browser.version(),date:new Date(),cases:[],errors:[]}
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,420))})
page.on('pageerror',e=>report.errors.push(e.message))
const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
const press=async k=>{await page.keyboard.press(k);await settle()}
const seek=async(t,mode='director',id)=>{await page.evaluate(([t,mode,id])=>{
 const a=jutland
 a.play(false);a.seek(t);a.mode(mode,id)
},[t,mode,id]);await settle()}
const snap=async name=>page.screenshot({path:folder+'/'+name+'.jpg',quality:94,animations:'disabled'})
const read=async label=>{
 const data=await page.evaluate(()=>{
    const a=jutland,d=a.director,s=a.focus.state,p=d.shot.position
    return {t:a.t,mode:d.mode,id:a.focus.id,archive:a.archive.type||'',file:a.archive.id||'',
       pin:d.handle?.id||'',flying:!!d.flight,running:a.running,speed:a.speed,scale:a.guideScale,
       radius:Math.round(Math.hypot(p.x-s.x,p.y,p.z-s.z)),heelDeg:+(s.heel*180/Math.PI).toFixed(3)}
 })
 if(label){report.cases.push({label,...data});console.log(label,data.mode,data.id,data.archive||'-',data.speed,data.scale,data.radius)}
 return data
}
const labelAt=async id=>page.evaluate(id=>{
 const a=jutland,l=a.chart.labels.find(q=>q.id===id)
 if(!l)throw Error('missing label '+id)
 return [l.x+l.w/2,l.y+l.h/2]
},id)
const drag=async([x,y],button='left')=>{
 await page.mouse.move(x,y);await page.mouse.down({button})
 await page.mouse.move(x+75,y+53,{steps:7});await page.mouse.up({button});await settle()
}
const land=async()=>{await page.waitForFunction(()=>!jutland.director.flight,null,{timeout:7100});await settle()}
try{
 await page.goto(base+'?inspect=1&quality=2&enhanced=1')
 await page.waitForSelector('body[data-ready=true]',{timeout:35000})
 await page.waitForTimeout(735)
 const initial=await read('start'),point=await labelAt('lutzow')
 await page.mouse.move(...point);await settle()
 assert.deepEqual(await labelAt('lutzow'),point)
 await snap('hover')
 await page.mouse.click(...point,{button:'right'});await settle()
 const info=await read('right-label')
 assert.equal(info.file,'lutzow');assert.equal(info.mode,'director');assert.equal(info.id,initial.id)
 await press('Escape')
 await page.mouse.click(...point);await settle()
 const start=await read('flight')
 assert.ok(start.flying&&start.mode==='follow'&&!start.archive&&start.id==='lutzow')
 assert.ok(start.radius>9000)
 await page.waitForTimeout(635);await snap('flying')
 const middle=await read('en-route')
 await land()
 const end=await read('arrival')
 assert.ok(start.radius>middle.radius&&middle.radius>end.radius&&end.radius<410)
 assert.equal(end.t,initial.t);assert.ok(!end.archive&&!end.running)
 await snap('lutzow')
 await drag(await labelAt('lutzow'),'right')
 assert.equal((await read('right-drag')).archive,'')
 await press('r')
 await drag([807,604])
 for(const [key,scale]of [['Shift+Equal',1.25],['NumpadAdd',1.5],['Minus',1.25],['NumpadSubtract',1],['Minus',.75],['0',1]]){
   await press(key)
   const m=await read(key)
   assert.ok(m.mode==='director'&&m.id===initial.id&&m.pin===initial.id&&m.t===initial.t&&!m.running)
   assert.equal(m.scale,scale)
 }
 await press('h');await press('Equal')
 assert.equal((await read('clean')).scale,1.25)
 await press('h');await press('0')
 await page.locator('#speed').click()
 await page.locator('[data-act=rate][data-key="1"]').click();await settle()
 await seek(57118.5)
 await page.evaluate(()=>jutland.play(true))
 await press('Equal')
 const manual=await read('manual-playing')
 assert.ok(manual.mode==='director'&&manual.running&&manual.speed===1.25)
 await page.waitForFunction(()=>jutland.focus.id==='derfflinger',null,{timeout:3600})
 await page.evaluate(()=>jutland.play(false))
 assert.equal((await read('automatic-cut')).mode,'director')
 await seek(initial.t)
 await page.mouse.move(...point);await page.mouse.down()
 await page.evaluate(()=>jutland.play(true))
 await page.waitForTimeout(110);await page.mouse.up();await settle()
 assert.ok((await read('moving')).flying)
 await land()
 const moving=await read('tracking')
 assert.ok(moving.running&&moving.id==='lutzow'&&moving.radius<410&&moving.t>initial.t&&!moving.archive)
 await seek(initial.t)
 await page.mouse.click(...point);await settle();await press('w')
 const free=await read('detach')
 assert.ok(free.mode==='free'&&!free.flying)
 await press('r')
 await page.mouse.click(...point);await settle();await press('r')
 const film=await read('cancel')
 assert.ok(film.mode==='director'&&!film.flying)
 await press('t')
 await page.mouse.click(...await labelAt('lion'));await settle()
 assert.equal((await read('map')).file,'lion')
 await press('Escape');await press('t')
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.touchscreen.tap(...await labelAt('lutzow'));await settle()
 const touch=await read('touch-reduced')
 assert.ok(!touch.flying&&touch.id==='lutzow'&&touch.mode==='follow')
 await page.locator('#subject').tap();await settle()
 assert.equal((await read('touch-file')).file,'lutzow')
 await press('Escape');await press('0')
 await seek(57720)
 await page.locator('#speed').click()
 await page.locator('[data-act=rate][data-key="2"]').click()
 assert.equal(await page.locator('#message').textContent(),'')
 await page.locator('#settings').click()
 await page.locator('[data-act=switch][data-key=slow]').click()
 await press('Escape')
 const speedText=()=>page.locator('#speed span').textContent()
 assert.equal(await speedText(),'慢放\n0.5×')
 assert.equal((await read('slow')).speed,2)
 await snap('slow')
 await press('Equal')
 assert.equal(await speedText(),'慢放\n0.5×')
 assert.equal((await read('manual-while-slow')).speed,5)
 await press('ArrowRight')
 assert.equal(await page.locator('#message').textContent(),'')
 assert.equal(await speedText(),'5×')
 await press('ArrowLeft')
 assert.equal(await speedText(),'慢放\n0.5×')
 await press('0');await page.waitForTimeout(1400)
 assert.equal(await speedText(),'导览')
 for(const [id,t,sign]of [['barham',60976,-1],['friedrichdergrosse',69606,1]]){
   await seek(t,'follow',id)
   await page.evaluate(()=>{
     const a=jutland
     a.action('real');Object.assign(a.director.manual,{angle:Math.PI,dist:1.18,alt:.106});a.refresh()
   })
   await settle()
   assert.ok(sign*(await read(id)).heelDeg>3)
   await snap(id)
 }
 await seek(initial.t)
 await page.setViewportSize({width:390,height:844});await settle()
 await press('Equal')
 await page.locator('#speed').click();await settle()
 await snap('portrait-rate')
 assert.equal(await page.locator('[data-act=rate]').count(),16)
 assert.ok(await page.locator('#speed').evaluate(n=>n.scrollWidth<=n.clientWidth+1))
 await press('Minus');await press('Escape')
 assert.equal((await read('portrait')).scale,1)
 assert.deepEqual(report.errors,[])
 report.ok=true
}finally{
 fs.writeFileSync('output/verification/'+name+'.json',JSON.stringify(report,null,2)+'\n')
 await browser.close()
}
