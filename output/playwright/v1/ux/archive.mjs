import {run} from './run.mjs'
await run('archive',async({page,add,go,snap,click,esc,act,size,drag,jump,event,mode,state})=>{
 await go()
 await click('#play');await click('#notes');await snap('notes')
 await act('inspect');await snap('notes-vessel')
 await act('photo');await snap('photo')
 await act('backSheet');await esc();await click('#dismiss');add('resume-after-panel',await state())
 await click('#play');await act('home');await click('#nav-archive');await snap('register')
 const filters=async (name,value)=>{await page.locator('#filter'+name).selectOption(value);add(name+value,await page.locator('#count').textContent())}
 await filters('Fleet','DE');await filters('Type','BC');await filters('Outcome','lost');await snap('filtered');await act('resetFilter')
 await filters('Outcome','photo');await act('resetFilter');await filters('Outcome','lost');await act('resetFilter');await filters('Fleet','GB');await filters('Unit',{index:1});await act('resetFilter')
 await page.locator('input[data-filter=q]').fill('zzzzz');await snap('register-empty');await act('resetFilter');await page.locator('input[data-filter=q]').fill('Lützow');await snap('register-umlaut');await act('resetFilter')
 const info=await page.evaluate(()=>{const ships=jutland.sim.ships;return {photoTypes:ships.map(s=>s.photo?.type).filter(Boolean).reduce((a,k)=>{a[k]=(a[k]||0)+1;return a},{}),noPhoto:ships.filter(s=>!jutland.archive.relate(s)).map(s=>s.id),same:ships.filter(s=>!s.photo&&jutland.archive.relate(s)).map(s=>s.id),ids:ships.filter(s=>s.plan.large).map(s=>s.id)}})
 add('sources',info)
 for(const id of ['ironduke','lion','queenmary','invincible','indefatigable','warspite','lutzow','derfflinger','seydlitz','friedrichdergrosse',info.noPhoto[0],info.same[0]]){
  await act('inspect',id,'#sheet');await snap('model-'+id+'-three',230)
  await act('stand','side');await snap('model-'+id+'-side',315);await act('stand','top');await snap('model-'+id+'-top',315)
  if(id==='lion'){
    await act('stand','three');const r=await page.locator('#modelView').boundingBox();await drag(r.x+235,r.y+155,r.x+313,r.y+116);await page.mouse.wheel(0,-92);await snap('model-dragged');await page.mouse.dblclick(r.x+324,r.y+124);await snap('model-reset')
    await page.locator('.rightText section').last().scrollIntoViewIfNeeded();await snap('model-sources')
  }
  await esc()
 }
 await act('inspect','queenmary','#sheet');await act('follow','queenmary');await snap('follow-qm')
 await click('#subject');await act('findShip','queenmary');await snap('locate-qm')
 await click('#subject');await act('locate');await snap('locate-hit')
 await act('home');await click('#nav-history');await snap('history')
 await act('historyTab','sources');await snap('bibliography')
 await page.locator('#queryRefs').fill('海战');add('search-source-count',await page.locator('.cites a:visible').count())
 await act('historyTab','data');await snap('download');const dl=[]
 for(const el of await page.locator('a.download').all()){
   const [down]=await Promise.all([page.waitForEvent('download'),el.click()]);dl.push([down.suggestedFilename(),await down.failure()]);await down.delete()
 }
 add('downloads',dl)
 await act('historyTab','losses');await snap('history-losses')
 await act('historyTab','method');await act('notes','','#sheet');await snap('history-current');await act('mode','tactical','#sheet');await snap('return-to-map')
 await click('#nav-film');await click('#notes');await act('event',16,'#sheet');await snap('return-to-moment')
})

