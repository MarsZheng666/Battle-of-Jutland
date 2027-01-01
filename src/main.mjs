import './ui/exhibit.css'
import './ui/transport.css'
import './ui/archive.css'
import './ui/adapt.css'
import {stillVisible}from './sim/damage.mjs'
import {Campaign,titleOf,roles}from './sim/campaign.mjs'
import {Director,mapModes}from './sim/director.mjs'
import {NorthSea}from './scene/renderer.mjs'
import {loadTextures}from './scene/atmosphere.mjs'
import {Chart,defaultLayers,getCommand}from './ui/chart.mjs'
import {Sound}from './audio/sound.mjs'
import {shell,controls,information,menus,popPosition}from './ui/layout.mjs'
import {DisplayBounds}from './ui/bounds.mjs'
import {Timeline,speeds,nextRate}from './ui/timeline.mjs'
import {Archive}from './ui/archive.mjs'
import {$,ic,esc,dir,idButton}from './ui/shared.mjs'
import {clamp,days,gmt,lastWhere}from './sim/geo.mjs'
import {advance,slowRate}from './sim/time.mjs'
import {opening,viewOptions}from '../data/storyboard.mjs'
import {commanders,reports}from '../data/commands.mjs'

const preferenceKey='jutland.1916.preferences.2'
const setting=()=>{try{return JSON.parse(localStorage.getItem(preferenceKey)||'{}')||{}}catch{return {}}}
const levels=['低','中','高','极高']
const flip=(el,v)=>el.classList.toggle('active',v)
const tick=()=>new Promise(done=>requestAnimationFrame(done))
const params=new URLSearchParams(location.search)
const mapOnly=params.get('chartOnly')==='1'
const viewAllowed=(key)=>viewOptions.some(([id])=>id===key)
const describeBrowserError=e=>String(e?.message||e).slice(0,130)

