import {run,save} from './common.mjs'
const scan=()=>{const a=window.jutland
 const r=el=>{let {left:l,right:r,top:t,bottom:b,width:w,height:h}=el.getBoundingClientRect();return {l,r,t,b,w,h}}
 const items=['.wordmark','nav','.topTools','#narrative','#instrument','#coordinates','#orders','#subject','.actions','#chartTools','#subtitle','.instant','.playback','#rail','#speed','#chapters','#commandBar'].map(k=>[k,r(document.querySelector(k))]).filter(([k,b])=>b.w&&b.h)
 const overlap=(a,b)=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>1&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>1
 let collisions=items.flatMap(([k,b],i)=>items.slice(i+1).filter(([j,e])=>overlap(b,e)).map(([j])=>[k,j]))
 const clipping=items.filter(([k,e])=>e.l<0||e.r>innerWidth||e.t<0||e.b>innerHeight)
 const ticks=[...document.querySelectorAll('.tick')].filter(n=>getComputedStyle(n).visibility==='visible')
 const tickCollisions=ticks.slice(1).filter((n,i)=>overlap(r(n),r(ticks[i]))).map(n=>n.textContent)
 const controls=[...document.querySelectorAll('#exhibit button')].filter(b=>r(b).w&&r(b).h)
 const misses=controls.filter(b=>{const x=r(b);return !b.contains(document.elementFromPoint((x.l+x.r)/2,(x.t+x.b)/2))}).map(b=>b.id||b.innerText)
 const tiny=controls.filter(b=>Math.min(r(b).w,r(b).h)<24).map(b=>[b.id||b.innerText,Math.round(r(b).w),Math.round(r(b).h)])
 const labels=a.chart.labels, names=labels.map(l=>l.size)
 const covered=labels.flatMap(l=>items.filter(([k,b])=>overlap({l:l.x,r:l.x+l.w,t:l.y,b:l.y+l.h},b)).map(([k,b])=>[l.id,k]))
 const layer={n:names.length,min:names.length?Math.min(...names):null,max:names.length?Math.max(...names):null,focus:a.focus.id,hasFocus:!!labels.find(l=>l.id===a.focus.id),covered,plotted:{...a.chart.plotted}}
 return {size:[innerWidth,innerHeight],mode:a.director.mode,collisions,clipping,tickCollisions,misses,tiny,layer,rail:Math.round(r(document.querySelector('#rail')).w),copy:getComputedStyle(document.querySelector('#copy')).fontSize,boxes:Object.fromEntries(items)}
}
await run('screen',async({page,load,size,click,view,press,shot,app,record,wait,perf})=>{
 await load()
 for(const [w,h] of [[3840,2160],[2560,1440],[2560,1080],[1920,1080],[1680,1050],[1440,900],[1366,768],[1280,720],[1152,864],[1024,768],[960,540],[820,1180],[760,370],[667,375],[568,320],[540,720],[430,932],[390,844],[375,667],[360,640],[320,568]]){
  await size(w,h)
  record('screen-'+w+'x'+h,await app(scan))
  if([3840,2560,1366,1024,960,820,760,667,568,540,390,375,320].includes(w))await shot('s'+w+'-'+h)
  if([3840,2560,1366].includes(w)){
   await click('play');record('play-'+w+'x'+h,await perf(3550));await click('play');await click('home')
  }
 }
 await size(1366,768)
 await click('enhance')
 for(const [w,h] of [[3840,2160],[1920,1080],[1366,768],[820,1180],[667,375],[390,844],[320,568]]){await size(w,h);record('enhance-'+w,await app(scan));if([1366,390].includes(w))await shot('e'+w)}
 await size(1366,768);await click('map')
 for(const [w,h] of [[3840,2160],[1920,1080],[1366,768],[1024,768],[820,1180],[667,375],[568,320],[390,844],[375,667],[320,568]]){await size(w,h);record('map-'+w,await app(scan));if(![3840,1920].includes(w))await shot('m'+w)}
 await size(1366,768);await view('command')
 for(const [w,h] of [[1920,1080],[1366,768],[1024,768],[820,1180],[667,375],[568,320],[390,844],[375,667],[320,568]]){await size(w,h);record('command-'+w,await app(scan));if(![1920].includes(w))await shot('c'+w)}
})
