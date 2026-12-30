import { launch,save } from './common.mjs'
import { leap,state } from './jump.mjs'
import { writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import installer from '@ffmpeg-installer/ffmpeg'
const {browser,page,go,snap,click}=await launch({log:'sound'})
const measurements=[]
const setLevels=async (vols)=>{
 await page.locator('#sound').click()
 for(const [i,l] of ['配乐音量','环境音音量','战斗音效音量','中文朗读音量'].entries()){
  const field=page.getByRole('slider',{name:l,exact:true})
  await field.fill(String(vols[i]))
 }
 await page.waitForTimeout(200)
 console.log(await page.evaluate(()=>[jutland.audio.enabled,jutland.audio.levels]))
 await page.keyboard.press('Escape')
}
try {
 await go('?inspect=1&t=56881')
 await page.locator('#speed').click();await click('1×')
 await page.locator('#play').click()
 await page.waitForTimeout(460); await page.locator('#play').click()
 const test=async (label,t,ms,vols,listen=false)=>{
   await leap(page,t)
   await setLevels(vols)
   const init=await page.evaluate((listen)=>{
     const au=jutland.audio,ctx=au.ctx
     const an=ctx.createAnalyser()
     an.fftSize=4096;au.out.connect(an)
     window.viewerTap={an,samples:[],bin:new Float32Array(4096)}
     if(listen){
       const dest=ctx.createMediaStreamDestination()
       au.out.connect(dest)
       const rec=new MediaRecorder(dest.stream,{mimeType:'audio/webm;codecs=opus'})
       window.viewerTap.rec=rec
       window.viewerTap.tail=dest
       const parts=[]
       rec.ondataavailable=(ev)=>parts.push(ev.data)
       window.viewerTap.data=new Promise(resolve=>rec.onstop=async()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(parts))})
       rec.start()
     }
     window.viewerTap.interval=setInterval(()=>{
        const {samples,bin}=window.viewerTap
        an.getFloatTimeDomainData(bin)
        let sum=0,peak=0
        for(let j=0;j<bin.length;j++){sum+=bin[j]*bin[j];peak=Math.max(peak,Math.abs(bin[j]))}
        samples.push({t:+jutland.t.toFixed(2),rms:+Math.sqrt(sum/bin.length).toFixed(6),peak:+peak.toFixed(6),speaking:speechSynthesis.speaking,shots:au.shotCount,context:ctx.state})
     },100)
     return {levels:au.levels,ready:au.ready,sampleRate:ctx.sampleRate}
   },listen)
   await page.locator('#play').click();await page.waitForTimeout(ms)
   const {samples,data}=await page.evaluate(async()=>{
      const tap=window.viewerTap
      clearInterval(tap.interval)
      if(tap.rec){tap.rec.stop();jutland.audio.out.disconnect(tap.tail)}
      jutland.audio.out.disconnect(tap.an)
      return {samples:tap.samples,data:tap.data?await tap.data:null}
   })
   await page.locator('#play').click()
   if(listen){
     const wav=execFileSync(installer.path,['-loglevel','error','-i','pipe:0','-f','wav','-ac','1','-ar','16000','pipe:1'],{input:Buffer.from(data,'base64')})
     await writeFile(label+'.wav',wav)
   }
   const summary={label,t,ms,init,peak:Math.max(...samples.map(s=>s.peak)),rms:Math.sqrt(samples.reduce((n,e)=>n+e.rms**2,0)/samples.length),speech:samples.filter(s=>s.speaking).length}
   console.log(summary)
   measurements.push({...summary,samples})
 }
 await test('guns',56882,6900,[0,69,73,0],true)
 await test('explosion',59157,7700,[0,69,73,0],true)
 await test('music',56885,3000,[45,0,0,0])
 await test('ambient',56885,2500,[0,69,0,0])
 await test('voice',56885,3100,[0,0,0,60])
 await test('silent',56885,2400,[0,0,0,0])
 await page.locator('#sound').click();await snap('sound-controls');console.log((await page.locator('body').ariaSnapshot()).slice(-620))
}finally{await save('sound-data',measurements);await browser.close()}
