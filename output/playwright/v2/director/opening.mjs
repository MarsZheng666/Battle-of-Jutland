import {page,browser,record,shot,press,click,frame,wait,state,seek,drag} from './session.mjs'
try{
 await shot('01-open')
 const meta=await page.evaluate(()=>{const a=window.jutland;return {summary:document.body.innerText,
 buttons:Array.from(document.querySelectorAll('button')).filter(n=>n.offsetParent).map(n=>[n.id,n.dataset.act,n.dataset.key,n.title,n.innerText]),
 dur:a.director.tour.duration,loss:a.db.damage.filter(d=>d.kind==='lost').map(d=>[d.ship,d.time,d.duration,d.style]),
 firing:a.focus.salvos.slice(0,4).map(s=>[s.time,s.to.id,s.stars.map(b=>b.start)]),layers:a.layers, voice:a.audio.hasSpeech()?.name,chapters:a.db.chapters.map(z=>[z.id,z.time,z.title])}})
 console.log(JSON.stringify(meta,null,1));record('meta',meta)
 await click('#play');await wait(2600);await shot('02-run')
 await click('#play');await click('#view'); await shot('03-views');await press('Escape')
 await drag(915,542,310,118);await shot('04-orbit')
 await page.mouse.wheel(0,-200);await frame();await shot('05-zoom')
 await click('#play');await wait(1000);await state('held1');await wait(2100);await state('held3');await wait(2200);await state('held5');await click('#play');await shot('06-recovered')
 await click('#sound');await shot('07-sound');await press('Escape')
 await click('#settings');await shot('08-settings');await press('Escape')
 await click('#layers');await shot('09-layers')
}finally{await browser.close()}
