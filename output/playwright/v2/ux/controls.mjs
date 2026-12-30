import {run,save} from './common.mjs'
await run('controls',async({page,app,load,record,shot,click,press,drag,time,view,wait,perf})=>{
 await load()
 const state=()=>{let a=jutland;return {running:a.running,mode:a.director.mode,focus:a.focus.id,pinned:a.director.handle?.id,enhanced:a.enhanced,clean:a.clean,quality:a.quality,angle:a.director.shot.position,level:a.level,t:a.t,rate:a.speed,slow:a.slow,commentary:a.commentary,captions:a.captions,interval:document.querySelector('#interval').textContent,stats:a.stats,full:!!document.fullscreenElement,layer:a.layers,labels:a.chart.labels,plots:{...a.chart.plotted},camera:{x:a.chart.x,y:a.chart.y,z:a.chart.z,manual:a.chart.manual},officer:a.commander,archive:a.archive.type,popup:a.control,sound:{enabled:a.audio.enabled,levels:a.audio.levels,listening:a.audio.listening,buffers:Object.keys(a.audio.buffers),context:a.audio.ctx?.state,voice:a.audio.hasSpeech()?.name}}}
 const take=async(name)=>record(name,await app(state))
 await click('sound');await shot('mix');await click('mute');await wait(750);await take('sound-on')
 for(const f of ['music','ambient','action','voice']){let b=page.locator('[data-fader='+f+']');await b.focus();await b.press('Home');await b.press('PageUp');await take('fader-'+f)}
 await click('mute');await take('sound-muted');await press('Escape')
 await click('settings');await shot('settings')
 for(const q of [0,1,2,3,-1]){await click('quality',q);await take('quality'+q)}
 for(const k of ['stats','slow','captions']){await click('switch',k);await take('switch-'+k)}
 await click('comment','off');await press('Escape');await shot('off');await take('off')
 await click('settings');await click('comment','subtitle');await press('Escape');await shot('subtitles');await take('subtitles')
 await click('settings');await click('comment','panel');await click('guide');await shot('guide');await click('close')
 await click('speed');await shot('rates');await press('Escape')
 for(const k of [.25,.5,1,5,15,30,60,120,300,600,1800,'guide']){await click('speed');await click('rate',k,'#popup');await take('rate-'+k)}
 await click('fullscreen');await take('fullscreen');await click('fullscreen');await take('windowed')
 await click('clean');await shot('pure-visible');await shot('pure-hidden',2750);await page.mouse.move(745,351);await page.locator('#return').click();await take('exit-pure')
 await click('calendar');await page.locator('#dateForm select').selectOption('-1');await page.locator('#dateForm input').fill('01:02:03');await page.locator('#dateForm button').click();await shot('bad-date');record('invalid',await page.locator('#message').textContent());await press('Escape')
 await time(69630)
 await click('layers');await shot('layers-normal')
 const keys=await page.locator('[data-layer]').evaluateAll(ns=>ns.map(n=>n.dataset.layer))
 for(const k of keys){const box=page.locator('label').filter({has:page.locator('[data-layer='+k+']')});let before=await app(k=>jutland.layers[k],k);await box.click();await wait(80);let after=await app(k=>jutland.layers[k],k);record('layer-'+k,{before,after})}
 await click('defaults');await press('Escape');await take('default-layers');await shot('flotilla-3d-enhanced')
 await click('real');await take('real');await click('map');await shot('torp-map-on');await take('torp-on')
 for(const k of ['fish','shell','fish','shell']){await click('layers');await page.locator('label').filter({has:page.locator('[data-layer='+k+']')}).click();await press('Escape');const id=await app(()=>[Number(jutland.layers.fish),Number(jutland.layers.shell)].join(''));await take('tracks-'+id);await shot('tracks-'+id)}
 for(const k of ['zoomIn','zoomOut','zoomOut','recenter']){await click(k);await take('map-'+k)}
 await drag(865,452,1160,552);await take('map-pan');await click('recenter');await take('map-reset')
 await page.locator('#mapModes [data-key=strategy]').click();await shot('strategy');await take('strategy')
 await page.locator('#mapModes [data-key=tactical]').click();await shot('tactical');await take('tactical')
 await page.locator('#mapModes [data-key=command]').click();await shot('command');await take('command')
 for(const k of ['beatty','scheer','hipper','jellicoe']){await click('commander',k);await shot('commander-'+k);await take('command-'+k)}
 await click('notes');await shot('intelligence');await click('close')
 await click('history');await shot('limited-access');await click('fullHistory');await shot('full-access');await click('close')
 await click('home')
 for(const k of ['aerial','follow','bridge','sea','free','director']){
   await view(k);await shot('camera-'+k);await take('cam-'+k)
   if(k==='free'){await page.keyboard.down('w');await wait(490);await page.keyboard.up('w');await drag(825,467,995,431);await take('free-move');await shot('free-move')}
 }
 await drag(950,504,1180,548);await take('drag');await click('play');await wait(1550);await take('after-1s');await wait(3900);await take('after-5s');await click('play')
 await press('h');await take('hot-h');await press('Escape');await take('hot-esc');await press('t');await take('hot-t');await press('d');await take('hot-d');await press('m');await take('hot-m')
 await press('ArrowRight');await take('hot-right');await press('ArrowLeft');await take('hot-left');await press(']');await take('hot-]');await press('[');await take('hot-[')
 await press('Space');await take('hot-space');await press('Space');await take('hot-space2')
})
