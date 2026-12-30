import {chromium}from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.argv[3]||'output/tmp/passage',url=process.argv[2]||'http://127.0.0.1:1916/'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:process.argv[4]||'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
const errors=[],cases=[]
try{
 const page=await browser.newPage({viewport:{width:1552,height:910},locale:'zh-CN'})
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(url+'?inspect=1')
 await page.waitForSelector('body[data-ready=true]')
 const seek=async(name,t,mode='tactical',id='abdiel')=>{
    await page.evaluate(([t,m,id])=>{let a=window.jutland;a.play(false);a.seek(t);a.mode(m,id)},[t,mode,id])
    await page.waitForTimeout(265)
    return observe(name)
 }
 async function observe(name){
    const data=await page.evaluate(()=>{
       const a=window.jutland
       const read=(s)=>a.sim.byId[s].state
       const {width,height}=document.querySelector('#chart')
       const g=a.chart.g.getImageData(0,0,width,height).data
       let c=0
       for(let i=0;i<g.length;i+=4)c=(Math.imul(31,c)+g[i]+g[i+1]*31+g[i+2]*71)>>>0
       const p=read('abdiel'),s=read('seydlitz')
       return {t:a.sim.time,laid:a.sim.laid,carried:a.sea.effects.laying.mesh.count,x:p.x,z:p.z,heading:p.bearing,fore:s.sink-s.trim*100.3+9.3,mine:a.layers.mine,shoal:a.layers.shoal,chart:c}
    })
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:94})
    cases.push({name,...data})
    return data
 }
 const toggle=async(k)=>{
    await page.locator('#layers').click()
    await page.locator('[data-layer='+k+']').locator('..').click()
    await page.keyboard.press('Escape')
    await page.waitForTimeout(316)
 }
 const a=await seek('half',92640)
 assert.equal(a.laid,40)
 await toggle('mine')
 const b=await observe('hide')
 assert.ok(!b.mine&&a.chart!==b.chart)
 await toggle('mine')
 assert.equal((await observe('show')).chart,a.chart)
 const o=await seek('older',105625,'tactical','ostfriesland')
 assert.equal(o.laid,80)
 const z=await seek('shoal',96009,'tactical','seydlitz')
 await toggle('shoal')
 const h=await observe('plain')
 assert.ok(!h.shoal&&z.chart!==h.chart)
 await toggle('shoal')
 assert.equal((await seek('shoalAfter',118811,'follow','seydlitz')).fore.toFixed(1),'13.0')
 const d=await seek('release',91455.62,'director')
 assert.equal(d.laid,1);assert.equal(d.carried,80)
 const e=await seek('clear',91466,'director')
 assert.equal(e.carried,79)
 await seek('reset',91430,'director')
 const again=await seek('reverse',92640)
 assert.deepEqual([again.chart,again.laid,again.x,again.z],[a.chart,a.laid,a.x,a.z])
 assert.equal(errors.length,0)
 console.log(cases.length,'cases OK',a.laid,'of 80, forward and reverse, toggles, release, trim')
}finally{
 fs.writeFileSync(dir+'/results.json',JSON.stringify({cases,errors},null,1))
 await browser.close()
}