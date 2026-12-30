import {page,browser,record,shot,press,click,frame,wait,state,seek,drag} from './session.mjs'
try{
 await click('#sound');await page.locator('input[data-fader=voice]').fill('47');await press('Escape');await wait(900)
 await page.evaluate(()=>{
   const a=window.jutland,s=a.audio,log=window.voiceLog=[]
   window.audit=()=>{const u=s.utterance;if(u&&!u.boundReview){
    u.boundReview=true
    const rec={text:u.text,e:a.sim.now.id,t:a.t,name:u.voice?.name,wall:performance.now()};log.push(rec)
    for(const k of ['start','end','error','boundary'])u.addEventListener(k,e=>{if(k!=='boundary')rec[k]={at:performance.now(),t:a.t,index:e.charIndex,code:e.error};else rec.last={at:performance.now(),t:a.t,index:e.charIndex}})
   }requestAnimationFrame(window.audit)}
   requestAnimationFrame(window.audit)
 })
 for(const id of [81,196,66]){
    const t=await page.evaluate(id=>window.jutland.db.chron[id].time,id)
    await seek(t);await click('#play')
    if(id===66)await wait(18200);else await page.waitForFunction(id=>window.jutland.sim.now.id!==id,id,{timeout:25000})
    await wait(700);await click('#play');await wait(440)
    const v=await page.evaluate(()=>window.voiceLog.splice(0))
    record('speech'+id,v);console.log(JSON.stringify(v))
 }
}finally{await browser.close()}
