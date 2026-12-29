import {browser,logs,save,ready,info,waitFrame,snapshot,state} from './common.mjs'
const b=await browser(),p=await b.newPage({viewport:{width:1920,height:1080}})
const r={nodes:{},errors:[]}; logs(p,r)
const $=s=>p.locator(s),btn=(name,k)=>'[data-act="'+name+'"]'+(k===undefined?'':'[data-key="'+k+'"]'),click=async s=>{$(s);await $(s).first().click({timeout:2400});await waitFrame(p)},action=(act,k)=>click(btn(act,k)),esc=()=>p.keyboard.press('Escape'),sleep=n=>p.waitForTimeout(n)
const test=async(name,f)=>{
 try{await f();console.log(name,'done')}catch(e){console.error('FAIL',name,e.message);r.errors.push({name,error:e.message,state:await state(p)});await snapshot(p,'fail-'+name);await esc();await esc();await p.evaluate(()=>{const j=jutland;j.archive.close(false);j.popup('');j.action('home');j.clean=false;j.refresh()})}
 save('interact',r)
}
const note=async(k,s=false,x={})=>{r.nodes[k]={...await state(p),...x};if(s)await snapshot(p,'ui-'+k)}
const modes=async k=>{await click('#view');await click('#popup '+btn('mode',k))}
const rate=async k=>{await click('#speed');await action('rate',k)}
const clock=async(dt,t)=>{await click('#hour');await $('#dateForm select').selectOption(dt);await $('#dateForm input').fill(t);await click('#dateForm button')}
const drag=async(x,y,X,Y,n=7)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(X,Y,{steps:n});await p.mouse.up();await waitFrame(p)}
try{
 r.ready=await ready(p);r.info=await info(p);await p.waitForSelector('#loading',{state:'detached'});await note('open',true)
 await test('transport',async()=>{
   for(const k of ['forward','back','previous','next']){await click('#'+k);await note(k)}
   for(const k of ['guide',0.25,.5,1,5,15,30,60,120,300,600,1800]){await rate(k);await note('rate'+k)}
   await rate(1);await click('#play');await sleep(1200);await note('playing',true);await click('#play');await note('paused')
   await clock('-1','17:39:59');await note('range',true);await esc()
   await clock('1','00:00:12');await note('day2',true)
   await p.keyboard.press('Shift+ArrowLeft');await waitFrame(p);await note('day1')
   await action('home');await note('home')
 })
 await test('views',async()=>{
   for(const k of ['strategy','tactical','aerial','follow','bridge','sea','free','command','director']){
     await modes(k);await note('mode-'+k,true)
     if(k==='tactical'){
       await drag(800,520,993,674);await click('#zoomIn');await note('zoom',true);await click('#zoomOut');await click('#recenter')
       await note('recenter',false,{chart:await p.evaluate(()=>({manual:jutland.chart.manual,zoomed:jutland.chart.zoomed}))})
       const [x,y]=await p.evaluate(()=>[jutland.chart.ax,jutland.chart.ay]);await p.mouse.click(x,y);await waitFrame(p);await note('map-picked',false,{id:await p.evaluate(()=>jutland.archive.id)});await esc()
     }
     if(k==='free'){await p.keyboard.down('w');await sleep(250);await p.keyboard.up('w');await p.mouse.wheel(0,-116);await drag(1020,441,1215,564);await note('free-shift',true);await click('#recover');await note('recovered')}
     if(k==='command'){
       const keys=await $('[data-act=commander]').evaluateAll(ls=>ls.map(n=>n.dataset.key))
       for(const key of keys){
          await action('commander',key)
          await note('cmd-'+key,key===keys.at(-1),await p.evaluate(()=>({cmd:jutland.commander,now:jutland.t,latest:jutland.command.latest.t,enemyTaps:jutland.chart.taps.filter(u=>jutland.sim.byId[u[3]].fleet!==jutland.command.fleet).length})))
       }
       await click('#notes');await note('intel',true);await esc();await click('#nav-archive')
       await $('[data-filter=q]').fill('lion');await action('inspect','lion')
       await note('cmd-enemy-details',true,{details:await $('.sailData').innerText()});await click('#dismiss')
     }
   }
   await action('home');await drag(880,553,1080,600);await note('takeover',true);await p.keyboard.press('d');await waitFrame(p);await note('restoreD')
 })
 await test('layers',async()=>{
   await click('#nav-map');await click('#layers')
   const keys=await $('[data-layer]').evaluateAll(ls=>ls.map(n=>n.dataset.layer))
   r.layers={}
   for(const k of keys){
      const n=$('[data-layer="'+k+'"]')
      const before=await n.isChecked()
      await n.locator('..').click();await waitFrame(p)
      r.layers[k]={before,after:await n.isChecked(),app:await p.evaluate(k=>jutland.layers[k],k)}
      if(before)await n.locator('..').click()
   }
   await esc();await note('all-layers',true);await click('#layers');await action('defaults');await note('layers-reset',true,{layers:await p.evaluate(()=>jutland.layers)});await esc()
   await click('#nav-film');await click('#enhance');await note('enhanced',true,{on:await p.evaluate(()=>jutland.enhanced)})
   await click('#real');await note('real',false,{on:await p.evaluate(()=>jutland.enhanced)})
 })
 await test('settings',async()=>{
   await click('#settings')
   for(const k of [0,1,2,3,-1]){await action('quality',k);await note('q'+k)}
   for(const k of ['subtitle','off','panel']){await action('comment',k);await note('comment-'+k,k==='subtitle',{narrative:await $('#narrative').isVisible(),subtitle:await $('#subtitle').isVisible()})}
   for(const k of ['stats','captions','slow']){await action('switch',k);await note('sw-'+k,false,{enabled:await p.evaluate(k=>jutland[k],k)})}
   await note('settings',true)
   await action('guide');await note('guide',true);await action('begin');await sleep(550);await note('begin',true);await click('#play')
   await rate(15);await clock('0','16:01:56');await click('#play');await sleep(1250);await note('slow',true,{rate:await p.evaluate(()=>jutland.rate)});await click('#play')
   await action('home');await click('#clean');await sleep(400);await note('clean',true,{pure:await p.evaluate(()=>jutland.clean)});await p.mouse.move(705,723);await click('#return');await note('return')
   await click('#fullscreen');await sleep(380);await note('full',false,{full:await p.evaluate(()=>!!document.fullscreenElement)})
   await click('#fullscreen');await sleep(300);await note('exitFull',false,{full:await p.evaluate(()=>!!document.fullscreenElement)})
 })
 await test('audio',async()=>{
   await action('home');await rate(1);await click('#sound')
   await note('sound',true,{voice:await p.evaluate(()=>jutland.audio.hasSpeech()?.name||'unavailable')})
   await action('mute');await note('mute')
   for(const [i,k] of ['music','ambient','action','voice'].entries()){
     const s=$('[data-fader='+k+']');await s.focus();await s.press('Home');for(let j=0;j<i+1;j++)await s.press('PageUp')
   }
   await esc();await click('#play');await sleep(2350);await note('audio-check',false,await p.evaluate(()=>{const a=jutland.audio;return{volumes:a.levels,ctx:a.ctx?.state,ready:a.listening,shots:a.shotCount,running:a.running,utterance:!!a.utterance,sources:a.sources.size,mixes:Object.fromEntries(Object.entries(a.live).map(([k,v])=>[k,v.gain.value])),buffers:Object.fromEntries(Object.entries(a.buffers).map(([k,v])=>[k,v.duration]))}}));await click('#play')
   await p.keyboard.press('m');await waitFrame(p);await note('audio-off')
 })
 await test('history',async()=>{
   await action('home');await click('#notes');await note('notes',true,{citations:await $('.cites a').count()});await action('inspect','lion');await note('notes-inspect');await action('backSheet');await note('notes-back');await click('#dismiss')
   await click('#nav-history')
   for(const key of ['method','losses','sources','data']){
      await action('historyTab',key);await note('history-'+key,true,{citations:await $('.cites a').count(),downloads:await $('.download').count(),lost:await $('.jump').count()})
      if(key==='sources'){await $('#queryRefs').fill('xyznotexists');r.nodes['history-sources'].filter=await $('.cites a:visible').count();await $('#queryRefs').fill('')}
   }
   r.downloads=[]
   for(const url of await $('.download').evaluateAll(l=>l.map(n=>n.href))){const resp=await p.request.get(url);r.downloads.push([url,resp.status(),(await resp.body()).length])}
   await esc()
 })
 await test('archive',async()=>{
   await action('home');await click('#nav-archive');await action('resetFilter');await note('catalog',true,{count:await $('.vesselRow').count()})
   for(const [key,v]of [['fleet','GB'],['fleet','DE'],['outcome','lost'],['outcome','photo'],['type','BB']]){
      await action('resetFilter');await $('#filter'+key[0].toUpperCase()+key.slice(1)).selectOption(v);await note('filter-'+v,false,{count:await $('.vesselRow').count()})
   }
   await action('resetFilter')
   for(const q of ['queen mary','狮号','lutzow','xxxyyyzzz']){await $('[data-filter=q]').fill(q);await note('query-'+q,false,{count:await $('.vesselRow').count()})}
   await action('resetFilter');await $('[data-filter=q]').fill('lutzow');await action('inspect','lutzow')
   for(const v of ['three','side','top']){await action('stand',v);await note('lutzow-'+v,true,{stand:await p.evaluate(()=>jutland.archive.stand?.mode)})}
   await action('stand','three');const box=await $('#modelView').boundingBox();const x=box.x+box.width*.5,y=box.y+box.height*.5
   await drag(x,y,x+155,y+67);await p.mouse.wheel(0,-210);await sleep(120);await note('lutzow-zoom',true)
   await p.mouse.dblclick(x,y);await waitFrame(p);await note('stand-reset',false,{mag:await p.evaluate(()=>jutland.archive.stand?.mag)})
   if(await $('[data-act=photo]').count()){await action('photo');await note('photo',true,{imageWidth:await $('.bigPhoto figure img').evaluate(n=>n.naturalWidth)});await esc()}
   await action('follow','lutzow');await note('lutzow-follow',true);await click('#subject');await action('findShip','lutzow');await note('lutzow-find',true)
   await action('home');await p.mouse.click(1010,665);await waitFrame(p);await note('sea-picked',true,{id:await p.evaluate(()=>jutland.archive.id)});await esc()
 })
 await test('chapter-event',async()=>{
   await action('home');await click('#chapters');r.chapterClicks=[]
   for(let k=0;k<16;k++){await action('chapter',k);r.chapterClicks.push(await state(p))}
   await action('chapter',5);await note('chapter5',true);await action('event',24);await note('jumpQueen',true)
   await rate(1);await click('#play');await sleep(2200);await click('#play');await note('queenExplosion',true)
   await p.keyboard.press('End');await waitFrame(p);await note('end',true)
   await click('#notes');await note('end-losses',true);await esc()
   await click('#play');await sleep(650);await note('restarted');await click('#play')
 })
 await test('scrub',async()=>{
   await action('home');const rail=await $('#rail').boundingBox(),x=f=>rail.x+rail.width*f,y=rail.y+rail.height*.44
   for(const f of [.326,.89,.015,.326]){await drag(x(.45),y,x(f),y,13);await note('drag'+f+'-'+Object.keys(r.nodes).length,true)}
   await click('#play');await sleep(250);await drag(x(.4),y,x(.998),y,16);await note('drag-end-play',true)
   if((await state(p)).run)await click('#play')
   await action('home');await modes('follow');await clock('0','16:01:59');await note('follow-at-time')
   await click('#chapters');await action('chapter',9);await esc();await note('follow-chapter',true)
   await action('home');await click('#chapters');await action('chapter',5);await action('event',24);await modes('follow');await clock('0','16:26:30');await note('follow-after-sinking',true)
   await click('#subject');await action('locate','queenmary|59160');await note('locate-sunk',true)
 })
}finally{save('interact',r);await b.close()}
