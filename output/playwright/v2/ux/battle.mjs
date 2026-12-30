import {run,save} from './common.mjs'
await run('battle',async({page,load,record,shot,click,press,drag,time,app,perf,wait,view})=>{
 await load()
 const state=()=>{let a=jutland,q=a.focus.state,f=a.focus,v=a.director.shot
 let target=a.sim.byId[v.aim],aim=target?Math.atan2(target.state.x-v.position.x,v.position.z-target.state.z)*180/Math.PI:null,head=Math.atan2(v.look.x-v.position.x,v.position.z-v.look.z)*180/Math.PI
 return {t:a.t,stamp:document.querySelector('#day').innerText+' '+document.querySelector('#hour').innerText,chapter:document.getElementById('headline').innerText,range:document.getElementById('interval').textContent,id:a.sim.now.id,title:a.sim.now.title,focus:f.id,sim:{speed:q.speed,bearing:q.bearing,x:q.x,z:q.z,roll:q.roll,pitch:q.pitch,heave:q.heave,damage:q.damage,sinking:q.sinking,lost:q.lost},period:a.sim.weather.period,shot:{aim:v.aim,head,targetBearing:aim,error:aim!=null?Math.abs((head-aim+540)%360-180):null},map:a.mapping,labels:a.chart.labels.length,paths:{...a.chart.plotted},note:document.querySelector('#copy').innerText}}
 record('start',await app(state))
 record('chapter-structure',await app(()=>({chapters:jutland.db.chapters.map(({id,title,time})=>({id,title,time})),backtracking:jutland.db.chron.filter((e,i,all)=>e.chapter<all[i-1]?.chapter),outOfOrder:jutland.db.chron.filter(e=>e.time<jutland.db.chapters[e.chapter].time||e.time>=jutland.db.chapters[e.chapter+1]?.time),damages:jutland.db.damage.filter(d=>['lion','queenmary','invincible','indefatigable'].includes(d.ship)),refs:jutland.db.chron.filter(e=>!e.refs.length).length,torpedoes:jutland.sim.combat.torpedoes.slice(0,2).map(t=>[t.start,t.finish,t.from,t.to,t.result])})))
 await click('chapters');await click('begin');await shot('prologue');await click('play')
 await click('chapters');await click('chapter','2');await shot('chapter2');await click('event',19)
 for(let i=19;i<23;i++){if(i!==19)await click('next');record('chronology-'+i,await app(state));await shot('chapter-'+i)}
 await click('previous');record('previous',await app(state));await click('forward');record('+15',await app(state));await click('back');record('-15',await app(state))
 await click('chapters');await click('chapter',5);await click('event',38);await shot('explosion-jump');await click('speed');await click('rate',1);await click('play');await shot('explosion-moving',880);record('explosion-perf',await perf(2450));await shot('explosion-smoke');await click('play')
 await time(59165);record('restore-before',await app(state));await shot('restore-before')
 const r=await page.locator('#rail').boundingBox(),y=r.y+r.height*.5
 await drag(r.x+r.width*.326,y,r.x+r.width*.87,y,11);record('scrub-night',await app(state));await shot('scrub-night')
 await drag(r.x+r.width*.87,y,r.x+r.width*.23,y,12);record('scrub-return',await app(state));await shot('scrub-return')
 await time(59165);record('restore-after',await app(state));await shot('restore-after')
 await click('play');await drag(r.x+r.width*.33,y,r.x+r.width*.61,y,12);await shot('scrub-playing');await click('play')
 for(const [t,id]of [[57601,'lion-hit'],[57724,'indefatigable'],[59189,'queen-sink'],[59226,'queen-last'],[60000,'turn'],[65700,'deployment'],[66606,'invincible-break'],[66639,'invincible-sink'],[66780,'turn-one'],[69420,'turn-three'],[69630,'flotilla'],[72421,'sunset'],[73200,'twilight'],[79523,'night-fire'],[80408,'night-encounter'],[87364,'blackprince'],[94205,'night-explosion'],[95940,'dawn'],[98040,'airship'],[117600,'morning']]){
   await time(t)
   record('time-'+id,await app(state));await shot(id,70)
   if(['turn','turn-one','flotilla','night-fire'].includes(id)){
     await click('play');await shot(id+'-motion',1300);await click('play');await click('map');await shot(id+'-map');record('map-'+id,await app(state));await click('film')
   }
 }
 await press('End');await shot('end');await click('notes');await shot('end-losses');await click('close');await click('play');await shot('restart');await click('play');await press('Home');await shot('start')
})
