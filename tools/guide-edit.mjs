import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium}from 'playwright'
const [base='http://127.0.0.1:1916/',out='output/tmp/guide-edit',channel='chrome']=process.argv.slice(2)
const browser=await chromium.launch({channel:channel==='bundled'?undefined:channel,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const report={date:new Date(),version:browser.version(),base,errors:[],entries:[],run:[]}
fs.mkdirSync(out,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN'})
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,290))})
 await p.addInitScript(()=>{
   window.requestsForSpeech=0
   Object.defineProperty(window,'speechSynthesis',{configurable:true,get(){window.requestsForSpeech++;throw Error('Unexpected narration')}})
   localStorage.setItem('jutland.1916.preferences.2',JSON.stringify({levels:{voice:77,ambient:58,music:20,action:53}}))
 })
 await p.goto(base+'?inspect=1')
 await p.waitForFunction(()=>window.jutland&&!document.getElementById('loading'),null,{timeout:60000})
 await p.locator('#sound').click()
 await p.waitForTimeout(420)
 report.mix=await p.evaluate(()=>({
   channels:[...document.querySelectorAll('[data-fader]')].map(v=>v.dataset.fader),
   levels:window.jutland.audio.levels,
   stored:JSON.parse(localStorage.getItem('jutland.1916.preferences.2')).levels
 }))
 assert.deepEqual(report.mix.channels,['music','ambient','action'])
 assert.deepEqual(report.mix.levels,{ambient:58,music:20,action:53})
 assert.deepEqual(report.mix.stored,report.mix.levels)
 await p.screenshot({path:out+'/sound.jpg',quality:90})
 await p.keyboard.press('Escape')
 await p.locator('#play').click()
 await p.waitForTimeout(1900)
 report.audio=await p.evaluate(()=>{const a=window.jutland.audio;return {channels:Object.keys(a.live),state:a.ctx.state,count:a.shotCount}})
 assert.equal(report.audio.state,'running')
 assert.equal(report.audio.channels.length,3)
 await p.locator('#play').click()
 await p.evaluate(()=>window.jutland.audio.enable(false))
 for(const [t,secs,name]of [[59818,1,'south'],[69780.01,2,'torpedo'],[70199.23,7.3,'s35'],[59306,2,'stern']]){
   await p.evaluate(t=>window.jutland.seek(t),t)
   await p.waitForTimeout(400)
   await p.screenshot({path:out+'/'+name+'.jpg',quality:92})
   const row=await p.evaluate(ms=>new Promise(resolve=>{
      const a=window.jutland,v=[],start=performance.now()
      a.play(true)
      const frame=now=>{
        const t=a.t,c=a.director.cue(t)
        if(v.at(-1)?.key!==c.key)v.push({t,ms:Math.round(now-start),key:c.key,id:c.id,name:c.name,labels:a.mapping?a.chart.labels.map(l=>l.id):undefined})
        if(now-start<ms)requestAnimationFrame(frame)
        else {a.play(false);resolve(v)}
      }
      requestAnimationFrame(frame)
   }),secs*1000)
   report.run.push({t,secs,name,row})
   console.log(name,row.map(r=>r.key))
 }
 assert.ok(report.run.find(r=>r.name==='s35').row.every(r=>r.name!=='loss'))
 report.requestsForSpeech=await p.evaluate(()=>window.requestsForSpeech)
 assert.equal(report.requestsForSpeech,0)
 assert.deepEqual(report.errors,[])
}finally{
  fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
