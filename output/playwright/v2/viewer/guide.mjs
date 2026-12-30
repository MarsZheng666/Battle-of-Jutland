import { launch,save } from './common.mjs'
import { leap,state } from './jump.mjs'
const {browser,page,go,snap,click,drag}=await launch({log:'guide'})
const record=[],restore=[],runs=[]
try{
 await go('?inspect=1&t=59146')
 const note=async(label)=>{
  const row=await page.evaluate(state);delete row.weather
  record.push([label,row]);console.log(label,row.time,row.ship,row.event,row.map)
 }
 const play=async(t,label,ms,step)=>{
  await leap(page,t)
  await page.locator('#play').click()
  await page.mouse.move(1900,540)
  const first=Date.now()
  let n=0
  while(Date.now()-first<ms){
    const seen=await page.evaluate(state)
    const st=await page.evaluate(()=>{const j=jutland;return {running:j.running,rate:j.rate,chapter:j.lastChapter?.title,clock:document.querySelector('#hour').innerText,body:document.querySelector('aside')?.innerText.slice(0,170),sound:j.audio.enabled}})
    if(n%step===0||!st.running)await snap(label+'-'+n,5)
    runs.push([label,n,Date.now()-first,seen.ship,seen.event,seen.time,seen.map,seen.sinking,seen.lost,st])
    n++
    if(!st.running)break
    await page.waitForTimeout(440)
  }
  if(await page.evaluate(()=>jutland.running))await page.locator('#play').click()
  console.log(label,n,await page.evaluate(()=>[jutland.t,jutland.running]))
 }
 await play(59146,'guide-loss',15400,2)
 await play(66775,'guide-turn',8500,2)
 await play(79520,'guide-night',6100,2)
 await play(129555,'guide-finish',4600,2)
 await page.keyboard.press('Escape')
 if(await page.locator('#play').isVisible()){await page.locator('#play').click();await page.waitForTimeout(430);await note('after-end-play');await snap('after-end-play');if(await page.evaluate(()=>jutland.running))await page.locator('#play').click()}
 for(const t of [59162,57722,66658,56884,79523,59162,66658,57722,79523,56884]){
   await leap(page,t);await note('restore-'+t)
   const row=record.at(-1)[1]
   if(restore.some(([q])=>q===t))console.log('same?',t,JSON.stringify(restore.find(([q])=>q===t)[1].station)===JSON.stringify(row.station))
   restore.push([t,row])
 }
 await drag(872,1014,1500,1014)
 await note('scrub-night-a')
 await drag(1500,1014,872,1014)
 await note('scrub-day-a')
 await drag(872,1014,1500,1014)
 await note('scrub-night-b')
 await drag(1500,1014,872,1014)
 await note('scrub-day-b')
}finally{await save('guide-flow',runs);await save('restore',record);await browser.close()}
