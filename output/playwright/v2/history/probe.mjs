import {chromium}from 'playwright'
import {writeFileSync}from 'node:fs'
import {fileURLToPath}from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1920,height:1080}});p.setDefaultTimeout(8000)
const record={errors:[],nav:[],docs:{},audio:[]},save=()=>writeFileSync(root+'probe.json',JSON.stringify(record,null,2))
p.on('pageerror',e=>record.errors.push(e.message));p.on('console',c=>{if(['error','warning'].includes(c.type()))record.errors.push([c.type(),c.text().slice(0,120)])})
const wait=async(ms=430)=>p.waitForTimeout(ms),click=async s=>p.locator(s).first().click(),choose=async(act,k)=>click('[data-act="'+act+'"][data-key="'+k+'"]')
const go=async(t,id,mode='director')=>{await p.evaluate(([t,id,mode])=>{let a=window.jutland;a.play(false);a.popup('');if(a.archive.type)a.archive.close(false);a.seek(t);a.mode(mode,id||a.sim.event(t).ship)},[t,id,mode]);await wait()}
const snap=async label=>{
 await wait()
 record.nav.push([label,...await p.evaluate(()=>{let a=window.jutland;return [a.t,a.focus.id,a.sim.status(a.focus),a.director.mode,document.querySelector('#interval').innerText,document.querySelector('#headline').innerText,document.querySelector('#copy').innerText]})])
 await p.screenshot({path:root+label+'.jpg',type:'jpeg',quality:90})
 if(await p.locator('#sheet').isVisible())record.docs[label]=(await p.locator('#sheet').innerText()).slice(0,3500)
 console.log(label);save()
}
try{
 await p.goto('http://127.0.0.1:1922/?inspect=1&speed=1');await p.waitForSelector('body[data-ready=true]',{timeout:60000});await wait(800)
 record.stats=await p.evaluate(()=>{
  let a=window.jutland,s=a.sim,db=s.db,f=n=>Math.round(n*100)/100,d=(id1,id2,t)=>{let u=s.at(id1,t),v=s.at(id2,t);return f(Math.hypot(u.x-v.x,u.z-v.z)/1000)}
  let shells=s.ships.map(u=>({id:u.id,ref:u.figures?.main,sec:u.figures?.secondary,ammo:u.ammo,models:u.salvos.filter(v=>!v.window.secondary).reduce((n,v)=>n+v.stars.length,0),seconds:u.salvos.filter(v=>v.window.secondary).reduce((n,v)=>n+v.stars.length,0),rounds:u.salvos.length}))
  let windows=db.gunfire.map(v=>{let u=s.byId[v.from],r=u.salvos.filter(q=>q.window===v);return {from:v.from,to:v.to,start:v.start,end:v.end,secondary:!!v.secondary,n:r.length,first:r[0]?.time,range:(v.secondary?u.sideGun:u.gun).range,historical:v.reportedKm,at:d(v.from,v.to,v.start),startKm:r[0]?d(v.from,v.to,r[0].time):null,shots:r.reduce((n,q)=>n+q.stars.length,0)}})
  let salute=s.byId.derfflinger.salvos.filter(v=>v.time<57300).map(v=>[f(v.time),f(v.dt),v.to.id,d('derfflinger',v.to.id,v.time),v.stars.map(q=>f(q.time))])
  let plots=[['derfflinger','princessroyal',56880,57120],['calliope','s51',69720,70440],['constance','s52',69720,70440],['ironduke','konig',66540,66900],['ironduke','konig',69180,69480],['barham','vondertann',57960,58380],['galatea','b109',52080,52260],['elbing','galatea',52320,52800]].map(([u,v,t,t2])=>{let arr=[];for(let i=t;i<=t2;i+=60)arr.push([i,d(u,v,i)]);return [u,v,arr]})
  return {shells,windows,salute,plots,salvos:s.combat.salvos.length}
 });save()
 await click('#play');await wait(550);await p.evaluate(()=>{let a=window.jutland.audio;let vs=[a.out,...Object.values(a.live)].map(node=>{let x=a.ctx.createAnalyser();x.fftSize=4096;node.connect(x);return x});window.checkRMS=()=>vs.map(v=>{let y=new Float32Array(v.fftSize);v.getFloatTimeDomainData(y);return Math.sqrt(y.reduce((x,h)=>x+h*h,0)/y.length)})})
 for(let i=0;i<24;i++){record.audio.push(await p.evaluate(()=>[window.jutland.t,...window.checkRMS()]));await wait(140)}
 record.audioReport=await p.evaluate(()=>{let a=window.jutland.audio;return [a.ctx.state,a.ctx.sampleRate,Object.keys(a.buffers),Object.keys(a.live),a.shotCount,a.hasSpeech()?.name]})
 await click('#play');await click('#sound');for(let id of ['music','ambient','action','voice']){let slider=p.locator('[data-fader="'+id+'"]');await slider.press(id==='voice'?'ArrowRight':'ArrowLeft');await slider.press(id==='voice'?'ArrowLeft':'ArrowRight')}
 await p.keyboard.press('Escape');await click('#clean');await snap('40-pure');await click('#return')
 for(let t of [54600,55200,55320]){await go(t);await snap('41-chapter-'+t)}
 for(let t of [57723,57768,59164,59176,59210,66607,66638,69720,69818,69930,70244,80584,94214,105604]){await go(t);await snap('42-action-'+t);if(t===69720||t===57723){await click('#notes');await snap('43-notes-'+t);await click('#dismiss')}}
 await go(69720,'calliope','follow');await click('#enhance');await snap('44-range');await click('#subject');await snap('45-engaged');await click('#dismiss')
 await go(69720,'calliope','tactical');await snap('46-intercept')
 for(let t of [66780,66945,68100,68300,69420,69540,69900]){await go(t,'friedrichdergrosse','tactical');await snap('47-turn-'+t)}
 await go(69600,'superb','follow');await click('#subject');await choose('folio','battery');await snap('48-superb');await click('#dismiss')
 await go(69540,'kaiserin','follow');await click('#subject');await choose('folio','battery');await snap('49-kaiserin');await click('#dismiss')
 await go(69180,'ironduke','follow');await click('#nav-history');await click('#sheet [data-act=ranges]');await p.locator('#observer').selectOption('revenge');await snap('50-revenge');await p.locator('#observer').selectOption('constance');await snap('50-constance');await click('#dismiss')
 for(let id of ['lion','queenmary','invincible','warspite','ironduke','lutzow','derfflinger','seydlitz','friedrichdergrosse','indefatigable']){await go(56884,id,'follow');await click('#subject');await choose('stand','side');await snap('51-'+id);if(['lion','derfflinger','warspite'].includes(id)){await choose('stand','top');await snap('52-'+id);await click('[data-act=gauge]');await snap('53-'+id)}await click('#dismiss')}
 await go(129600);await click('#notes');await snap('54-losses');await click('#dismiss');await go(52080);await click('#notes');await snap('55-contact')
}catch(e){console.log(e);record.fail=String(e);await p.screenshot({path:root+'probe-error.jpg'})}finally{save();await b.close()}
