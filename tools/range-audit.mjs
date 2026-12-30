import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium}from 'playwright'
const [url='http://127.0.0.1:1916',root='output/tmp/range-check']=process.argv.slice(2)
fs.mkdirSync(root,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN'})
page.setDefaultTimeout(12500)
const errors=[],evidence=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
const save=async name=>{await page.waitForTimeout(150);await page.screenshot({path:root+'/'+name+'.jpg',quality:93,animations:'disabled'})}
const go=async q=>{await page.locator(q).first().click();await page.waitForTimeout(45)}
try{
 await page.goto(url+'/?inspect=1&view=tactical&t=73500')
 await page.waitForFunction(()=>window.jutland?.sim?.byId?.lion,null,{timeout:35000})
 await page.waitForTimeout(530)
 await page.evaluate(()=>jutland.archive.show('history','data'))
 await go('[data-act=ranges]')
 await page.selectOption('#observer','tiger')
 assert.equal(await page.locator('#rangePeriod').inputValue(),'4')
 await save('tiger-dusk')
 await page.selectOption('#observer','revenge')
 assert.equal(await page.locator('.gunnery tbody .alternate').count(),6)
 assert.equal(await page.locator('.rangePlot g.alternate circle').count(),2)
 await save('revenge')
 await page.setViewportSize({width:390,height:844})
 await save('revenge-mobile')
 await page.setViewportSize({width:1440,height:900})
 await page.selectOption('#observer','newzealand')
 await page.selectOption('#rangePeriod','0')
 for(const [w,h]of [[1920,1080],[1366,768],[1024,768],[800,600],[390,844],[667,375]]){
   await page.setViewportSize({width:w,height:h})
   await save('nz-'+w)
   const check=await page.evaluate(()=>{
     const panel=document.querySelector('.rangeControls'),body=document.querySelector('.gunnery .inside')
     return {screen:innerWidth,scroll:panel.scrollWidth-panel.clientWidth,inside:body.scrollWidth-body.clientWidth,table:document.querySelector('table').rows.length}
   })
   evidence.push(check)
   assert.ok(check.scroll<=2&&check.inside<=2,JSON.stringify(check))
 }
 await page.setViewportSize({width:1366,height:768})
 await page.locator('.original circle').nth(10).click({force:true})
 await page.waitForTimeout(600)
 assert.ok(await page.locator('tr.lit').count()>0)
 await save('locate')
 const target=await page.locator('tr.lit button').getAttribute('data-key')
 await go('tr.lit button')
 const state=await page.evaluate(()=>[jutland.archive.type,jutland.sim.time,jutland.director.focus])
 assert.equal(state[0],null);assert.equal(state[1],+target.split('|')[1]);assert.equal(state[2],'newzealand')
 await page.evaluate(()=>jutland.archive.show('subject','tiger'))
 await go('[data-act=ranges]')
 assert.equal(await page.locator('#observer').inputValue(),'tiger')
 await go('[data-act=backSheet]')
 assert.equal(await page.evaluate(()=>jutland.archive.id),'tiger')
 await page.evaluate(()=>{jutland.archive.close(false);jutland.mode('command')})
 await page.waitForTimeout(350)
 await page.evaluate(()=>jutland.archive.show('history','data'))
 assert.equal(await page.locator('[data-act=ranges]').count(),0)
 assert.deepEqual(errors,[])
 console.table(evidence)
}finally{
 fs.writeFileSync(root+'/result.json',JSON.stringify({evidence,errors},null,2))
 console.log(errors)
 await browser.close()
}