class Exhibition{
 constructor(db,sim,land,maps,sea,problem){
    this.maps=maps;this.sea=sea
    this.sim=sim
    const pref=setting()
    this.notify=(s,d=2700,kind='')=>{
       clearTimeout(this.toast)
       const node=$('message')
       node.dataset.kind=kind;node.textContent=s;node.classList.add('show')
       this.toast=setTimeout(()=>node.classList.remove('show'),d)
    }
    this.audio=new Sound(sim,this.notify,pref.levels)
    this.director=new Director(sim)
    this.chart=new Chart($('chart'),sim,land)
    this.db=db
    this.t=opening;this.speed='guide';this.guideScale=1;this.running=false;this.slow=false
    this.timeline=new Timeline(this)
    this.bounds=new DisplayBounds(()=>this.refresh(false))
    this.archive=new Archive(this)
    this.commander='jellicoe'
    this.layers={...defaultLayers(),...pref.layers}
    this.quality=[-1,0,1,2,3].includes(pref.quality)?pref.quality:-1
    this.level=this.quality<0?2:this.quality
    this.commentary=['subtitle','panel','off'].includes(pref.commentary)?pref.commentary:'panel'
    this.stats=false;this.clean=false;this.enhanced=false;this.captions=false
    this.mapping=false;this.cues=null
    this.frameWanted=true;this.controlDirty=true;this.cut=true
    this.scrolling=false;this.control='';this.lastShot=''
    this.qualityClock=performance.now();this.cost=[];this.ratio=1;this.fps=0;this.rate=1
    this.startTime=0;this.pointers=new Map()
    this.configure()
    if(Object.keys(pref.levels||{}).some(k=>!Object.hasOwn(this.audio.levels,k)))this.save()
    if(!sea){
       if(!mapModes.has(this.director.mode))this.director.set('tactical',this.sim.event(this.t).ship)
       if(!mapOnly)this.notify((problem||'未能启动 WebGL 2')+'，已进入可交互海图模式。',8000)
    }else if(maps.degraded.length)this.notify(maps.degraded.join('、')+' 读取失败，已改用同一材质的低分辨率副本。',7200)
    this.resize()
    this.timeline.sync()
    this.bind()
    this.draw()
    this.last=performance.now()
    this.iterate=this.iterate.bind(this)
    requestAnimationFrame(this.iterate)
 }
 configure(){
   let t=params.get('t')
   if(t!==null&&Number.isFinite(+t))this.t=clamp(+t,this.db.start,this.db.end)
   const event=this.db.chron[Number(params.get('event')??-1)]
   if(event)this.t=event.time
   const mode=params.get('view'),id=params.get('ship')
   if(mode&&viewAllowed(mode)&&mode!=='free'){
      this.director.set(mode,this.sim.byId[id]?.id||this.sim.event(this.t).ship)
   }else if(this.sim.byId[id])this.director.set('follow',id)
   if(Object.hasOwn(commanders,params.get('commander')))this.commander=params.get('commander')
   const q=Number(params.get('quality')??-2)
   if([0,1,2,3].includes(q))this.level=this.quality=q
   const speed=Number(params.get('speed'))
   if(speeds.includes(speed))this.speed=speed
   this.clean=params.get('clean')==='1';this.enhanced=params.get('enhanced')==='1'
   this.stats=params.get('stats')==='1'
   this.sea?.adjust(this.level,1)
 }
 save(){
   try{
     localStorage.setItem(preferenceKey,JSON.stringify({
       layers:this.layers,commentary:this.commentary,quality:this.quality,levels:this.audio.levels
     }))
   }catch{}
 }
 resize(){
    const w=innerWidth,h=innerHeight
    this.sea?.resize(w,h);this.chart.resize(w,h);this.director.aspect(w,h)
    popPosition(this.control)
    this.refresh()
 }
 refresh(controls=true){
    this.frameWanted=true;if(controls)this.controlDirty=true
 }
 play(on){
    if(on&&this.t>=this.db.end&&this.conclusion==null)this.seek(this.db.start)
    if(on!==this.running){
       this.running=on
       this.last=performance.now()
       this.audio.play(on)
       this.timeline.sync()
       this.qualityClock=this.last;this.cost.length=0
       this.refresh()
    }
 }
 seek(t,scrub=false){
    if(!Number.isFinite(t))return
    this.conclusion=null;this.director.flight=null
    if(this.director.handle){this.director.handle=null;this.controlDirty=true}
    this.t=clamp(t,this.db.start,this.db.end)
    this.cut=true
    this.audio.reset()
    this.lastChapter=null
    this.hideHover()
    this.scrub=scrub
    if(!scrub){
       this.last=performance.now()
       if(this.t>=this.db.end)this.play(false)
       const dc=this.director
       if(dc.mode==='tactical'&&this.t>=(this.sim.byId[dc.focus]?.lossAt??Infinity)+(this.sim.byId[dc.focus]?.loss?.duration||0))dc.focus=this.sim.event(this.t).ship
       if(this.director.mode==='director'||mapModes.has(this.director.mode))this.chart.reset()
    }
    this.refresh()
 }
 chapter(i){
    const num=clamp(i,0,this.db.chapters.length-1)
    this.browseChapter=num
    this.seek(this.db.chapters[num].time)
    this.changeFocus(this.sim.event(this.t).ship)
    this.draw()
    this.popup('chapters',true)
 }
 changeFocus(id){
    if(this.director.mode==='command')return
    if(mapModes.has(this.director.mode)){
       this.director.focus=id;this.chart.reset()
    }else if(this.director.mode==='free')this.mode('director',id)
 }
 goTo(t,id){
    this.popup('')
    if(this.archive.type)this.archive.close(false)
    if(id&&this.sea)this.mode('director',id)
    this.seek(t)
    if(id)this.changeFocus(id)
 }
 mode(key,id=this.focus?.id){
    if(!viewAllowed(key))return
    if(!this.sea&&!mapModes.has(key)){
       this.notify('三维视角需要 WebGL 2，当前可切换海图和指挥官视角。')
       return
    }
    if(!id)id=this.sim.event(this.t).ship
    if(this.archive.type)this.archive.close()
    this.popup('');this.hideHover()
    if(key==='free'&&this.mapping){
       this.director.set('follow',id)
       this.sim.seek(this.t,id);this.director.frame(this.t,this.director.cue(this.t))
    }
    if(key!=='director'&&key!=='free'&&!mapModes.has(key)&&!stillVisible(this.sim.byId[id],this.t)){
       this.seek(this.sim.byId[id].lossAt-20)
       this.notify('已定位到该舰损失前 20 秒。')
    }
    this.director.set(key,id)
    this.cut=true
    this.chart.reset()
    this.refresh()
 }
 currentMode(){
    const d=this.director
    return d.mode==='director'?(this.mapping?'tactical':'director'):d.mode
 }
 action(name,key,element){
    const a=this.archive,d=this.director,focus=this.focus,b=this.db
    if(menus[name]){this.popup(name);return}
    if(!['close','backSheet','mute','historyTab','stand','resetFilter','chapter','switch','comment','quality','defaults'].includes(name))this.popup('')
    switch(name){
      case 'home':
        this.play(false);this.enhanced=false
        this.mode(this.sea?'director':'tactical','lion');this.seek(opening);break
      case 'begin':
        if(a.type)a.close(false)
        this.mode(this.sea?'director':'strategy',b.chron[0].ship)
        this.speed='guide';this.guideScale=1;this.timeline.sync();this.seek(b.start);this.play(true);break
      case 'play':this.play(!this.running);break
      case 'previous':case 'next':{
        const next=name==='next'
        if(d.mode==='command'){
           const list=reports[this.commander]
           const index=lastWhere(list,'t',this.t+(next?0:-.00001))
           this.seek(list[index+Number(next)]?.t??(next?b.end:b.start))
           break
        }
        const index=lastWhere(b.chron,'time',this.t)
        const i=clamp(index+(next?1:-1),0,b.chron.length-1)
        this.seek(b.chron[i].time);this.changeFocus(b.chron[i].ship);break
      }
      case 'forward':case 'back':this.seek(this.t+(name==='forward'?15:-15));break
      case 'rate':
        this.speed=key==='guide'?key:+key;this.guideScale=1
        this.timeline.sync();break
      case 'event':{
         const q=b.chron[+key]
         if(d.mode==='command')this.mode('tactical',q.ship)
         this.goTo(q.time,q.ship)
         if(this.sea&&d.mode!=='director')this.mode('director',q.ship)
         break
      }
      case 'report':
        if(this.command?.history.some(r=>r.t===+key)){
           this.seek(+key);this.draw();this.popup('chapters',true)
        }
        break
      case 'fullChronology':
        this.mode(this.sea?'director':'tactical',this.sim.now.ship)
        this.draw();this.popup('chapters',true);break
      case 'chapter':this.chapter(+key);break
      case 'map':this.mode('tactical');break
      case 'film':this.mode('director');break
      case 'mode':this.mode(key);break
      case 'commander':this.commander=key;this.chart.reset();this.refresh();break
      case 'real':case 'enhance':this.enhanced=name==='enhance';this.hideHover();this.refresh();break
      case 'defaults':this.layers=defaultLayers();this.popup('layers',true);this.save();this.refresh();break
      case 'quality':
        this.quality=+key;this.level=this.quality<0?2:this.quality
        this.ratio=1;this.sea?.adjust(this.level);this.qualityClock=performance.now()
        this.cost.length=0;this.save();this.refresh();this.popup('settings',true);break
      case 'comment':
        this.commentary=key;this.save();this.refresh();this.popup('settings',true);break
      case 'switch':
        if(!['stats','slow','captions'].includes(key))break
        this.lastChapter=null
        this[key]=!this[key];this.refresh();this.popup('settings',true);break
      case 'mute':
        this.audio.enable(!this.audio.enabled)
        if(this.control==='sound')this.popup('sound',true)
        this.refresh();break
      case 'fullscreen':
        if(document.fullscreenElement)document.exitFullscreen().catch(()=>this.notify('无法退出全屏。'))
        else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>this.notify('浏览器已限制全屏。'))
        else this.notify('此浏览器不支持页面全屏。')
        break
      case 'clean':
        this.clean=!this.clean;this.hideHover();this.refresh()
        if(this.clean){document.activeElement?.blur();this.awake()}
        break
      case 'zoomIn':case 'zoomOut':this.chart.zoom(name==='zoomIn'?-255:255);this.refresh(false);break
      case 'recenter':
        if(focus.state.lost&&d.mode==='tactical')d.focus=this.sim.event(this.t).ship
        this.chart.reset();this.refresh(false);break
      case 'archive':case 'ranges':case 'history':case 'guide':a.show(name,key);break
      case 'historyTab':a.id=key;a.history(key);break
      case 'subject':a.show('subject',focus.id);break
      case 'inspect':a.show('subject',key);break
      case 'officer':a.show('officer',key);break
      case 'pointOfView':{
         const resume=a.restore
         a.close(false)
         this.commander=key;this.mode('command')
         if(resume)this.play(true)
         break
      }
      case 'photo':a.show('photo',key);break
      case 'notes':
         if(this.command)a.show('command')
         else if(this.sim.now.chapter===15)a.show('history','losses')
         else a.show('notes')
         break
      case 'backSheet':a.back();break
      case 'close':a.close();break
      case 'resetFilter':a.clear();break
      case 'stand':a.view(key);break
      case 'gauge':a.gauge();break
      case 'folio':a.folio(key);break
      case 'fullHistory':{
        const [sheet,id]=key.split('|'),resume=a.restore
        a.close(false)
        this.mode('tactical',focus.id);this.draw()
        a.show(sheet,id||undefined);a.restore=resume
        break
      }
      case 'omniscient':
        a.close(false)
        this.mode('tactical',this.sim.event(this.t).ship)
        this.draw()
        a.show('subject',key);break
      case 'follow':case 'findShip':{
        const target=this.sim.byId[key],resume=a.restore
        a.close(false)
        if(target.visitor&&!target.state.visible)this.seek(target.at)
        else if(target.state.lost)this.seek(target.lossAt-20)
        this.mode(name==='follow'&&this.sea?'follow':'tactical',key)
        if(resume)this.play(true)
        break
      }
      case 'locate':{
         const [id,t]=key.split('|')
         a.close(false);this.seek(+t)
         this.mode(this.sea?'follow':'tactical',id)
         break
      }
    }
 }
 popup(key,force=false){
    const last=this.control,node=$('popup')
    if(!force&&last===key)key=''
    if(last)$(last==='calendar'?'hour':last).setAttribute('aria-expanded','false')
    this.control=key
    this.hideHover()
    if(!key){
       node.hidden=true;node.replaceChildren();this.browseChapter=null
       return
    }
    const prev=node.querySelector('.chapterList')?.scrollTop
    node.className=key;node.hidden=false
    node.innerHTML=menus[key](this)
    $(key==='calendar'?'hour':key).setAttribute('aria-expanded','true')
    popPosition(key)
    if(key==='chapters'){
       const list=node.querySelector('.chapterList'),curr=list.querySelector('.active')
       list.scrollTop=prev??Math.max(0,curr.offsetTop-list.offsetTop-list.offsetHeight*.39)
       node.querySelector('.eventsList .active')?.scrollIntoView({block:'nearest'})
    }
    if(key==='calendar')$('dateForm').elements.hour.focus()
 }

 bind(){
   const world=$('world'),panel=$('sheet')
   document.addEventListener('click',e=>{
      const b=e.target.closest('[data-act]')
      if(!b||b.disabled)return
      this.action(b.dataset.act,b.dataset.key,b)
   })
   document.addEventListener('pointerdown',e=>{
      if(this.control&&!e.target.closest('#popup')&&!e.target.closest('[aria-expanded=true]'))this.popup('')
      if(e.target===panel)this.archive.close()
   })
   document.addEventListener('input',e=>{
     const {layer,fader}=e.target.dataset
     if(layer){
       this.layers[layer]=e.target.checked
       if(!this.mapping&&!['wind','rose','orders'].includes(layer))this.enhanced=true
       this.save();this.refresh()
     }
     if(fader){
       const v=+e.target.value
       this.audio.level(fader,v);e.target.nextElementSibling.textContent=v
       const b=$('popup').querySelector('[data-act=mute]')
       if(b&&this.audio.enabled)b.innerHTML=ic('Volume2',17)+' 全部静音'
       this.save();this.refresh()
     }
   })
   document.addEventListener('submit',e=>{
      e.preventDefault()
      const form=new FormData(e.target),[h,m,s=0]=form.get('hour').split(':').map(Number)
      const t=+form.get('date')*86400+h*3600+m*60+s
      if(t<this.db.start||t>this.db.end){
        this.notify('指定时刻超出展览范围。请选择 5 月 30 日 17:40 到 6 月 1 日 12:00 之间。',4500);return
      }
      this.goTo(t)
   })
   const gap=()=>{
      const [a,b]=this.pointers.values()
      return Math.hypot(a.x-b.x,a.y-b.y)
   }
   world.addEventListener('pointerdown',e=>{
      if(this.archive.type)return
      // Lock the visible label on press, before the next frame moves it.
      const id=this.clean?null:this.hit(e.clientX,e.clientY)
      this.hideHover()
      this.pointers.set(e.pointerId,{id,map:this.mapping,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,drag:false})
      world.setPointerCapture(e.pointerId)
   })
   world.addEventListener('pointermove',e=>{
      if(this.clean)this.awake()
      const p=this.pointers.get(e.pointerId),x=e.clientX,y=e.clientY
      if(!p){
         if(!this.control&&!this.archive.type&&!this.clean&&e.pointerType!=='touch'){
            this.pointer={x,y}
            if(!this.hovering){
               this.hovering=true
               requestAnimationFrame(()=>{this.hovering=false;this.showHover()})
            }
         }
         return
      }
      const two=this.pointers.size>=2,dist=two?gap():0
      if(!two&&!p.drag&&Math.hypot(x-p.x0,y-p.y0)<4)return
      const dx=x-p.x,dy=y-p.y
      p.drag=true;p.x=x;p.y=y
      world.classList.add('drag')
      if(two){
         for(const u of this.pointers.values())u.drag=true
         this.zoom(Math.log(Math.max(1,dist)/Math.max(1,gap()))*628)
      }else if(this.mapping)this.chart.pan(dx,dy)
      else{
         this.take()
         this.director.orbit(dx,dy,e.buttons===2||e.shiftKey)
      }
      this.refresh(false)
   })
   const release=e=>{
     const p=this.pointers.get(e.pointerId)
     this.pointers.delete(e.pointerId)
     if(!this.pointers.size)world.classList.remove('drag')
     if(!p||p.drag||e.type==='pointercancel'||(e.button!==0&&e.button!==2))return
     if(this.clean){
        if(e.pointerType==='touch'){this.awake();return}
        if(e.button===0)this.play(!this.running)
        return
     }
     const {id,map}=p
     if(!id||map!==this.mapping)return
     if(map||e.button===2){
        if(!map||e.button===0)this.archive.show('subject',id)
        return
     }
     const ship=this.sim.byId[id]
     if(!ship.state.visible||!stillVisible(ship,this.t))return
     this.mode('follow',id)
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)this.director.approach()
   }
   world.addEventListener('pointerup',release)
   world.addEventListener('pointercancel',release)
   world.addEventListener('pointerleave',()=>this.hideHover())
   world.oncontextmenu=e=>e.preventDefault()
   world.addEventListener('wheel',e=>{
      e.preventDefault()
      this.hideHover()
      this.zoom(e.deltaY*(e.deltaMode===1?15:1),e.clientX,e.clientY);this.refresh(false)
   },{passive:false})
   window.addEventListener('resize',()=>this.resize())
   document.addEventListener('fullscreenchange',()=>this.resize())
   window.addEventListener('blur',()=>this.director.keys.clear())
   document.addEventListener('visibilitychange',()=>{
     if(document.hidden&&this.running){this.autoPaused=true;this.play(false)}
     else if(!document.hidden){if(this.autoPaused){this.autoPaused=false;this.play(true)}this.refresh()}
   })
   window.addEventListener('keydown',e=>this.key(e))
   window.addEventListener('keyup',e=>{
     this.director.keys.delete(e.code)
     if(!e.shiftKey)this.director.keys.delete('Shift')
   })
   $('sea').addEventListener('webglcontextlost',e=>{
     e.preventDefault();this.pausedSea=this.sea;this.sea=null;this.play(false)
     this.mode('tactical',this.focus.id)
     this.notify('三维渲染上下文中断，已切到海图并暂停。',7000)
   })
   $('sea').addEventListener('webglcontextrestored',()=>{
      this.sea=this.pausedSea;this.pausedSea=null
      this.sea?.seaField.invalidate()
      this.resize();this.refresh()
      this.notify('三维渲染已经恢复，可返回战役复现。')
   })
 }
 awake(){
    document.body.classList.add('awake')
    clearTimeout(this.sleeping)
    this.sleeping=setTimeout(()=>document.body.classList.remove('awake'),2600)
 }
 take(){
    if(this.director.grab())this.controlDirty=true
 }
 zoom(distance,x,y){
   if(this.mapping)this.chart.zoom(distance,x,y)
   else{this.take();this.director.wheel(distance)}
 }
 hit(x,y){
   const id=(this.mapping||this.enhanced)&&this.chart.pick(x,y)
   return id||(!this.mapping?this.sea?.select(x,y):null)
 }
 showHover(){
    if(!this.pointer||this.clean||this.archive.type||this.control)return
    const {x,y}=this.pointer,node=$('popover')
    const id=this.hit(x,y)
    if(this.hover!==id){this.hover=id;this.refresh(false)}
    $('world').classList.toggle('hot',!!id)
    node.hidden=!id
    if(!id)return
    const s=this.sim.byId[id],q=s.state
    node.innerHTML=esc(titleOf(s))+' · '+roles[s.spec.type]+'<span>'+dir(q.bearing)+'　'+q.speed.toFixed(1)+' 节　'+(this.mapping?'点击查阅':'左键飞近 · 右键查阅')+'</span>'
    node.style.left=clamp(x+14,6,innerWidth-node.offsetWidth-9)+'px'
    node.style.top=clamp(y+15,6,innerHeight-node.offsetHeight-8)+'px'
 }
 hideHover(){
    if(this.hover)this.refresh(false)
    this.hover=null;this.pointer=null;$('popover').hidden=true;$('world').classList.remove('hot')
 }
 key(e){
    if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
    const code=e.code
    if(code==='Escape'){
       if(this.archive.type)this.archive.back()
       else if(this.control)this.popup('')
       else if(this.clean)this.action('clean')
       return
    }
    if(this.archive.type){
       if(code==='Tab'){
          const list=Array.from($('sheet').querySelectorAll('button:not(:disabled),a[href],input,select')).filter(n=>n.offsetParent)
          const first=list[0],last=list.at(-1)
          if((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){
             e.preventDefault();(e.shiftKey?last:first).focus()
          }
       }
       return
    }
    if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||e.target.isContentEditable)return
    const step={'+':1,'=':1,'-':-1,'−':-1,'0':0}[e.key]??
      {Equal:1,NumpadAdd:1,Minus:-1,NumpadSubtract:-1,Digit0:0,Numpad0:0}[code]
    if(step!==undefined){
       e.preventDefault()
       if(!e.repeat)this.adjustRate(step)
       return
    }
    const hot={
       Space:'play',KeyH:'clean',KeyF:'fullscreen',KeyM:'mute',KeyR:'film',KeyV:'view',KeyT:this.mapping?'film':'map',
       KeyI:'subject',KeyC:'chapters',KeyL:'layers',Comma:'settings',BracketLeft:'previous',BracketRight:'next'
    }
    if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(code)){
       e.preventDefault()
       const sign=code==='ArrowRight'||code==='ArrowUp'?1:-1
       this.seek(this.t+sign*(e.shiftKey?300:15))
    }else if(code==='Home'||code==='End'){
       e.preventDefault();this.goTo(code==='Home'?this.db.start:this.db.end)
    }else if(['KeyW','KeyA','KeyS','KeyD'].includes(code)||
             this.director.mode==='free'&&['KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(code)){
       e.preventDefault()
       // Let R win over auto-repeats from a movement key still held down.
       if(e.repeat)return
       if(this.director.mode!=='free')this.mode('free')
       if(this.director.mode!=='free')return
       if(e.shiftKey)this.director.keys.add('Shift')
       if(!code.startsWith('Shift'))this.director.keys.add(code)
       this.refresh(false)
    }else if(code==='Digit1'||code==='Digit2'||code==='Digit3'||code==='Digit4'){
       this.mode(['director','tactical','follow','bridge'][Number(code.slice(-1))-1])
    }else if(hot[code]&&!e.repeat){
       if(code==='Space'&&e.target.matches('button:focus-visible')&&e.target.id!=='play')return
       e.preventDefault()
       if(this.clean&&!['Space','KeyF','KeyH','KeyM','KeyT','KeyR','BracketLeft','BracketRight'].includes(code))return
       this.action(hot[code])
    }
 }

 adjustRate(step){
    const change=nextRate(this.speed,this.guideScale,step)
    this.speed=change.speed;this.guideScale=change.guideScale
    this.timeline.sync()
    if(this.control==='speed')this.popup('speed',true)
    else if(this.timeline.slowing)this.notify('慢放 '+slowRate+'× · 结束后 '+this.speed+'×',1130,'rate')
    else this.notify((this.speed==='guide'?'导览节奏 · '+this.guideScale:'播放速度 · '+this.speed)+'×',990,'rate')
 }
 step(dt){
    const {tour,losses}=this.director
    let t=this.t
    if(this.speed==='guide'){
       const now=tour.fromTime(t)+dt*this.guideScale
       t=now>=tour.duration-.000001?this.db.end:tour.time(now)
       this.rate=tour.current(t).speed*this.guideScale
    }else{
       const next=advance(t,dt,this.speed,losses,this.slow)
       t=next.t;this.rate=next.rate
    }
    if(t>=this.db.end-.00001||!isFinite(t)){
       this.t=this.db.end
       // A deliberate end hold gives visitors time to read the results.
       if(this.speed==='guide'&&isFinite(t)){
         this.conclusion=(this.conclusion??0)+dt*this.guideScale
         this.rate=0
         if(this.conclusion<22)return
       }
       this.conclusion=null;this.play(false)
    }else this.t=t
 }
 draw(){
    const sim=this.sim,d=this.director,t=this.t
    const followed=sim.byId[d.focus]
    if(followed&&this.sea&&!mapModes.has(d.mode)&&d.mode!=='director'&&d.mode!=='free'&&!stillVisible(followed,t)){
       d.set('director',sim.event(t).ship)
       this.cut=true;this.controlDirty=true
       if(!this.clean)this.notify(titleOf(followed)+'已沉没，已恢复导演视角。')
    }
    const mode=d.mode
    const cue=d.cue(t),aut=mode==='director'
    const cmd=mode==='command'
    if(cmd){
       const group=commanders[this.commander]
       d.focus=group.platforms.findLast(p=>p[0]<=t)[1]
    }
    const point=sim.byId[d.focus]
    if(!aut&&!cmd&&point?.visitor&&(t<point.from||t>point.to)){
       d.focus=point.related
       this.chart.reset()
    }
    const id=aut?cue.id:d.focus
    sim.seek(t,id)
    const report=this.command?.latest
    this.command=cmd?getCommand(sim,this.commander):null
    if(cmd&&this.control==='chapters'&&report!==this.command.latest)this.popup('chapters',true)
    this.focus=sim.byId[id]
    const map=!this.sea||mapModes.has(mode)||aut&&cue.name==='chart'
    const cut=aut?cue.key:mode+':'+id
    if(this.mapping!==map){
       this.mapping=map;this.chart.reset();this.controlDirty=true
    }
    if(cut!==this.lastShot){
       if(aut&&d.handle)this.controlDirty=true
       if(!this.cut&&this.running&&aut&&this.lastShot&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
          const lens=$('lens')
          lens.classList.remove('cut')
          void lens.offsetWidth;lens.classList.add('cut')
       }
       this.lastShot=cut
       if(aut&&map)this.chart.reset()
       this.hideHover()
    }
    this.cut=false
    const shot=d.frame(t,cue,this.clean)
    const reset=this.controlDirty||this.lastChapter==null||sim.now!==this.previousEvent||this.focus.id!==this.lastSubject
    if(this.controlDirty){controls(this);this.controlDirty=false}
    this.previousEvent=sim.now
    if(!map)this.sea.draw(sim,shot)
    information(this,this.focus,shot)
    const bounds=this.bounds.measure(reset,this.clean)
    if(map||this.enhanced&&!this.clean){
       const layer=map&&this.clean?{name:true,track:true,aim:this.layers.aim,shell:this.layers.shell,fish:this.layers.fish,rose:true}:this.layers
       $('chart').hidden=false
       this.chart.draw({mode,focus:this.focus,layers:layer,hover:this.hover,sea:map?null:this.sea,
          command:this.command,clean:this.clean,bounds})
    }else $('chart').hidden=true
    this.timeline.update(t,sim.now,sim.weather)
    if(this.captions){
       const mark=cmd?this.command.latest:sim.now
       $('interval').textContent=gmt(mark.time??mark.t,false)+' GMT'
    }
    if(this.running){
       const m=this.focus.state
       this.audio.tick(map?m:shot.position,map?{x:m.x,z:m.z-1}:shot.look,this.focus,this.rate)
    }
    if(this.stats){
       const s=this.sea?.stat
       $('fps').textContent=(this.running?this.fps.toFixed(0)+' FPS':'暂停')+(map?'　海图':s?'　'+levels[this.level]+' '+Math.round(this.sea.ratio*100)+'%　'+s.calls+' 次绘制　'+Math.round(s.triangles/1000)+'k 三角形':'')
    }
    this.frameWanted=false
 }
 evaluate(now,elapsed){
    if(!this.running||elapsed<=0||document.hidden)return
    this.cost.push(elapsed)
    if(now-this.qualityClock<1320||this.cost.length<8)return
    const n=this.cost.length
    this.fps=1000*n/this.cost.reduce((a,b)=>a+b,0)
    this.qualityClock=now;this.cost.length=0
    if(this.quality!==-1||this.mapping||!this.sea)return
    const last=this.level,ratio=this.ratio
    if(this.fps<44){
       this.fast=0
       if(ratio>.78)this.ratio=ratio-.115
       else if(this.level>0){this.level--;this.ratio=.91}
    }else if(this.fps>57){
       this.fast=(this.fast||0)+1
       if(this.fast>=4){
          this.fast=0
          if(this.ratio<1)this.ratio=Math.min(1,this.ratio+.07)
          else if(this.level<2)this.level++
       }
    }else this.fast=0
    if(last!==this.level||ratio!==this.ratio)this.sea.adjust(this.level,this.ratio)
 }
 iterate(now){
   const elapsed=now-this.last
   this.last=now
   const dt=clamp(elapsed*.001,0,.23)
   if(!this.archive.type&&(this.running||this.frameWanted||this.director.keys.size||this.director.flight)){
      this.evaluate(now,elapsed)
      if(this.running){
         this.step(dt)
         if(this.director.release(dt,this.pointers.size>0))this.controlDirty=true
      }
      if(this.director.flight)this.director.fly(dt)
      if(this.director.keys.size)this.director.move(dt)
      try{this.draw()}
      catch(err){
        console.error(err)
        this.play(false)
        if(this.sea&&!this.mapping){
          this.sea=null;this.mode('tactical',this.focus?.id||'lion')
          this.notify('三维绘制中断，已暂停并切至海图。'+describeBrowserError(err),11000)
        }else{
          this.notify('场景无法继续绘制。'+describeBrowserError(err),11000);this.frameWanted=false
        }
      }
   }
   requestAnimationFrame(this.iterate)
 }
}
async function start(){
   const bar=document.querySelector('#loading progress'),message=document.querySelector('#loading span')
   const update=(k,s)=>{bar.value=Math.max(bar.value,k);if(s)message.textContent=s}
   const load=async(file,format='json')=>{
     const r=await fetch('./data/'+file)
     if(!r.ok)throw Error('读取失败 '+file+' ('+r.status+')')
     return await r[format]()
   }
   let problem=''
   const textures=mapOnly?null:loadTextures(k=>update(.33+k*.45)).catch(e=>{problem=describeBrowserError(e);return null})
   const [db,binary,photos,land]=await Promise.all([load('battle.json'),load('tracks.bin','arrayBuffer'),load('photos.json').catch(()=>({})),load('coast.json')])
   update(.33,'正在校准 250 艘舰艇的航迹')
   shell()
   await tick()
   const maps=await textures
   let sea=null
   update(.81,'正在装载甲板与海面')
   await tick()
   const canvas=$('sea')
   if(maps&&canvas.getContext('webgl2',{alpha:false,antialias:true,stencil:false,powerPreference:'high-performance'})){
      try{sea=new NorthSea(canvas,maps)}catch(e){console.warn('WebGL 2',e)}
   }
   const sim=new Campaign(db,binary,photos)
   if(sea){
     // Exercise the actual reflection, shadow, spray and volume passes with
     // a separate camera before starting playback. Never fire UI/audio cues.
     const preview=new Director(sim)
     const level=Number(params.get('quality')??setting().quality??2)
     sea.adjust([0,1,2,3].includes(level)?level:2)
     canvas.style.visibility='hidden'
     sea.resize(288,162);preview.aspect(288,162)
     try{
       for(const [t,progress,label]of [[59163,.86,'正在准备日间炮火与烟柱'],[80432,.94,'正在准备夜间照明']]){
         update(progress,label)
         await tick()
         const cue=preview.cue(t)
         sim.seek(t,cue.id)
         sea.draw(sim,preview.frame(t,cue,true))
       }
       await sea.submitted()
     }catch(e){
       console.warn('WebGL 2 · 载入场景',e)
       problem='三维场景准备失败'
       sea=null
     }finally{canvas.style.visibility=''}
   }
   const app=new Exhibition(db,sim,land,maps,sea,problem)
   update(1,'北海 · 1916')
   await tick()
   if(params.get('inspect')==='1')window.jutland=app
   await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,650))])
   $('loading').classList.add('out')
   document.body.dataset.ready='true'
   setTimeout(()=>$('loading')?.remove(),550)
}
start().catch(e=>{
  console.error(e)
  document.querySelector('#loading span').innerHTML='资源载入失败 · '+esc(describeBrowserError(e))+'<br><a href="">重新载入</a>'
})
