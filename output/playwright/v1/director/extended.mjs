import {theatre} from './base.mjs'
import fs from 'node:fs'
const {browser,p,log,snap,seek,click}=await theatre('extended')
try{
 const wait=ms=>p.waitForTimeout(ms)
 await click('#sound')
 const f=p.locator('[data-fader=voice]')
 await f.focus();await f.press('Home');await f.press('PageUp');await p.keyboard.press('Escape')
 await seek(59160)
 await click('#play')
 await p.waitForFunction(()=>jutland.audio.listening)
 await p.evaluate(()=>{
  const a=jutland.audio
  window.meter=Object.entries({...a.live,out:a.out}).map(([k,g])=>{const b=a.ctx.createAnalyser();b.fftSize=2048;g.connect(b);return [k,b]})
  window.readLevel=()=>Object.fromEntries(meter.map(([k,b])=>{const d=new Float32Array(b.fftSize);b.getFloatTimeDomainData(d);return [k,Math.sqrt(d.reduce((n,v)=>n+v**2,0)/d.length)]}))
 })
 for(let i=0;i<13;i++){
  await wait(350);log('levels',await p.evaluate(()=>{const a=jutland.audio;return {t:jutland.t,vol:readLevel(),speech:a.speech.speaking,script:a.script,shotCount:a.shotCount,fired:a.fired.size}}))
 }
 await click('#play')
 await wait(700)
 log('pause',await p.evaluate(()=>({state:dstate(),vol:readLevel()})))
 await seek(128800);await click('#play');await wait(970)
 log('endBefore',await p.evaluate(()=>({state:dstate(),speech:jutland.audio.speech.speaking,script:jutland.audio.script,vol:readLevel()})))
 await wait(2300)
 log('endAfter',await p.evaluate(()=>({state:dstate(),speech:jutland.audio.speech.speaking,script:jutland.audio.script,vol:readLevel()})))
 await snap('ending-still')
 await click('#sound');await p.locator('[data-fader=voice]').focus();await f.press('Home');await p.keyboard.press('Escape')
 await seek(86815)
 await click('#settings');await click('[data-act=switch][data-key=slow]');await p.keyboard.press('Escape')
 await click('#play');await wait(2200)
 log('guideSlow',await p.evaluate(()=>({slow:jutland.slow,state:dstate()})));await click('#play')
 await seek(86935)
 await click('#speed');await click('[data-act=rate][data-key="15"]')
 await click('#play');await wait(1700)
 log('manualSlow',await p.evaluate(()=>({slow:jutland.slow,state:dstate()})));await click('#play')
 await click('#settings');await click('[data-act=switch][data-key=slow]');await p.keyboard.press('Escape')
 await click('#speed');await click('[data-act=rate][data-key="guide"]')
 await seek(59162.4)
 await click('#view');await click('#popup [data-act=mode][data-key=follow]');await snap('follow-loss')
 await click('#next');await snap('follow-next');await click('#next');await snap('follow-next2')
 await click('#recover');await snap('follow-back')
 for(const [w,h] of [[1920,1080],[2560,1440],[3840,2160]]){
  await p.setViewportSize({width:w,height:h});await seek(59160)
  await click('#settings');await click('[data-act=quality][data-key="-1"]');await p.keyboard.press('Escape')
  await click('#play')
  const summary=await p.evaluate(async()=>{
   const out=[]
   await new Promise(resolve=>{
     let start=null,prev=null
     const frame=ts=>{if(start===null)start=ts;else out.push([ts-start,ts-prev,jutland.level,jutland.ratio,jutland.sea.ratio]);prev=ts;if(ts-start>=6800)resolve();else requestAnimationFrame(frame)}
     requestAnimationFrame(frame)
   })
   const times=out.map(v=>v[1]).sort((a,b)=>a-b)
   return {count:times.length,fps:times.length*1000/out.at(-1)[0],p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],p99:times[Math.floor(times.length*.99)],max:times.at(-1),first:out[0],last:out.at(-1),jank:times.filter(v=>v>33.4).length}
  })
  await click('#play')
  log('perf-'+w,summary);console.log(w,summary)
 }
}finally{await browser.close()}
