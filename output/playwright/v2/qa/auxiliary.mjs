import {open,save} from './base.mjs'
const {page:p,browser,failures,messages,env,frame,watch,snap,click,press,drag,seek}=await open({w:1440,h:900,extra:'&quality=1&speed=1'})
const flow=[]
const note=async k=>{flow.push({k,...await snap(),text:(await p.locator('#sheet').innerText()).slice(0,175),id:await p.evaluate(()=>jutland.archive.id)});save('auxiliary',{flow,env,messages,failures})}
const inSheet=async k=>{await p.locator('#sheet [data-act='+k+']').first().click();await frame();await note(k)}
try{
 await seek(60000);await click('#copy [data-act=officer][data-key="贝蒂"]');await note('beatty')
 await inSheet('pointOfView');await click('#nav-archive');await p.locator('input[data-filter=q]').fill('lutzow');await click('.vesselRow[data-key=lutzow]');await inSheet('omniscient');await inSheet('findShip')
 await click('#subject');await inSheet('locate');await click('#nav-film');await seek(56884)
 await click('#copy [data-key=lion]');await note('story-link')
 await inSheet('officer');await inSheet('backSheet')
 await click('#dismiss');await click('#nav-archive');await p.locator('input[data-filter=q]').fill('G39');await click('.vesselRow[data-key=g39]');await p.waitForTimeout(550);await watch('g39');await note('g39');await click('#dismiss')
 await click('#nav-archive');await click('.sheetBottom [data-key=short184]');await note('air');await inSheet('follow');await click('#nav-film')
 await click('#nav-archive');await click('.sheetBottom [data-key=l11]');await inSheet('follow');await click('#nav-film')
 await click('#nav-archive');await click('.sheetBottom [data-key=fjord]');await inSheet('follow')
 await click('#nav-film');await click('[data-act=home]');await click('#layers');await click('label:has(input[data-layer=orders])');await press('Escape');await note('order layer')
 console.log(flow.map(q=>[q.k,q.mode,q.ship,q.panel]))
}catch(e){console.log(e.message);save('auxiliary',{flow,env,messages,failures,error:e.message})}finally{await browser.close()}
