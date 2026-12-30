import {run,save} from './common.mjs'
await run('opening',async({page,load,record,shot,app,click,press,wait,drag,perf})=>{
 await load('',true);await shot('home')
 save('snapshot.txt',await page.locator('body').ariaSnapshot())
 save('events.txt',await app(()=>jutland.db.chron.map(e=>[e.id,e.time,e.chapter,e.ship,e.title].join('\t')).join('\n')))
 record('data',await app(()=>{let a=jutland;return {count:a.sim.actors.length,source:Object.keys(a.db),example:a.sim.now,details:Object.keys(a.focus),photos:Object.keys(a.sim.photos||{}).length,labels:Object.keys(a.chart),tourMinutes:a.director.tour.duration/60}}))
 await click('play');record('play1920',await perf(4800));await click('play');await shot('runningpause')
 await click('home');await drag(960,585,1240,510);await shot('orbit');await page.mouse.wheel(0,-340);await shot('orbit-zoom');await page.locator('#recover').click();await shot('orbit-reset')
 await click('enhance');await shot('enhanced');await click('layers');await shot('layers');record('layers',await page.locator('#popup').ariaSnapshot());await press('Escape')
 await click('view');await shot('views');record('cameras',await page.locator('#popup').ariaSnapshot());await press('Escape')
 await click('chapters');await shot('chapters');record('chapters',await page.locator('#popup').ariaSnapshot());await press('Escape')
 await click('subject');await shot('subject');record('subject',await page.locator('#sheet').ariaSnapshot())
},{width:1920,height:1080})
