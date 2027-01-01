const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
try {
const p=await b.newPage({viewport:{width:1440,height:900}}),log=[]
const record=(o)=>{console.log(JSON.stringify(o));log.push(o);fs.writeFileSync(__dirname+'/states.json',JSON.stringify(log,null,2))}
p.on('pageerror',e=>record({error:e.message})); p.on('console',m=>{if(m.type()==='error')record({console:m.text()})})
await p.goto('http://127.0.0.1:1918/?inspect=1&enhanced=1')
await p.waitForFunction(()=>window.jutland?.focus)
const snap=async name=>{await p.waitForTimeout(170);record(await p.evaluate(name=>{let a=jutland,s=document.querySelector('#speed');return {name,t:a.t,speed:a.speed,rate:a.rate,scale:a.guideScale,button:s.innerText,title:s.title,slow:a.slow,mode:a.director.mode,focus:a.focus.id||a.focus,flight:!!a.director.flight,dialog:a.archive.type,running:a.running,labels:a.chart.labels.length}},name));if(!name.startsWith('_'))await p.screenshot({path:__dirname+'/'+name+'.jpg',quality:86})}
const seek=async t=>p.evaluate(t=>jutland.seek(t),t),key=k=>p.keyboard.press(k),click=s=>p.locator(s).first().click({timeout:3000})
await snap('start')
await p.mouse.move(848,476);await p.mouse.down();await p.mouse.move(934,498,{steps:5});await p.mouse.up()
for(const k of ['Equal','Minus','Digit0']){await key(k);await snap('_'+k)}
await click('#speed');await click('[data-act=rate][data-key="2"]')
await seek(57720);await snap('manual')
await click('[data-act=settings]');await click('[data-key=slow]');await key('Escape');await snap('slow')
for(const t of [57716.6,57717,57734.9,57735]){await seek(t);await snap('_'+t)}
await seek(57716.5);await key('Space');await p.waitForTimeout(1100);await snap('cross-in');await key('Equal');await snap('speed-change');await key('Minus');await seek(57734.6);await p.waitForTimeout(1450);await snap('cross-out');await key('Space')
await seek(57720); await snap('labels')
const pick=()=>p.evaluate(()=>{const a=jutland,f=a.sim.byId[a.focus.id||a.focus].state;return a.chart.labels.map(l=>{const q=a.sim.byId[l.id].state;return {id:l.id,x:l.x+l.w/2,y:l.y+l.h/2,d:Math.hypot(q.x-f.x,q.z-f.z)}}).sort((a,b)=>b.d-a.d)})
let l=await pick();record(l);let z=l[0];await p.mouse.click(z.x,z.y);await snap('flight');await p.waitForTimeout(1650);await snap('follow');let v=(await pick()).find(k=>k.id===z.id)||z;record(v);await p.mouse.click(v.x,v.y,{button:'right'});await snap('info');await key('Escape')
let peak=await p.evaluate(()=>{let a=jutland,s=a.sim.byId.lion,best={v:0}; for(let t=55300;t<68500;t+=6){a.sim.seek(t,'lion');let v=s.state.heel*180/Math.PI;if(Math.abs(v)>Math.abs(best.v))best={t,v}}return best})
record(peak);await p.evaluate(()=>jutland.mode('follow','lion'))
for(const dt of [-8,0,8,0]){await seek(peak.t+dt);await snap('turn'+dt);record(await p.evaluate(()=>{let q=jutland.sim.byId.lion.state;return {heading:q.bearing*180/Math.PI,heel:q.heel*180/Math.PI,roll:q.roll*180/Math.PI}}))}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
