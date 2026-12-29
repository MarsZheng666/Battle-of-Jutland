import {run} from './run.mjs'
await run('seek',async({page,add,go,snap,click,esc,act,size,drag,jump,event,mode,state})=>{
 await go()
 const status=()=>page.evaluate(()=>{const j=jutland;return {ms:Math.round(performance.now()),t:j.t,rate:j.rate,selected:j.speed,slow:j.slow,running:j.running,at:document.querySelector('#hour').textContent,damage:j.sim.byId.queenmary.state.damage?.kind}})
 await click('#settings');await act('switch','slow');await act('switch','stats');await esc()
 await click('#speed');await act('rate',60);await jump(59154)
 await click('#play')
 for(const [i,t] of [420,1200,2250].entries()){await page.waitForTimeout(t);add('stuck-'+i,await status());await snap('stuck-'+i)}
 await click('#play');await click('#settings');await act('switch','slow');await act('switch','stats');await esc();await click('#play');await page.waitForTimeout(570);add('recovered',await status());await click('#play')
 await click('#speed');await act('rate',1)
 const detail=()=>page.evaluate(()=>{const a=jutland;const s=a.sim.ships.map(i=>{let q=i.state;return [i.id,q.x,q.z,q.bearing,q.speed,q.roll,q.pitch,q.heave,q.lost,q.sinking,q.damage?.kind,q.target?.id,q.fires?.length]});return {t:a.t,sim:a.sim.time,focus:a.focus.id,pose:s,weather:{...a.sim.weather},combat:[a.sim.torpedoes.length],current:a.lastShot}})
 const each=async t=>{await jump(t);return await detail()}
 for(const t of [56884,59162,59236,66626,72420,86408]){const a=await each(t);const b=await each(96130);const c=await each(t);add('compare-time-'+t,{match:JSON.stringify(a)===JSON.stringify(c),mismatched:a.pose.filter((x,i)=>JSON.stringify(x)!==JSON.stringify(c.pose[i])).map(y=>y[0]),before:a.pose.find(i=>i[0]===a.focus),after:c.pose.find(i=>i[0]===c.focus),beforeWeather:a.weather,afterWeather:c.weather})}
 await act('home');const box=await page.locator('#rail').boundingBox(),x=f=>box.x+box.width*f,y=box.y+box.height*.48
 const swipe=async(a,b)=>{await drag(x(a),y,x(b),y,16);await page.mouse.move(x(b),y-140);await page.waitForTimeout(160)}
 await swipe(.23,.344);const first=await detail();await snap('rail-to-qm');await swipe(.344,.805);await snap('rail-to-night');await swipe(.805,.344);const last=await detail();await snap('rail-to-qm-restored');add('drag-compare',{t1:first.t,t2:last.t,match:JSON.stringify(first)===JSON.stringify(last),count:last.pose.length,example:last.pose.find(i=>i[0]===first.focus),different:first.pose.filter((x,i)=>JSON.stringify(x)!==JSON.stringify(last.pose[i])).map(y=>y[0])})
 await click('#play');await swipe(.344,.46);add('drag-resume',await state());await click('#play')
 await act('home');await click('#play');await swipe(.23,1);add('drag-running-to-end',await state());await snap('rail-running-to-end')
 if((await state()).running)await click('#play')
 await act('home');await click('#sound');await page.locator('[data-fader=voice]').press('End');await snap('voice-end');await esc();await click('#play');await page.waitForTimeout(600);add('speech',await page.evaluate(()=>[jutland.audio.levels.voice,jutland.audio.speech.speaking,jutland.audio.utterance?.text,jutland.audio.hasSpeech()?.name]));await click('#play')
 await jump(57721);await snap('same-state-first');await jump(59162);await snap('same-state-second');await jump(66605);await snap('same-state-third')
 await jump(57600);await jump(59162);await snap('state-repaired')
})
