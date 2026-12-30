import {launch,save}from './common.mjs'
const {page,env,errors,shot,click,snap,stable,close}=await launch()
const data={env,errors,steps:[],frames:{},fps:[],warnings:[]}
const log=()=>save('watch',data)
async function at(t,id,mode='director'){
 await page.evaluate(({t,id,mode})=>{const a=jutland;a.play(false);a.seek(t);a.mode(mode,id||a.sim.event(t).ship);a.draw()}, {t,id,mode})
 await stable()
}
async function frame(f){
 await stable()
 data.frames[f]=await page.evaluate(()=>{const a=jutland,d=a.director,u=a.focus,s=u.state,c=a.sea.camera,b=a.sea.base,p=c.position.clone().add(b),v=c.getWorldDirection(p.clone()),q=a.sim.byId.lutzow.state
 return {time:a.t,ship:u.id,view:d.mode,handle:d.handle?.id,shipXYZ:[s.x,s.z,s.bearing],state:[s.lost,s.sinking,s.blast,s.stern,s.list],map:a.mapping,direction:Math.atan2(v.x,-v.z)*180/Math.PI,toLutzow:Math.atan2(q.x-p.x,p.z-q.z)*180/Math.PI,visible:a.sea.fleet.visible.reduce((a,x)=>{a[x.level]++;return a},[0,0,0,0]),stats:a.sea.stat,level:a.level,ratio:a.ratio}})
 await shot(f);log()
}
async function step(k,fn){
 try{await fn();data.steps.push(k);console.log('ok',k)}
 catch(e){data.warnings.push([k,e.message.slice(0,320)]);console.log('fail',k,e.message.slice(0,180));await shot('failed-'+k);await page.keyboard.press('Escape');await page.keyboard.press('Escape')}
 log()
}
async function run(name,ms=2800){
 await click('play')
 const metrics=await page.evaluate(ms=>new Promise(done=>{
   const a=jutland,st=performance.now(),t0=a.t,arr=[],audio=[]
   let prev=st
   const tick=now=>{if(now-prev>0)arr.push(now-prev);prev=now;audio.push(a.audio.sources.size)
    if(now-st<ms)return requestAnimationFrame(tick)
    arr.sort((a,b)=>a-b)
    done({t0,t1:a.t,ms:now-st,count:arr.length,fps:1000*arr.length/(now-st),median:arr[(arr.length*.5)|0],p95:arr[(arr.length*.95)|0],max:arr.at(-1),quality:a.quality,level:a.level,ratio:a.ratio,audio:a.audio.ctx?.state,loaded:Object.keys(a.audio.buffers),maxAudioSources:Math.max(...audio),audioLevels:a.audio.levels})
   }
   requestAnimationFrame(tick)
 }),ms)
 data.fps.push({name,...metrics});await click('play');await frame(name)
}
try{
 await frame('opening')
 await step('orbit',async()=>{await page.mouse.move(910,537);await page.mouse.down();await page.mouse.move(1120,594,{steps:10});await page.mouse.up();await frame('drag');await click('home')})
 await step('sound',async()=>{await click('sound');await click('mute');for(const k of ['ambient','action','music','voice']){const n=page.locator('[data-fader='+k+']');await n.press('ArrowRight')}await shot('audio');await page.keyboard.press('Escape')})
 await step('rate',async()=>{await click('speed');await click('rate',1)})
 await step('playback',async()=>await run('day',4850))
 await step('transport',async()=>{for(const a of ['previous','next','back','forward']){await click(a);await stable();data.steps.push([a,await page.evaluate(()=>jutland.t)])}await click('home')})
 await step('options',async()=>{await click('settings');for(const k of [0,1,2,3,-1]){await click('quality',k);await stable();data.steps.push([k,await page.evaluate(()=>jutland.quality)])}for(const k of ['stats','captions','slow'])await click('switch',k);for(const k of ['off','subtitle','panel'])await click('comment',k);await shot('options');await click('guide');await click('close')})
 await step('clean',async()=>{await click('clean');await frame('clean');await page.keyboard.press('h');await click('fullscreen');await stable();data.steps.push(['fullscreen',await page.evaluate(()=>!!document.fullscreenElement)]);await click('fullscreen')})
 await step('layers',async()=>{await click('enhance');await click('layers');for(const k of await page.locator('[data-layer]').evaluateAll(e=>e.map(x=>x.dataset.layer))){const label=page.locator('label:has([data-layer='+k+'])');await label.click();await stable();data.steps.push(['layer',k,await page.evaluate(k=>jutland.layers[k],k)])}await click('defaults');await page.locator('label:has([data-layer=shell])').click();await page.keyboard.press('Escape');await frame('salvo-tracks');await click('real')})
 await step('modes',async()=>{for(const k of ['follow','bridge','sea','aerial','free','strategy','tactical','command','director']){await click('view');await page.locator('.selectRow[data-key='+k+']').click();await frame('mode-'+k);if(k==='tactical')for(const n of ['zoomIn','zoomOut','recenter'])await click(n)} })
 await step('tabs',async()=>{await click('home');await click('map');await click('film');await click('notes');await click('close');await click('history');for(const a of await page.locator('[data-act=historyTab]').evaluateAll(e=>e.map(x=>x.dataset.key)))await click('historyTab',a);await click('close');await click('subject');for(const a of ['career','design','battery','service','bibliography','current']){await click('folio',a);await page.waitForTimeout(220);if(a==='design'||a==='battery')await shot('folio-'+a)}await click('photo','lion');await click('backSheet');await click('close')})
 await step('drag-time',async()=>{await click('home');const rail=await page.locator('#rail').boundingBox();const y=rail.y+rail.height*.5;await page.mouse.move(rail.x+.23*rail.width,y);await page.mouse.down();for(const f of [.55,.81,.23]){await page.mouse.move(rail.x+f*rail.width,y,{steps:4});await stable();data.steps.push(['scrub',f,await page.evaluate(()=>[jutland.t,jutland.focus.id])])}await page.mouse.up();await frame('scrubbed')})
 await step('calendar',async()=>{await click('calendar');await page.locator('[name=date]').selectOption('0');await page.locator('[name=hour]').fill('15:48:04');await page.locator('#dateForm button').click();await frame('restored')})
 await step('chapters',async()=>{await click('chapters');const k=await page.evaluate(()=>jutland.db.chron[38].chapter);await click('chapter',k);await click('event',38);await frame('queenmary-trigger')})
 for(const [k,t,id,mode]of [['lion-hit',57600.82],['indefatigable-hit',57720.62],['indefatigable-blast',57736.66],['indefatigable-loss',57845,'indefatigable','follow'],['queenmary-blast',59161.24],['queenmary-list',59194,'queenmary','follow'],['queenmary-back',59161.24],['warspite-turn',60900,'warspite','aerial'],['deployment',65700,'ironduke','aerial'],['invincible-blast',66601.71],['invincible-split',66638,'invincible','follow'],['invincible-lost',66683,'invincible','follow'],['torpedo',69600,'g41','follow'],['evening',73142],['night',87369],['pommern',94201],['dawn',98040]]){await at(t,id,mode);await frame(k)}
 for(const [k,t,id,mode]of [['salvo',56882],['listing',59159],['turn',60900,'warspite','aerial'],['night-watch',87360],['sinking',66636,'invincible','follow']]){await at(t,id,mode);await run(k,2700)}
 await step('begin',async()=>{await click('chapters');await click('begin');await page.waitForTimeout(400);await click('play');await frame('prologue')})
}finally{log();console.log(data.errors,data.warnings);await close()}
