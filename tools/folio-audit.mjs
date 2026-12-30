import {chromium}from 'playwright'
import {strict as assert}from 'node:assert'
import fs from 'node:fs'
const [base='http://127.0.0.1:1916/',name='folio',sample='all']=process.argv.slice(2)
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
const save=()=>fs.writeFileSync('output/verification/'+name+'.json',JSON.stringify(report,null,2))
const visit=async part=>{
  await select('.folio [data-key='+part+']')
  const row=await page.evaluate(part=>{
    const q=document.querySelector('.folio'),h=q.getBoundingClientRect(),r=document.querySelector('[data-chapter='+part+']').getBoundingClientRect()
    return {key:part,width:innerWidth,active:q.querySelector('[aria-current=true]')?.dataset.key,
      over:Math.round(q.scrollWidth-q.clientWidth),top:r.top,nav:h.bottom}
  },part)
  if(row.active!==part||row.top<row.nav-13||row.over>3)report.problems.push(row)
  report.sections.push(row)
}
try{
 await page.goto(base+'?inspect=1&quality=2')
 await page.waitForSelector('body[data-ready=true]',{timeout:30000})
 await wait(550)
 for(const [width,height]of [[1616,966],[1024,768],[390,844],[667,375],[320,690]]){
   await page.setViewportSize({width,height});await wait()
   await select('#subject');await wait(370)
   assert.equal(await page.locator('.folio button').count(),6)
   await photo('lion-'+width)
   for(const part of ['career','design','battery','service','bibliography','current']){
      await visit(part)
      if((width===1616||width===390||width===667)&&['battery','career'].includes(part))await photo('lion-'+width+'-'+part)
   }
   await press('Escape')
 }
 await page.setViewportSize({width:1628,height:950})
 await select('#subject')
 const link=page.locator('.contactBox [data-key=lutzow]').first()
 await link.click({timeout:3600});await wait()
 assert.equal(await page.evaluate(()=>jutland.archive.id),'lutzow')
 await visit('career');await photo('lutzow')
 await press('Escape')
 assert.equal(await page.evaluate(()=>jutland.archive.id),'lion')
 await press('Escape')
 await page.evaluate(()=>{jutland.seek(57607);jutland.mode('follow','lion')});await wait()
 await select('#subject');await visit('battery');await photo('damaged')
 const table=await page.locator('.mountTable').innerText()
 report.damage=table
 assert.match(table,/Q×2[^\n]*停用/)
 await press('Escape')
 await page.evaluate(()=>{jutland.commander='hipper';jutland.mode('command')});await wait()
 await page.evaluate(()=>jutland.action('history'))
 await wait()
 assert.equal(await page.locator('[data-act=fullHistory]').count(),1)
 await select('[data-act=fullHistory]')
 assert.equal(await page.evaluate(()=>[jutland.director.mode,jutland.archive.type].join(' ')),'tactical history')
 await press('Escape')
 await page.evaluate(()=>jutland.mode('command'));await wait()
 await select('#nav-archive')
 await page.locator('[data-filter=q]').fill('lion')
 assert.equal(await page.locator('[data-key=lion] .condition').first().textContent(),'未掌握')
 await select('.roster [data-key=lion]')
 assert.equal(await page.locator('.sailNums,.roundBook,.mountTable,.contactBox,[data-chapter=service],[data-act=follow]').count(),0)
 await photo('limited')
 await select('[data-act=omniscient]')
 assert.equal(await page.locator('.mountTable').count(),1)
 await press('Escape')
 await page.evaluate(()=>jutland.action('home'));await wait()
 if(sample==='all'){
    const ids=await page.evaluate(()=>jutland.sim.ships.map(s=>s.id))
    for(const id of ids){
        const entry=await page.evaluate(async id=>{
           const a=jutland.archive,s=jutland.sim.byId[id]
           a.show('subject',id);await new Promise(resolve=>requestAnimationFrame(resolve))
           const r=a.panel.querySelector('.rightText'),img=a.panel.querySelector('img:not(.ensign)')
           const txt=r.innerText
           const broken=/undefined|NaN|无效数据/.test(txt)
           const has=!!r.querySelector('.lateShip')
           const table=r.querySelector('.roundBook')
           const bearing=!!(s.ammo||s.figures||s.mounts.some(g=>g.arm))
           const n=s.salvos.filter(q=>!q.window.secondary).flatMap(q=>q.stars)
           const total=table?.querySelector('tbody tr:first-child td:nth-last-child(2)')?.innerText
           const tally=table?.querySelector('tbody tr:first-child td:last-child')?.innerText
           const counts=!table||String(n.length)===total&&String(n.filter(a=>a.start<=jutland.t).length)===tally
           const ok=!!table===bearing&&counts&&has===!s.loss&&(!has||txt.includes(s.later.note))&&!broken&&a.stand.actor&&txt.includes(s.build.launched)&&r.querySelectorAll('.folio button').length===6&&
             r.querySelectorAll('.mountTable tbody tr').length===s.plan.tors.length&&r.clientWidth>=r.scrollWidth-1
           a.close(false)
           return {id,ok:!!ok,broken,counts,bearing}
        },id)
        report.checked.push(id)
        if(!entry.ok)report.problems.push(entry)
        if(report.checked.length%25===0){console.log(report.checked.length,report.problems.length);save()}
    }
 }
 console.log(report.checked.length,report.problems.slice(0,8),report.errors.slice(0,3),report.warnings.slice(0,3))
 assert.equal(report.problems.length,0)
 assert.equal(report.errors.length,0)
 report.ok=true
}finally{save();await browser.close()}
