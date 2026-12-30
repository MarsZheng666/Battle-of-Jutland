import {run,save} from './common.mjs'
await run('archive',async({page,wait,load,record,shot,click,press,drag,app,time,view,size})=>{
 await load()
 const form=()=>{let a=jutland;let q=s=>document.querySelector(s);let arr=s=>[...document.querySelectorAll(s)];let details=q('.rightText');return {active:a.archive.type,pause:!a.running,selected:a.archive.id,focus:document.activeElement.id||document.activeElement.tagName,title:q('#sheetTitle')?.innerText,total:q('#count')?.innerText,filters:{...a.archive.filter},visible:arr('.vesselRow').slice(0,4).map(v=>v.dataset.key),tabs:arr('.folio button').map(b=>[b.dataset.key,b.getAttribute('aria-current')]),info:details?.innerText.slice(0,340),model:q('#modelView canvas')?.clientWidth,photo:q('.gallery img')?.naturalWidth,header:q('.gallery figcaption')?.innerText.slice(0,100),links:arr('#sheet a').length,scroll:a.archive.scroll?.scrollTop,simulation:a.t,mode:a.director.mode,ship:a.focus.id}}
 const take=async id=>record(id,await app(form))
 await click('play');await click('archive');await take('list');await shot('catalog')
 record('coverage',await app(()=>{let a=jutland;let q=a.sim.ships;return {total:q.length,photos:q.filter(s=>s.photo).length,sister:q.filter(s=>!s.photo&&a.archive.relate(s)).length,missing:q.filter(s=>!a.archive.relate(s)).length,captains:q.filter(s=>!s.captain||s.captain.includes('未核实')).length,notes:a.db.chron.filter(e=>e.note?.length).length,refs:a.db.chron.filter(e=>e.refs?.length).length,sourceCount:Object.keys(a.db.sources).length,types:[...new Set(q.map(s=>s.spec.type))],damage:a.db.damage.length,missingID:q.find(s=>!a.archive.relate(s))?.id}}))
 const query=async q=>{await page.locator('[data-filter=q]').fill(q);await wait(80);await take('search-'+q)}
 for(const [key,val] of [['Fleet','GB'],['Fleet','DE'],['Type','BC'],['Outcome','lost']]){await page.locator('#filter'+key).selectOption(val);await take('filter-'+key+val)}
 await click('resetFilter');await page.locator('#filterUnit').selectOption({index:2});await take('unit');await click('resetFilter')
 for(const term of ['不存在的舰艇','吕措夫','HMS Lion','Chatfield','德文波特','König','Lützow','Lutzow','Derfflinger','Queen Mary'])await query(term)
 await shot('filtered');await click('inspect','queenmary','#sheet');await take('queenmary');await shot('archive-queen')
 for(const key of ['side','top','three']){await click('stand',key);if(key==='side')await click('gauge');await shot('queen-'+key)}
 const m=await page.locator('#modelView').boundingBox();await drag(m.x+m.width*.56,m.y+m.height*.45,m.x+m.width*.7,m.y+m.height*.66);await page.mouse.wheel(0,-210);await shot('queen-rotate');await page.mouse.dblclick(m.x+m.width*.5,m.y+m.height*.5);await shot('queen-reset')
 await click('photo',null,'#sheet');await shot('queen-photo');await click('backSheet');await take('back1')
 let tabs=await page.locator('.folio button').evaluateAll(ns=>ns.map(b=>b.dataset.key))
 for(const k of tabs){await click('folio',k);await take('folio-'+k);await shot('tab-'+k)}
 await click('backSheet');await take('back2');await click('close');await take('resume');await click('play')
 await click('home')
 await click('inspect','lutzow','#copy');await shot('archive-lutzow');await click('findShip');await shot('position-lutzow')
 let spot=await app(()=>jutland.chart.labels.find(l=>l.id===jutland.focus.id))
 if(spot){await page.mouse.move(spot.x+spot.w/2,spot.y+spot.h/2);await shot('hover-map');await page.mouse.click(spot.x+spot.w/2,spot.y+spot.h/2);await wait(240);await take('canvas-label');if(await app(()=>!!jutland.archive.type))await click('follow')}
 await shot('follow-lutzow');await click('home');await page.mouse.move(931,554);await shot('hover-hull');await page.mouse.click(931,554);await wait(190);await take('canvas-ship');if(await app(()=>!!jutland.archive.type))await click('close')
 await click('subject');await click('officer','贝蒂','#sheet');await shot('beatty');await click('pointOfView');await shot('beatty-command');await click('home')
 await click('notes');await shot('notes');await take('notes');await click('close')
 await click('history');await shot('method')
 for(const k of ['losses','sources','data','method']){await click('historyTab',k);await shot('history-'+k);await take('history-'+k);if(k==='data'){let files=await page.locator('a.download').evaluateAll(ns=>ns.map(n=>n.href));let rs=[];for(const f of files){let response=await page.request.get(f);rs.push([f,response.status(),(await response.body()).length])}record('download-links',rs)}}
 await click('ranges',null,'#sheet');await shot('ranges');await take('range');await click('close')
 await click('archive');await click('resetFilter')
 for(const key of ['ironduke','lion','queenmary','invincible','indefatigable','warspite','lutzow','derfflinger','seydlitz','friedrichdergrosse','fjord','l11','short184']){
  await click('inspect',key,'#sheet');await wait(180);await take('inspect-'+key);await shot('ship-'+key,90);await click('backSheet')
 }
 const missing=await app(()=>jutland.sim.ships.find(s=>!jutland.archive.relate(s))?.id)
 if(missing){await click('inspect',missing,'#sheet');await take('missing-photo');await shot('missing-photo')}
 await click('close')
 await time(70000);await click('archive');await query('Queen Mary');await click('inspect','queenmary','#sheet');await shot('sunk-queen');await click('follow');await take('sunk-follow');await shot('sunk-follow')
})
