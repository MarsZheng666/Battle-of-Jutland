import {open,save} from './base.mjs'
const {page:p,browser,failures,messages,env,frame,watch,snap,click,press,drag,seek}=await open({w:1536,h:864})
const checks=[]
const log=async (name,out={})=>{let s=await snap();checks.push({name,...s,out});save('controls',{checks,env,failures,messages});console.log(name,s.t,s.mode,s.ship,s.play,s.panel||s.control||'',JSON.stringify(out).slice(0,145))}
const cmd=(act,key,scope='#popup')=>click(scope+' [data-act="'+act+'"]'+(key!=null?'[data-key="'+key+'"]':''))
const keys=(act,scope='#popup')=>p.locator(scope+' [data-act="'+act+'"]').evaluateAll(bs=>bs.map(b=>b.dataset.key))
const ui=()=>p.evaluate(()=>Object.fromEntries(['number','headline','interval','copy','subject','hour','day','message','shipSpeed','fps','meteo','orders','subtitle'].map(id=>[id,document.getElementById(id)?.innerText])))
try{
 await log('start',await ui())
 for(const b of ['#forward','#back','#previous','#next']){await click(b);await log(b)}
 for(const k of ['End','Home','ArrowRight','Shift+ArrowLeft',']','[']){await press(k);await log(k,{label:await p.locator('#play').getAttribute('title')})}
 await click('#play');await p.waitForTimeout(280);await log('play');await click('#play');await log('pause')
 await click('[data-act=home]');await log('home')
 await click('#speed');const rates=await keys('rate')
 for(const [i,k]of rates.entries()){if(i)await click('#speed');await cmd('rate',k);await log('rate '+k)}
 await click('#hour')
 const time=async(d,h)=>{await p.locator('select[name=date]').selectOption(d);await p.locator('input[name=hour]').fill(h);await click('#dateForm button');await log('input '+d+' '+h,await ui())}
 await time('-1','16:00:00');await time('0','23:59:59')
 await click('#forward');await log('cross',await ui());await click('#back')
 await click('#hour');await time('0','16:26:45')
 await click('#speed');await cmd('rate',1)
 const r=await p.locator('#rail').boundingBox(),y=r.y+r.height*.5
 await drag(r.x+r.width*.34,y,r.x+r.width*.90,y);await log('paused drag')
 await click('#play');await drag(r.x+r.width*.90,y,r.x+r.width*.27,y);await log('running drag');await click('#play')
 await click('#chapters');const chapters=await keys('chapter')
 for(const c of chapters){await cmd('chapter',c);await log('chapter '+c,{events:await keys('event')})}
 await cmd('chapter',2);await cmd('event',21);await log('chapter21',await ui());await watch('chapter21')
 await click('#previous');await log('chapter20',await ui());await watch('chapter20')
 await click('#chapters');await cmd('begin');await log('begin');await click('#play')
 await click('[data-act=home]')
 await click('#view');const modes=await keys('mode')
 for(const [i,k]of modes.entries()){
   if(i)await click('#view');await cmd('mode',k);await log('view '+k,{aria:await p.locator('#rail').getAttribute('aria-valuetext')});await watch('view-'+k)
   if(k==='tactical'){for(const z of ['zoomIn','zoomOut','recenter']){await click('#'+z);await log(z,await p.evaluate(()=>({z:jutland.chart.z})))}await drag(782,410,730,505);await click('#recenter')}
   if(k==='free'){await p.keyboard.down('w');await p.waitForTimeout(280);await p.keyboard.up('w');await log('W');await drag(712,459,1002,516);await log('pan')}
 }
 const commanders=await keys('commander','#commandBar')
 for(const c of commanders){await cmd('commander',c,'#commandBar');await log('command '+c,await ui())}
 await click('#notes');await log('intelligence',(await p.locator('#sheet').innerText()).slice(0,270));await click('#dismiss')
 await click('#nav-history');await log('history guarded',await p.locator('#sheet').innerText());await cmd('fullHistory',null,'#sheet')
 const tabs=await keys('historyTab','#sheet')
 for(const tab of tabs){await cmd('historyTab',tab,'#sheet');if(tab==='sources')await p.locator('#queryRefs').fill('FGB');await log('history '+tab,(await p.locator('#sheet').innerText()).slice(0,330))}
 await click('#dismiss');await click('#nav-map');await cmd('mode','strategy','#mapModes');await cmd('mode','tactical','#mapModes');await click('#nav-film');await log('film')
 await click('#enhance');await watch('enhance');await click('#layers')
 const layers=await p.locator('#popup input').evaluateAll(bs=>bs.map(b=>b.dataset.layer))
 for(const k of layers){await p.locator('[data-layer='+k+']').click({force:true});await frame()}
 await log('layers toggled',await p.evaluate(()=>jutland.layers));await cmd('defaults');await log('layers defaults',await p.evaluate(()=>jutland.layers))
 await press('Escape');await click('#real')
 await click('#settings')
 for(const group of ['quality','comment','switch'])for(const k of await keys(group)){await cmd(group,k);await log(group+' '+k,await ui())}
 await cmd('quality',-1);await cmd('comment','panel');await cmd('guide');await log('guide',(await p.locator('#sheet').innerText()).slice(0,330));await click('#dismiss')
 await click('#fullscreen');await log('fullscreen',await p.evaluate(()=>!!document.fullscreenElement));await click('#fullscreen')
 await click('#clean');await log('clean',await p.evaluate(()=>document.body.className));await watch('clean');await press('h');await log('back',await p.evaluate(()=>document.body.className))
 await click('#sound')
 for(const k of ['music','ambient','action','voice']){await p.locator('[data-fader='+k+']').focus();await press('ArrowRight')}
 await log('faders',await p.evaluate(()=>({levels:jutland.audio.levels,enabled:jutland.audio.enabled})))
 await cmd('mute');await log('mute',await p.evaluate(()=>jutland.audio.enabled));await cmd('mute');await press('Escape')
 await seek(56883);await click('#speed');await cmd('rate',1);await click('#play')
 await p.waitForTimeout(2250)
 await log('audio',await p.evaluate(()=>{const a=jutland.audio;return {buffers:Object.keys(a.buffers),loops:Object.keys(a.loops),enabled:a.enabled,voices:a.hasSpeech()?.name,shots:a.shotCount,ctx:a.ctx?.state,gain:a.out?.gain.value,sources:a.sources?.size}}))
 await click('#notes');await log('notes pauses',await p.locator('#sheet').innerText());await click('#dismiss');await log('close resumes');await click('#play')
 await click('#nav-archive')
 const total=()=>p.locator('#count').innerText();await log('catalog',await total())
 for(const [k,v]of [['fleet','GB'],['fleet','DE'],['type','BB'],['outcome','lost'],['outcome','photo']]){await p.locator('[data-filter='+k+']').selectOption(v);await log('filter '+v,await total())}
 await cmd('resetFilter',null,'.paper .filters')
 const search=p.locator('input[data-filter=q]')
 for(const q of ['zzzzzz','lutzow','狮号','Chatfield','玛丽女王']){await search.fill(q);await log('search '+q,await total())}
 await click('.vesselRow[data-key=queenmary]');await log('open queen')
 for(const k of ['side','top','three']){await cmd('stand',k,'#sheet');if(k==='side')await cmd('gauge',null,'#sheet');await watch('queen-'+k)}
 const v=await p.locator('#modelView').boundingBox();await drag(v.x+v.width*.37,v.y+v.height*.5,v.x+v.width*.7,v.y+v.height*.63);await watch('queen-rotated')
 await cmd('photo',null,'#sheet');await log('photo');await press('Escape')
 for(const k of await keys('folio','#sheet')){await cmd('folio',k,'#sheet');await log('folio '+k,await p.locator('.folio [aria-current=true]').innerText())}
 await cmd('folio','current','#sheet');await cmd('follow','queenmary','#sheet');await log('follow queen')
 await click('#chapters');await cmd('chapter',12);await press('Escape');await log('follow after loss',await ui());await watch('follow-after-loss')
 await click('#nav-film');await log('back to director',await ui())
}catch(e){console.log('ERROR',e.message);await watch('controls-blocker');save('controls-error',{error:e.stack,body:(await p.locator('body').innerText()).slice(0,1800),failures,messages})}finally{await browser.close()}
