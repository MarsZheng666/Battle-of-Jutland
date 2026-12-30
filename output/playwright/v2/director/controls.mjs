import {page,browser,record,shot,press,click,frame,wait,state,seek,drag,inspect} from './session.mjs'
const act=(k,v)=>'[data-act="'+k+'"]'+(v!=null?'[data-key="'+v+'"]':'')
const go=async(m)=>{await click('#view');await click('#popup '+act('mode',m));if((await inspect()).mode!==m)throw new Error('mode mismatch '+m)}
const toggle=async k=>{await page.locator('#popup label').filter({has:page.locator('input[data-layer="'+k+'"]')}).click();await frame()}
const dump=async tag=>{const m=await page.evaluate(()=>{const a=window.jutland;return {tag:a.archive.type,buttons:[...document.querySelectorAll('#sheet button')].map(n=>[n.dataset.act,n.dataset.key]).slice(0,30),text:document.querySelector('#sheet').innerText.slice(0,3500),paths:a.chart.plotted,labels:a.chart.labels,command:a.commander}});record(tag,m);console.log(tag,m.paths,m.labels.length,m.tag,m.buttons.slice(0,4))}
const test=async(tag,f)=>{try{await f();console.log(tag,'success')}catch(e){console.log(tag,String(e).slice(0,380));record('failure '+tag,String(e));await shot('error-'+tag);for(let i=0;i<3;i++)await press('Escape');if((await inspect()).running)await click('#play');await click('[data-act=home]')}}
try{
 await test('queen',async()=>{
   await seek(59220);await page.mouse.move(1045,727);await wait(300);await shot('68-whoship')
   record('idProbe',await page.evaluate(()=>{let a=window.jutland;return {focus:a.focus.id,hover:a.hover,target:a.hit(1045,727),note:document.querySelector('#popover').innerText,near:a.sim.ships.filter(b=>Math.hypot(b.state.x-a.focus.state.x,b.state.z-a.focus.state.z)<2200).map(b=>[b.id,b.state.x,b.state.z,b.state.visible])}}))
   await click('#enhance');await shot('69-queenlabels');await dump('queenLabels')
   await click('#real');await click('[data-act=home]')
 })
 await test('transport',async()=>{
   await click('#forward','forward');await click('#back','back');await click('#next','next');await click('#previous','previous')
   await click('#speed');await click(act('rate','1'),'realTime');await click('#speed');await click(act('rate','60'),'fast')
   await click('#speed');await click(act('rate','0.25'),'slow');await click('#speed');await click(act('rate','guide'),'guide')
   await click('#hour');await page.locator('#dateForm [name=date]').selectOption('1');await page.locator('#dateForm [name=hour]').fill('02:10:03');await click('#dateForm button','calendar')
   await click('#chapters');await click(act('chapter',5),'chapter');await shot('70-chapter');await click(act('event',38),'event')
   const r=await page.locator('#rail').boundingBox(),k=await page.locator('#scrubber').boundingBox()
   const x=k.x+k.width/2,y=r.y+r.height/2;record('railBox',{r,k,x,y})
   await drag(x,y,r.x+r.width*.83-x,0);await shot('71-scrub')
   await drag(r.x+r.width*.83,y,x-r.x-r.width*.83,0);await page.mouse.move(1530,135);await shot('72-back')
   await click('#chapters');await click(act('begin'));await wait(490);await click('#play','beginPause');await shot('73-start')
   await click(act('home'),'returned')
 })
 await test('modes',async()=>{
   for(const [i,m] of ['strategy','tactical','aerial','follow','bridge','sea','free','command','director'].entries()){
     await go(m)
     if(m==='tactical'){await click('#zoomIn');await click('#zoomOut');await drag(750,640,140,-140);await click('#recenter')}
     if(m==='free'){await drag(820,610,-245,-48);await page.keyboard.down('w');await wait(240);await page.keyboard.up('w')}
     if(m==='command'){const keys=await page.locator('#commandBar button').evaluateAll(nodes=>nodes.map(n=>n.dataset.key));for(const key of keys){await click(act('commander',key),'commander-'+key)};await dump('commander')}
     await shot((74+i)+'-'+m)
   }
   await click('#nav-map','navMap');await click('#nav-film','navFilm');await drag(1000,610,210,20);await click('#recover');await shot('83-restore')
 })
 await test('layers',async()=>{
   await click('#enhance');await seek(56886.2);await shot('84-shell');await dump('shellOn')
   await click('#layers');await toggle('shell');await press('Escape');await shot('85-off');await dump('shellOff')
   await seek(70163);await click('#nav-map');await shot('86-fish');await dump('fishOn')
   await click('#layers');await toggle('fish');await press('Escape');await shot('87-no-fish');await dump('fishOff')
   await click('#layers');const keys=await page.locator('#popup [data-layer]').evaluateAll(xx=>xx.map(x=>x.dataset.layer))
   for(const k of keys){await toggle(k)}
   record('layersChanged',await page.evaluate(()=>window.jutland.layers))
   await click(act('defaults'),'defaults');await press('Escape');await click('#nav-film');await click('#real');await click(act('home'))
 })
 await test('archives',async()=>{
   await click('#nav-archive');await dump('roster');await shot('88-roster')
   const input=page.locator('#sheet input[data-filter=q]');await input.fill('lion');await click('#sheet '+act('inspect','lion'));await wait(400);await shot('89-lion');await dump('lion')
   for(const key of ['side','top','three']){await click(act('stand',key));if(key==='side')await click(act('gauge'));if(key==='three'){const r=await page.locator('#modelView').boundingBox();await drag(r.x+r.width*.5,r.y+r.height*.5,100,-70)}await wait(170);await shot(({side:'90',top:'91',three:'92'})[key]+'-'+key)}
   await click('#sheet '+act('photo'));await shot('93-photo');await click(act('backSheet'));await click('#sheet '+act('follow'),'followFromArchive');await click('#recover')
   await click('#subject');await click('#sheet '+act('findShip'),'mapFromArchive');await click('#nav-film')
   await click('#notes');await dump('sourceNotes');await shot('94-notes');await click('#dismiss')
   await click('#copy '+act('inspect','lutzow'));await shot('95-opponent');await click('#dismiss')
 })
 await test('history',async()=>{
   await click('#nav-history');await dump('methods');await shot('96-method')
   for(const k of ['losses','sources','data','method']){await click(act('historyTab',k));await dump('history-'+k)}
   await click('#dismiss')
   await seek(60000);await click('#copy '+act('officer'));await shot('97-officer');await click(act('pointOfView'),'officerPOV');await click('#nav-film')
 })
 await test('settings',async()=>{
   await click(act('home'));await click('#settings')
   for(const k of [0,1,2,3,-1])await click(act('quality',k),'quality-'+k)
   for(const k of ['slow','captions','stats'])await click(act('switch',k))
   record('switches',await page.evaluate(()=>{const a=window.jutland;return {slow:a.slow,stats:a.stats,captions:a.captions}}))
   await click(act('comment','off'),'noComment');await click(act('comment','subtitle'));await press('Escape');await shot('98-subtitle')
   await click('#clean');await wait(2880);await shot('99-pure');await page.mouse.move(710,540);await click('#return','returnedUI')
   await click('#settings');await click(act('comment','panel'));await click(act('guide'));await shot('100-guide');await click('#dismiss')
   await click('#fullscreen');await wait(500);record('full',await page.evaluate(()=>!!document.fullscreenElement));await press('f');await wait(400);record('exitFull',await page.evaluate(()=>!!document.fullscreenElement))
   await click('#sound');for(const k of ['music','ambient','action','voice'])await page.locator('input[data-fader='+k+']').fill('32')
   record('audioLevels',await page.evaluate(()=>window.jutland.audio.levels));await click(act('mute'),'muted');await click(act('mute'),'audible');await press('Escape')
 })
}finally{await browser.close()}
