import {browser,logs,save,ready,info,waitFrame,snapshot,state,start} from './common.mjs'
const r={}
const cases=[
 ['webgl-disabled',null,null,['--disable-webgl']],
 ['context-lost'],
 ['texture-missing','**/textures/hull.webp'],
 ['audio-missing','**/audio/heavy.mp3'],
 ['photo-missing','**/history/*'],
 ['db-missing','**/data/battle.json'],
 ['track-corrupt','**/data/tracks.bin','short'],
 ['script-missing','**/assets/index-*.js'],
 ['map-intent',null,null,[],'&chartOnly=1'],
 ['params',null,null,[],'&t=1000000&ship=__proto__&event=oops&view=invalid&speed=-1'],
 ['touch',null,null,[],'',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}],
 ['screens']
]
const normal=await browser()
for(const [key,pattern,action,flags,params='',options={viewport:{width:1366,height:768}}]of cases){
 const b=flags?.length?await browser('chrome',flags):normal,p=await b.newPage(options)
 const s=r[key]={};logs(p,s)
 const take=async(tag='')=>{await p.waitForTimeout(320);await snapshot(p,'fault-'+key+tag)}
 const now=async()=>({ ...await state(p),filmDisabled:await p.locator('#nav-film').isDisabled(),webgl:await p.evaluate(()=>!!jutland.sea),fallback:await p.locator('#modelView svg').count(),notice:await p.locator('#message').textContent()})
 try{
  if(pattern)await p.route(pattern,route=>action==='short'?route.fulfill({status:200,body:Buffer.from([1,2,3,4])}):route.fulfill({status:404,body:'qa-missing-file'}))
  if(['db-missing','track-corrupt','script-missing'].includes(key)){
    await p.goto(start);await p.waitForTimeout(2500);s.loading=await p.locator('#loading').innerText();s.retry=await p.locator('#loading a').count();await take()
    if(s.retry){await p.unroute(pattern);await p.locator('#loading a').click();await p.waitForSelector('body[data-ready="true"]',{state:'attached',timeout:10000});s.recovered=await now()}
  }else{
    s.ready=await ready(p,params);await p.waitForSelector('#loading',{state:'detached'})
    s.initial=await now()
    if(['webgl-disabled','texture-missing','map-intent'].includes(key)){
       await p.locator('#play').click();await take();s.map=await now();await p.locator('#subject').click();await take('-model');s.model=await now()
    }else if(key==='context-lost'){
       await p.locator('#play').click()
       s.ext=await p.evaluate(()=>{window.__qaLost=jutland.sea.renderer.getContext().getExtension('WEBGL_lose_context');if(!window.__qaLost)return false;__qaLost.loseContext();return true})
       if(s.ext){await p.waitForFunction(()=>!jutland.sea);await take();s.lost=await now();await p.evaluate(()=>__qaLost.restoreContext());await p.waitForFunction(()=>!!jutland.sea,null,{timeout:9500});await p.locator('#nav-film').click();await p.locator('#play').click();await p.waitForTimeout(600);s.restored=await now();await take('-restored')}
    }else if(key==='audio-missing'){
       await p.locator('#play').click();await take();s.sound=await now();await p.locator('#sound').click();await take('-mix')
    }else if(key==='photo-missing'){
       await p.locator('#subject').click();await take();s.img=await p.locator('#sheet .gallery img').evaluate(e=>[e.src,e.complete,e.naturalWidth,e.alt]);s.photo=await now()
    }else if(key==='touch'){
       await take();await p.locator('#play').tap();await p.waitForTimeout(480);s.player=await now();await p.locator('#play').tap();await p.locator('#chapters').tap();await take('-chapters');await p.locator('[data-act=chapter][data-key="5"]').tap();await p.locator('[data-act=event][data-key="24"]').tap();await take('-jump');s.jump=await now();await p.locator('#subject').tap();await take('-sheet')
    }else if(key==='screens'){
       s.layout=[]
       for(const [width,height]of [[1280,720],[1024,768],[3440,1440],[1920,1200],[844,390],[667,375],[390,844],[360,740],[320,568]]){
          await p.setViewportSize({width,height});await waitFrame(p,3);await take('-'+width);s.layout.push(await p.evaluate(()=>{
             const elements=Array.from(document.querySelectorAll('header button,#transport button,#statusRow button')).filter(el=>el.offsetWidth&&el.offsetHeight)
             const labels=elements.map(el=>{const q=el.getBoundingClientRect(),x=q.left+q.width*.5,y=q.top+q.height*.5;return{id:el.id||el.className,covered:!el.contains(document.elementFromPoint(x,y)),outside:q.x<0||q.y<0||q.right>innerWidth||q.bottom>innerHeight,title:el.innerText||el.getAttribute('aria-label')||el.title}})
             return{width:innerWidth,height:innerHeight,bad:labels.filter(t=>t.covered||t.outside),unlabelled:labels.filter(t=>!t.title).map(t=>t.id),rail:document.getElementById('rail').getBoundingClientRect().width}
          }))
       }
    }else await take()
  }
  console.log(key,s.initial?.notice||s.loading||'ok')
 }catch(e){console.error(key,e.message);s.error=e.message}finally{save('failure',r);await p.close();if(b!==normal)await b.close()}
}
await normal.close()
