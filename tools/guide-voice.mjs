import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium}from 'playwright'
const [base='http://127.0.0.1:1916/',out='output/tmp/voice-test',channel='chrome']=process.argv.slice(2)
const browser=await chromium.launch({channel:channel==='bundled'?undefined:channel,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const report={date:new Date(),version:browser.version(),base,errors:[],entries:[],run:[]}
fs.mkdirSync(out,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN'})
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,290))})
 await p.goto(base+'?inspect=1')
 await p.waitForFunction(()=>window.jutland&&!document.getElementById('loading'),null,{timeout:60000})
 await p.locator('#sound').click()
 await p.locator('input[data-fader=voice]').fill('44')
 await p.keyboard.press('Escape')
 await p.waitForTimeout(900)
 const check=t=>p.waitForFunction(t=>{const a=window.jutland;return !a.frameWanted&&a.sim.now.time===t},t)
 report.voice=await p.evaluate(()=>window.jutland.audio.hasSpeech()?.name)
 if(report.voice)for(const t of [69780,101580,60900]){
   await p.evaluate(t=>{const a=window.jutland;a.play(false);a.seek(t)},t)
   await check(t)
   const test=await p.evaluate(t=>new Promise(resolve=>{
     const a=window.jutland,T=a.director.tour,n=a.sim.now,e=a.db.chron[n.id+1],start=performance.now()
     const rec={t,title:n.title,script:n.detail,next:e.time,budget:T.fromTime(e.time)-T.fromTime(t),last:0}
     const age=()=>Math.round(performance.now()-start)
     a.play(true)
     const u=a.audio.utterance
     if(!u){a.play(false);return resolve({...rec,error:'No speech instance'})}
     for(const kind of ['start','end','boundary','error'])u.addEventListener(kind,evt=>{
       if(kind==='boundary')rec.last=evt.charIndex
       else rec[kind]={code:evt.error,ms:age(),time:a.t}
     })
     const frame=()=>{
       if(a.sim.now.time===t&&age()<45000)return requestAnimationFrame(frame)
       rec.finish=age();rec.newEvent=a.sim.now.title;rec.at=a.t
       setTimeout(()=>{a.play(false);resolve(rec)},280)
     }
     requestAnimationFrame(frame)
   }),t)
   report.entries.push(test)
   console.log(test.title,test.budget,test.end?.ms,test.error?.code,test.finish)
   fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2))
   assert.ok(test.end&&!test.error&&test.finish>=test.end.ms&&test.at>=test.next)
 }
 await p.evaluate(()=>{const a=window.jutland;a.audio.enable(false)})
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
 assert.deepEqual(report.errors,[])
}finally{
  fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
