import {run} from './run.mjs'
await run('touch',async({page,add,go,snap,click,esc,act,size,drag,jump,event,mode,state})=>{
 await go()
 const tap=async sel=>{await page.locator(sel).first().tap({timeout:2100});await page.waitForTimeout(210)}
 await snap('touch-home')
 await tap('#play');await page.waitForTimeout(780);await tap('#play');await snap('touch-paused')
 await tap('#clean');await page.waitForTimeout(2800);await page.touchscreen.tap(185,426);await tap('#return');add('return',await state())
 await tap('#chapters');await tap('[data-act=chapter][data-key="13"]');await snap('touch-chapters');await tap('[data-act=event][data-key="68"]');await snap('touch-night')
 await tap('.wordmark');await tap('#hour');await snap('touch-clock');await page.touchscreen.tap(10,61)
 await tap('#nav-map');await snap('touch-map')
 await tap('#layers');await snap('touch-layers')
 await page.touchscreen.tap(10,61);await tap('#nav-film');await size(667,375);await snap('touch-land')
 const results=[]
 for(const id of ['#hour','#play','#speed','#chapters']){
 const box=await page.locator(id).boundingBox()
 try{await tap(id);results.push([id,box,'tap succeeded']);await esc()}catch(e){results.push([id,box,e.message.slice(0,310)])}}
 add('landscape-actions',results)
 await size(390,844)
 await tap('#nav-archive');await tap('[data-act=inspect][data-key=lion]');await snap('touch-model')
 await tap('#dismiss')
 await tap('#settings');await snap('touch-settings');await tap('[data-act=comment][data-key=subtitle]');await page.touchscreen.tap(12,640);await snap('touch-subtitles')
},{viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
