import {run} from './run.mjs'
await run('audit',async({page,add,go,snap,click,esc,act,size,drag,jump,event,mode,state})=>{
 await go()
 await click('#sound');await act('mute');await esc();await click('#speed');await act('rate',1)
 await page.waitForTimeout(400)
 await page.evaluate(()=>{const a=jutland.audio;window.meas={};for(const [k,bus] of Object.entries({out:a.out,...a.live})){const v=a.ctx.createAnalyser();v.fftSize=2048;bus.connect(v);meas[k]=v}})
 const levels=async name=>add(name,await page.evaluate(async ()=>{
  const rms={};for(const k in meas)rms[k]=[]
  for(let i=0;i<20;i++){await new Promise(s=>setTimeout(s,45));for(const [k,v]of Object.entries(meas)){const x=new Float32Array(v.fftSize);v.getFloatTimeDomainData(x);rms[k].push(Math.sqrt(x.reduce((s,n)=>s+n*n,0)/x.length))}}
  return {peakRms:Object.fromEntries(Object.entries(rms).map(([k,a])=>[k,Math.max(...a)])),enabled:jutland.audio.enabled,running:jutland.running,shots:jutland.audio.shotCount}
 }))
 await levels('silence');await click('#play');await levels('playing');await page.keyboard.press('m');await page.waitForTimeout(300);await levels('muted');await click('#play')
 await act('home');await page.keyboard.press('Home');await page.waitForTimeout(200)
 for(let id=0;id<81;id++){
   if(id>0)await click('#next')
   const data=await page.evaluate(()=>{const j=jutland;const cur=j.sim.now;const missing=cur.refs.filter(x=>!j.db.sources[x]);const s=j.focus;return {id:cur.id,t:j.t,c:cur.chapter,title:cur.title,timed:j.t===cur.time,refs:cur.refs,missing,focus:s.id,shot:j.lastShot,detail:document.querySelector('#copy').textContent===cur.detail,speed:document.querySelector('#shipSpeed').textContent,clock:document.querySelector('#hour').textContent}})
   add('next-'+id,data)
 }
 await snap('end-81')
 await page.keyboard.press('Home');await page.waitForTimeout(180);await click('#nav-map')
 for(const [width,height]of [[1920,1080],[2560,1440],[3840,2160],[1366,768],[390,844]]){
   await size(width,height)
   add('scale-boxes-'+width,await page.evaluate(()=>{const h=innerHeight,w=innerWidth,subj=document.querySelector('#subject').getBoundingClientRect(),v=jutland.chart;const rows=Array.from(document.querySelectorAll('.tick')).filter(n=>getComputedStyle(n).visibility!=='hidden').map(n=>[n.innerText,n.getBoundingClientRect().left,n.getBoundingClientRect().right,getComputedStyle(n).fontSize])
    return {subject:[subj.x,subj.y,subj.right,subj.bottom],scale:[Math.max(w*.032,22),h-(h<660?145:195)],ticks:rows,cameraScale:v.z,navFont:getComputedStyle(document.querySelector('nav button')).fontSize,copyFont:getComputedStyle(document.querySelector('#copy')).fontSize}}))
 }
 await size(1920,1080);await go('chartOnly=1');await snap('webgl-fallback');await click('#view');await snap('webgl-views');await esc();await click('#subject');await snap('webgl-archive');await esc()
})
