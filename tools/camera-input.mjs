// Exercise the production event handlers with real browser mouse and keyboard input.
import {chromium}from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [base='http://127.0.0.1:1918/',channel='chrome']=process.argv.slice(2)
const report={base,channel,time:new Date(),checks:[],errors:[]}
const browser=await chromium.launch({channel,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN'})
p.on('pageerror',e=>report.errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,220))})
const wait=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
const state=async name=>{
 await wait()
 const row=await p.evaluate(()=>{
   const a=window.jutland,d=a.director,q=d.shot
   return {mode:d.mode,t:a.t,focus:a.focus.id,scheduled:d.cue(a.t).id,held:d.handle?.id||null,
    position:q.position.toArray(),look:q.look.toArray(),camera:document.querySelector('#view').textContent,
    map:a.mapping,running:a.running,keys:Array.from(d.keys),pointers:a.pointers.size}
 })
 if(name)report.checks.push({name,...row})
 return row
}
const seek=async(t,mode='director')=>{
 await p.evaluate(([t,m])=>{const j=window.jutland;j.play(false);j.seek(t);j.mode(m,j.director.cue(t).id);j.speed=1;j.slow=false},[t,mode])
 await wait()
}
const press=async key=>{await p.keyboard.press(key);await wait()}
const drag=async held=>{
 await p.mouse.move(677,410)
 await p.mouse.down()
 await p.mouse.move(950,480,{steps:9})
 if(!held)await p.mouse.up()
}
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const folder='output/tmp/input-'+channel
fs.mkdirSync(folder,{recursive:true})
const snap=name=>p.screenshot({path:folder+'/'+name+'.jpg',quality:90})
try{
 report.version=browser.version()
 await p.goto(base+'?inspect=1')
 await p.waitForSelector('body[data-ready=true]',{timeout:35000})
 for(const [t,before,after,held]of [[57119.55,'lion','derfflinger',true],[59208.55,'queenmary','tiger',false]]){
  await seek(t)
  const first=await state()
  await drag(held)
  const adjusted=await state('orbit '+before)
  assert.equal(adjusted.mode,'director');assert.equal(adjusted.held,before)
  assert.ok(distance(first.position,adjusted.position)>10)
  assert.equal(await p.locator('#recover').textContent(),'重置取景')
  await snap(before+'-orbit')
  await p.evaluate(()=>window.jutland.play(true))
  await p.waitForFunction(t=>window.jutland.t>=t,Math.ceil(t),{timeout:4000})
  const cut=await state('cut '+after)
  assert.equal(cut.focus,after);assert.equal(cut.focus,cut.scheduled)
  assert.equal(cut.mode,'director');assert.equal(cut.held,null)
  assert.ok(cut.running&&cut.camera.includes('电影导演'))
  assert.equal(cut.pointers,Number(held))
  await snap(after+'-cut')
  if(held){
    await p.mouse.move(980,495,{steps:3})
    assert.equal((await state('orbit after cut')).held,after)
    await p.mouse.up()
  }
 }
 for(const key of ['w','a','s','d']){
  await seek(56884)
  const start=await state()
  await press(key)
  const tap=await state('tap '+key)
  assert.equal(tap.mode,'free')
  assert.equal(tap.t,start.t);assert.equal(tap.keys.length,0)
  assert.ok(tap.camera.includes('自由观察'))
  await press('r')
  assert.equal((await state()).mode,'director')
  await p.keyboard.down(key)
  await p.waitForTimeout(180)
  await p.keyboard.up(key)
  const moved=await state('move '+key)
  assert.equal(moved.mode,'free')
  const dx=moved.look[0]-start.look[0],dz=moved.look[2]-start.look[2]
  const fx=start.look[0]-start.position[0],fz=start.look[2]-start.position[2]
  const forward=dx*fx+dz*fz,right=-dx*fz+dz*fx
  assert.ok(({w:forward,s:-forward,d:right,a:-right})[key]>0,key)
  await press('r')
  assert.deepEqual((await state()).position,start.position)
 }
 await seek(56884)
 await drag(false);await press('r')
 assert.equal((await state('reset orbit')).held,null)
 await press('t');await press('w')
 assert.equal((await state('from chart')).mode,'free')
 await press('h');await press('r');await p.keyboard.down('d')
 assert.equal((await state('clean view')).mode,'free')
 await press('r');await p.keyboard.down('d')
 assert.equal((await state('R during D repeat')).mode,'director')
 await p.keyboard.up('d');await press('h')
 await p.locator('#hour').click()
 await p.locator('input[name=hour]').focus()
 await press('d')
 assert.equal((await state('time input protected')).mode,'director')
 await press('Escape')
 await p.locator('#subject').click()
 await press('w')
 assert.equal((await state('archive protected')).mode,'director')
 await press('Escape')
 await seek(56884)
 await p.keyboard.down('Shift');await p.keyboard.down('a')
 assert.ok((await state('shift first')).keys.includes('Shift'))
 await p.keyboard.up('a');await p.keyboard.up('Shift')
 assert.equal((await state()).keys.length,0)
 await press('r')
 assert.deepEqual(report.errors,[])
 report.ok=true
 console.log(channel,report.checks.length,'checks, no errors')
}finally{
 fs.mkdirSync('output/verification',{recursive:true})
 fs.writeFileSync('output/verification/camera-input-'+channel+'.json',JSON.stringify(report,null,2)+'\n')
 await browser.close()
}
