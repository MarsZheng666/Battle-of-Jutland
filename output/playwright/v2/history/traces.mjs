import {chromium}from'playwright'
import {fileURLToPath}from'node:url'
import {writeFileSync}from'node:fs'
const root=fileURLToPath(new URL('.',import.meta.url))
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1920,height:1080}})
p.setDefaultTimeout(10000)
let log={errors:[],seen:[]}
const save=()=>writeFileSync(root+'traces.json',JSON.stringify(log,null,2))
p.on('pageerror',e=>log.errors.push(e.message))
const snap=async name=>{await p.waitForTimeout(420);log.seen.push([name,...await p.evaluate(()=>[window.jutland.t,window.jutland.focus.id,window.jutland.director.mode,window.jutland.chart.z])]);await p.screenshot({path:root+name+'.jpg',type:'jpeg',quality:92});console.log(name);save()}
const jump=async (t,id,mode='tactical',z=0)=>{await p.evaluate(([t,id,mode])=>{let a=window.jutland;a.play(false);a.mode(mode,id);a.seek(t)},[t,id,mode]);await p.waitForTimeout(170);for(let i=0;i<z;i++)await p.locator('#zoomIn').click()}
try{
 await p.goto('http://127.0.0.1:1922/?inspect=1&t=59160&view=tactical&ship=queenmary&speed=30')
 await p.waitForSelector('body[data-ready=true]',{timeout:45000});await p.waitForTimeout(840)
 log.check=await p.evaluate(()=>{
  let a=window.jutland,s=a.sim
  const angle=q=>Math.round((q*180/Math.PI+360)%360)
  const round=n=>Math.round(n*100)/100
  const at=(id,t)=>s.at(id,t)
  const obs=(u,v,t)=>{let p=at(u,t),q=at(v,t),brg=Math.atan2(q.x-p.x,p.z-q.z),d=Math.hypot(q.x-p.x,q.z-p.z)
   return {t,ship:u,target:v,metres:round(d),trueBearing:angle(brg),heading:angle(p.bearing),targetHeading:angle(q.bearing),relative:angle(brg-p.bearing),across:round(d*Math.sin(brg-p.bearing)),acrossCourse:round(d*Math.sin(brg-q.bearing))}}
  let closest=(u,v,t,t2)=>{let best;for(let j=t;j<=t2;j+=.25){let z=obs(u,v,j);if(!best||z.metres<best.metres)best=z}return best}
  let positions=['tiger','newzealand'].map(id=>({nearest:closest('queenmary',id,59160,59400),series:Array.from({length:16},(_,i)=>obs('queenmary',id,59100+i*15))}))
  let torps=s.combat.torpedoes.filter(t=>t.finish>=69900&&t.start<=70500&&s.byId[t.from].fleet==='DE').map(q=>{
    let best,lead
    for(let t=Math.max(69900,q.start);t<Math.min(q.finish,70500);t+=.5){let r=(t-q.start)*q.speedMS,x=q.origin.x+Math.sin(q.heading)*r,z=q.origin.z-Math.cos(q.heading)*r
      for(let id of s.db.units.L4.ids){let p=at(id,t),d=Math.hypot(x-p.x,z-p.z);if(!best||d<best.d)best={d:round(d),t:round(t),id};if(id==='calliope'&&(!lead||d<lead.d))lead={d:round(d),t:round(t)}}
    }
    return {from:q.from,to:q.to,start:round(q.start),finish:round(q.finish),best,lead}
   }).sort((a,b)=>a.best.d-b.best.d)
  let testShots=[[66840,'superb','wiesbaden'],[66410,'superb','wiesbaden'],[69600,'superb','derfflinger'],[65820,'kaiserin','warspite'],[65820,'friedrichdergrosse','warspite'],[65700,'prinzregentluitpold','kinggeorgev'],[69000,'ajax','derfflinger'],[69000,'ajax','lutzow'],[69900,'calliope','g41'],[70080,'calliope','v44']].map(([t,u,v])=>obs(u,v,t))
  let salvos=s.combat.salvos.filter(o=>o.from.id==='derfflinger'&&o.time<57150||o.from.id==='ajax').map(v=>{
   let dx=v.b.x-v.a.x,dz=v.b.z-v.a.z
   return [v.from.id,v.to.id,round(v.time),v.stars.map(o=>[round(o.time),round(((o.x-v.b.x)*dx+(o.z-v.b.z)*dz)/Math.hypot(dx,dz))])]
  })
  return {positions,torps,testShots,salvos}
 });save()
 for(let t of [59160,59195,59218]){await jump(t,'queenmary','tactical',8);await snap('56-queen-'+t)}
 await jump(59218,'tiger','aerial');await snap('57-tiger')
 await jump(59220,'tiger','tactical',7);await snap('58-tiger')
 await jump(59326,'newzealand','tactical',7);await snap('59-nz')
 await jump(69600,'calliope','tactical',1);await p.locator('#play').click();await p.waitForTimeout(4900);await p.locator('#play').click();await snap('60-running')
 await jump(70080,'calliope','tactical',1);await snap('61-torps')
 await p.locator('#layers').click();for(let k of ['shell','fish'])await p.locator('label:has([data-layer='+k+'])').click();await p.keyboard.press('Escape');await snap('62-traces-off')
 await p.locator('#layers').click();await p.locator('[data-act=defaults]').click();await p.keyboard.press('Escape');await snap('63-traces-on')
 await jump(69903,'g41','follow');await p.locator('#enhance').click();await snap('64-G41')
 await jump(66840,'friedrichdergrosse','aerial');await p.locator('#real').click();await p.locator('#play').click();await p.waitForTimeout(3800);await p.locator('#play').click();await snap('65-formation')
 await jump(69720,'calliope','tactical');await snap('66-legend');await p.screenshot({path:root+'legend.png',clip:{x:22,y:810,width:530,height:126}})
 await jump(65700,'ironduke','command');await snap('67-command');await p.locator('#notes').click();await snap('68-signal');await p.locator('#dismiss').click()
 await jump(56700,'derfflinger','director');await p.locator('#notes').click();await snap('69-Tiger-clock');await p.locator('#dismiss').click()
 await jump(69001,'ajax','follow');await p.locator('#subject').click();await p.locator('[data-act=folio][data-key=service]').click();await snap('70-ajax')
}catch(e){log.failure=String(e);console.log(log.failure)}finally{save();await b.close()}
