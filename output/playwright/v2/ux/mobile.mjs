import {run,save} from './common.mjs'
await run('mobile',async({page,load,wait,record,shot,click,app,size,press,view})=>{
 await load()
 const tap=async(selector)=>{await page.locator(selector).first().tap();await wait(200)}
 const status=()=>{let a=jutland;let s=document.getElementById('subject'),r=s.getBoundingClientRect();let b=document.querySelector('#popup');let z=a.chart.z;let scale=Math.pow(10,Math.floor(Math.log10(115/z/1000)));let n=115/z/1000/scale;let km=scale*(n<1.55?1:n<3.5?2:n<7.5?5:10);return {size:[innerWidth,innerHeight,devicePixelRatio],ship:a.focus.id,mode:a.director.mode,archive:a.archive.type,pinned:a.director.handle?.id,t:a.t,run:a.running,sound:a.audio.enabled,comments:a.commentary,clean:a.clean,subject:[r.x,r.y,r.right,r.bottom],scale:a.mapping?[Math.max(22,innerWidth*.032),innerHeight-(innerHeight<660?145:195),km*1000*z]:null,menu:a.control,clip:b.hidden?null:[b.clientHeight,b.scrollHeight,b.clientWidth,b.scrollWidth],long:[...document.querySelectorAll('#sheet div,#sheet nav,#sheet section')].filter(el=>el.scrollWidth>el.clientWidth+4&&el.clientWidth>2).map(el=>[el.className,el.clientWidth,el.scrollWidth]),returnVisible:document.elementFromPoint(innerWidth/2,34)?.id}}
 const check=async label=>{record(label,await app(status));await shot(label,150)}
 await check('touch-start')
 await tap('#play');await wait(600);await check('touch-playing');await tap('#play');await tap('.wordmark')
 const cdp=await page.context().newCDPSession(page)
 const swipe=async(x,y,x2,y2)=>{const touch=async(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});await touch('touchStart',[{x,y}]);for(let i=1;i<=7;i++){await touch('touchMove',[{x:x+(x2-x)*i/7,y:y+(y2-y)*i/7}]);await wait(27)}await touch('touchEnd',[]);await wait(140)}
 await swipe(165,415,325,462);await check('touch-drag')
 await tap('#nav-film');await check('touch-recover')
 await tap('#clean');await wait(3000);await check('touch-clean');await page.touchscreen.tap(200,420);await check('touch-awake');await tap('#return')
 await tap('#chapters');await check('touch-chapters');await tap('.chapterList [data-key="5"]');await tap('.eventsList [data-key="38"]');await check('touch-explosion')
 const bar=await page.locator('#rail').boundingBox();await swipe(bar.x+.33*bar.width,bar.y+20,bar.x+bar.width*.78,bar.y+20);await check('touch-scrub')
 await tap('.wordmark');await tap('#nav-map');await check('touch-map')
 for(const [w,h] of [[375,667],[360,640],[320,568],[414,896],[430,932],[568,320],[667,375],[844,390],[915,412],[768,1024]]){
  await size(w,h);await check('touch-map-'+w)
 }
 await size(390,844)
 await tap('#layers');await check('touch-layers');await tap('label:has([data-layer=orders])');await page.touchscreen.tap(7,370);await check('touch-orders')
 await tap('#settings');await tap('[data-act=comment][data-key=subtitle]');await page.touchscreen.tap(7,370);await check('touch-subtitles-orders')
 await tap('#nav-film');await check('touch-subtitles-orders-film')
 await tap('#layers');await tap('[data-act=defaults]');await page.touchscreen.tap(7,370)
 await tap('#settings');await tap('[data-act=comment][data-key=panel]');await page.touchscreen.tap(7,370)
 await tap('#nav-archive');await check('touch-catalog');await page.locator('[data-filter=q]').fill('腓特烈大帝');await check('touch-search');await tap('.vesselRow');await check('touch-friedrich');await tap('[data-act=folio][data-key=battery]');await check('touch-battery');await tap('[data-act=folio][data-key=service]');await check('touch-service');await tap('#dismiss')
 await tap('#nav-history');await check('touch-history');await tap('[data-act=ranges]');await check('touch-ranges');await tap('#dismiss')
 await size(320,568);await tap('#layers');await check('touch-layers-320');await page.touchscreen.tap(5,233);await tap('#settings');await check('touch-settings-320');await page.touchscreen.tap(5,233);await tap('#hour');await check('touch-hour-320');await page.touchscreen.tap(5,233)
 await size(667,375);await tap('#layers');await check('touch-layers-667');await page.touchscreen.tap(5,233);await tap('#settings');await check('touch-settings-667');await page.touchscreen.tap(5,233);await tap('#subject');await check('touch-ship-667')
},{width:390,height:844},{isMobile:true,hasTouch:true,deviceScaleFactor:2})
