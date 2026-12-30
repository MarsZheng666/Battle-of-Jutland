import {secondBlast,slowCues}from './destruction.mjs'
import {Vector3,Euler}from 'three'
import {watch}from '../models/watch.mjs'
const bridgeAttitude=new Euler()
import {DEG,TAU,arc,mix,smooth,clamp,lastWhere}from './geo.mjs'
import {cues,direction,shots}from '../../data/storyboard.mjs'
export const mapModes=new Set(['strategy','tactical','command'])
export class Tour{
 constructor(db){
   this.parts=[]
   let clock=0
   const append=(a,b,duration)=>{
     if(a>=b)return
     this.parts.push({start:a,end:b,unit:clock,duration,speed:(b-a)/duration})
     clock+=duration
   }
   for(let i=0;i<db.chron.length-1;i++){
      const event=db.chron[i],a=event.time,b=db.chron[i+1].time,L=b-a
      let t=a
      const dwell=(seconds,duration)=>{const n=Math.min(b,t+seconds);append(t,n,duration);t=n}
      const death=db.damage.find(d=>d.kind==='lost'&&d.ship===event.ship&&Math.abs(d.time-a)<1)
      if(death?.style==='double'){
        dwell(4,6.5)
        dwell(secondBlast-7,8)
        dwell(3,2)
        dwell(4,7)
        dwell(death.duration-secondBlast-4,12)
      }else if(death&&death.style!=='adrift'){
        dwell(3.25,6.5)
        dwell(13,7)
        dwell(Math.min(death.duration-16,102),11.5)
       }else if(a===96300)dwell(155,8.7)
      else if(a===97800)dwell(37,7.4)
      else if(a===54480)dwell(17,8)
      else if(a===55488)dwell(25,10)
      else if(event.shot==='impact'){
        dwell(7,8)
        dwell(15,5)
      }else if(event.shot==='salvo')dwell(9,8.5)
      else if(event.shot==='hit')dwell(7,6.5)
      else if(event.shot==='attack'||event.shot==='night')dwell(21,6)
      else if(event.shot==='turn')dwell(120,9.5)
      const next=db.chron[i+1]
      const before=next.time===97800?70:next.shot==='loss'||next.shot==='hit'||next.shot==='impact'?Math.min(14,(b-t)*.37):0
      if(t<b-before){
         let duration=clamp(12+Math.log2(L/65)*1.37,11,25)
         if(t>a)duration=death?6:Math.max(7,duration-4)
         append(t,b-before,duration)
      }
      if(before)append(b-before,b,next.time===97800?7:next.shot==='impact'?7.5:4.5)
   }
   this.duration=clock
 }
 current(t){return this.parts[Math.max(0,lastWhere(this.parts,'start',t))]}
 fromTime(t){const e=this.current(t);return e.unit+clamp((t-e.start)/e.speed,0,e.duration)}
 time(clock){
    if(clock>=this.duration)return this.parts.at(-1).end
    const e=this.parts[Math.max(0,lastWhere(this.parts,'unit',clock))]
    return e.start+clamp(clock-e.unit,0,e.duration)*e.speed
 }
}
const zero=()=>new Vector3()
export class Director{
 constructor(sim){
   this.sim=sim
   this.mode='director'
   this.focus='lion'
   this.tour=new Tour(sim.db)
   this.cues=sim.db.chron.map((q,i)=>{
     const start=q.time,end=sim.db.chron[i+1]?.time||q.time+600
     const seq=cues[q.time]||direction[q.shot]||direction.line
     const loss=sim.byId[q.ship].loss
     return {id:q.ship,start,end,seq,loss}
   })
   this.losses=slowCues(sim.db)
   this.cutaways=this.losses.filter(d=>sim.db.chron.some(e=>e.time===d.time&&e.ship===d.ship))
   this.width=1280;this.height=800;this.keys=new Set()
   this.shot={id:'lion',position:zero(),look:zero(),fov:36,roll:0,near:.36}
   this.manual={angle:-54*DEG,dist:1.34,alt:.153,zoom:1,bearing:0,elevation:0}
   this.freeTarget=zero()
   this.freeDistance=200;this.freeAzimuth=1;this.freeHeight=.25
   this.transition=null
 }
 aspect(w,h){this.width=w;this.height=h}
 factor(){return clamp(1.69*this.height/this.width,.92,3.1)}
 cue(t){
   const ev=this.sim.event(t),e=this.cues[ev.id]
   const m=lastWhere(this.cutaways,'time',t+13),loss=this.cutaways[m]
   if(loss){
     const important=['split','double','forward','chain','magazine'].includes(loss.style)
     const age=t-loss.time
     const len=loss.style==='double'?loss.duration+4:important?Math.min(105,loss.duration+15):Math.min(74,.71*loss.duration)
     if(age<len&&(ev.ship===loss.ship||ev.time<loss.time)){
       const ship=this.sim.byId[loss.ship]
       const range=important?age>19?'wideLoss':'loss':age>29?'rise':'hit'
       return {id:loss.ship,name:range,k:smooth(-13,len,age),key:'loss'+loss.ship+range,loss}
     }
   }
   if(t>=97730&&t<97837)return {id:'revenge',name:'ferry',key:'shift',k:smooth(97730,97837,t)}
   const i=this.cues.indexOf(e)
   let id=e.id
   const anchor=this.sim.byId[id]
   const gone=t>anchor.lossAt+(anchor.loss?.duration||0)-1
   if(gone){
     const next=this.cues[i+1]
     const alternate=anchor.formation.ids.find(k=>this.sim.byId[k].lossAt>t+14)
     id=alternate||(next&&this.sim.byId[next.id].lossAt>t+14?next.id:'ironduke')
   }
   const clock=this.tour.fromTime(t),a=this.tour.fromTime(e.start),b=this.tour.fromTime(e.end)
   const phase=clamp((clock-a)/Math.max(.001,b-a))
   const num=Math.min(e.seq.length,Math.max(1,Math.ceil((b-a)/8.15)))
   const ix=Math.min(num-1,Math.floor(phase*num))
   const [name,subject]=(gone?'escape':e.seq[ix]).split('@')
   if(subject)id=subject
   return {id,name,key:ev.id+':'+ix+':'+id,k:phase*num-ix}
 }
 set(mode,id=this.focus){
   const prev=this.mode
   const before=this.mode==='director'?this.shot.id:this.focus
   this.mode=mode;this.focus=id
   if(mode==='free'&&prev!=='free')this.detach()
   if(mode!=='free'&&(prev!==mode||id!==before)){
     Object.assign(this.manual,{angle:-58*DEG,dist:1.42,alt:.168,zoom:1,bearing:0,elevation:-.022})
     if(mode==='aerial')Object.assign(this.manual,{angle:-.43,dist:4.63,alt:6.24})
     if(mode==='sea')Object.assign(this.manual,{angle:-42*DEG,dist:1.46,alt:.033})
   }
   this.keys.clear()
 }
 detach(){
   const q=this.shot
   this.freeTarget.copy(q.look)
   const d=q.position.clone().sub(q.look)
   this.freeDistance=Math.max(12,d.length());this.freeAzimuth=Math.atan2(d.x,-d.z)
   this.freeHeight=Math.asin(clamp(d.y/this.freeDistance,-.97,.97))
   this.manual.zoom=q.fov/36
 }
 orbit(dx,dy,pan=false){
   const m=this.manual
   if(this.mode==='bridge'){
     m.bearing-=dx*.0047;m.elevation=clamp(m.elevation+dy*.004,-.68,.77)
   }else if(this.mode==='free'){
     if(pan)this.pan(-dx,dy)
     else{this.freeAzimuth-=dx*.0057;this.freeHeight=clamp(this.freeHeight+dy*.004,-.18,1.547)}
   }else{
     m.angle-=dx*.0065
     m.alt=clamp(m.alt+dy*.00368*m.dist,.015,10*m.dist)
   }
 }
 pan(dx,dy){
    const f=this.freeDistance/this.height*.79,b=this.freeAzimuth
    this.freeTarget.x+=(-dx*Math.cos(b)-dy*Math.sin(b))*f
    this.freeTarget.z+=(-dx*Math.sin(b)+dy*Math.cos(b))*f
 }
 wheel(d){
   const m=this.manual,k=Math.exp(clamp(d,-230,230)*.00134)
   if(this.mode==='free')this.freeDistance=clamp(this.freeDistance*k,7.5,29000)
   else if(this.mode==='bridge')m.zoom=clamp(m.zoom*k,.23,1.48)
   else{
    const n=clamp(m.dist*k,.69,99)
    m.alt*=n/m.dist;m.dist=n
   }
 }
 move(dt){
   if(this.mode!=='free')return
   const down=k=>+this.keys.has(k)
   const step=dt*(down('ShiftLeft')?3.9:1)*this.height*.74
   this.pan((down('KeyD')-down('KeyA'))*step,(down('KeyW')-down('KeyS'))*step)
   this.freeTarget.y=clamp(this.freeTarget.y+(down('KeyE')-down('KeyQ'))*dt*this.freeDistance*.4,1,22000)
 }
 frame(t,cue,clean=false){
    const q=this.shot,m=this.manual,aut=this.mode==='director'
    q.id=aut?cue.id:this.focus
    const subject=this.sim.byId[q.id]
    const s=subject.state,b=s.bearing,L=subject.air?subject.spec.beam:subject.spec.length,aspect=this.factor()
    const f=q.position,o=q.look
    q.fov=36;q.roll=0;q.near=.37
    if(this.mode==='free'){
      const a=this.freeAzimuth,r=this.freeDistance*Math.cos(this.freeHeight)
      o.copy(this.freeTarget)
      f.set(o.x+Math.sin(a)*r,Math.max(2.05,o.y+Math.sin(this.freeHeight)*this.freeDistance),o.z-Math.cos(a)*r)
      q.fov=36*this.manual.zoom;q.near=Math.min(1,.07+.001*this.freeDistance)
    }else if(this.mode==='bridge'){
      const v=subject.watch??=subject.visitor?subject.plan.watch:watch(subject.plan)
      const qPitch=s.pitch+s.trim,qRoll=s.roll+s.list
      f.fromArray(v).applyEuler(bridgeAttitude.set(qRoll,Math.PI*.5-b,qPitch,'YZX'))
      f.x+=s.x;f.z+=s.z;f.y=Math.max(1.61,f.y+s.heave-s.sink)
      o.set(f.x+Math.sin(b+m.bearing)*135,f.y+Math.tan(m.elevation+qPitch*Math.cos(m.bearing)-qRoll*Math.sin(m.bearing))*135,f.z-Math.cos(b+m.bearing)*135)
      q.fov=54*m.zoom;q.roll=(qRoll*Math.cos(m.bearing)+qPitch*Math.sin(m.bearing))*.9;q.near=.076
    }else{
      let a,r,h,v,off=0
      if(aut){
        const [angle,radius,height,lens,offset,lead,arcLength,dolly]=shots[cue.name]||shots.column
        const p=smooth(0,1,cue.k)
        a=b+(angle+arcLength*p)*DEG
        r=(radius+dolly*p)*aspect
        h=height*(1-.12*p)
        v=offset
        off=clean?.014:lead
        if(cue.name==='opening'){off+=clean?.046:.109;v+=clean?0:.011}
        if(cue.name==='wideLoss')v-=.124*p
        if(cue.name==='hit'&&cue.loss){h+=.146;v+=.117;r+=.53}
        q.fov=lens
      }else{
        a=b+m.angle;r=m.dist*aspect;h=m.alt;v=.065;off=.051
        if(this.mode==='aerial'){q.fov=41;h*=Math.sqrt(aspect)}
      }
      if(subject.air){v=aut?v:.123;off=aut?off:0}
      else if(subject.visitor&&!aut)v=.121
      const side=L*off,cos=Math.cos(a),sn=Math.sin(a)
      const bob=1.-smooth(.06,.24,h)
      f.set(s.x+sn*r*L,Math.max(2.38,h*L)+bob*.31*Math.sin(t*.586),s.z-cos*r*L)
      o.set(s.x+cos*side,L*v+Math.min(0,-s.sink)*.034,s.z+sn*side)
      if(aut&&(cue.name==='mineRun'||cue.name==='mineWake')){
        const r=cue.name==='mineWake'?.458:.387
        o.x=s.x-L*r*Math.sin(b);o.z=s.z+L*r*Math.cos(b)
      }
      if(subject.air){
        f.y+=s.heave+1.782;o.y+=s.heave
        q.roll=s.roll*.245
      }
      q.near=clamp(r*L*.00181,.24,4)
    }
    return q
 }
}