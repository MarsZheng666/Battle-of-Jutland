import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('.',import.meta.url)),url='http://127.0.0.1:1923/?inspect=1&stats=1'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1920,height:1080}}),results={browser:browser.version(),errors:[],warnings:[]}
p.setDefaultTimeout(4500)
const watch=p=>{p.on('pageerror',e=>results.errors.push(e.message));p.on('response',r=>{if(r.status()>=400)results.errors.push([r.url(),r.status()])});p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')results.warnings.push(m.text().slice(0,200))})}
watch(p)
function log(k,v){results[k]=v;writeFileSync(dir+'results.json',JSON.stringify(results,null,2));console.log(k,JSON.stringify(v).slice(0,700))}
const click=async sel=>{await p.locator(sel).first().click();await p.waitForTimeout(95)}
const snap=async name=>{await p.waitForTimeout(180);await p.screenshot({path:dir+name+'.jpg',quality:89})}
const goto=async t=>{await p.evaluate(t=>{jutland.seek(t);jutland.draw()},t);await p.waitForTimeout(100)}
const state=async()=>p.evaluate(()=>{let a=jutland,q=a.director.shot,from=q.position,to=a.sim.byId[q.aim]?.state;return{time:a.t,id:a.focus.id,mode:a.director.mode,handle:a.director.handle?.id,aim:q.aim,azError:to?Math.atan2(Math.sin(Math.atan2(to.x-from.x,to.z-from.z)-Math.atan2(q.look.x-from.x,q.look.z-from.z)),Math.cos(Math.atan2(to.x-from.x,to.z-from.z)-Math.atan2(q.look.x-from.x,q.look.z-from.z)))*180/Math.PI:null,weather:a.sim.weather.period,losses:a.sim.ships.filter(s=>s.state.lost).length,playing:a.running,fps:a.fps,level:a.level,ratio:a.ratio,map:a.mapping}})
const hash=async()=>createHash('sha256').update(await p.evaluate(()=>JSON.stringify([jutland.sim.weather,jutland.sim.ships.map(({id,state:s})=>[id,s.x,s.z,s.speed,s.bearing,s.heave,s.roll,s.pitch,s.lost,s.sink,s.sinking,s.target?.id,s.fire,s.flood,s.damage])],(k,v)=>k==='damage'&&typeof v==='object'?Object.keys(v):v))).digest('hex')
const drag=async(x,y,a,b)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(a,b,{steps:6});await p.mouse.up();await p.waitForTimeout(160)}
try{
await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForSelector('body[data-ready=true]',{timeout:30000});await p.waitForTimeout(650)
log('environment',await p.evaluate(()=>{const gl=document.querySelector('#sea').getContext('webgl2');return{ships:jutland.sim.ships.length,events:jutland.db.chron.length,chapters:jutland.db.chapters.length,gpu:gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),loadMs:performance.now(),story:document.querySelector('#copy').innerText}}))
log('start',await state());await snap('opening')
await drag(840,530,1120,598);log('orbit',await state());await snap('orbit');await click('#recover');log('recover',await state())
await click('#play');await p.waitForTimeout(1300)
log('frames',await p.evaluate(()=>new Promise(done=>{let x=[];function loop(t){x.push(t);if(t-x[0]<4300)return requestAnimationFrame(loop);let dt=x.slice(1).map((t,i)=>t-x[i]).sort((a,b)=>a-b);done({duration:t-x[0],frames:dt.length,avg:dt.length*1000/(t-x[0]),p95:dt[Math.floor(dt.length*.95)],max:dt.at(-1),stats:document.querySelector('#fps').textContent})}requestAnimationFrame(loop)})))
log('played',await state());await snap('playing');await click('#play')
await click('#next');log('next',await state());await click('#previous');log('previous',await state())
await goto(59168);log('impact',await state());await snap('impact');let first=await hash()
await click('#forward');await click('#back');log('backForth',[first,await hash()])
const rail=await p.locator('#rail').boundingBox();await drag(rail.x+rail.width*.33,rail.y+rail.height*.5,rail.x+rail.width*.86,rail.y+rail.height*.5);log('dragNight',await state());await snap('night')
await goto(59168);log('restored',[first,await hash()]);await snap('restored')
for(let t of [57726,59580,66608,69300,72380,85012,94200,129600]){await goto(t);log('t'+t,await state());await snap('t'+t)}
await goto(56884.245)
await click('#layers');for(const k of ['shell','fish']){const sel='label:has(input[data-layer='+k+'])';const read=()=>p.evaluate(k=>jutland.layers[k],k);const a=await read();await click(sel);const b=await read();await click(sel);log('toggle'+k,[a,b,await read()])}
await snap('layers');await p.keyboard.press('Escape')
await click('#subject');log('detail',(await p.locator('#sheet').innerText()).slice(0,1300));await snap('detail');await p.keyboard.press('Escape')
for(const m of ['strategy','tactical','command','aerial','follow','bridge','sea','free','director']){await click('#view');await click('#popup [data-act=mode][data-key='+m+']');log('mode'+m,await state());if(['command','bridge','aerial'].includes(m))await snap(m)}
await click('#sound');log('sound',await p.locator('#popup').innerText());await snap('sound');await p.keyboard.press('Escape')
await click('#settings');await click('[data-act=comment][data-key=subtitle]');await p.keyboard.press('Escape');log('subtitle',await p.locator('#subtitle').innerText())
for(let [width,height] of [[1366,768],[390,844],[2560,1440],[3840,2160]]){await p.setViewportSize({width,height});await snap('w'+width);log('size'+width,await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,innerHeight,document.documentElement.scrollHeight]))}
}catch(e){log('failed',e.stack);await snap('exception')}
try{await p.close();const b=await browser.newPage();watch(b);await b.addInitScript(()=>{let f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...a){return type==='webgl2'?null:f.call(this,type,...a)}});await b.goto(url+'&t=9999999');await b.waitForSelector('body[data-ready=true]',{timeout:20000});await b.waitForTimeout(650);await b.locator('#previous').click();await b.waitForTimeout(180);log('fallback',await b.evaluate(()=>[jutland.mapping,jutland.director.mode,jutland.t,document.querySelector('#message').innerText,document.querySelector('#nav-film').disabled]));await b.screenshot({path:dir+'fallback.jpg',quality:89})}catch(e){log('fallbackError',e.stack)}
log('end',true);await browser.close()
