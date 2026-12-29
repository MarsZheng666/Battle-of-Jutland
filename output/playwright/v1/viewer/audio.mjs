import {chromium} from 'playwright'
import {spawnSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1280,height:720},locale:'zh-CN'})
await p.addInitScript(()=>{
 const fn=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(dst,...rest){
   if(dst===this.context.destination && !window.mix) {
     const m=this.context.createMediaStreamDestination()
     fn.call(this,m)
     window.mix = new MediaRecorder(m.stream,{mimeType:'audio/webm;codecs=opus'})
     window.buf=[]
     mix.ondataavailable=e=>buf.push(e.data)
   }
   return fn.call(this,dst,...rest)
 }
})
await p.goto('http://127.0.0.1:1921/?t='+(process.argv[2]||57718))
await p.waitForTimeout(2400)
await p.locator('#speed').click()
await p.locator('[data-act=rate][data-key="1"]').click()
await p.locator('#play').click()
await p.waitForFunction(()=>window.mix!==undefined,undefined,{timeout:3500})
await p.evaluate(()=>mix.start())
const frame=async()=>p.locator('#hour').innerText()
const start=await frame()
await p.waitForTimeout(6000)
const end=await frame()
const bytes=await p.evaluate(()=>new Promise(ok=>{mix.onstop=async()=>ok(Array.from(new Uint8Array(await new Blob(buf).arrayBuffer())));mix.stop()}))
await browser.close()
const wav=spawnSync(ffmpeg.path,['-loglevel','error','-i','pipe:0','-f','s16le','-ar','16000','-ac','1','pipe:1'],{input:Buffer.from(bytes)}).stdout
const pcm=new Int16Array(wav.buffer,wav.byteOffset,wav.length/2)
const peak=Math.max(...pcm.map(Math.abs)), rms=Array.from({length:12},(_,i)=>Math.round(Math.sqrt(pcm.slice(i*8000,(i+1)*8000).reduce((s,v)=>s+v*v,0)/8000)))
fs.appendFileSync('audio.ndjson',JSON.stringify({start,end,peak,rms,units:'mono 16 kHz int16, RMS per 0.5 s'})+'\n')
const out=spawnSync(ffmpeg.path,['-loglevel','error','-f','s16le','-ar','16000','-ac','1','-i','pipe:0','-f','wav','pipe:1'],{input:wav}).stdout
console.log(out.toString('base64'))
