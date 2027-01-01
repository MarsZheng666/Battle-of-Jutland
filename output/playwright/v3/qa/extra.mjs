import {chromium}from 'playwright'
import {writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
const d=fileURLToPath(new URL('.',import.meta.url)),log={}
let b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1920,height:1080}})
try{
await p.goto('http://127.0.0.1:1923/?inspect=1&stats=1&t=59158&speed=1');await p.waitForSelector('body[data-ready=true]');await p.click('#play')
log.test=await p.evaluate(async()=>{let a=jutland,u=a.audio;await u.ready;let meters=Object.values(u.live).map(g=>{let m=u.ctx.createAnalyser();g.connect(m);return m});let peaks=meters.map(()=>0),dt=[],last=performance.now(),start=last,draw=a.draw,stats=new Set()
a.draw=function(...args){draw.apply(this,args);let now=performance.now();dt.push(now-last);last=now;stats.add(document.querySelector('#fps').textContent.split('　')[0]);meters.forEach((m,i)=>{let arr=new Float32Array(2048);m.getFloatTimeDomainData(arr);for(let x of arr)peaks[i]=Math.max(peaks[i],Math.abs(x))})}
await new Promise(r=>setTimeout(r,6000));a.draw=draw;dt.sort((a,b)=>a-b);return {elapsed:last-start,FPS:dt.length*1000/(last-start),count:dt.length,med:dt[Math.floor(dt.length*.5)],p95:dt[Math.floor(dt.length*.95)],max:dt.at(-1),stats:[...stats],audioPeaks:Object.fromEntries(Object.keys(u.live).map((k,i)=>[k,peaks[i]])),audioBuffers:Object.keys(u.buffers),t:a.t}})
await p.click('#play');await p.screenshot({path:d+'afterImpact.jpg',quality:88})
await p.click('#chapters');log.chapters=(await p.locator('#popup').innerText()).slice(0,470);await p.keyboard.press('Escape')
await p.click('#nav-history');log.sources=(await p.locator('#sheet').innerText()).slice(0,800);await p.screenshot({path:d+'sources.jpg',quality:87});await p.keyboard.press('Escape')
let [x,y]=await Promise.all(['impact','restored'].map(f=>sharp(d+f+'.jpg').raw().toBuffer()));let changed=0,total=0;for(let i=0;i<x.length;i++){let v=Math.abs(x[i]-y[i]);changed+=v>10?1:0;total+=v}log.delta={mean:total/x.length,fractionOver10:changed/x.length}
}finally{console.log(log);writeFileSync(d+'extra.json',JSON.stringify(log,null,2));await b.close()}
