/**
 * Run against any local static build, e.g.
 * node tools/browser-audit.mjs http://127.0.0.1:1918 v2
 * Exercises production controls, including reverse scrubbing and repeated seeks.
 */
import {chromium}from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {timeToX}from '../src/ui/timeline.mjs'
import {viewOptions}from '../data/storyboard.mjs'
import {layerTypes}from '../src/ui/chart.mjs'
import {speeds}from '../src/ui/timeline.mjs'
const base=process.argv[2]||'http://127.0.0.1:1918/',ver=process.argv[3]||'local'
const root='output/playwright/'+ver+'/main/'
fs.mkdirSync(root,{recursive:true})
const report={base,ver,started:new Date(),errors:[],tests:[],notes:[],screens:[]}
const write=()=>fs.writeFileSync(root+'report.json',JSON.stringify(report,null,2))
const error=e=>{report.errors.push(String(e));console.error(e)}
const browser=await chromium.launch({channel:process.env.USE_BUNDLED?'':(process.env.CHANNEL||'chrome'),headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width:1600,height:940},locale:'zh-CN'})
page.setDefaultTimeout(3800)
page.on('console',m=>{
 if(m.type()==='error')error(m.text())
 if(m.type()==='warning')report.notes.push(m.text().slice(0,390))
})
page.on('pageerror',e=>error(e.stack))
page.on('response',r=>{if(r.status()>=400)error(r.url()+' '+r.status())})
const check=async(name,run)=>{
 try{
   await run()
   report.tests.push({name,pass:true})
   console.log('PASS',name)
 }catch(e){
   report.tests.push({name,pass:false,error:e.message.slice(0,670)})
   console.error('FAIL',name,e.message.slice(0,330))
   await snap('failure-'+report.tests.length).catch(()=>{})
   await page.evaluate(()=>{const a=window.jutland;a.archive.close(false);a.play(false);a.popup('');if(a.clean)a.action('clean');a.action('home')}).catch(()=>{})
 }
 write()
}
const wait=async(ms=80)=>{await page.waitForTimeout(ms);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))}
const click=async s=>{await page.locator(s).filter({visible:true}).first().click();await wait(35)}
const key=async k=>{await page.keyboard.press(k);await wait(30)}
const action=(a,k)=>click(`[data-act="${a}"]${k!=null?'[data-key="'+k+'"]':''}`)
const snap=async name=>{
 await wait()
 await page.screenshot({path:root+name+'.jpg',quality:93,animations:'disabled',timeout:10000})
 report.screens.push(name)
}
const state=()=>page.evaluate(()=>{
 const a=window.jutland
 return {mode:a.director.mode,clock:a.t,running:a.running,cue:a.director.cue(a.t).name,ship:a.focus.id,stage:a.sim.now.id,eventAt:a.sim.now.time,eventTitle:a.sim.now.title,chart:a.mapping,
    panel:a.archive.type,popup:a.control,speed:a.speed,period:a.sim.weather.period,gl:a.sea?.stat,
    sink:a.focus.state.sink,loses:a.sim.ships.filter(s=>s.state.lost).length,command:a.command?.name,enhanced:a.enhanced}
})
const scene=async(t,mode='director',id=null)=>{
 await page.evaluate(({t,mode,id})=>{
    const a=window.jutland
    a.archive.close(false)
    a.play(false);a.seek(t);a.mode(mode,id||a.sim.event(t).ship)
 },{t,mode,id})
 await wait()
}
async function open(opt=''){
 await page.goto(base.replace(/\/$/,'')+'/?inspect=1'+opt,{waitUntil:'domcontentloaded'})
 await page.waitForSelector('body[data-ready=true]',{timeout:25000})
 await wait(680)
}
try{
 await open()
 report.env=await page.evaluate(()=>{
   const a=window.jutland,gl=a.sea?.renderer.getContext(),ext=gl?.getExtension('WEBGL_debug_renderer_info')
   return {agent:navigator.userAgent,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),voices:speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('zh')).map(v=>v.name),time:performance.now(),game:!!a.sea}
 })
 await check('Initial North Sea and working graphics',async()=>{
    const s=await state();assert.equal(s.ship,'lion');assert.equal(s.eventAt,56880);assert.equal(s.eventTitle,'第一轮重炮齐射');assert.ok(s.gl.triangles>50000)
    await snap('01-initial')
 })
 await check('Playback, pause, audio unlocked and native context',async()=>{
   await click('#play');await page.waitForTimeout(1300);const x=await state()
   assert.ok(x.running&&x.clock>56884.25)
   report.audio=await page.evaluate(()=>{const s=window.jutland.audio;return{state:s.ctx?.state,enabled:s.enabled,buffers:Object.keys(s.buffers),shotCount:s.shotCount}})
   await click('#play');assert.ok(!(await state()).running);assert.equal(report.audio.state,'running')
   assert.equal(report.audio.buffers.length,6);assert.ok(report.audio.shotCount>=1)
   await click('#sound')
   for(const k of ['action','ambient','music','voice']){
      const v=page.locator('[data-fader='+k+']');await v.fill('28')
      assert.equal(await page.evaluate(k=>window.jutland.audio.levels[k],k),28)
      if(k==='voice')await v.fill('0')
   }
   await snap('02-sound');await action('mute');await key('Escape')
 })
 await check('Next and previous event, ±15, play rate, reverse scrub',async()=>{
   await action('home')
   const start=await state()
   await click('#next')
   const next=await state()
   assert.equal(next.stage,start.stage+1)
   assert.equal(next.clock,57120)
   assert.equal(next.eventTitle,'跨射')
   await click('#previous');assert.equal((await state()).clock,56880)
   await click('#back');assert.equal((await state()).clock,56865)
   await click('#forward');assert.equal((await state()).clock,56880)
   for(const rate of speeds){await click('#speed');await action('rate',rate);assert.equal((await state()).speed,rate)}
   await click('#speed');await action('rate','guide')
   const b=await page.locator('#rail').boundingBox()
   const point=t=>[b.x+timeToX(t)/100*b.width,b.y+b.height*.5]
   for(const [t,u]of [[56880,59160],[59160,66600],[66600,56880],[56880,94200],[94200,57720]]){
      await page.mouse.move(...point(t));await page.mouse.down()
      await page.mouse.move(...point(u),{steps:6});await page.mouse.up()
      await wait();const s=await state()
      assert.equal(s.stage,await page.evaluate(t=>window.jutland.sim.db.chron.findIndex(e=>e.time===t),u));assert.ok(Math.abs(s.clock-u)<1.2)
   }
   await page.mouse.move(15,20);await snap('03-scrub')
 })
 await check('Precise GMT input, calendar change, last and first record',async()=>{
   await click('#hour');await page.selectOption('select[name=date]','1')
   await page.fill('input[name=hour]','02:10:04');await click('#dateForm button')
   assert.equal((await state()).clock,94204)
   await key('End');assert.equal((await state()).stage,await page.evaluate(()=>window.jutland.sim.db.chron.length-1))
   await snap('04-result');await key('Home');assert.equal((await state()).stage,0)
   await snap('05-deployment')
   await click('#chapters');await snap('06-chapters')
   for(const i of [2,4,7,9,11,13,15,0,5]){
      await action('chapter',i)
      assert.equal(await page.evaluate(()=>window.jutland.sim.chapter.id),i)
   }
   await action('event',await page.evaluate(()=>window.jutland.sim.db.chron.findIndex(e=>e.time===59160)));assert.equal((await state()).clock,59160)
 })
 await check('Museum catalogue, vessel viewer, rotation, photo and follow',async()=>{
    await action('home');await click('#nav-archive');await wait(185)
    assert.equal(await page.locator('.vesselRow').count(),250)
    await snap('07-register')
    await page.selectOption('#filterFleet','DE');assert.equal(await page.locator('.vesselRow').count(),99)
    await page.fill('.filters input','lutzow');assert.equal(await page.locator('.vesselRow').count(),1)
    await click('.vesselRow');await wait(200);await snap('08-lutzow')
    const box=await page.locator('#modelView canvas').boundingBox()
    await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);await page.mouse.down()
    await page.mouse.move(box.x+box.width*.2,box.y+box.height*.26,{steps:8});await page.mouse.up()
    await page.mouse.wheel(0,-220)
    await snap('09-inspect')
    for(const k of ['side','top','three']){await action('stand',k);await snap('10-'+k)}
    await click('.zoomPhoto');assert.equal((await state()).panel,'photo');await key('Escape')
    assert.equal((await state()).panel,'subject')
    await action('follow')
    const s=await state();assert.equal(s.ship,'lutzow');assert.equal(s.mode,'follow');assert.ok(!s.panel)
    await click('#nav-archive');await action('resetFilter');await click('#dismiss')
 })
 await check('History: notes, sources, links, downloads and methods',async()=>{
    await click('#notes');await wait(290);await snap('11-notes');await click('#dismiss')
    await click('#nav-history')
    for(const k of ['method','losses','sources','data']){
      await action('historyTab',k)
      await snap('12-history-'+k)
      if(k==='losses')assert.equal(await page.locator('.paper .jump').count(),25)
      if(k==='sources'){
       assert.ok(await page.locator('.paper .cites a').count()>=80)
       await page.fill('#queryRefs','杰利科')
       assert.ok(await page.locator('.cites a:visible').count()>0)
      }
      if(k==='data')for(const link of await page.locator('.paper a[download]').evaluateAll(els=>els.map(a=>a.href))){
        assert.equal((await page.request.head(link)).status(),200)
      }
    }
    await key('Escape')
 })
 await check('All camera modes, tactical pan and wheel, commander selection',async()=>{
    await action('home')
    for(const [mode]of viewOptions){
       await click('#view');await click('#popup [data-act=mode][data-key='+mode+']')
       const s=await state();assert.equal(s.mode,mode)
       await snap('13-'+mode)
       if(mode==='tactical'){
         await click('#zoomIn');await click('#zoomOut')
         await page.mouse.move(805,464);await page.mouse.down();await page.mouse.move(671,541,{steps:6});await page.mouse.up()
         await page.mouse.wheel(0,-205);await wait();await snap('14-chart-pan');await click('#recenter')
       }
       if(mode==='command'){
         for(const leader of ['beatty','hipper','scheer','jellicoe']){
            await action('commander',leader)
            await snap('15-'+leader)
         }
         await click('#notes');await wait(260);assert.equal((await state()).panel,'command');await key('Escape')
       }
    }
    await click('#nav-film');await wait(150)
 })
 await check('Tactical augmentation, all chart layers, quality, commentary and clean view',async()=>{
    await action('home');await click('#enhance');await snap('16-enhanced');await click('#layers')
    await snap('17-layers')
    for(const [k]of layerTypes){
       const label=page.locator('[data-layer='+k+']')
       const current=await label.isChecked()
       await label.locator('..').click()
       assert.notEqual(await label.isChecked(),current)
    }
    await action('defaults');await key('Escape')
    await click('#real');await click('#settings')
    await snap('18-settings')
    for(const q of [0,1,2,3,-1]){
       await action('quality',q);assert.equal(await page.evaluate(()=>window.jutland.quality),q)
    }
    await action('comment','subtitle');await key('Escape')
    await snap('19-subtitles')
    await key('h');await wait(450);await snap('20-clean');await key('Escape');await wait(380)
    await click('#settings');await action('comment','panel');await action('guide');await key('Escape')
 })

 await check('3D picking, ship pan, manual camera takeover and recovery',async()=>{
    await action('home');await wait()
    const chosen=await page.evaluate(()=>{
       const a=window.jutland,q=a.focus.state
       const p=a.sea.project(q.x,4,q.z)
       return [p.x,p.y,a.sea.select(p.x,p.y)]
    })
    assert.equal(chosen[2],'lion')
    await page.mouse.click(chosen[0],chosen[1]);await wait()
    assert.equal((await state()).panel,'subject')
    await snap('21-lion-file')
    await key('Escape');await page.mouse.move(910,424)
    await page.mouse.down();await page.mouse.move(1180,580,{steps:10});await page.mouse.up()
    assert.equal((await state()).mode,'director')
    assert.equal(await page.evaluate(()=>jutland.director.handle?.id),'lion')
    await key('d');assert.equal((await state()).mode,'director')
 })
 await check('Time restoration, narrative sequence and diverse effects',async()=>{
    await page.mouse.move(14,20)
    const series=[
      [51600,'merchant'],[52120,'scouts'],[56884.245,'salvo'],[57603,'turret'],
      [57723,'indefatigable'],[59162,'queen-mary'],[59193,'queen-mary-sinks'],
      [60000,'north'],[65742,'deploy'],[65948,'warspite'],[66009,'defence'],
      [66603,'invincible'],[66647,'break'],[66715,'wreck'],[66845,'reverse'],
      [69446,'screen'],[69785,'evade'],[72420,'sunset'],[75730,'twilight'],
      [80171,'night'],[86581,'prince'],[94202,'pommern'],[99720,'horns'],[105600,'mine'],[111650,'rescue'],[122477,'search']
    ]
    const states={}
    for(const [t,name]of series){
       await scene(t)
       const s=await state()
       assert.equal(s.clock,t)
       await snap('22-'+name)
       states[t]=s
    }
    const pack=()=>page.evaluate(()=>{
       const a=window.jutland
       return a.sim.ships.map(s=>{
          const q=s.state
          return [s.id,q.x,q.z,q.roll,q.pitch,q.heave,q.speed,q.bearing,q.sink,q.trim,q.split,q.lost,q.disabled.join(','),q.target?.id||'',q.fires.length]
       })
    })
    await scene(59183);const x=await pack()
    await scene(94200);await scene(3644)
    await scene(59183);const y=await pack();assert.deepEqual(x,y)
    report.timeline=states
 })
 await check('Window sizes, portrait, desktop 1080/1440/2160',async()=>{
    await action('home')
    for(const [w,h]of [[1366,768],[1920,1080],[2560,1440],[3840,2160],[1280,720],[1024,768],[390,844],[360,740],[844,390],[1600,940]]){
       await page.setViewportSize({width:w,height:h});await wait(240)
       await snap('23-'+w+'x'+h)
       if(w===390){
          await click('#subject');await wait(170);await snap('24-mobile-detail');await click('#dismiss')
          await click('#chapters');await snap('25-mobile-chapters');await key('Escape')
          await click('#nav-map');await snap('26-mobile-chart');await action('home')
       }
    }
 })
 await check('Chart-only compatibility mode',async()=>{
    await open('&chartOnly=1')
    const st=await state();assert.equal(st.chart,true)
    await snap('27-no-webgl')
    await click('#subject');await wait(250)
    assert.equal((await state()).panel,'subject')
    await click('#dismiss')
    await click('#play');await wait(300);await click('#play')
    assert.ok((await state()).clock>56884.25)
 })
}finally{
 report.completed=new Date()
 write();await browser.close()
 console.log('Results',report.tests.filter(a=>a.pass).length,'/',report.tests.length,'errors',report.errors.length,'notes',report.notes.length)
 if(report.errors.length||report.tests.some(a=>!a.pass))process.exitCode=1
}
