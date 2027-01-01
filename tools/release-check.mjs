// Focused browser regression for the corrections after review 3.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const base=process.argv[2]||'http://127.0.0.1:1918/'
const dir='output/playwright/v3patch/main/'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:process.argv[3]||'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN'})
const result={base,errors:[],browser:browser.version()}
p.on('pageerror',e=>result.errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text())})
const shot=async id=>{await p.waitForTimeout(345);await p.screenshot({path:dir+id+'.jpg',quality:91})}
try{
 await p.goto(base+'?inspect=1')
 await p.waitForSelector('body[data-ready=true]',{timeout:40000})
 await p.click('#chapters')
 await p.locator('.chapterList button').nth(11).scrollIntoViewIfNeeded()
 await shot('chapter-number')
 result.chapters=await p.locator('.chapterList button small').evaluateAll(nodes=>nodes.map(n=>{
  const r=document.createRange();r.selectNodeContents(n)
  return [n.textContent,r.getClientRects().length]
 }))
 assert.equal(result.chapters.length,16)
 assert.ok(result.chapters.every(v=>v[1]===1))
 await p.keyboard.press('Escape')
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>{let j=window.jutland;j.play(false);j.seek(56884);if(!j.enhanced)j.action('enhance');j.draw()})
 await shot('reciprocal-range')
 await p.setViewportSize({width:1440,height:900})
 result.speeds=await p.evaluate(()=>{
  const j=window.jutland
  if(j.enhanced)j.action('real')
  const rows=[]
  for(const id of ['queenmary','invincible','indefatigable']){
   const t=j.sim.byId[id].lossAt
   rows.push([id,...[-30,-1,0,10,30].map(dt=>+j.sim.at(id,t+dt).speed.toFixed(2))])
  }
  return rows
 })
 for(const [id,a,b,c,d,e] of result.speeds)assert.ok(b>.9*a&&c>d&&d>e,id)
 for(const [t,id,key] of [[59159,'queenmary','approach'],[59164,'queenmary','eruption'],[59170,'queenmary','submerged'],[59211,'tiger','passing'],[92702,'lutzow','report']]){
  await p.evaluate(([t,id])=>{let j=window.jutland;j.seek(t);j.mode('director',id);j.draw()},[t,id])
  if(t===92702){
   await p.locator('#notes').click()
   result.source=await p.evaluate(()=>window.jutland.sim.event(92702).refs[0])
   assert.equal(result.source,'SG1')
  }
  await shot('patch-'+key)
 }
 assert.deepEqual(result.errors,[])
 console.log(result.browser,result.chapters.length,result.speeds,result.source,result.errors)
}finally{fs.writeFileSync(dir+'check-'+(process.argv[3]||'chrome')+'.json',JSON.stringify(result,null,2)+'\n');await browser.close()}
