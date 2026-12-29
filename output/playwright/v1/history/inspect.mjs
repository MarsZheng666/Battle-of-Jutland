import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const folder=path.dirname(fileURLToPath(import.meta.url)), out=name=>path.join(folder,name);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1920,height:1080},locale:'zh-CN'});
page.setDefaultTimeout(10000)
const info={time:new Date().toISOString(),version:browser.version(),errors:[],warnings:[],calls:[],shots:[],fps:[]};
const save=()=>fs.writeFileSync(out('ui.json'),JSON.stringify(info,null,2));
page.on('pageerror',e=>info.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')info.errors.push(m.text());if(m.type()==='warning'&&!info.warnings.includes(m.text()))info.warnings.push(m.text())});
const act=(k,v)=>'[data-act="'+k+'"]'+(v===undefined?'':'[data-key="'+v+'"]');
const click=async(k,v,root='')=>{const el=page.locator(root+' '+act(k,v)+':visible').first();await el.click();info.calls.push([k,v]);await page.waitForTimeout(75)}
const read=async()=>page.evaluate(()=>{const a=window.jutland,s=a.focus,q=s.state;return {t:a.t,mode:a.director.mode,mapping:a.mapping,focus:s.id,h:document.getElementById('headline').textContent,at:[q.x,q.z,q.bearing,q.speed,q.heave,q.pitch,q.roll,q.disabled,q.sinking,q.lost,q.sink,q.split],event:a.sim.now.id,dialog:a.archive.type,level:a.level,fps:a.fps,light:a.sim.weather.period,command:a.command?.latest}})
const snap=async n=>{await page.waitForTimeout(180);const m=await read();await page.screenshot({path:out(n+'.jpg'),quality:89});info.shots.push({name:n,...m});console.log(n,m.t,m.mode,m.focus);save()}
const seek=async t=>{await page.evaluate(t=>window.jutland.seek(t),t);await page.waitForFunction(t=>window.jutland.sim.time===t,t)}
const mode=async k=>{await click('view');await click('mode',k,'#popup')}
const rate=async r=>{await click('speed');await click('rate',r,'#popup')}
const run=async(n,duration)=>{await click('play');const c=await page.evaluate(ms=>new Promise(ok=>{let a=performance.now(),b=a,frames=[];function step(t){if(t>b)frames.push(t-b);b=t;if(t-a<ms)return requestAnimationFrame(step);frames.sort((x,y)=>x-y);const app=window.jutland;ok({s:(t-a)*.001,fps:frames.length*1000/(t-a),p95:frames[Math.floor(frames.length*.95)],count:frames.length,level:app.level,ratio:app.ratio,t:app.t,stats:app.sea.stat})}requestAnimationFrame(step)}),duration);info.fps.push({n,...c});await click('play');await snap(n)}
const drag=async(x,y,a,b)=>{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(a,b,{steps:9});await page.mouse.up();await page.waitForTimeout(200)}
const rr=async()=>{const r=await page.locator('#rail').boundingBox();const y=r.y+r.height*.5;const go=async(a,b)=>drag(r.x+r.width*a,y,r.x+r.width*b,y);await go(.25,.271);await snap('drag-indef');await go(.271,.8);await snap('drag-late');await go(.8,.271);await snap('drag-back')};
try{
const st=Date.now();await page.goto('http://127.0.0.1:1921/?inspect=1');await page.waitForSelector('body[data-ready="true"]',{timeout:60000});info.ready=Date.now()-st;await page.waitForTimeout(680);info.first=await page.locator('body').ariaSnapshot();info.graphics=await page.evaluate(()=>{const gl=document.getElementById('sea').getContext('webgl2');if(!gl)return null;const debug=gl.getExtension('WEBGL_debug_renderer_info');return debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)});await snap('opening');if(!info.graphics)throw Error('No GPU');
await rate(1);await run('salvo',3700);await click('enhance');await snap('enhanced');await click('real');
await click('forward');await click('back');await click('next');await click('previous');await rr()
await seek(57716);await rate(5);await run('indefatigable',2350);await rate(30);await run('indefatigable-sink',3100);
await seek(59156);await rate(5);await run('queen-initial',2500);await rate(15);await run('queen-sink',3150);
await seek(66836);await rate(5);await run('turn-start',2200);await rate(15);await run('turn-end',3400);
await seek(66900);await click('map');await snap('scheer-turn');await click('zoomIn');await click('zoomOut');await click('recenter');await run('scheer-turn2',2850);
for(const t of [51000,52100,56880,60000,60800,65640,65820,66600,68820,69480,71700,73200,80300,86500,94000,95800,97800,126000]){await seek(t);await click('film');if(t===60000||t===68820||t===71700||t===73200||t===80300||t===86500||t===94000||t===95800)await run('at-'+t,1850);else await snap('at-'+t)}
await seek(56880);for(const k of ['strategy','tactical','aerial','follow','bridge','sea','free','director','command']){await mode(k);await snap(k);if(k==='free'){await drag(1380,420,1240,480);await page.keyboard.press('w');await page.mouse.wheel(0,-200);await snap('free-orbit')}}
for(const k of ['beatty','scheer','hipper','jellicoe']){await click('commander',k);await snap(k)}
for(const t of [65639,65640,65699,65700,66000]){await seek(t);await snap('cmd-'+t)}
await click('notes');await snap('intel');await click('close');await click('map');await click('layers');for(const el of await page.locator('input[data-layer]').all()){await el.locator('..').click();info.calls.push(['layer',await el.getAttribute('data-layer'),await el.isChecked()])}await snap('layers');await click('defaults');await page.keyboard.press('Escape');
await click('film');await click('home');await click('notes');await snap('eventinfo');await click('close');
await click('history');for(const k of ['method','losses','sources','data']){await click('historyTab',k);if(k==='sources')await page.locator('#queryRefs').fill('Harper');await snap(k)}
await click('close');await click('archive');await page.locator('#filterFleet').selectOption('GB');await page.locator('#filterType').selectOption('BC');await page.locator('#filterOutcome').selectOption('lost');info.filter=await page.locator('.roster').innerText();await snap('bc-losses');await click('resetFilter');
for(const id of ['ironduke','lion','queenmary','invincible','indefatigable','warspite','lutzow','derfflinger','seydlitz','friedrichdergrosse','g39','engadine']){
await page.locator('[data-filter=q]').fill(id);await click('inspect',id);await snap(id+'-three');await click('stand','side');await snap(id+'-side');await click('stand','top');await snap(id+'-top');await click('stand','three');
if(id==='lion'){await drag(530,450,685,520);await snap('lion-orbit');await click('photo');await snap('lion-image');await click('backSheet')}
await click('backSheet')}
await click('resetFilter');await click('inspect','lutzow');await click('findShip','lutzow');await snap('findShip');await click('subject');await click('follow','lutzow');await snap('follow-lutzow');
await click('settings');for(const q of [0,1,2,3,-1])await click('quality',q);for(const s of ['subtitle','off','panel'])await click('comment',s);for(const b of ['slow','captions','stats'])await click('switch',b);await snap('settings');await click('guide');await snap('guide');await click('close');
await click('sound');await click('mute');for(const e of await page.locator('input[data-fader]').all()){await e.press('ArrowRight');info.calls.push(['fader',await e.getAttribute('data-fader'),await e.inputValue()])}await snap('sound');await page.keyboard.press('Escape');await rate(1);await run('with-audio',2800);info.audio=await page.evaluate(()=>Object.entries(window.jutland.audio).map(([k,v])=>[k,v?.state??v?.constructor?.name]).filter(([k,v])=>v));await page.keyboard.press('m');
await click('fullscreen');await page.waitForTimeout(250);info.fullscreen=await page.evaluate(()=>!!document.fullscreenElement);await click('fullscreen');await click('clean');await snap('clean');await page.keyboard.press('Escape');await click('chapters');for(let i=0;i<16;i++){await click('chapter',i);info.calls.push(['chapterAt',(await read()).t])}await snap('chapters');await click('event',80,'#popup');await snap('final');await click('notes');await snap('loss');await click('close');await click('chapters');await click('begin');await page.waitForTimeout(900);await click('play');await snap('prologue');
await click('calendar');await page.locator('[name=date]').selectOption('1');await page.locator('[name=hour]').fill('02:10:00');await page.locator('#dateForm button').click();await snap('calendar');await click('home');
}catch(e){info.failure=String(e.stack);console.error(e);try{await snap('failure')}catch{}}
finally{save();await browser.close()}
