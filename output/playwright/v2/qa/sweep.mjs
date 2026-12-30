import {open,save} from './base.mjs'
const {page:p,browser,failures,messages,env,frame,watch,snap,click,press,drag,seek}=await open({w:1600,h:900,extra:'&quality=1&speed=1'})
const data={env,failures,messages}
try{
 await seek(57720);await click('#nav-map');await click('#mapModes [data-key=command]');await click('#chapters')
 await p.waitForTimeout(440);await watch('cmd-future')
 data.intel=await p.evaluate(()=>({now:jutland.t,aria:rail.getAttribute('aria-valuetext'),latest:jutland.command.latest.content,menu:popup.innerText}));await press('Escape')
 await p.setViewportSize({width:820,height:640});await seek(56884);await p.waitForTimeout(400);await watch('cmd-820')
 await p.setViewportSize({width:1600,height:900});await click('#nav-film')
 await seek(56883);await click('#play')
 await p.waitForTimeout(550)
 data.mix=await p.evaluate(async()=>{
  const a=jutland.audio;await a.ready
  const analyser=a.ctx.createAnalyser();a.out.connect(analyser);const waves=new Float32Array(analyser.fftSize)
  const captures=[]
  for(let i=0;i<30;i++){
    await new Promise(r=>setTimeout(r,65));analyser.getFloatTimeDomainData(waves)
    captures.push([jutland.t,Math.sqrt(waves.reduce((s,u)=>s+u*u,0)/waves.length),a.shotCount,a.sources.size])
  }
  a.out.disconnect(analyser);return {captures,buffers:Object.keys(a.buffers),sampleRate:a.ctx.sampleRate,levels:a.levels}
 })
 await press('m');await p.waitForTimeout(500);data.muted=await p.evaluate(()=>({enabled:jutland.audio.enabled,gain:jutland.audio.out.gain.value}));await click('#play')
 await p.setViewportSize({width:1280,height:720})
 const result=await p.evaluate(async()=>{
  const a=jutland,errors=[],events=[],slow=[]
  const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const nameList=a.sim.actors.map(s=>[s.id,s.cn,s.fleet]),untagged=[]
  for(const e of a.db.chron){
   const before=performance.now()
   a.seek(e.time);await paint();await paint()
   const delay=Math.round(performance.now()-before)
   if(delay>115)slow.push([e.id,delay,a.focus.id])
   if(!a.sea||a.sim.now.id!==e.id||a.t!==e.time||Number(rail.getAttribute('aria-valuenow'))!==e.time||!copy.innerText)errors.push([e.id,a.t,a.sim.now.id,copy.innerText])
   const detached=copy.cloneNode(true);detached.querySelectorAll('.mention').forEach(n=>n.remove())
   const rest=detached.textContent
   const unmatched=nameList.filter(([id,cn])=>cn.length>1&&rest.includes(cn+'号')).map(([id])=>id)
   if(unmatched.length)untagged.push([e.id,unmatched,rest])
   events.push({id:e.id,t:a.t,ship:a.focus.id,mode:a.mapping?'map':'sea',delay,mentions:[...copy.querySelectorAll('.mention')].map(n=>n.innerText),text:copy.innerText,frame:a.sea?.stat?.geometries})
  }
  return {errors,events,slow,untagged}
 })
 data.sweep=result;save('sweep',data)
 console.log(result.errors.length,result.events.length,result.slow.length,result.untagged.length,failures,messages)
 await click('#notes');await p.waitForTimeout(400);await watch('loss-totals');await click('#dismiss')
 await click('#play');await p.waitForTimeout(260);data.restart=await snap();await click('#play')
 await press('End');data.endButton=await p.locator('#play').getAttribute('title')
 await p.evaluate(()=>{jutland.action('rate','1800');jutland.seek(129400)});await frame();await click('#play');await p.waitForTimeout(880);data.reached=await snap();data.autoEndButton=await p.locator('#play').getAttribute('title')
 save('sweep',data)
}catch(e){console.log(e.stack);save('sweep',{...data,error:e.message})}finally{await browser.close()}
