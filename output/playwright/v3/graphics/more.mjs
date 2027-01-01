import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
const dir=fileURLToPath(new URL('.',import.meta.url))
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1920,height:1080}})
const log={err:[],info:{},perf:[]};p.on('pageerror',e=>log.err.push(String(e)));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')log.err.push(m.text())})
const save=()=>writeFileSync(dir+'more.json',JSON.stringify(log,null,2))
const tap=async a=>p.locator('[data-act="'+a+'"]:visible').first().click({timeout:1800})
const snap=async name=>{
  await p.waitForTimeout(300)
  const pic=await p.screenshot({type:'jpeg',quality:90,path:dir+name+'.jpg'})
  await sharp(pic).resize(864).jpeg({quality:90}).toFile(dir+name+'-small.jpg')
  log.info[name]=await p.evaluate(()=>{const j=window.jutland;return [j.t,j.director.mode,j.archive.type,j.control,j.focus?.id]})
  console.log(name,log.info[name]);save()
}
try{
 await p.goto('http://127.0.0.1:1923/?inspect=1&t=59160&speed=1')
 await p.waitForSelector('body[data-ready=true]');await p.waitForTimeout(620)
 for(const a of ['notes','subject','history','archive','layers','view','settings','sound','chapters','speed']){await tap(a);await snap(a);await p.keyboard.press('Escape')}
 await tap('map');await snap('map');await tap('film')
 for(const a of ['forward','back','next','previous','enhance','real']){await tap(a);await p.waitForTimeout(100);log.info[a]=await p.evaluate(()=>[window.jutland.t,window.jutland.enhanced])}
 await tap('clean');await p.waitForTimeout(640)
 for(const [n,t,m='director',id] of [['bow',59172,'follow','queenmary'],['high',67980,'aerial','konig'],['bridge',56888,'bridge','lion'],['indef',57767],['smoke',59170],['after',59200],['deep',86680]]){
 await p.evaluate(([t,m,id])=>{const j=window.jutland;j.mode(m,id);j.seek(t)},[t,m,id]);await snap(n)
 }
 for(const width of [1920,3840]){
 await p.setViewportSize({width,height:width*9/16})
 await p.evaluate(()=>{const j=window.jutland;j.seek(59158);j.play(true)})
 log.perf.push(await p.evaluate(async()=>{const j=window.jutland,ms=performance.now(),frames=[];let last=ms;while(performance.now()-ms<4300){await new Promise(resolve=>requestAnimationFrame(resolve));const n=performance.now();frames.push(n-last);last=n}frames.sort((a,b)=>a-b);j.play(false);return {width:innerWidth,canvas:document.querySelector('#sea').width,count:frames.length,ms:last-ms,p95:frames[Math.floor(.95*frames.length)],max:frames.at(-1),quality:j.level,ratio:j.ratio}}));save()
 }
}finally{console.log(log.perf);save();await b.close()}
