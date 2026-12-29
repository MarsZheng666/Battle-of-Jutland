import {browser,logs,save,ready,info,waitFrame,snapshot,state} from './common.mjs'
import {createHash} from 'node:crypto'
const b=await browser(),p=await b.newPage({viewport:{width:1600,height:900}})
const r={shots:{},motion:{},slow:{},restore:{},events:[]};logs(p,r)
const set=async(t,mode='director',id='lion',speed=1)=>{await p.evaluate(({t,mode,id,speed})=>{let j=jutland;j.play(false);j.seek(t);j.draw();j.mode(mode,id);j.seek(t);j.speed=speed;j.timeline.sync();j.draw()},{t,mode,id,speed});await waitFrame(p)}
const take=async k=>{await waitFrame(p);await snapshot(p,'scene-'+k);r.shots[k]={...await state(p),...await p.evaluate(()=>{let j=jutland,s=j.focus,q=s.state;return{x:q.x,z:q.z,bearing:q.bearing*180/Math.PI,kn:q.speed,damage:q.damage?.desc,split:q.split,list:q.list,sink:q.sink,weather:j.sim.weather.period,torpedoes:j.sim.torpedoes.length,active:j.sim.active.length,visible3D:j.mapping?null:j.sea.stat.onscreen}})}}
const start=async()=>p.locator('#play').click()
const tick=async(ms)=>p.waitForTimeout(ms)
const fingerprint=async()=>{
 const snap=await p.evaluate(()=>{const j=jutland,s=j.sim;return [s.time,j.focus.id,s.weather,j.director.shot,s.active.map(x=>x.id),s.torpedoes.map(x=>x.id),s.ships.map(x=>{const q=x.state;return [x.id,q.x,q.z,q.speed,q.bearing,q.heave,q.roll,q.pitch,q.trim,q.list,q.sink,q.fracture,q.split,q.gap,q.lost,q.sinking,q.visible,q.damage?.desc,q.target?.id,q.salvo?.id,q.disabled,q.fires.map(f=>f.time)]})]})
 return createHash('sha256').update(JSON.stringify(snap)).digest('hex')
}
try{
 r.ready=await ready(p,'&speed=1');r.info=await info(p);await p.waitForSelector('#loading',{state:'detached'})
 for(const [id,t]of [['s52',60612],['elbing',85260],['turbulent',46800]]){
    r.motion[id]=await p.evaluate(({id,t})=>Array.from({length:25},(_,i)=>{const time=t-4+i*.5,q=jutland.sim.at(id,time);return {time,x:q.x,z:q.z,hdg:(360+q.bearing*180/Math.PI)%360,kn:q.speed}}),{id,t})
    await set(t-1,'aerial',id);await p.mouse.move(960,430);for(let z=0;z<2;z++)await p.mouse.wheel(0,-230);await tick(180)
    await p.keyboard.press('v');await p.locator('#popup [data-key=free]').click()
    await take(id+'-free0');await start();await tick(1200);await take(id+'-free1');await tick(1880);await take(id+'-free3');await tick(1250);await take(id+'-free4');await start()
    save('scenes',r)
 }
 await p.locator('#settings').click();await p.locator('[data-key=slow]').click();await p.keyboard.press('Escape')
 for(const [speed,at]of [[15,57716],[1,59156],[300,66585],[.5,57716.6]]){
    await set(at,'director','lion',speed);await start();const marks=[]
    for(const ms of [750,1100,1400]){await tick(ms);marks.push(await p.evaluate(()=>({t:jutland.t,speed:jutland.speed,rate:jutland.rate,slow:jutland.slow,run:jutland.running,frame:jutland.sea.fleet.frame})))}
    r.slow[speed]=marks;console.log('slow',speed,marks);await take('slow-'+speed);await start()
 }
 await p.locator('#settings').click();await p.locator('[data-key=slow]').click();await p.keyboard.press('Escape')
 const focus=[['day',56884.245,1],['hit',57599.5,1],['indefatigable',57719.65,1],['queen',59159.7,1],['invincible',66599.8,1],['torpedo',69596,5],['turn',66780,30],['dusk',72420,1],['night',80100,1],['midnight',86940,1],['dawn',96020,1],['late',122450,1]]
 for(const [title,t,speed]of focus){
   await set(t,'director','lion',speed);await take(title+'-a');const before=await fingerprint();await start();await tick(1150);await take(title+'-b');await tick(1250);await start();await take(title+'-c')
   await set(129600);await set(-22800);await set(t);const after=await fingerprint();r.restore[title]={t,before,after,same:before===after}
   if(['indefatigable','queen','invincible'].includes(title)){
      for(const n of [5,23,56,88]){await set(Math.ceil(t)+n);await take(title+'-'+n)}
   }
   save('scenes',r);console.log('scenes',title,r.restore[title].same)
 }
 await set(59159,'follow','queenmary');await p.locator('#hour').click();await p.locator('#dateForm input').fill('16:28:00');await p.locator('#dateForm button').click();await take('follow-lost')
 await p.locator('#subject').click();await p.locator('[data-act="locate"][data-key="queenmary|59160"]').first().click();await take('locate-lost')
 await set(56884.245)
 r.scrub=[]
 const rail=await p.locator('#rail').boundingBox()
 for(const ratio of [.33,.643,.9,.015,.33,.643,.9]){
    const y=rail.y+rail.height*.46;await p.mouse.move(rail.x+rail.width*.42,y);await p.mouse.down();await p.mouse.move(rail.x+rail.width*ratio,y,{steps:12});await p.mouse.up();await waitFrame(p,3)
    r.scrub.push({ratio,state:await state(p),hash:await fingerprint()})
 }
 await set(-22800);await p.locator('#play').click()
 await p.mouse.move(rail.x+rail.width*.42,rail.y+rail.height*.4);await p.mouse.down();await p.mouse.move(rail.x+rail.width+3,rail.y+rail.height*.4,{steps:12});await p.mouse.up();await waitFrame(p,3);await take('drag-exact-end')
 await set(-22800)
 const db=await p.evaluate(()=>jutland.db.chron.map(e=>({time:e.time,id:e.id,ship:e.ship,chapter:e.chapter,refs:e.refs.length})))
 for(const e of db){
    await set(e.time);const s=await state(p);const moments=await p.evaluate(()=>{const a=jutland;return{refs:a.sim.now.refs.filter(id=>!a.db.sources[id]),valid:a.sim.ships.filter(s=>Number.isFinite(s.state.x+s.state.z+s.state.bearing+s.state.speed)).length,focusLost:a.focus.state.lost,mainText:document.getElementById('copy').innerText.length,visible3D:a.mapping?null:a.sea.stat.onscreen}})
    r.events.push({e,s,moments})
 }
} catch(e){console.log(e);r.failure=e.stack}finally{save('scenes',r);await b.close()}
