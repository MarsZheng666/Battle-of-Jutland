import {open,save} from './helpers.mjs'
const {p,report,write,click,act,drag,wait,state,seek,shot,close}=await open('controls')
report.steps=[]
const key=async k=>{await p.keyboard.press(k);await wait()}
const check=async (label,f)=>{
 try{await f();report.steps.push({label,ok:true});write()}
 catch(e){report.steps.push({label,ok:false,reason:e.message.slice(0,440)});write();console.error(label,e.message.slice(0,340));await shot('failure-'+report.steps.length);await p.evaluate(()=>{const a=window.jutland;if(a.archive.type)a.archive.close(false);if(a.clean)a.action('clean');a.popup('');a.action('home')});await wait()}
}
const popup=async (selector,attr='key')=>p.locator(selector).evaluateAll((bs,attr)=>bs.map(b=>b.dataset[attr]),attr)
const panel=async()=>p.locator('#sheet').innerText()
const escape=()=>key('Escape')
try{
 await check('quality',async()=>{
  for(const q of [0,1,2,3,-1]){
   await act('settings');await act('quality',q);await escape();await seek(56906,'director');await shot('splash-'+q)
  }
 })
 await check('camera',async()=>{
  await act('home')
  for(const m of ['follow','sea','aerial','bridge','free','strategy','tactical','command','director']){
   await act('view');await click('#popup [data-act=mode][data-key="'+m+'"]');await shot('view-'+m)
   if(m==='follow'){await drag(920,510,1030,615);await p.mouse.wheel(0,-210);await shot('lion-detail');await drag(1050,610,610,480);await shot('lion-stern')}
   if(m==='sea'){await drag(940,490,1040,405);await shot('sea-up')}
   if(m==='bridge'){await drag(990,525,1200,510);await shot('bridge-port')}
   if(m==='free'){await p.keyboard.down('w');await wait(510);await p.keyboard.up('w');await shot('free-forward')}
   if(m==='tactical'){for(const z of ['zoomIn','zoomOut','recenter'])await act(z)}
   if(m==='command'){const ids=await popup('#commandBar button');for(const id of ids)await act('commander',id);report.commanders=ids}
  }
 })
 await check('layers',async()=>{
   await act('home');await seek(56891);await act('enhance');await shot('shell-on')
   await act('layers');await click('label:has([data-layer=shell])');await escape();await shot('shell-off')
   await seek(59169,'aerial','nestor');await shot('fish-on')
   await act('layers');await click('label:has([data-layer=fish])');await escape();await shot('fish-off')
   await act('layers');const l=await popup('input[data-layer]','layer')
   for(const layer of l)await click('label:has([data-layer='+layer+'])')
   report.layers=l;await shot('layer-menu');await act('defaults');await escape();await act('real');await act('home')
 })
 await check('time',async()=>{
   await act('previous');await act('next');await act('forward');await act('back')
   await act('calendar');await p.locator('[name=hour]').fill('16:26:02');await click('#dateForm button');await shot('calendar-qm')
   await act('chapters')
   const chap=await p.evaluate(()=>window.jutland.db.chron[66].chapter)
   await act('chapter',chap);await shot('events')
   await act('event',66);await shot('inv-time-a')
   const bb=await p.locator('#rail').boundingBox(),x=bb.x+bb.width*.53967,y=bb.y+bb.height*.51
   await drag(x,y,bb.x+bb.width*.84,y,18);await shot('inv-time-b')
   await drag(bb.x+bb.width*.84,y,x,y,18);await shot('inv-time-c')
   await act('next');await act('previous');await shot('inv-time-d')
   await act('chapters');await act('begin');await wait(800);await shot('preface');await act('play');await act('home')
 })
 await check('history',async()=>{
   await act('notes');report.notes=await panel();await shot('sources');await act('close')
   await act('history');const tabs=await popup('[data-act=historyTab]');report.history={}
   for(const t of tabs){await act('historyTab',t);report.history[t]=(await panel()).slice(0,500)}
   await shot('history');await act('close')
 })
 await check('archive',async()=>{
   await act('archive');await shot('archive');await act('inspect','lutzow');await shot('lutzow-profile',350)
   await act('stand','side');await act('gauge');await shot('lutzow-side');await act('stand','top');await shot('lutzow-top')
   await act('stand','three');await drag(540,390,760,540);await shot('lutzow-rotate')
   await act('photo');await shot('lutzow-photo');await act('backSheet')
   const folios=await popup('[data-act=folio]');report.folios={}
   for(const tab of folios){await act('folio',tab);report.folios[tab]=(await panel()).slice(0,320)}
   await act('follow','lutzow');await shot('lutzow-live');await act('subject');await act('findShip','lutzow');await shot('lutzow-map');await act('film')
 })
 await check('settings',async()=>{
   await act('home');await act('settings');for(const k of ['stats','captions','slow'])await act('switch',k)
   await act('comment','subtitle');await escape();await shot('subtitles')
   await act('settings');await act('comment','off');await act('comment','panel');await act('guide');await shot('guide');await act('close')
   await act('fullscreen');report.full=await p.evaluate(()=>!!document.fullscreenElement);await act('fullscreen')
   await act('clean');await wait(2650);await shot('clean');await escape()
   await act('speed');const speeds=await popup('[data-act=rate]');report.speeds=speeds;await escape()
   for(const k of speeds){await act('speed');await act('rate',k)}
   await act('speed');await act('rate',1)
 })
 await check('audio',async()=>{
   await act('home');await act('sound');await act('mute');await shot('mix')
   for(const f of ['music','ambient','action','voice']){await p.locator('input[data-fader='+f+']').press('ArrowRight');await p.locator('input[data-fader='+f+']').press('ArrowLeft')}
   await escape()
   await seek(59159,'director');await act('play');await wait(2200)
   report.audio=await p.evaluate(()=>{const s=window.jutland.audio;return {enabled:s.enabled,context:s.ctx?.state,channels:s.levels,buffers:Object.keys(s.buffers),playing:Object.keys(s.loops),sources:s.sources.size,fired:s.fired.size,lastShot:s.lastShot,voice:!!s.hasSpeech()}})
   await shot('audio-blast');await act('play');await act('sound');await act('mute');await escape()
 })
 await check('click model',async()=>{await act('home');await p.mouse.click(1024,668);await wait(500);await shot('model-click');report.modelClick=await p.evaluate(()=>window.jutland.archive.type);await escape()})
}finally{await close()}
