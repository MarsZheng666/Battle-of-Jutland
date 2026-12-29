import {chromium} from 'playwright';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
const save=(n,obj)=>fs.writeFileSync(path.join(root,n+'.json'),JSON.stringify(obj,null,2));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
const p=await browser.newPage({viewport:{width:1920,height:1080}});
p.setDefaultTimeout(12000);
const err=[], log=[], visited=[];
p.on('pageerror',e=>err.push(String(e)));
p.on('console',x=>{if(x.type()!=='debug')log.push([x.type(),x.text()])});
p.on('requestfailed',r=>err.push([r.url(),r.failure()]));
const state=async()=>p.evaluate(()=>{const a=window.jutland,i=a.sim;return {t:a.t,ship:a.focus.id,id:i.now.id,mode:a.director.mode,day:i.weather.period,level:a.level,ratio:a.ratio,fps:a.fps,running:a.running,rate:a.rate,stats:a.sea?.stat,visible:a.sea?.fleet.visible.map(v=>[v.ship.id,v.level]),caption:document.querySelector('h1')?.innerText}});
const settle=async()=>await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
const shot=async(n,loc)=>{await settle();await (loc?p.locator(loc):p).screenshot({path:path.join(root,n+'.png'),animations:'disabled'});visited.push([n,await state()]);console.log(n);};
const click=async(act,key,sel='')=>{const e=p.locator(sel+'[data-act="'+act+'"]'+(key!==undefined?'[data-key="'+key+'"]':''));await e.first().click();await settle()};
const drag=async(x,y,tox,toy,btn='left')=>{await p.mouse.move(x,y);await p.mouse.down({button:btn});await p.mouse.move(tox,toy,{steps:7});await p.mouse.up({button:btn});await settle()};
const tag=process.argv[2]??'fleet';
try{
 await p.goto('http://127.0.0.1:1921/?inspect=1',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('body[data-ready="true"]',{timeout:75000});
 await p.waitForTimeout(650);
 const init=await p.evaluate(()=>{let a=window.jutland,g=document.querySelector('#sea').getContext('webgl2'),r=g?.getExtension('WEBGL_debug_renderer_info');return {webgl:!!a.sea,gpu:r?g.getParameter(r.UNMASKED_RENDERER_WEBGL):null,userAgent:navigator.userAgent,buttons:[...document.querySelectorAll('button')].map(v=>[v.id,v.textContent,v.title]),events:a.db.chron.map(v=>[v.id,v.time,v.chapter,v.title,v.ship]),ships:a.sim.ships.map(s=>({id:s.id,flag:s.flag,spec:s.spec,plan:s.plan,photo:s.photo,loss:s.lossAt}))}});
 console.log(init.gpu,init.webgl);
 if(!init.webgl)throw Error('Missing WebGL');
 if(tag==='fleet'){
  save('snapshot',init);
  await shot('first');
  await click('archive');
  await shot('archive');
  const ships='lion queenmary ironduke invincible indefatigable warspite lutzow derfflinger seydlitz friedrichdergrosse malaya invincible indomitable inflexible barham princessroyal tiger kaiser bellerophon agincourt defence warrior caroline edinburgh blackprince nestor v27 shark engadine southampton wiesbaden'.split(' ');
  for(const id of new Set(ships)){
   if(!init.ships.find(x=>x.id===id))continue;
   await p.locator('[data-filter=q]').fill(id);
   await click('inspect',id);
   await p.locator('#modelView canvas').waitFor();
   await p.waitForTimeout(95);
   await shot(id+'-three','#modelView');
   if(ships.indexOf(id)<11||['caroline','nestor','warrior','defence','engadine','v27'].includes(id))await shot(id+'-card','#sheet .paper');
   for(const mode of ['side','top']){
    await click('stand',mode);
    await shot(id+'-'+mode,'#modelView');
   }
   if(['lion','queenmary','warspite','lutzow','invincible','seydlitz','friedrichdergrosse','nestor','v27','ironduke'].includes(id)){
    await click('stand','three');
    const m=await p.locator('#modelView canvas').boundingBox();
    const [x,y]=[m.x+.5*m.width,m.y+.5*m.height];await drag(x,y,x-51,y+55);
    await p.mouse.move(x-70,y+20);await p.mouse.wheel(0,-585);await p.waitForTimeout(130);
    await shot(id+'-detail','#modelView');
    await drag(x,y,x-100,y+90,'right');await shot(id+'-pan','#modelView');
    await p.mouse.dblclick(x,y);await shot(id+'-reset','#modelView');
   }
   await click('backSheet');
  }
 } else {
  const mod=await import('./'+tag+'.mjs');await mod.run({p,init,save,shot,state,click,settle,drag});
 }
} catch(e){err.push(String(e));console.error(e);await p.screenshot({path:path.join(root,tag+'-error.png')});process.exitCode=1}
finally{save(tag+'-log',{err,log,visited});await browser.close()}
