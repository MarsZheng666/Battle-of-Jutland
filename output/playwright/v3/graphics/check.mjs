import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
const dir=fileURLToPath(new URL('.',import.meta.url))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1536,height:864}})
const log={version:browser.version(),errors:[],warnings:[],shots:[]}
const save=()=>writeFileSync(dir+'checks.json',JSON.stringify(log,null,2))
p.on('console',m=>{if(m.type()==='error')log.errors.push(m.text());if(m.type()==='warning')log.warnings.push(m.text())});p.on('pageerror',e=>log.errors.push(String(e)))
const snap=async name=>{
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const s=await p.evaluate(()=>{const j=window.jutland;return {t:j.t,mode:j.director.mode,id:j.focus?.id,event:j.sim.now.title,fps:j.fps,level:j.level,ratio:j.ratio,sea:!!j.sea}})
  const pic=await p.screenshot({type:'jpeg',quality:94,path:dir+name+'.jpg'})
  await sharp(pic).resize(720).jpeg({quality:91}).toFile(dir+name+'-small.jpg')
  log.shots.push({name,...s});console.log(name,s.t,s.id,s.fps);save()
}
const seek=async(t,mode='director',id)=>p.evaluate(([t,mode,id])=>{const j=window.jutland;j.play(false);j.mode(mode,id);j.seek(t);j.clean=true;j.refresh()},[t,mode,id])
try{
 await p.goto('http://127.0.0.1:1923/?inspect=1&speed=1')
 await p.waitForSelector('body[data-ready=true]');await p.waitForTimeout(650)
 log.controls=await p.locator('button:visible').evaluateAll(xs=>xs.map(x=>x.dataset.act))
 log.info=await p.evaluate(()=>{const gl=document.querySelector('#sea').getContext('webgl2'), ext=gl.getExtension('WEBGL_debug_renderer_info'), j=window.jutland;return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),events:j.db.chron.length,chapters:j.db.chapters.length,ships:j.sim.ships?.length}})
 await snap('entry')
 await p.locator('[data-act=play]').first().click()
 await p.waitForTimeout(850)
 await snap('action')
 await p.waitForTimeout(1300)
 await snap('action2')
 await p.keyboard.press('Space')
 await p.mouse.move(799,462);await p.mouse.down();await p.mouse.move(1042,395,{steps:8});await p.mouse.up()
 await snap('orbit')
 const r=await p.locator('#rail').boundingBox()
 await p.mouse.move(r.x+r.width*.25,r.y+r.height*.5);await p.mouse.down();await p.mouse.move(r.x+r.width*.67,r.y+r.height*.5,{steps:6});await p.mouse.up()
 await snap('rail')
 await p.mouse.move(24,142)
 for(const [n,t,m,id] of [['before',59159],['blast',59163],['plume',59175],['aft',59213],['break',66662,'follow','invincible'],['dusk',72420],['night',80432],['night2',86436],['dawn',96540],['line',66120],['sea',56890,'sea','lion'],['return',59163]]){
 await seek(t,m,id);await snap(n)
 }
 await seek(59158);await p.mouse.click(103,212)
 await p.evaluate(()=>{const j=window.jutland;if(!j.audio.enabled)j.audio.enable(true);j.play(true)})
 log.perf=await p.evaluate(async()=>{const j=window.jutland,ctx=j.audio.ctx,an=ctx.createAnalyser();j.audio.out.connect(an);const data=new Float32Array(an.fftSize);let frames=0,peak=0,start=performance.now(),t0=j.t;while(performance.now()-start<5100){await new Promise(resolve=>requestAnimationFrame(resolve));frames++;an.getFloatTimeDomainData(data);peak=Math.max(peak,...data)}return {frames,ms:performance.now()-start,t0,t1:j.t,fps:j.fps,level:j.level,ratio:j.ratio,peak,buffers:Object.keys(j.audio.buffers),buses:Object.keys(j.audio.live),ctx:ctx.state}})
 await snap('live');console.log(log.perf)
}finally{save();await browser.close()}
