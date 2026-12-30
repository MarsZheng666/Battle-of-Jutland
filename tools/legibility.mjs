// Test event-specific UI layout and tactical overlays at actual CSS sizes.
import {chromium}from 'playwright'
import fs from 'node:fs'
const [base='http://127.0.0.1:1916/',out='output/tmp/bounds',widths='1920x1080,1366x768,1024x600,820x1180,768x1024,667x375,568x320,512x320,430x932,390x844,375x667,320x568',channel='chrome']=process.argv.slice(2)
const result={base,date:new Date(),errors:[],issues:[],reads:[],actions:{}}
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:channel==='bundled'?undefined:channel,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
try{
  const p=await browser.newPage({viewport:{width:1920,height:1080},locale:'zh-CN',hasTouch:true})
  result.version=browser.version()
  p.on('pageerror',e=>result.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,220))})
  const settle=async()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
  await p.goto(base+'?inspect=1')
  await p.waitForFunction(()=>window.jutland&&!document.getElementById('loading'),null,{timeout:60000})
  await settle()
  const state=()=>p.evaluate(()=>{const a=window.jutland;return [a.t,a.running,a.director.mode,a.speed,a.sim.chapter.id,document.getElementById('rail').getAttribute('aria-valuetext')]})
  result.actions.home=await state()
  await p.locator('#prologue').tap({timeout:3500})
  await settle()
  result.actions.fromStart=await state()
  if(!result.actions.fromStart[1]||result.actions.fromStart[4]!==0)throw Error('序章入口')
  await p.evaluate(()=>{const a=window.jutland;a.play(false);a.seek(59165)})
  await settle()
  result.actions.film=await state()
  await p.evaluate(()=>window.jutland.mode('command'))
  await settle()
  result.actions.command=await state()
  await p.evaluate(()=>window.jutland.mode('director'))
  await settle()
  result.actions.again=await state()
  if(result.actions.command[5].includes('玛丽女王')||!result.actions.again[5].includes('玛丽女王'))throw Error('暂停切换指挥官')
  await p.evaluate(()=>{
     const a=window.jutland
     a.seek(56913);a.mode('follow','queenmary')
  })
  await settle()
  result.actions.follow=await state()
  await p.evaluate(()=>{const a=window.jutland;a.chapter(12);a.popup('')})
  await settle()
  result.actions.afterLoss=await state()
  if(result.actions.follow[2]!=='follow'||result.actions.afterLoss[2]!=='director'||result.actions.afterLoss[4]!==12)throw Error('跟随舰沉没后跳章')
  await p.waitForFunction(()=>!document.querySelector('#message.show'))
  for(const size of widths.split(',')){
    const [width,height]=size.split('x').map(Number)
    await p.setViewportSize({width,height})
    for(const [name,t,view,annotations]of [['opening',result.actions.home[0],'director'],['tactical',result.actions.home[0],'tactical'],['command',61942,'command'],['text',-9000,'director','panel'],['sub',-9000,'director','subtitle'],['mapSub',-9000,'tactical','subtitle'],['battle',70844,'tactical','panel']]){
      await p.evaluate(([t,view,annotations])=>{
         const a=window.jutland
         a.layers.orders=!!annotations
         a.layers.dense=true
         a.commentary=annotations||'panel'
         a.mode(view,a.sim.event(t).ship);a.seek(t)
      },[t,view,annotations])
      await settle()
      const read=await p.evaluate(()=>{
         const $=s=>document.querySelector(s),app=window.jutland
         const vis=e=>e?.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility==='visible'
         const issues=[],boxes=[]
         const collision=(a,b)=>a.l<b.r-.3&&a.r>b.l+.3&&a.t<b.b-.3&&a.b>b.t+.3
         const insert=(key,box)=>{
           for(const a of boxes)if(collision(a,box))issues.push(key+' / '+a.key)
           boxes.push({...box,key})
         }
         const mark=(key,e=$(key))=>{
            if(!vis(e))return
            const {left:l,top:t,right:r,bottom:b}=e.getBoundingClientRect()
            if(l<-.5||r>innerWidth+.5||t<-.5||b>innerHeight+.5)issues.push(key+' outside')
            insert(key,{l,r,t,b})
         }
         for(const key of ['header','#briefing','#instrument','#coordinates','#subtitle','#commandBar','#subject','.actions','#chartTools .cart','#chartTools .strip'])mark(key)
         const ticks=Array.from(document.querySelectorAll('.tick')).filter(vis)
         for(const el of ticks)mark(el.textContent,el)
         const rail=$('#transport').getBoundingClientRect()
         for(const key of ['#view','#enhance','#layers','#notes','#prologue','#subject','#speed','#play','#hour','#chapters']){
           const el=$(key)
           if(!vis(el))continue
           const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
           if(hit?.closest('button')!==el)issues.push(key+' blocked by '+(hit?.id||hit?.className||hit?.tagName))
           if(key==='#notes'&&r.bottom>rail.top)issues.push('notes under rail')
         }
         const b=$('#briefing')
         if(vis($('#subtitle'))&&vis($('#orders'))&&$('#orders').getBoundingClientRect().bottom>$('#subtitle').getBoundingClientRect().top)issues.push('order needs scroll')
         if(app.mapping){
           if(app.chart.ruler)insert('ruler',app.chart.ruler.box)
           else issues.push('no ruler')
           for(const label of app.chart.labels){
             const {x,y,w,h}=label
             if(boxes.some(r=>collision(r,{l:x,t:y,r:x+w,b:y+h})))issues.push('label '+label.id)
           }
         }
         return {issues,ticks:ticks.map(t=>t.textContent).join(' '),scroll:b.scrollHeight-b.clientHeight,interval:$('#interval').textContent,labels:app.mapping?app.chart.labels.length:0}
      })
      if(read.issues.length)result.issues.push([size,name,...read.issues])
      result.reads.push({size,name,...read})
      if(process.env.PICTURES==='all'||read.issues.length||['opening','tactical','sub','text','command'].includes(name))await p.screenshot({path:out+'/'+size+'-'+name+'.jpg',quality:88})
    }
    fs.writeFileSync(out+'/legibility.json',JSON.stringify(result,null,2)+'\n')
    console.log(size,result.issues.filter(r=>r[0]===size).map(r=>r.slice(1,4)))
  }
}finally{
  fs.writeFileSync(out+'/legibility.json',JSON.stringify(result,null,2)+'\n')
  if(result.errors.length||result.issues.length){console.log(result.errors.slice(0,4));process.exitCode=1}
  await browser.close()
}
