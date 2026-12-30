import {open,save,file,url} from './base.mjs'
import {chromium} from 'playwright'
const cases=[]
const note=(id,v)=>{cases.push({id,...v});save('compatibility',cases);console.log(id,JSON.stringify(v).slice(0,160))}
const inject=async(page,pattern,status=503,body='unavailable')=>page.route(pattern,r=>r.fulfill({status,body}))
for(const [id,opts]of [
 ['webgl-disabled',{channelArgs:['--disable-webgl']}],
 ['texture-missing',{setup:p=>inject(p,'**/textures/dusk.webp')}],
 ['audio-photo-missing',{setup:async p=>{await inject(p,'**/audio/heavy.mp3');await inject(p,'**/data/photos.json')}}],
 ['edge',{browserName:'msedge',extra:'&view=bridge&event=28'}],
 ['context-lost',{}]
]){
 let browser
 try{
  const c=await open({w:1366,h:768,...opts});browser=c.browser
  const {page:p,failures,messages,env,frame,watch,snap,click,press,drag,seek}=c
  const status=()=>p.evaluate(()=>({message:message.textContent,mode:jutland.director.mode,sea:!!jutland.sea,map:jutland.mapping,play:jutland.running,filmDisabled:document.getElementById('nav-film').disabled,t:jutland.t,webgl:!!document.createElement('canvas').getContext('webgl2'),stand:!!document.querySelector('#modelView canvas'),photos:jutland.sim.ships.filter(s=>!!s.photo).length}))
  const initial=await status();await watch(id+'-initial')
  await click('#play');await p.waitForTimeout(700)
  if(id==='context-lost'){
    await p.evaluate(()=>{window.testLose=jutland.sea.renderer.getContext().getExtension('WEBGL_lose_context');testLose.loseContext()})
    await p.waitForTimeout(520);const lost=await status();await watch('context-lost')
    await p.evaluate(()=>testLose.restoreContext());await p.waitForFunction(()=>!!jutland.sea);await frame();const restored=await status();await click('#nav-film');await frame()
    await watch('context-restored');note(id,{initial,lost,restored,back:await status(),env,failures,messages})
  }else{
    const live=await status();await click('#play');await click('#next');await click('#subject');await p.waitForTimeout(420)
    const archive=await status(),standDisabled=await p.locator('[data-act=stand]').first().isDisabled()
    await watch(id+'-detail');await click('#dismiss')
    note(id,{initial,live,archive,standDisabled,env,failures,messages})
  }
 }catch(e){note(id,{error:e.message})}finally{await browser?.close()}
}
const br=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
try{
 for(const [id,target,code,body]of [['tracks-503','**/data/tracks.bin',503,'unavailable'],['tracks-corrupt','**/data/tracks.bin',200,'bad-data'],['battle-invalid','**/data/battle.json',200,'{"ships":[]}']]){
  const p=await br.newPage({viewport:{width:1280,height:720}})
  await inject(p,target,code,body)
  await p.goto(url+'?inspect=1',{waitUntil:'domcontentloaded'})
  await p.waitForSelector('#loading a',{timeout:20000})
  await p.screenshot({path:file(id+'.jpg')})
  const text=await p.locator('#loading').innerText()
  await p.unroute(target)
  await p.locator('#loading a').click();await p.waitForSelector('[data-ready=true]',{timeout:30000})
  note(id,{text,restored:await p.locator('#hour').innerText(),url:p.url()});await p.close()
 }
}finally{await br.close()}
