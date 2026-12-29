import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const folder=path.dirname(fileURLToPath(import.meta.url)), out=name=>path.join(folder,name)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1920,height:1080},locale:'zh-CN'})
const extra={shots:[],errors:[],queue:[],audio:[]};const save=()=>fs.writeFileSync(out('extra.json'),JSON.stringify(extra,null,2))
page.on('pageerror',e=>extra.errors.push(e.message));page.on('console',e=>{if(e.type()==='error')extra.errors.push(e.text())})
const click=async(k,v)=>{await page.locator('[data-act="'+k+'"]'+(v===undefined?'':'[data-key="'+v+'"]')+':visible').first().click({timeout:3500});await page.waitForTimeout(140)}
const seek=async(t,mode,id,scale)=>{await page.evaluate(({t,mode,id,scale})=>{const a=window.jutland;a.seek(t);a.mode(mode,id);a.draw();if(a.mapping&&scale){a.chart.z=scale;a.chart.zoomed=true;a.refresh()}},{t,mode,id,scale});await page.waitForTimeout(175)}
const snap=async name=>{const data=await page.evaluate(()=>{const a=window.jutland,s=a.focus;return {t:a.t,focus:s.id,ev:a.sim.now.title,status:a.sim.status(s),hdg:Math.round((s.state.bearing*180/Math.PI+720)%360),kn:+s.state.speed.toFixed(2),weather:a.sim.weather.visibility,command:a.command?.latest,mode:a.director.mode,archive:a.archive.type,copy:document.querySelector('#copy').innerText}});await page.screenshot({path:out(name+'.jpg'),quality:89});extra.shots.push({name,...data});save();console.log(name,data.focus,data.t)}
const run=async(name,ms)=>{await click('play');await page.waitForTimeout(ms);await click('play');await snap(name)}
const rate=async r=>{await click('speed');await click('rate',r)}
try{
await page.goto('http://127.0.0.1:1921/?inspect=1&speed=5');await page.waitForSelector('body[data-ready="true"]',{timeout:60000});await page.waitForTimeout(550)
for(const [n,tm]of [['invincible',66600],['indef',57720],['queen',59160],['blackprince',86940],['frauenlob',80580]]){
 await seek(tm-5,'director');await run(n+'-live',1800);await rate(15);await run(n+'-live2',1850);await rate(5)
}
for(const [name,t,mode,id,z] of [
 ['first-shot',52080,'tactical','galatea',.068],['hook',56880,'tactical','lion',.038],['deployed',65820,'tactical','ironduke',.03],['first-T',66600,'tactical','ironduke',.034],['first-turn',66840,'tactical','friedrichdergrosse',.034],['wreck-passing',67200,'tactical','lion',.045],['wreck-seen',67200,'aerial','lion'],['second-T',69180,'tactical','ironduke',.032],['second-range',69180,'follow','ironduke'],['last-turn',69540,'tactical','konig',.032],['evade',69840,'tactical','ironduke',.043],['night-order',84600,'tactical','ironduke',.064],['near-nassau',84840,'tactical','nassau',.68],['nassau',84840,'aerial','nassau'],['near-elbing',85200,'tactical','elbing',1.05],['near-broke',86100,'tactical','broke',1.19],['night-flash',86938,'follow','blackprince'],['morning',97500,'follow','westfalen'],['sail',-13200,'strategy','ironduke'],['torpedo',94070,'tactical','faulknor',.165],['towing',111600,'aerial','engadine'],['onset',65960,'aerial','warspite'],['defence',66003,'director'],['battle',69180,'command','ironduke'],['station',76020,'command','ironduke'],['station-beatty',77040,'command','lion']
 ]){
 if(name==='station-beatty')await click('commander','beatty')
 await seek(t,mode,id,z);if(name==='second-range'||name==='battle'){await click('subject');await snap(name);await click('close')}else await snap(name)
 if(name==='onset'){await rate(60);await run('steering-live',2300)}
 if(name==='near-elbing'){const pt=await page.evaluate(()=>window.jutland.chart.taps.find(x=>x[3]==='elbing'));if(pt){await page.mouse.click(pt[0],pt[1]);await page.waitForTimeout(400);await snap('map-picked');await click('close')}}
}
await seek(65639,'command','ironduke');await click('commander','jellicoe');await click('archive');await page.locator('[data-filter=q]').fill('konig');await click('inspect','konig');await snap('command-archive');await click('close')
await seek(56881,'follow','lion');await page.mouse.click(960,555);await page.waitForTimeout(350);let pick=await page.evaluate(()=>window.jutland.archive.type);if(pick){await snap('picked3D');await click('close')}
await click('film');await page.mouse.move(1350,340);await page.mouse.down();await page.mouse.move(1440,384,{steps:6});await page.mouse.up();await snap('take-control');await page.locator('#recover').click();await snap('restore-director')
await page.keyboard.press('m');await page.waitForTimeout(700)
await page.evaluate(async()=>{const a=window.jutland.audio;await a.ready;const meter=window.__meter={};for(const k of ['music','ambient','action']){const analyzer=a.ctx.createAnalyser();a.live[k].connect(analyzer);analyzer.fftSize=2048;meter[k]=analyzer}})
await rate(1);await seek(56882,'director');await click('play')
extra.audio=await page.evaluate(async()=>{const a=window.jutland.audio,res={state:a.ctx.state,files:Object.keys(a.buffers),voice:a.hasSpeech()?.name,sampled:0};for(const k of Object.keys(window.__meter))res[k]=0;for(let j=0;j<70;j++){for(const [k,v]of Object.entries(window.__meter)){const b=new Float32Array(2048);v.getFloatTimeDomainData(b);let d=0;for(const n of b)d+=n*n;res[k]=Math.max(res[k],Math.sqrt(d/b.length))}await new Promise(r=>setTimeout(r,65));res.sampled++}return res});await click('play');await page.keyboard.press('m');await snap('sound-measured')
for(const k of [0.25,0.5,1,5,15,30,60,120,300,600,1800,'guide']){await rate(k);extra.queue.push(['speed',k,await page.evaluate(()=>window.jutland.speed)])}
await click('history');await click('historyTab','data');for(const e of await page.locator('a.download').all()){const url=await e.getAttribute('href');let r=await page.request.get('http://127.0.0.1:1921/'+url);extra.queue.push([url,r.status(),(await r.body()).byteLength])}
await click('close');await seek(56880,'director');await click('subject');await click('locate');await snap('from-log')
}catch(e){extra.failure=String(e.stack);console.error(e);try{await snap('extra-failure')}catch{}}
finally{save();await browser.close()}
