import {advance,slowRate}from '../sim/time.mjs'
import {gmt,dateString,days,pad,mix,clamp,lastWhere}from '../sim/geo.mjs'
import {$,ic,chapterNo,esc,iButton}from './shared.mjs'
const manualRates=[.25,.5,.75,1,1.25,1.5,2,5,15,30,60,120,300,600,1800]
const guideRates=[.25,.5,.75,1,1.25,1.5,2,3,4,6,8,12,16]
export const speeds=['guide',...manualRates]
export function nextRate(speed,guideScale,step){
   if(!step)return {speed:'guide',guideScale:1}
   const guide=speed==='guide',values=guide?guideRates:manualRates
   const i=values.indexOf(guide?guideScale:speed)
   const rate=values[clamp(i+step,0,values.length-1)]
   return guide?{speed,guideScale:rate}:{speed:rate,guideScale:1}
}
export const rateName=k=>k==='guide'?'导览':k+'×'
// A continuous piecewise ruler. Wide sections during line-of-battle actions
// leave room for their many events. GPS distances and elapsed time stay independent.
const focus=[-22800,-18000,50400,51600,55320,56880,57720,59580,60900,64800,66240,66780,69180,71700,79200,86400,95940,129600]
const marks=[0,3.2,9,11,17.9,23,27.1,34.6,39.2,46.4,51.5,55.2,61.6,67.2,74.3,83.5,93.6,100]
function transfer(t,x,y){
 const i=clamp(lastWhere(segments(x),'t',t),0,x.length-2)
 return mix(y[i],y[i+1],clamp((t-x[i])/(x[i+1]-x[i])))
}
const prepared=new Map()
function segments(x){
 if(!prepared.has(x))prepared.set(x,x.map(t=>({t})))
 return prepared.get(x)
}
export const timeToX=t=>transfer(t,focus,marks)
export const xToTime=x=>transfer(x,marks,focus)
const ticks=[
 [-22800,'5.30'],[50400,'14:00'],[54000,'15:00'],[57600,'16:00'],
 [61200,'17:00'],[64800,'18:00'],[68400,'19:00'],[72000,'20:00'],[79200,'22:00'],
 [86400,'6.01'],[93600,'02:00'],[129600,'12:00']]
