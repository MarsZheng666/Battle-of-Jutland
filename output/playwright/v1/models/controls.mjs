export async function run({p,init,save,shot,state,click,settle,drag}){
 let acts=[],times=[];
 async function test(name,f){try{await f();acts.push([name,await state()])}catch(e){acts.push([name,String(e)]);await p.keyboard.press('Escape');await p.keyboard.press('Escape')};save('controls',{acts,times})}
 const nav=(i)=>p.evaluate(id=>{let a=jutland;a.seek(a.db.chron[id].time);},i).then(settle);
 const sample=async(ms)=>p.evaluate(ms=>new Promise(res=>{let first=performance.now(),last=first,a=[],t=jutland.t;let f=now=>{if(now>last)a.push(now-last);last=now;if(now-first<ms)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);res({ms,frames:a.length,mean:1000*a.length/(now-first),p95:a[Math.floor(.95*a.length)],longest:a.at(-1),t,next:jutland.t,level:jutland.level,ratio:jutland.ratio,reported:jutland.fps})}};requestAnimationFrame(f)}),ms);
 const mode=async k=>{await click('view');await click('mode',k,'#popup ')};
 const speed=async k=>{await click('speed');await click('rate',k)};
 const close=async()=>click('close');
 const esc=async()=>{await p.keyboard.press('Escape');await settle()};
 p.setDefaultTimeout(3500);
 await test('perf1080',async()=>{await speed('1');await click('play');times.push(await sample(4500));await shot('opening-play');await click('play')});
 await test('sound',async()=>{await click('sound');await click('mute');for(let k of ['ambient','voice','music','action']){let n=p.locator('[data-fader='+k+']');await n.press('ArrowRight');await n.press('ArrowLeft')};await shot('mix');await esc();await click('play');await p.waitForTimeout(600);times.push(await p.evaluate(()=>({audio:jutland.audio.enabled,ctx:jutland.audio.ctx?.state,levels:jutland.audio.levels})));await click('play');await p.keyboard.press('m')});
 await test('transport',async()=>{for(const k of ['back','forward','next','previous']){await click(k);times.push([k,await state()])}await click('home');await click('calendar');await p.locator('#dateForm [name=date]').selectOption('0');await p.locator('#dateForm [name=hour]').fill('16:00:00');await p.locator('#dateForm button').click();await settle();await shot('hit-q')});
 await test('notes',async()=>{await click('notes');await shot('notes');await close()});
 for(let k of ['follow','bridge','sea','aerial','free','strategy','tactical','command','director'])await test(k,async()=>{await mode(k);if(k==='free'){await drag(600,630,780,730);await p.mouse.wheel(0,231);await p.keyboard.down('w');await p.waitForTimeout(230);await p.keyboard.up('w')}if(k==='tactical')for(let i of ['zoomIn','zoomOut','recenter'])await click(i);if(k==='command'){for(let e of await p.locator('#commandBar button').all())await e.click()}await shot('mode-'+k)});
 await test('enhance',async()=>{await click('enhance');await click('layers');for(let n of await p.locator('#popup .gridCheck label').all())await n.click();await shot('all-layers');await click('defaults');await esc();await click('real')});
 await test('setting',async()=>{await click('settings');for(let l of ['0','1','2','3','-1']){await click('quality',l);times.push([l,await state()])}for(let e of ['subtitle','off','panel'])await click('comment',e);for(let e of ['stats','slow','captions'])await click('switch',e);await shot('setting');await click('guide');await shot('guide');await close()});
 await test('viewing',async()=>{await click('clean');await shot('clean');await esc();await click('fullscreen');await p.waitForTimeout(360);times.push(['fullscreen',await p.evaluate(()=>!!document.fullscreenElement)]);await click('fullscreen');await p.waitForTimeout(200)});
 await test('rate+chapter',async()=>{for(let k of ['0.25','0.5','1','5','15','30','60','120','300','600','1800','guide'])await speed(k);await click('chapters');await click('chapter','9');await shot('chapters');await click('event','43');await shot('event43');await click('chapters');await click('begin');await p.waitForTimeout(450);await click('play');await shot('intro')});
 await test('history',async()=>{await click('history');for(let k of ['method','losses','sources','data']){await click('historyTab',k);await shot('history-'+k,'#sheet .paper')}await close()});
 await test('archive',async()=>{await click('home');await click('subject');await click('photo');await shot('photo');await click('backSheet');await click('findShip');await shot('map-pin');await click('archive');for(let e of await p.locator('select[data-filter]').all()){await e.selectOption({index:1})}await click('resetFilter');await p.locator('[data-filter=q]').fill('铁公爵');await click('inspect','ironduke');await click('follow');await shot('follow-duke');await click('subject');await p.locator('#sheet [data-act=locate]').first().click();await settle()});
 await test('rail',async()=>{await click('home');const b=await p.locator('#rail').boundingBox();let y=b.y+.42*b.height,x=r=>b.x+b.width*r;const probe=async()=>p.evaluate(()=>{const v=jutland.sim.byId.queenmary.state;return {t:jutland.t,x:v.x,z:v.z,pitch:v.pitch,roll:v.roll,sink:v.sink,lost:v.lost,sky:jutland.sim.weather.period}});for(let [i,j] of [[.238,.343],[.343,.843],[.843,.111],[.111,.343]]){await drag(x(i),y,x(j),y);times.push(await probe());await shot('rail-'+Math.floor(i*100))}});
 await test('film',async()=>{await click('map');await click('film');await click('home');await drag(530,563,799,456);times.push(['manual',await state()]);await click('film',undefined,'#statusRow ');times.push(['restored',await state()])});
 await test('event seq',async()=>{await click('home');await speed('15');await click('settings');await click('switch','slow');await esc();
 for(let [id,duration] of [[20,88],[24,75],[43,109],[44,179],[57,24],[63,27],[72,36]]){
   await nav(id);await shot('ev'+id+'-0');await click('play');let baseline=init.events[id][1];
   for(let offset of [3,Math.ceil(duration*.44),duration]){await p.waitForFunction(t=>jutland.t>t,baseline+offset,{timeout:25000});await shot('ev'+id+'-'+offset)}
   await click('play');times.push(['end'+id,await state()]);save('controls',{acts,times});
 }
 });
 await test('end',async()=>{for(let n of [12,22,27,36,39,51,53,68,70,74,80]){await nav(n);await shot('ev'+n+'-0')}});
}
