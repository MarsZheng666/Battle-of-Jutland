import fs from 'node:fs'
import {chromium}from 'playwright'
const [url='http://127.0.0.1:1916',folder='output/tmp/models',names='lion indefatigable seydlitz konig vondertann g38 engadine',modes='three side top']=process.argv.slice(2)
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1770,height:1026},deviceScaleFactor:1.25})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,560))})
try{
  await page.goto(url+'/?inspect=1')
  await page.waitForFunction(()=>window.jutland?.sim?.byId.lion,null,{timeout:26000})
  await page.waitForTimeout(700)
  await page.locator('[data-act=archive]:visible').first().click()
  await page.waitForTimeout(260)
  for(const id of names.split(' ')){
    await page.evaluate(id=>jutland.archive.show('subject',id),id)
    await page.waitForFunction(()=>document.querySelector('#modelView canvas')&&jutland.archive.stand?.actor,null,{timeout:13000})
    await page.waitForTimeout(170)
    for(const mode of modes.split(' ')){
       const [view,zoom,px,py]=mode.split('/')
       await page.evaluate(({view,zoom,px,py})=>{
         const d=jutland.archive.stand
         if(['astern','shaft','waist','gun'].includes(view)){
            d.view('side')
            const p=d.s.plan
            const shaft=view==='shaft'||view==='astern',gun=view==='gun'
            d.el=shaft?(view==='astern'?-.775:-.106):gun?.191:.46
            d.az=shaft?(view==='astern'?-2.354:Math.PI):gun?-.89:2.968
            d.mag=+(zoom||5.6)
            d.draw()
            const target=d.flat.position.clone(),g=p.tors[0]
            if(shaft)target.set(-p.h*.871,-p.draught*.559,0)
            else if(gun)target.set(g.x,p.top+1.52,g.z)
            else target.set(+(px||0),p.side+1.347,+py||-p.w*.591)
            d.flat.updateMatrixWorld(true);target.project(d.flat)
            d.px=-target.x/2;d.py=target.y/2;d.draw()
            return
         }
         d.view(view)
         if(zoom){
            d.mag=+zoom;d.px=+px||0;d.py=+py||0
            d.draw()
         }
       },{view,zoom,px,py})
       await page.waitForTimeout(52)
       await page.locator('#modelView').screenshot({path:folder+'/'+id+'-'+view+(zoom||'')+'.png',animations:'disabled'})
    }
    console.log(id)
  }
}finally{
  if(errors.length){console.error(errors);process.exitCode=1}
  await browser.close()
}
