import {run,save} from './common.mjs'
await run('narration',async({page,app,load,record,wait,press,click,shot,size,view,time})=>{
 await load()
 const summary=()=>{const a=jutland;const rect=sel=>{const el=document.querySelector(sel);const {x,y,width:w,height:h}=el.getBoundingClientRect();return {x,y,w,h,r:x+w,b:y+h}}
 const n=rect('#narrative'),o=rect('#orders'),s=rect('#subject'),p=rect('#subtitle')
 const overlaps=(a,b)=>Math.max(0,Math.min(a.b,b.b)-Math.max(a.y,b.y))*Math.max(0,Math.min(a.r,b.r)-Math.max(a.x,b.x))
 const q=document.querySelector('#copy');const now=a.sim.now;const raw=[...q.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('|')
 const missing=a.sim.ships.filter(ship=>ship.cn.length>1&&raw.includes(ship.cn)&&!ship.cn.match(/^[A-Z]/)).map(s=>s.cn)
 const tags=[...q.querySelectorAll('.mention')].map(b=>[b.innerText,b.dataset.key,b.firstElementChild.innerText])
 return {id:now.id,t:a.t,chapter:now.chapter,zone:document.querySelector('#interval').textContent,title:now.title,copy:q.innerText,raw,missing,tags,narrative:n,order:o,subject:s,areaOrders:overlaps(n,o),areaSubject:overlaps(n,s),areaSubtitle:overlaps(p,o),focus:a.focus.id,status:document.querySelector('#shipSpeed').innerText,rail:document.querySelector('#rail').getAttribute('aria-valuetext'),orderText:document.querySelector('#orders').innerText}}
 await click('layers');await page.locator('label:has([data-layer=orders])').click();await press('Escape')
 await press('Home')
 const cases=[]
 for(let i=0;i<=220;i++){
   if(i){await page.keyboard.press(']');await page.waitForFunction(i=>jutland.sim.now.id===i&&document.querySelector('#rail').getAttribute('aria-valuenow')===String(jutland.db.chron[i].time),i,{timeout:4000})}
   const info=await app(summary);cases.push(info)
   if([15,41,64,67,76,115,132,150,198].includes(i)||info.areaOrders||info.areaSubject){if(i%2===1||[64,76].includes(i))await shot('narrative-'+i,0)}
   if(i%25===0)save('cases.json',cases)
 }
 save('cases.json',cases)
 const spots=cases.filter(i=>i.areaOrders||i.areaSubject).map(i=>[i.id,i.areaOrders,i.areaSubject])
 record('all-events',{total:cases.length,tags:cases.reduce((n,i)=>n+i.tags.length,0),nationalities:[...new Set(cases.flatMap(i=>i.tags.map(t=>t[2])))],spots,missing:cases.filter(i=>i.missing.length).map(i=>[i.id,i.missing]),rawHull:cases.filter(i=>i.raw.match(/[^信口编记称代序舰旗令数型对三七五]号|[A-Z]\d{1,3}/)).map(i=>[i.id,i.raw])})
 let longest=cases.toSorted((a,b)=>b.narrative.h-a.narrative.h)[0];await time(longest.t)
 for(const [w,h]of [[1920,1080],[1600,900],[1366,768],[1280,720],[1280,800],[1024,768],[1024,600],[960,600],[820,1180],[768,1024],[430,932],[390,844],[375,667],[360,640],[320,568]]){
  await size(w,h);record('long-'+w+'-'+h,await app(summary));if([1920,1366,1280,1024,375,320].includes(w))await shot('long-'+w+'-'+h,70)
 }
 await size(1600,900);await time(59165);record('normal',await app(summary));await view('command');record('command',await app(summary))
 await shot('restricted-map');await press('ArrowRight');record('command-seek',await app(summary));await click('film');record('exit-command',await app(summary))
 await click('settings');await click('comment','subtitle');await press('Escape')
 for(const [w,h] of [[1600,900],[1366,768],[1024,600],[820,1180],[667,375],[430,932],[390,844],[375,667],[320,568]]){
  await size(w,h);record('sub-'+w,await app(summary));if([1024,667,390].includes(w))await shot('subs-orders-'+w)
 }
})
