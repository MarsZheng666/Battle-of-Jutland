import {run} from './run.mjs'
await run('controls',async({page,add,go,snap,click,esc,act,size,drag,jump,event,mode,state})=>{
 await go()
 const press=async k=>{await page.keyboard.press(k);await page.waitForTimeout(145)}
 const log=async label=>add(label,await state())
 await click('#fullscreen');add('fullscreen',await page.evaluate(()=>!!document.fullscreenElement));await click('#fullscreen');add('exit-fullscreen',await page.evaluate(()=>!!document.fullscreenElement))
 await click('#clean');await snap('clean',2800);await page.mouse.move(677,417);await click('#return');await log('clean-return')
 await click('#sound');await snap('sound');await act('mute')
 for(const [k,v] of Object.entries({action:51,ambient:42,music:31,voice:7})){const f=page.locator('[data-fader='+k+']');const r=await f.boundingBox();await page.mouse.click(r.x+r.width*v/100,r.y+r.height*.5)}
 await snap('sound-mixed')
 const audio=()=>page.evaluate(()=>{const a=jutland.audio;return {enabled:a.enabled,running:a.running,ctx:a.ctx?.state,buffer:Object.keys(a.buffers),levels:a.levels,voice:a.hasSpeech()?.name,loops:Object.keys(a.loops),listening:a.listening,activeSounds:a.sources?.size,shots:a.shotCount,speaking:a.speech?.speaking}})
 add('mix',await audio());await esc();await click('#play');await page.waitForTimeout(1340);add('mix-playing',await audio());await press('m');add('muted',await audio());await click('#play')
 await act('home');await click('#settings');await snap('prefs');await act('guide');await snap('guide');await esc()
 await click('#settings')
 for(const i of [0,1,2,3,-1]){await act('quality',i);add('quality-'+i,await page.evaluate(()=>[jutland.quality,jutland.level,jutland.sea.ratio]))}
 for(const i of ['stats','captions','slow']){await act('switch',i)}
 await act('comment','subtitle');await esc();await snap('subtitle-on')
 await click('#settings');await act('comment','off');await esc();await snap('subtitle-off')
 await click('#settings');await act('comment','panel');await act('switch','captions');await esc();await snap('panel')
 await click('#speed');await snap('speed-options');await esc()
 for(const n of [.25,.5,1,5,15,30,60,120,300,600,1800,'guide']){await click('#speed');await act('rate',n);await log('setRate-'+n)}
 await click('#speed');await act('rate',60);await jump(59154);await click('#play');await page.waitForTimeout(725);await click('#play');await log('slow-motion');add('slow-check',await page.evaluate(()=>[jutland.rate,jutland.slow,jutland.speed]))
 await click('#settings');await act('switch','slow');await act('switch','stats');await esc()
 await act('home');await click('#hour');await page.locator('#dateForm [name=date]').selectOption('-1');await page.locator('#dateForm [name=hour]').fill('10:00:27');await click('#dateForm button');await snap('invalid-time');await esc()
 for(const t of [-22800,1,59162,92700,129600]){await jump(t);await log('time-'+t)}
 await click('#back');await log('back');await click('#forward');await log('forward');await click('#previous');await log('prev');await click('#next');await log('next')
 await act('home');await click('#chapters');await snap('chapter-menu');await act('begin');await snap('prologue-start');await click('#play')
 await act('home');await click('#view');await snap('view-menu');await esc()
 for(const m of ['aerial','follow','bridge','sea','free','strategy','tactical','command','director']){await mode(m);await snap('view-'+m)}
 await drag(845,463,987,543);await snap('takeover');await click('#recover');await log('restored')
 await click('#enhance');await snap('enhance');await click('#real');await log('real')
 await click('#layers');await snap('layer-menu')
 for(const n of await page.locator('#popup [data-layer]').evaluateAll(a=>a.map(e=>e.dataset.layer))){const el=page.locator('#popup label:has([data-layer='+n+'])');await el.click();add('layer-'+n,await page.evaluate(k=>[jutland.layers[k],jutland.enhanced],n));if(!await el.locator('input').isChecked())await el.click()}
 await esc();await snap('all-layers');await click('#layers');await act('defaults');await esc();await click('#real')
 await click('#nav-map');await snap('map-default');await click('#zoomIn');await snap('map-zoom-in');await click('#zoomOut');await drag(891,467,815,523);await snap('map-pan');await click('#recenter');await snap('map-reset')
 const pos=await page.evaluate(()=>jutland.chart.taps.find(t=>t[3]==='lion'));await page.mouse.move(pos[0],pos[1]);await snap('map-hover');await page.mouse.click(pos[0],pos[1]);await snap('map-click');await esc()
 await act('mode','strategy','#mapModes');await act('mode','tactical','#mapModes');await act('mode','command','#mapModes')
 for(const k of await page.locator('#commandBar button').evaluateAll(a=>a.map(e=>e.dataset.key))){await act('commander',k);await snap('command-'+k);await click('#notes');await snap('intel-'+k);await esc()}
 await act('commander','jellicoe');await click('#nav-archive');await act('inspect','lutzow','#sheet');await snap('opponent-in-command');await click('#dismiss')
 await click('#nav-film');await page.mouse.move(967,654);await snap('ship-hover');await page.mouse.click(967,654);await snap('ship-click');await esc()
 await act('home');await press('c');await press('Tab');add('tab-from-chapter',await page.evaluate(()=>[document.activeElement.id,document.activeElement.outerHTML.slice(0,180)]));await esc()
 await click('#settings');await act('quality',1);await press('Tab');add('settings-tab',await page.evaluate(()=>[document.activeElement.id,document.activeElement.outerHTML.slice(0,180)]));await esc()
 await act('home');await press('ArrowRight');await log('arrow');await press('Shift+ArrowRight');await log('shift-arrow');await press('Home');await log('home');await press('End');await log('end')
})
