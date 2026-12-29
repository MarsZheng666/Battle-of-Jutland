import {run} from './run.mjs'
await run('edges',async({page,add,go,snap,click,esc,act,size,drag,jump,event,mode,state})=>{
 await go()
 const where=async k=>add(k,await page.evaluate(()=>({focus:[document.activeElement.id,document.activeElement.dataset.act,document.activeElement.closest('#popup')!==null],popup:jutland.control})))
 await page.keyboard.press('c');await where('shortcut-C');await page.keyboard.press('Tab');await where('after-Tab');await snap('keyboard-chapters');await esc()
 await click('#nav-map');await jump(59160);await snap('map-queen-from-lion');await click('#nav-film');await snap('film-qm');await click('#nav-map');await jump(66932);await click('#recenter');await snap('map-after-sinking')
 await click('#nav-film');await snap('film-current');await click('#nav-map');await snap('map-current')
 await act('home');await click('#speed');await act('rate',1)
 const r=await page.locator('#rail').boundingBox(),start=r.x+.23*r.width,end=r.x+r.width-.01,y=r.y+r.height*.46
 for(let play of [false,true]){await act('home');if(play)await click('#play')
 await page.mouse.move(start,y);await page.mouse.down();await page.mouse.move(end,y,{steps:8});await page.waitForTimeout(100);await snap('last-held-'+play);await page.mouse.up();await page.waitForTimeout(90);await snap('last-released-'+play)
 }
 await act('home');await event(71);await snap('consecutive-71');await click('#next');await snap('consecutive-72');await click('#next');await snap('consecutive-73')
 await act('home');await size(390,844);await click('#nav-map');await click('#layers');await page.locator('#popup label:has([data-layer=orders])').click();await page.locator('#popup label:has([data-layer=wind])').click();await page.locator('#popup label:has([data-layer=wind])').click();await esc();await snap('narrow-hidden')
 add('narrow-enabled',await page.evaluate(()=>['wind','orders'].map(k=>[k,jutland.layers[k],getComputedStyle(document.querySelector(k==='wind'?'#meteo':'#orders')).display])))
})
