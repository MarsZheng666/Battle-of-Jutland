import {chromium}from 'playwright'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
const [base='http://127.0.0.1:1916/',name='rounds',sample='all']=process.argv.slice(2)
const folder='output/tmp/'+name
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1616,height:966},locale:'zh-CN'})
const report={base,when:new Date(),checked:[],sections:[],problems:[],warnings:[],errors:[]}
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,450));if(m.type()==='warning')report.warnings.push(m.text().slice(0,450))})
page.on('pageerror',e=>report.errors.push(e.message))
const wait=ms=>page.waitForTimeout(ms||128)
const press=async k=>{await page.keyboard.press(k);await wait()}
const select=async(css)=>{await page.locator(css).first().click({timeout:3400});await wait()}
const photo=async name=>{await wait();await page.screenshot({path:folder+'/'+name+'.jpg',quality:93,animations:'disabled'})}
try{
 await page.goto(base+'?inspect=1&quality=2')
 await page.waitForSelector('body[data-ready=true]',{timeout:30000})
 for(const [id,t,width,height] of [['collingwood',68170,1616,966],['stvincent',70380,390,844],['marlborough',68200,320,710],['derfflinger',69400,1480,900],['agincourt',69900,1366,765],['marlborough',68190,1512,917],['collingwood',68000,1616,966],['collingwood',68170,1616,966]]){
   await page.setViewportSize({width,height})
   await page.evaluate(({id,t})=>{const a=window.jutland;a.seek(t);a.mode('follow',id);a.archive.show('subject',id)},{id,t})
   await wait(300)
   await select('.folio [data-key=battery]')
   if(await page.locator('details.secondaryBook').count())await page.locator('details.secondaryBook').evaluate(el=>el.open=true)
   assert.equal(await page.evaluate(()=>jutland.sim.time),t)
   const obj=await page.locator('.roundBook').evaluate(el=>{
      const nav=document.querySelector('.folio'),text=el.closest('.rightText')
      el.scrollIntoView({block:'start',behavior:'instant'})
      text.scrollTop-=nav.offsetHeight+38
      return {values:[...el.querySelectorAll('.ammoTable:first-of-type tbody tr')].map(row=>row.innerText),
       overflow:[...el.querySelectorAll('.mountScroll')].map(n=>n.scrollWidth-n.clientWidth)}
   })
   assert.ok(obj.overflow.every(n=>n<=1))
   report.checked.push({id,t,width,...obj})
   await photo(id+'-'+width+'-'+t)
   await press('Escape')
 }
 assert.deepEqual(report.checked[0],report.checked.at(-1))
 assert.notDeepEqual(report.checked[0].values,report.checked.at(-2).values)
 assert.deepEqual(report.errors,[])
 report.ok=true
}finally{
 fs.writeFileSync('output/verification/'+name+'.json',JSON.stringify(report,null,2))
 await browser.close()
}
