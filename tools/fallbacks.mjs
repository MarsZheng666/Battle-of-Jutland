import {chromium}from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [base='http://127.0.0.1:1916/',out='output/tmp/fallbacks',channel='chrome']=process.argv.slice(2)
const browser=await chromium.launch({channel:channel==='bundled'?undefined:channel,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const record={base,date:new Date(),version:browser.version(),errors:[],cases:{}}
fs.mkdirSync(out,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},locale:'zh-CN'})
 p.setDefaultTimeout(45000)
 p.on('pageerror',e=>record.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('503'))record.errors.push(m.text().slice(0,210))})
 let absent=[]
 await p.route('**/textures/*',r=>absent.includes(r.request().url().split('/').pop())?r.fulfill({status:503}):r.continue())
 await p.route('**/textures/spares/*',r=>absent.includes(r.request().url().split('/').pop())?r.fulfill({status:503}):r.continue())
 for(const [name,files]of [['dusk',['dusk.webp']],['normals',['deck-normal.webp','iron-normal.webp','breakers.png']],['both',['dusk.webp','sky.webp']]]){
   absent=files
   await p.goto(base+'?inspect=1&t=57720')
   await p.waitForFunction(()=>window.jutland&&!document.getElementById('loading'))
   const q=record.cases[name]=await p.evaluate(()=>({message:document.getElementById('message').textContent,render:!!window.jutland.sea,map:window.jutland.mapping,files:window.jutland.maps?.degraded}))
   await p.screenshot({path:out+'/'+name+'.jpg',quality:86})
   assert.equal(q.render,name!=='both')
   assert.equal(q.map,name==='both')
   assert.ok(q.message.includes(files[0])&&!q.message.includes('WebGL'))
   if(name!=='both')assert.deepEqual(q.files.sort(),files.sort())
   if(name==='dusk'){
      await p.evaluate(()=>window.jutland.mode('command'))
      await p.waitForFunction(()=>!!window.jutland.command)
      for(const [width,height]of [[1366,768],[820,640],[390,844]]){
        await p.setViewportSize({width,height})
        await p.locator('#chapters').click()
        const popup=p.locator('#popup')
        await popup.waitFor()
        await p.waitForTimeout(420)
        const text=await popup.innerText()
        assert.ok(!text.includes('玛丽女王')&&!text.includes('无敌号'))
        const latest=await p.evaluate(()=>window.jutland.command.latest.t)
        for(const btn of await popup.locator('[data-act=report]').all())assert.ok(Number(await btn.getAttribute('data-key'))<=latest)
        assert.equal(await popup.locator('[data-act=event]').count(),0)
        assert.equal(await popup.locator('[data-act=chapter]').count(),0)
        assert.equal(await p.locator('#events .disaster:visible').count(),0)
        assert.equal(await p.locator('#events .dispatch:visible').count(),await popup.locator('[data-act=report]').count())
        await p.screenshot({path:out+'/signals-'+width+'.jpg',quality:88})
        await p.keyboard.press('Escape')
        record.cases['signals-'+width]={latest,text}
      }
      await p.locator('#chapters').click()
      await p.locator('#popup [data-act=report]').first().click()
      await p.waitForFunction(()=>window.jutland.t===window.jutland.sim.db.start)
      await p.locator('#popup [data-act=fullChronology]').click()
      await p.waitForFunction(()=>!window.jutland.command)
      assert.equal(await p.locator('#popup [data-act=chapter]').count(),16)
      await p.setViewportSize({width:1366,height:768})
   }
 }
 assert.deepEqual(record.errors,[])
 console.log('Texture failures, commander archive and exit passed')
}finally{
 fs.writeFileSync(out+'/checks.json',JSON.stringify(record,null,2)+'\n')
 await browser.close()
}
