import {open,save} from './base.mjs'
const {page:p,browser,failures,messages,env,frame,watch,snap,click,press,drag,seek}=await open({w:1440,h:900,extra:'&quality=1'})
const checks=[]
const note=async(id,data)=>{checks.push({id,data});save('responsive',{env,checks,failures,messages});console.log(id,JSON.stringify(data).slice(0,175))}
const stat=async id=>note(id,await p.evaluate(()=>{
 const list=[...document.querySelectorAll('#nav-map,#nav-film,#nav-archive,#nav-history,#sound,#settings,#clean,#fullscreen,#subject,#view,#scale,#layers,#hour,#play,#speed,#rail,#chapters,#notes,#recover,#commandBar,#narrative,#instrument,#mapModes,#chartTools,#orders')].filter(el=>el.offsetWidth&&el.offsetHeight)
 const box=el=>{const b=el.getBoundingClientRect();return [b.x,b.y,b.right,b.bottom].map(Math.round)}
 const hidden=list.filter(el=>{const [x,y,r,b]=box(el);return x<0||y<0||r>innerWidth+1||b>innerHeight+1}).map(el=>[el.id,box(el)])
 const blocked=list.filter(el=>el.matches('button,[role=slider]')).filter(el=>{let [x,y,r,b]=box(el);return !el.contains(document.elementFromPoint((x+r)/2,(y+b)/2))}).map(el=>el.id)
 const overlaps=[]
 for(const [i,a]of list.entries())for(const b of list.slice(0,i)){if(a.contains(b)||b.contains(a))continue;const [x0,y0,x1,y1]=box(a),[a0,b0,a1,b1]=box(b),x=Math.min(x1,a1)-Math.max(x0,a0),y=Math.min(y1,b1)-Math.max(y0,b0);if(x>3&&y>3)overlaps.push([a.id,b.id,x,y])}
 return {hidden,blocked,overlaps,rail:box(rail),width:innerWidth,height:innerHeight,scale:devicePixelRatio,buttons:list.map(x=>x.id)}
}))
try{
 for(const [w,h] of [[3440,1440],[1366,768],[1024,768],[820,640],[667,375],[390,844],[360,740],[320,568]]){
  await p.setViewportSize({width:w,height:h});await frame();await p.waitForTimeout(140)
  await stat(w+'-film');if([3440,667,390,320].includes(w))await watch('width-'+w)
  await press('2');await frame();await stat(w+'-map')
  await p.evaluate(()=>jutland.mode('command'));await frame();await stat(w+'-cmd')
  if([1024,667,390,320].includes(w))await watch('cmd-'+w)
  await press('1')
  if(w<=667){
    await click('#chapters');await watch('chapters-'+w)
    await press('Escape');await click('#layers');await watch('layers-'+w);await press('Escape')
    await click('#subject');await watch('detail-'+w);await click('#dismiss')
  }
 }
 await p.setViewportSize({width:1600,height:900});await frame();await click('#nav-history')
 await click('[data-act=historyTab][data-key=data]')
 const links=await p.locator('#sheet a').evaluateAll(ls=>ls.filter(l=>l.origin===location.origin).map(l=>l.href))
 const reports=[];for(const link of links){const r=await p.request.get(link);reports.push({link,status:r.status(),bytes:(await r.body()).length})}
 await note('downloads',reports)
 await click('[data-act=ranges]');await note('range',(await p.locator('#sheet').innerText()).slice(0,620))
 await click('#dismiss')
 await seek(59160);await click('#nav-map');await click('#mapModes [data-key=command]')
 const info=async name=>note(name,await p.evaluate(()=>({aria:rail.getAttribute('aria-valuetext'),command:jutland.commander,latest:jutland.command?.latest,now:jutland.sim.now.title,menu:popup.innerText.slice(0,1500)})))
 await info('before');await click('#chapters');await info('menu');await watch('cmd-leak');await press('Escape')
 await press('ArrowRight');await info('new-time')
 await click('#nav-archive');await p.locator('input[data-filter=q]').fill('lutzow')
 await click('.vesselRow[data-key=lutzow]');await note('restricted',(await p.locator('#sheet').innerText()).slice(0,1450));await watch('cmd-subject');await click('#dismiss')
 await click('#nav-film');await seek(56884.245);await click('#layers');await click('#popup label:has([data-layer=shell])');await press('Escape')
 await click('#settings');await click('[data-act=comment][data-key=subtitle]');await press('Escape')
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('[data-ready=true]',{timeout:45000})
 await note('persist',await p.evaluate(()=>({shell:jutland.layers.shell,enhanced:jutland.enhanced,comment:jutland.commentary,subtitle:subtitle.innerText})))
}catch(e){console.log(e.stack);await watch('responsive-error');save('responsive-error',{error:e.stack})}finally{await browser.close()}
