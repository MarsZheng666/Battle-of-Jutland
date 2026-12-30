import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url)), url='http://127.0.0.1:1922/?inspect=1'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
p.setDefaultTimeout(9000)
let log={ver:b.version(),observations:[],actions:[],errors:[],perf:[],docs:{}}
const save=()=>writeFileSync(root+'watch.json',JSON.stringify(log,null,2))
p.on('pageerror',e=>log.errors.push(String(e)));p.on('console',c=>{if(c.type()==='warning'||c.type()==='error')log.errors.push([c.type(),c.text().slice(0,165)])})
const settle=async()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
const snap=async(label,image=true)=>{
 await settle()
 const st=await p.evaluate(()=>{let a=window.jutland,s=a.sim,m=a.focus,q=m.state;return [a.t,s.now.id,s.now.title,m.id,a.director.mode,Math.round(q.speed*10)/10,Math.round((q.bearing*180/Math.PI+360)%360),s.status(m),q.target?.id,s.active.length,s.torpedoes.length,a.level,a.sea?.ratio,a.director.handle!=null,document.querySelector('#copy')?.innerText]})
 log.observations.push([label,...st]);if(image)await p.screenshot({path:root+label+'.jpg',type:'jpeg',quality:86})
 console.log(label,st.slice(0,10).join(' '));save()
}
const click=async(sel)=>{await p.locator(sel).first().click();log.actions.push(sel);await settle()}
const choose=(act,v)=>click('[data-act="'+act+'"][data-key="'+v+'"]')
const esc=async()=>{await p.keyboard.press('Escape');await settle()}
const dt=async(t)=>{await click('#hour');await p.locator('[name=date]').selectOption(String(Math.floor(t/86400)));await p.locator('[name=hour]').fill(new Date((t+86400)*1000).toISOString().slice(11,19));await click('#dateForm button')}
const mode=async id=>{await click('#view');await choose('mode',id)}
const drag=async (x,y,xx,yy,n=7)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(xx,yy,{steps:n});await p.mouse.up();await settle()}
const getdoc=async k=>{log.docs[k]=await p.locator('#sheet').innerText();save()}
const run=async (tag,duration=4500)=>{await click('#play')
 const r=await p.evaluate(async d=>{let a=window.jutland, t0=a.t,frames=[],start=performance.now(),prev=start,levels=[];do{await new Promise(r=>requestAnimationFrame(r));let now=performance.now();frames.push(now-prev);prev=now;if(levels.at(-1)!==a.level+'x'+a.sea?.ratio)levels.push(a.level+'x'+a.sea?.ratio)}while(prev-start<d);frames.sort((a,b)=>a-b);return {t0,t1:a.t,n:frames.length,fps:1000*frames.length/(prev-start),p95:frames[Math.floor(frames.length*.95)],max:frames.at(-1),levels,audio:a.audio.enabled}},duration)
 log.perf.push([tag,r]);console.log(r);await click('#play');await snap(tag)
}
try{
 await p.goto(url);await p.waitForSelector('body[data-ready="true"]',{timeout:60000});await p.waitForTimeout(790)
 log.gpu=await p.evaluate(()=>{let g=document.querySelector('#sea').getContext('webgl2'),e=g?.getExtension('WEBGL_debug_renderer_info');return e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL)})
 log.open=await p.locator('body').ariaSnapshot();await snap('01-arrival')
 await click('#speed');await choose('rate','1');await run('02-motion')
 await drag(1090,488,1430,660);await snap('03-orbit');await click('#recover')
 await click('#enhance');await click('#layers')
 for (let v of await p.locator('[data-layer]').evaluateAll(xs=>xs.map(x=>x.dataset.layer))) await click('label:has([data-layer="'+v+'"])')
 await snap('04-layers');await click('[data-act=defaults]');await esc();await click('#real')
 await click('#settings');for(let q of [0,1,2,3,-1])await choose('quality',q)
 for(let v of ['stats','slow','captions'])await choose('switch',v)
 for(let v of ['subtitle','off','panel'])await choose('comment',v)
 await esc();await click('#sound');await click('[data-act=mute]');await click('[data-act=mute]');await snap('05-sound');await esc()
 await click('#clean');await snap('06-pure');await click('#return')
 await click('#fullscreen');log.full=await p.evaluate(()=>!!document.fullscreenElement);await click('#fullscreen')
 await click('#previous');await click('#next');await click('#forward');await click('#back');await snap('07-transport',false)
 await click('#nav-map');for(let k of ['zoomIn','zoomOut','recenter'])await click('#'+k)
 await choose('mode','strategy');await snap('08-strategy');await choose('mode','command')
 for(let key of await p.locator('[data-act=commander]').evaluateAll(xs=>xs.map(x=>x.dataset.key))){await choose('commander',key);await snap('09-'+key,key==='scheer')}
 await click('#notes');await getdoc('command');await click('#dismiss')
 await choose('mode','tactical')
 let box=await p.locator('#rail').boundingBox()
 for(let [i,x,y] of [[1,.3,.552],[2,.552,.835],[3,.835,.552]]){await drag(box.x+x*box.width,box.y+box.height*.4,box.x+y*box.width,box.y+box.height*.4);await snap('10-rail'+i)}
 await click('#nav-film');await click('.wordmark')
 for(let m of ['aerial','follow','bridge','sea','free','director']){await mode(m);await snap('11-'+m)}
 await click('#nav-history')
 for(let key of await p.locator('[data-act=historyTab]').evaluateAll(xs=>xs.map(x=>x.dataset.key))){await choose('historyTab',key);await getdoc('history-'+key);await snap('12-'+key,key==='losses')}
 await click('#dismiss');await click('#nav-archive');await snap('13-archive');await p.locator('[data-filter=q]').fill('Lion');await click('#sheet [data-act=inspect][data-key=lion]');await getdoc('lion');await snap('14-lion')
 log.shipButtons=await p.locator('#sheet button').evaluateAll(xs=>xs.slice(0,35).map(x=>[x.dataset.act,x.dataset.key]));await click('#dismiss')
 await click('#chapters');await choose('chapter','2');await choose('event','14');await snap('15-contact');await click('#notes');await getdoc('contact');await snap('16-evidence');await click('#dismiss')
 await click('#speed');await choose('rate','5')
 for (let [k,t,d] of [['17-launch',54480],['18-salvo',56881,3600],['19-turret',57600],['20-indefatigable',57717,4800],['21-indefatigable-after',57782],['22-queen',59157,5300],['23-queen-after',59265],['24-deploy',65700],['25-defence',66002],['26-invincible',66599,4600],['27-inv-after',66683],['28-first-turn',66780],['29-second-turn',68100],['30-third-turn',69420],['31-torpedo',69876],['32-dusk',72425,2400],['33-night',80580,3500],['34-blackprince',87360],['35-pommern',94201,2700],['36-dawn',98220],['37-mine',105600],['38-epilogue',129600]]){
 await dt(t);await snap(k);if(d)await run(k+'-action',d)
 if(['24-deploy','28-first-turn','29-second-turn','30-third-turn','31-torpedo','33-night','36-dawn'].includes(k)){await click('#nav-map');await snap(k+'-chart');await click('#nav-film')}
 }
 await click('#notes');await snap('39-losses');await click('#dismiss')
}catch(e){log.failure=String(e);console.log(e);await p.screenshot({path:root+'failure.jpg'});log.where=await p.locator('body').ariaSnapshot()}finally{save();await b.close()}

