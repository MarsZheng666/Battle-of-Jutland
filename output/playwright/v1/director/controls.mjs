import {theatre} from './base.mjs'
import fs from 'node:fs'
const {browser,p,log,snap,seek,click}=await theatre('controls')
p.setDefaultTimeout(3500)
const pause=async(ms=80)=>p.waitForTimeout(ms)
const c=async s=>{await click(s);await pause(45);log('clicked',s)}
const esc=async()=>{await p.keyboard.press('Escape');await pause()}
const act=(s,key,prefix='')=>prefix+'[data-act="'+s+'"]'+(key!==undefined?'[data-key="'+key+'"]':'')
const check=async label=>log(label,await p.evaluate(()=>{const a=window.jutland;return {event:a.sim.now.title,speed:a.speed,slow:a.slow,step:a.sim.now.id,at:a.t,view:a.director.mode,id:a.focus.id,run:a.running,activeSheet:a.archive.type,menu:a.control,q:a.quality,comment:a.commentary,stat:a.stats,cap:a.captions,sound:a.audio.enabled,volume:a.audio.levels,voice:a.audio.hasSpeech()?.name,clean:a.clean,fs:!!document.fullscreenElement}}))
const drag=async(x,y,u,v)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:12});await p.mouse.up();await pause(80)}
const run=async (name,func)=>{console.log(name);try{await func();await check(name)}catch(e){log('caseError',[name,e.message]);console.log('ERROR',name,e.message);await snap('failed-'+name);await esc();await esc();await esc();await p.keyboard.press('1');await pause()}}
const timeBox=async (d,t)=>{await c('#hour');await p.locator('[name="date"]').selectOption(d);await p.locator('[name="hour"]').fill(t);await c('#dateForm button')}
const popupKeys=async s=>p.locator('[data-act="'+s+'"]:visible').evaluateAll(ns=>ns.map(n=>n.dataset.key))
try{
 await run('transport',async()=>{
  for(const s of ['#next','#previous','#back','#forward']){await c(s);await check(s)}
  await c('#speed');const all=await popupKeys('rate');await esc()
  for(const q of all){await c('#speed');await c(act('rate',q));await check('speed '+q)}
  await c('#speed');await c(act('rate','guide'));await c('#play');await pause(600);await c('#play')
  await c('[data-act=home]')
  await timeBox('0','16:26:07');await check('seekDate')
  const rail=await p.locator('#rail').boundingBox()
  const a=rail.x+rail.width*.537,b=rail.x+rail.width*.872,h=rail.y+rail.height/2
  await drag(b,h,a,h);await p.mouse.move(1900,540);await pause();await snap('drag-a')
  await drag(a,h,b,h);await p.mouse.move(1900,540);await pause();await snap('drag-b')
  await drag(b,h,a,h);await p.mouse.move(1900,540);await pause();await snap('drag-repeat')
  await c('#play');await drag(a,h,b,h);await check('drag-running')
  if(await p.evaluate(()=>jutland.running))await c('#play')
 })
 await run('chapters',async()=>{
  await c('#chapters'); const all=await popupKeys('chapter')
  for(const q of all){await c(act('chapter',q));await check('ch '+q)}
  await c(act('chapter',5));await c(act('event',24));await snap('chapter24')
  await c('#chapters');await c(act('begin'));await pause(1400);await c('#play');await snap('prologue')
  await c('[data-act=home]')
 })
 await run('viewpoints',async()=>{
  for(const k of ['strategy','tactical','aerial','follow','bridge','sea','free','command','director']){
   await c('#view');await c(act('mode',k,'#popup '));await snap('mode-'+k)
   if(k==='tactical'){for(const s of ['#zoomIn','#zoomOut','#recenter'])await c(s);await drag(1000,570,1300,700);await snap('panned');await c('#recenter')}
   if(k==='command'){
    for(const q of await popupKeys('commander')){await c(act('commander',q));await snap('command-'+q)}
    await c('#notes');await snap('command-notes');await c('#dismiss')
   }
   if(k==='bridge'){await drag(1034,504,1382,522);await p.mouse.wheel(0,-200);await pause();await snap('bridge-panned')}
   if(k==='free'){await p.keyboard.down('w');await pause(360);await p.keyboard.up('w');await snap('free-move')}
  }
  await c('#nav-map');for(const key of ['strategy','command','tactical'])await c(act('mode',key,'#mapModes '));await c('#nav-film')
  await drag(1080,550,1430,560);await snap('takeover');await c('#recover');await snap('recovered')
  await p.mouse.wheel(0,250);await pause();await p.keyboard.press('d');await pause();await check('tap D')
 })
 await run('layers',async()=>{
  await c('#enhance');await snap('enhanced');await c('#layers')
  const layers=await p.locator('input[data-layer]').evaluateAll(ns=>ns.map(n=>n.dataset.layer))
  for(const k of layers)await c('label:has([data-layer="'+k+'"])')
  log('layers',await p.evaluate(()=>jutland.layers))
  await snap('layers');await c(act('defaults'));await esc();await c('#real')
 })
 await run('settings',async()=>{
  await c('#settings')
  for(const k of [0,1,2,3,-1]){await c(act('quality',k));await check('q '+k)}
  for(const k of ['stats','captions','slow'])await c(act('switch',k))
  await c(act('comment','subtitle'));await esc();await snap('subtitles')
  await c('#clean');await p.mouse.move(402,450);await pause(2900);await snap('no-overlay')
  await p.mouse.move(862,353);await c('#return');await pause(500);await check('return')
  await c('#fullscreen');await pause(420);await check('fullscreen');await c('#fullscreen');await pause(420)
  await c('#settings');await c(act('comment','off'));await esc();await snap('off')
  await c('#settings');await c(act('comment','panel'));for(const k of ['stats','captions','slow'])await c(act('switch',k))
  await c(act('guide'));await snap('guide');await c('#dismiss')
 })
 await run('sound',async()=>{
  await c('#sound');await c(act('mute'));await check('toggle')
  for(const k of ['music','ambient','action','voice']){let f=p.locator('[data-fader="'+k+'"]');await f.focus();await f.press('Home');await f.press('ArrowRight')}
  await snap('mix');await check('faders');await esc();await c('#play');await pause(600);await c('#play')
 })
 await run('document',async()=>{
  await c('#notes');await snap('notes');await c('#dismiss')
  await c('#nav-history')
  for(const k of await popupKeys('historyTab')){await c(act('historyTab',k));await snap('history-'+k)}
  await c('#dismiss')
 })
 await run('roster',async()=>{
  await c('#nav-archive');await p.locator('#filterFleet').selectOption('GB');await p.locator('#filterOutcome').selectOption('lost')
  await p.locator('[data-filter=q]').fill('玛丽女王');await snap('roster')
  await c(act('resetFilter'));await check('resetFilter');await c(act('inspect','lion'))
  for(const k of ['side','top','three']){await c(act('stand',k));await pause(480);await snap('lion-'+k)}
  const v=await p.locator('#modelView').boundingBox()
  await drag(v.x+.5*v.width,v.y+.48*v.height,v.x+.85*v.width,v.y+.8*v.height);await p.mouse.wheel(0,-150);await pause(440);await snap('model-orbit')
  if(await p.locator(act('photo')).count()){await c(act('photo'));await snap('lion-photo');await c(act('backSheet'))}
  await c(act('follow'));await check('follow');await c('#subject');await c(act('findShip'));await check('findShip')
  await c('#subject');await c(act('locate'));await check('locate');await c('[data-act=home]')
  await p.mouse.click(1020,628);await pause(340);await check('canvas-click');await snap('canvas-ship');await esc()
 })
 await run('end',async()=>{await p.keyboard.press('End');await pause();await c('#notes');await snap('epilogue');await c('#dismiss');await c('#play');await pause(560);await c('#play');await check('play-again')})
}finally{await browser.close()}