const major=[-22800,-18000,51600,55320,56880,57720,59160,59580,60900,64800,65700,66600,66780,68100,69420,72420,79200,80580,86400,92700,94200,95940,129600]
const milestones=[57720,59160,66600,86400,92700,94200]
export function transport(){
 return `<footer id="transport" aria-label="战役播放控制">
 <div class="instant">
    <div class="utc"><span id="day"></span><span aria-label="格林尼治平时">GMT</span></div>
    <button data-act="calendar" id="hour" title="输入日期与时间" aria-label="跳转到指定时刻"></button>
 </div>
 <div class="playback">
    ${iButton('previous','SkipBack','上一事件（[）','',18)}
    ${iButton('back','RotateCcw','后退 15 秒（←）','',18)}
    ${iButton('play','Play','播放（空格）','',23)}
    ${iButton('forward','RotateCw','前进 15 秒（→）','',18)}
    ${iButton('next','SkipForward','下一事件（]）','',18)}
 </div>
 <button id="speed" class="rate menuButton" data-act="speed" title="播放速度（+ 加速，− 减速，0 恢复导览）" aria-keyshortcuts="= - 0" aria-expanded="false"><span></span>${ic('ChevronUp',14)}</button>
 <div class="railBox">
   <div id="rail" role="slider" aria-label="战役时间轴，按战况疏密分段" tabindex="0" aria-valuemin="-22800" aria-valuemax="129600">
     <div class="railBase"><i id="railFill"></i></div>
     <div id="notches"></div><div id="events"></div>
     <div id="scrubber"><b></b></div>
   </div>
   <div id="dateTip"></div>
 </div>
 <button class="menuButton toc" id="chapters" data-act="chapters" aria-label="战役章节" title="战役章节" aria-expanded="false">${ic('TableOfContents',20)}<span>战役章节</span>${ic('ChevronUp',14)}</button>
 </footer>`
}
export class Timeline{
 constructor(app){
   this.app=app
   const {db}=app.sim
   this.events=db.chron.map(e=>({...e,left:timeToX(e.time),major:major.includes(e.time)}))
   this.rail=$('rail')
   const el=this.rail
   const shade=(a,b,cls)=>`<span class="${cls}" style="left:${timeToX(a)}%;width:${timeToX(b)-timeToX(a)}%"></span>`
   $('notches').innerHTML=shade(-12420,11280,'night')+shade(72420,96780,'night')
   let html=''
   for(let i=1;i<200;i++)html+=`<i style="left:${i/2}%;height:${i%10?i%2?3:5:7}px"></i>`
   html+=ticks.map(([t,s],i)=>`<label class="tick tick${i}" style="left:${timeToX(t)}%">${s}</label>`).join('')
   html+=`<b class="twilight dusk" title="日落附近" style="left:${timeToX(72420)}%">${ic('Sunset',15)}</b><b class="twilight dark" title="夜战" style="left:${timeToX(86400)}%">${ic('Moon',12)}</b><b class="twilight dawn" title="拂晓" style="left:${timeToX(95940)}%">${ic('Sunrise',15)}</b>`
   $('notches').insertAdjacentHTML('beforeend',html)
   $('events').innerHTML=this.events.map(e=>`<span class="dot${e.major?' major':''}${milestones.includes(e.time)?' disaster':''}" style="left:${e.left}%"></span>`).join('')
   this.dots=[...$('events').children]
   this.tip=$('dateTip')
   el.addEventListener('pointermove',e=>this.point(e))
   el.addEventListener('pointerdown',e=>{
     if(e.button!==0)return
     e.preventDefault();app.popup('');el.setPointerCapture(e.pointerId)
     this.drag={x:e.clientX,running:app.running}
     app.play(false)
     this.point(e)
   })
   const up=e=>{
     if(!this.drag)return
     this.point(e,true)
     const resume=this.drag.running;this.drag=null
     this.tip.classList.remove('on')
     if(resume&&app.t<app.db.end)app.play(true)
   }
   el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)
   el.addEventListener('pointerleave',()=>{if(!this.drag)this.tip.classList.remove('on')})
   this.handled=null
   // A change of locale, font, speed or dock width changes the actual space.
   this.ticks=[...$('notches').querySelectorAll('.tick')]
   this.resizeTicks=new ResizeObserver(()=>this.spaceLabels())
   for(const element of [el,...this.ticks])this.resizeTicks.observe(element)
   this.spaceLabels()
 }
 spaceLabels(){
   const rects=this.ticks.map(node=>node.getBoundingClientRect())
   const kept=[]
   for(const i of [0,11,9,3,5,7,1,8,10,4,6,2]){
      const b=rects[i]
      const visible=kept.every(a=>b.right+9<a.left||b.left>a.right+9)
      if(visible)kept.push(b)
      this.ticks[i].style.visibility=visible?'visible':'hidden'
   }
 }
 point(e,dropped=false){
   const r=this.rail.getBoundingClientRect(),x=clamp(e.clientX-r.left,0,r.width)
   const f=x/r.width*100
   let closest=Infinity,ev=null
   for(const a of this.dispatches||this.events){
      const d=Math.abs(a.left-f)*.01*r.width
      if(d<closest&&d<(a.major?7.4:3.1)){closest=d;ev=a}
   }
   const drag=this.drag
   let t=xToTime(f)
   if(ev&&(!drag||Math.abs(drag.x-e.clientX)<4||closest<1.15))t=ev.time
   else ev=this.app.sim.event(t)
   this.tip.innerHTML=`<small>${days(t)}　${gmt(t)}　GMT</small><strong>${this.app.command?'指挥官视角 · 仅显示时间':esc(ev.title)}</strong>`
   this.tip.style.left=clamp(x,94-r.left,r.width+innerWidth-r.right-94)+'px'
   this.tip.classList.add('on')
   if(drag)this.app.seek(t,!dropped)
 }
 update(t,e,weather){
    if(this.app.slow||this.slowing)this.showRate()
    const current=timeToX(t)
    $('railFill').style.width=current+'%'
    $('scrubber').style.left=current+'%'
    const key=Math.floor(t)*2+Number(!!this.app.command)
    if(key!==this.handled){
      this.handled=key
      this.rail.setAttribute('aria-valuenow',Math.floor(t))
      this.rail.setAttribute('aria-valuetext',days(t)+' '+gmt(t)+' GMT'+(this.app.command?'':'，'+e.title))
      $('hour').textContent=gmt(t)
      $('day').textContent=dateString(t)
      $('previous').disabled=t<=this.app.sim.db.start
      $('next').disabled=t>=this.app.sim.db.end
    }
    const last=this.app.command?.latest
    if(this.latest!==last){
       this.latest=last
       for(const node of $('events').querySelectorAll('.dispatch'))node.remove()
       this.dispatches=this.app.command?.history.map(({t:time})=>({time,left:timeToX(time),major:true}))
       for(const {left}of this.dispatches||[]){
          const marker=document.createElement('span')
          marker.className='dispatch dot major past';marker.style.left=left+'%';$('events').append(marker)
       }
       for(const [id,tag]of [['previous','上一'],['next','下一']]){
          const el=$(id)
          el.title=tag+(last?'条情报':'事件')+(id==='previous'?'（[）':'（]）')
          el.setAttribute('aria-label',el.title)
       }
    }
    if(e.id!==this.marked){
       this.marked=e.id
       this.dots.forEach((node,i)=>{node.classList.toggle('past',i<e.id);node.classList.toggle('now',i===e.id)})
    }
 }
 sync(){
   const b=$('play'),play=this.app.running
   b.innerHTML=ic(play?'Pause':'Play',23)
   b.title=(play?'暂停':this.app.t>=this.app.sim.db.end?'重新播放':'播放')+'（空格）'
   b.setAttribute('aria-label',b.title)
   this.showRate(true)
 }
 showRate(force=false){
   const {speed,guideScale,slow,t,director}=this.app
   const active=slow&&speed!=='guide'&&advance(t,0,speed,director.losses,true).rate!==speed
   if(!force&&this.slowing===active)return
   this.slowing=active
   // Discard a stale shortcut hint after a menu choice or slow-motion boundary.
   const hint=$('message')
   if(hint.dataset.kind==='rate'){
      hint.classList.remove('show');hint.textContent='';delete hint.dataset.kind
   }
   const btn=$('speed'),scaled=speed==='guide'&&guideScale!==1
   btn.classList.toggle('scaled',active||scaled)
   btn.firstElementChild.textContent=active?'慢放\n'+rateName(slowRate):scaled?'导览\n'+rateName(guideScale):rateName(speed)
   const note=active?'慢放 '+rateName(slowRate)+'，结束后恢复 '+rateName(speed):'播放速度'
   btn.title=note+'（+ 加速，− 减速，0 恢复导览）'
 }
}
