import fs from 'node:fs'
import {chromium}from 'playwright'
import assert from 'node:assert/strict'
const url=process.argv[2]||'http://127.0.0.1:1916/'
const output=process.argv[3]||'output/tmp/boarding'
fs.mkdirSync(output,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[],cases=[]
page.setDefaultTimeout(9200)
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
const snap=async name=>{
  await page.waitForTimeout(287)
  const r=await page.evaluate(()=>[jutland.t,!!jutland.sea,jutland.director.mode,jutland.focus.id])
  console.log(name,r);cases.push({name,state:r});assert(r[1])
  await page.screenshot({path:output+'/'+name+'.jpg'})
  return r
}
try{
 await page.goto(url+'?inspect=1&t=51600',{timeout:20000})
 await page.waitForSelector('body[data-ready=true]',{timeout:25000})
 await snap('receive')
 for(let [id,name]of [['short184','8359'],['fjord','Fjord'],['l11','LZ 41']]){
    await page.click('#nav-archive')
    await page.click('[data-act=resetFilter]')
    assert.equal(await page.locator('.vesselRow').count(),250)
    await page.locator('[data-filter=q]').fill(name)
    await page.click('.vesselRow[data-key='+id+']')
    await page.waitForSelector('#modelView canvas')
    await page.click('[data-act=gauge]')
    await snap(id+'-gauge')
    await page.click('[data-act=stand][data-key=top]')
    await snap(id+'-top')
    await page.click('[data-act=follow]')
    const r=await snap(id+'-follow');assert.equal(r[3],id)
    await page.click('#subject')
    await page.locator('[data-act=locate]').last().click()
    const rr=await snap(id+'-seek');assert.equal(rr[3],id)
    await page.evaluate(()=>jutland.seek(58210))
    const changed=await snap(id+'-out');assert.notEqual(changed[3],id)
 }
 assert.deepEqual(errors,[])
}finally{
 fs.writeFileSync(output+'/test.json',JSON.stringify({cases,errors},null,2))
 if(errors.length)console.error(errors.slice(0,2))
 await browser.close()
}
