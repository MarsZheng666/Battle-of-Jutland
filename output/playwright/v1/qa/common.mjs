import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
export const start='http://127.0.0.1:1921/?inspect=1'
export const browser=(channel='chrome',flags=[])=>chromium.launch({channel,headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist',...flags]})
export const logs=(p,r)=>{r.issues=[];p.on('console',m=>{if(['warning','error'].includes(m.type()))r.issues.push([m.type(),m.text().slice(0,230)])});p.on('pageerror',e=>r.issues.push(['error',e.message]));p.on('requestfailed',req=>r.issues.push(['failed',req.url(),req.failure().errorText]));p.on('response',res=>{if(!res.ok()&&res.status()!=304)r.issues.push([res.status(),res.url()])})}
export const save=(name,r)=>fs.writeFileSync(name+'.json',JSON.stringify(r,null,2))
export const ready=async(p,url='')=>{const now=performance.now();await p.goto(start+url);await p.waitForSelector('body[data-ready="true"]',{state:'attached',timeout:18000});return Math.round(performance.now()-now)}
export const waitFrame=(p,n=2)=>p.evaluate(n=>new Promise(done=>{const tick=()=>--n<=0?done():requestAnimationFrame(tick);requestAnimationFrame(tick)}),n)
export const snapshot=(p,id)=>p.screenshot({path:id+'.jpg',type:'jpeg',quality:91,timeout:6500})
export const state=p=>p.evaluate(()=>{const j=jutland;return {t:+j.t.toFixed(3),mode:j.director.mode,level:j.level,ratio:j.sea?.ratio,focus:j.focus.id,visible:j.focus.state.visible,lost:j.focus.state.lost,day:document.getElementById('day').innerText,clock:document.getElementById('hour').innerText,shipSpeed:document.getElementById('shipSpeed').innerText,event:j.sim.now.id,chapter:j.sim.chapter.id,head:document.getElementById("headline").innerText,shot:j.lastShot,map:j.mapping,run:j.running,speed:j.speed,sheet:j.archive.type,control:j.control,sound:j.audio.enabled,msg:document.getElementById('message').innerText}})
export const info=p=>p.evaluate(()=>{const j=jutland;let gpu=null;if(j.sea){const g=j.sea.renderer.getContext();const e=g.getExtension('WEBGL_debug_renderer_info');gpu=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)}
return{agent:navigator.userAgent,devicePixelRatio,hardwareConcurrency:navigator.hardwareConcurrency,gpu,script:document.scripts[0].src,domMs:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,netMB:performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0)/1e6}})
