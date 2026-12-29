import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const out=path.dirname(fileURLToPath(import.meta.url));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
page.setDefaultTimeout(8000);
const group=process.argv[2]||'screen';
const record=(event,data)=>{ const obj={event,data};console.log(JSON.stringify(obj));fs.appendFileSync(path.join(out,group+'.jsonl'),JSON.stringify(obj)+'\n') };
fs.writeFileSync(path.join(out,group+'.jsonl'),'');
page.on('pageerror',e=>record('pageerror',e.message));
page.on('console',e=>{if(['error','warning'].includes(e.type()))record('console',e.text().slice(0,480))});
page.on('requestfailed',r=>record('requestfailed',[r.url(),r.failure()]));
page.on('response',r=>{if(r.status()>=400)record('badResponse',[r.status(),r.url()])});
const snap=async (name,save=true)=>{await page.waitForTimeout(125);let state=await page.evaluate(()=>{
const a=window.jutland,s=a.focus?.state,w=a.sim.weather,fx=a.sea?.effects;
return {t:a.t,id:a.sim.now.id,focus:a.focus?.id,running:a.running,mode:a.director.mode,cue:a.director.cue(a.t).name,rate:a.rate,view:a.mapping?'map':'sea',quality:a.level,ratio:a.sea?.ratio,stat:a.sea?.stat,active:a.sim.active.length,grenades:fx?.shells.count,lights:fx?.beams,shocks:fx?.shocks.map(v=>v.w),weather:[w.period,w.windSpeed,w.swell,w.visibility,w.sun.altitude],move:[s.x,s.z,s.speed,s.bearing,s.pitch,s.roll,s.heave,s.sink,s.progress,s.lost],pos:a.director.shot.position.toArray(),target:a.director.shot.look.toArray(),ui:[a.control,a.archive.type,a.archive.id,a.clean,a.enhanced,a.speed]}});
record(name,state);if(save) await page.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:94})};
const click=async sel=>{await page.locator(sel).first().click();await page.waitForTimeout(85)};
const act=async (id,key,root='')=>click(root+' [data-act="'+id+'"]'+(key!=null?'[data-key="'+key+'"]':''));
const key=async k=>page.keyboard.press(k);
const show=async (t,mode='director',id,clean=true,q=2)=>{await page.evaluate(([time,mode,id,clean,q])=>{const a=window.jutland;if(a.running)a.play(false);if(a.archive.type)a.archive.close(false);a.seek(time);a.mode(mode,id||a.sim.event(time).ship);a.seek(time);a.clean=clean;if(a.quality!==q){a.level=a.quality=q;a.sea.adjust(q)}a.refresh()},[t,mode,id,clean,q]);await page.waitForTimeout(160)};
const drag=async(x,y,dx,dy,n=9)=>{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:n});await page.mouse.up();await page.waitForTimeout(150)};
const start=Date.now();
try{
 await page.goto('http://127.0.0.1:1921/?inspect=1',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('body[data-ready=true]',{timeout:30000});
 record('ready',{delay:Date.now()-start,browser:browser.version(),renderer:await page.evaluate(()=>{const g=document.querySelector('#sea').getContext('webgl2');return g?.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)})});
 await page.waitForTimeout(720);
 if(group==='screen'){
 fs.writeFileSync(path.join(out,'snapshot.txt'),await page.locator('body').ariaSnapshot());
 await snap('01-opening');
 await click('#play');await page.waitForTimeout(2250);await snap('02-playing');await click('#play');
 await click('#back');await click('#forward');await click('#previous');await click('#next');await snap('03-transport');
 await show(56880);await snap('04-salvo');await show(56880.34);await snap('05-salvo');await show(56883.4);await snap('06-smoke');
 await show(57600.35);await snap('07-hit');
 for(const [i,t] of [[20,57720],[24,59160],[43,66600]]){
 for(const x of [-2,.65,2.9,8.9,22,65,98]){await show(t+x);await snap('loss'+i+'_'+x)}}
 for(const [name,t,m,id] of [['line',57120,'director'],['turn',66780,'aerial'],['torpedo',61018,'aerial','seydlitz'],['smokescreen',69615,'aerial','s35'],['dusk',72420,'director'],['twilight',74100,'director'],['night',80100,'director'],['night_b',80104,'bridge'],['blackprince',86400,'director'],['morning',102000,'sea','ostfriesland']]){await show(t,m,id);await snap(name)}
 }
 if(group!=='screen'){const run=(await import('./'+group+'.mjs')).default;await run({page,record,snap,click,act,key,show,drag,out,fs,path})}
}catch(e){record('fatal',String(e.stack));await page.screenshot({path:path.join(out,group+'_error.jpg')});process.exitCode=1}finally{await browser.close()}
