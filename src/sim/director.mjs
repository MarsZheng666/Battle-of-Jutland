import {editList,takeAt,majorLoss,screenLife}from './edit.mjs'
import {bearingOfFire}from './firing-view.mjs'
import {secondBlast,slowCues}from './destruction.mjs'
import {impactPace}from './time.mjs'
import {Vector3,Euler}from 'three'
import {watch}from '../models/watch.mjs'
const bridgeAttitude=new Euler()
import {DEG,TAU,arc,mix,smooth,clamp,lastWhere}from './geo.mjs'
import {cues,direction,shots,cutaways}from '../../data/storyboard.mjs'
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
      const partBegin=this.parts.length,begin=clock
      let t=a
      const dwell=(seconds,duration)=>{const n=Math.min(b,t+seconds);append(t,n,duration);t=n}
      const impact=(seconds,duration)=>dwell(seconds,duration/impactPace)
      const death=db.damage.find(d=>d.kind==='lost'&&d.ship===event.ship&&Math.abs(d.time-a)<1)
      if(a===59209){
        dwell(81,7.3);dwell(15,4.7);dwell(16,5.4)
      }else if(a===69780){
        dwell(20,6.3);dwell(100,11.6)
      }else if(death?.style==='double'){
        impact(4,6.5)
        dwell(secondBlast-7,8)
        dwell(3,2)
        impact(4,7)
        dwell(death.duration-secondBlast-4,12)
      }else if(death&&death.style!=='adrift'){
        impact(3.25,6.5)
        dwell(13,7)
        const settling=Math.min(death.duration-16,102)
        // Avoid dragging out the last few seconds of a short sinking.
        dwell(settling,Math.min(11.5,settling/.9))
       }else if(a===96300)dwell(155,8.7)
      else if(a===97800)dwell(37,7.4)
      else if(a===54480)dwell(17,8)
      else if(a===55488)dwell(25,10)
      else if(event.shot==='impact'){
        impact(7,8)
        dwell(15,5)
      }else if(event.shot==='salvo')dwell(9,8.5)
      else if(event.shot==='hit')impact(7,6.5)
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
      // Extend guide time only. Historical timestamps and the selected
      // rate in any manual mode stay exactly as supplied.
      const reading=Math.min(26,1+event.detail.length*.25)
      if(clock-begin<reading){
        const factor=reading/(clock-begin)
        clock=begin
        for(const p of this.parts.slice(partBegin)){
           p.unit=clock;p.duration*=factor;p.speed/=factor
           clock+=p.duration
        }
      }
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
   this.takes=editList(this)
   this.width=1280;this.height=800;this.keys=new Set()
   this.shot={id:'lion',position:zero(),look:zero(),fov:36,roll:0,near:.36}
   this.manual={angle:-54*DEG,dist:1.34,alt:.153,zoom:1,bearing:0,elevation:0}
   this.freeTarget=zero()
   this.freeDistance=200;this.freeAzimuth=1;this.freeHeight=.25
   this.handle=null;this.flight=null
 }
 aspect(w,h){this.width=w;this.height=h}
 factor(){return clamp(1.69*this.height/this.width,.92,3.1)}
 cue(t){return takeAt(this,t)}
 story(t){
   const pre=cutaways.find(m=>t>=m.start&&t<m.end)
   if(pre)return {id:pre.id,name:pre.name,key:'pre'+pre.start,k:smooth(pre.start,pre.end,t),in:pre.start,out:pre.end}
   const ev=this.sim.event(t),e=this.cues[ev.id]
   const m=lastWhere(this.cutaways,'time',t+13),loss=this.cutaways[m]
   if(loss){
     const important=majorLoss(loss)
     const age=t-loss.time
     const len=screenLife(loss)
     if(age<len&&(ev.ship===loss.ship||ev.time<loss.time)){
       const ship=this.sim.byId[loss.ship]
       if(ship.id==='pommern'&&age>=15&&age<44){
          return {id:ship.id,name:'upturned',k:smooth(15,44,age),key:'astern'+ship.id,loss,in:loss.time+15,out:loss.time+44}
       }
       const range=important?age>19?'wideLoss':'loss':age>29?'rise':'hit'
       return {id:loss.ship,name:range,k:smooth(-13,len,age),key:'loss'+loss.ship+range,loss,in:loss.time-13,out:loss.time}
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
   const num=e.takes??1
   const ix=Math.min(num-1,Math.floor(phase*num))
   const [name,subject]=(gone?'escape':e.seq[ix]).split('@')
   if(subject)id=subject
   return {id,name,key:ev.id+':'+ix+':'+id,k:phase*num-ix,
     in:this.tour.time(mix(a,b,ix/num)),out:this.tour.time(mix(a,b,(ix+1)/num))}
 }
 set(mode,id=this.focus){
   const prev=this.mode
   const before=this.mode==='director'?this.shot.id:this.focus
   this.mode=mode;this.focus=id;this.handle=null;this.flight=null
   if(mode==='free'&&prev!=='free')this.detach()
   if(mode!=='free'&&(prev!==mode||id!==before)){
     Object.assign(this.manual,{angle:-58*DEG,dist:1.42,alt:.168,zoom:1,bearing:0,elevation:-.022})
     // Start on the clear side when a much larger vessel comes alongside.
     // This initial choice leaves manual orbit completely unconstrained.
     if(mode==='bridge'&&this.sim.byId[id]?.airship)this.manual.elevation=-.266
     if(mode==='aerial')Object.assign(this.manual,{angle:-.43,dist:4.63,alt:6.24})
     if(mode==='sea')Object.assign(this.manual,{angle:-42*DEG,dist:1.46,alt:.033})
     if(id==='spitfire'&&(mode==='sea'||mode==='follow'))this.manual.angle*=-1
   }
   this.keys.clear()
 }
 // Arrive on the near side of the selected vessel. The endpoint is the
 // ordinary follow shot evaluated against its live position on each frame.
 approach(){
   const q=this.shot,subject=this.sim.byId[this.focus],s=subject.state
   const start=q.position.clone(),dx=start.x-s.x,dz=start.z-s.z
   const dist=Math.hypot(dx,dz,start.y-(subject.air?s.heave:0))
   const length=Math.max(subject.spec.length,subject.spec.beam)
   const az=arc(Math.atan2(dx,-dz)-s.bearing)
   const angle=(az<0?-1:1)*clamp(Math.abs(az),.61,Math.PI-.61)
   Object.assign(this.manual,{angle,dist:1.42,alt:.18})
   const dir=q.look.clone().sub(start),depth=dir.length()
   this.flight={start,dir:dir.normalize(),depth,roll:q.roll,near:q.near,fov:q.fov,
     lift:Math.min(1100,dist*.075),decay:Math.log1p(dist/Math.max(length*1.4,80)),
     elapsed:0,duration:clamp(.62+Math.log1p(dist/500)*.385,.66,2.35)}
 }
 fly(dt){
   if((this.flight.elapsed+=dt)>=this.flight.duration)this.flight=null
 }
 approachFrame(q){
   const a=this.flight,k=clamp(a.elapsed/a.duration),p=smooth(0,1,k)
   // Compress the range logarithmically, leaving time to read the final
   // approach even when the label was many kilometres away.
   const u=a.decay<1e-6?p:Math.expm1(-a.decay*p)/Math.expm1(-a.decay)
   const f=q.position,o=q.look
   f.lerp(a.start,1-u)
   f.y+=a.lift*4*u*(1-u)
   if(k<.32){
     const turn=smooth(0,.32,k),depth=o.distanceTo(f)
     o.sub(f).normalize().lerp(a.dir,1-turn).normalize()
       .multiplyScalar(mix(a.depth,depth,turn)).add(f)
   }
   q.roll=mix(a.roll,q.roll,p)
   q.near=mix(a.near,q.near,u)
   q.fov=mix(a.fov,q.fov,p)
 }
 // Orbit is a temporary adjustment inside the director view. Store the
 // current camera on a sphere in the subject frame, never as a free eye.
 // This also works when the film is paused and during an automatic cut.
 grab(){
   if(this.mode!=='director')return false
   if(this.handle&&this.handle.clock<2.9){
     this.handle.clock=0
     return false
   }
   const q=this.shot,ship=this.sim.byId[q.id]
   if(!ship)return false
   const s=ship.state,L=Math.max(ship.spec.length,ship.spec.beam)
   const dx=q.position.x-s.x,dz=q.position.z-s.z,h=q.position.y-(ship.air?s.heave:0)
   const radius=Math.hypot(dx,dz,h)
   const phi=Math.atan2(dx,-dz)
   const o=q.look
   this.handle={id:q.id,key:this.currentCut,clock:0,angle:arc(phi-s.bearing),
      rad:radius/L,pitch:Math.atan2(h,Math.hypot(dx,dz)),lens:q.fov,
      side:((o.x-s.x)*Math.cos(phi)+(o.z-s.z)*Math.sin(phi))/L,
      along:((o.x-s.x)*Math.sin(phi)-(o.z-s.z)*Math.cos(phi))/L,
      up:(o.y-(ship.air?s.heave:0))/L,roll:q.roll,L}
   return true
 }
 release(now,held){
   const m=this.handle
   if(!m)return false
   if(held)m.clock=0
   else m.clock+=now
   if(m.clock<4.8)return false
   this.handle=null
   return true
 }
 adjust(q,cue,ship){
   const m=this.handle
   if(!m)return
   // A drag belongs to one shot. A new take always gets its own camera,
   // even with the pointer held down or while easing back to the film.
   if(m.id!==ship.id||m.key!==cue.key||cue.name==='chart'){
     this.handle=null
     return
   }
   const s=ship.state,L=m.L,base=ship.air?s.heave:0
   const w=1-smooth(2.9,4.8,m.clock)
   const f=q.position,o=q.look,az=Math.atan2(f.x-s.x,s.z-f.z)
   const a=s.bearing+m.angle,alpha=az+arc(a-az)*w
   const r=m.rad*L
   const d=mix(Math.hypot(f.x-s.x,f.z-s.z),r*Math.cos(m.pitch),w)
   f.set(s.x+Math.sin(alpha)*d,Math.max(2.38,mix(f.y,base+Math.sin(m.pitch)*r,w)),s.z-Math.cos(alpha)*d)
   o.x=mix(o.x,s.x+L*(Math.cos(a)*m.side+Math.sin(a)*m.along),w)
   o.z=mix(o.z,s.z+L*(Math.sin(a)*m.side-Math.cos(a)*m.along),w)
   o.y=mix(o.y,base+L*m.up,w)
   q.roll=mix(q.roll,m.roll,w)
   q.fov=mix(q.fov,m.lens,w)
   q.near=clamp(d*.00181,.153,4)
 }
 detach(){
   const q=this.shot
   this.freeTarget.copy(q.look)
   const d=q.position.clone().sub(q.look)
   this.freeDistance=Math.max(12,d.length());this.freeAzimuth=Math.atan2(d.x,-d.z)
   this.freeHeight=Math.atan2(d.y,Math.hypot(d.x,d.z))
   this.manual.zoom=q.fov/36
 }
 orbit(dx,dy,pan=false){
   const m=this.manual
   if(this.mode==='director'&&this.handle){
     const a=this.handle
     a.angle=arc(a.angle-dx*.0063)
     a.pitch=clamp(a.pitch+dy*.0042,.009,1.552)
     const weight=Math.exp(-Math.hypot(dx,dy)*.008)
     a.side*=weight;a.along*=weight
     a.up=mix(.069,a.up,weight)
   }else if(this.mode==='bridge'){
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
   if(this.mode==='director'&&this.handle){
     this.handle.rad=clamp(this.handle.rad*k,.697,99)
   }else if(this.mode==='free')this.freeDistance=clamp(this.freeDistance*k,7.5,29000)
   else if(this.mode==='bridge')m.zoom=clamp(m.zoom*k,.23,1.48)
   else{
    const n=clamp(m.dist*k,.69,99)
    m.alt*=n/m.dist;m.dist=n
   }
 }
 move(dt){
   if(this.mode!=='free')return
   const down=k=>+this.keys.has(k)
   const step=dt*(down('Shift')?3.9:1)*this.height*.74
   this.pan((down('KeyD')-down('KeyA'))*step,(down('KeyW')-down('KeyS'))*step)
   this.freeTarget.y=clamp(this.freeTarget.y+(down('KeyE')-down('KeyQ'))*dt*this.freeDistance*.4,1,22000)
 }
 frame(t,cue,clean=false){
    const q=this.shot,m=this.manual,aut=this.mode==='director'
    q.id=aut?cue.id:this.focus
    const subject=this.sim.byId[q.id]
    const s=subject.state,b=s.bearing,L=Math.max(subject.spec.length,subject.spec.beam),aspect=this.factor()
    const f=q.position,o=q.look
    q.fov=36;q.roll=0;q.near=.37;q.aim=null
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
        const fire=bearingOfFire(subject,t,cue)
        if(fire){
          q.aim=fire.shot.to.id
          // Keep the aim above the deck, with the target on the horizon.
          // Height is limited by the vertical angle of view, not range.
          if(cue.name==='opening'){
            r=(1.376-.079*p)*aspect;h=.199-.024*p
            v=.107;off=clean?.056:.154
          }
          a=fire.heading+Math.PI+Math.atan2(off,r)+(p-.5)*(fire.pair?.029:.089)
          h=Math.min(h,v+.146*r)
          if(!cue.loss)h=Math.max(h,.142)
          const dual=cue.in>=69780&&cue.in<69900&&subject.id==='ironduke'
          const minLens=dual?2*Math.atan(.201*this.height/this.width)/DEG:32
          q.fov=Math.max(lens,32,minLens)
          if(fire.shot.to.airship){
             const target=fire.shot.to.state
             const lift=Math.atan2(target.heave,Math.hypot(target.x-s.x,target.z-s.z)+r*L)
             // Place the firing ship below centre, leaving sky for the target.
             h=.135
             v=h+Math.tan(.51*lift-.039)*r
             q.fov=Math.max(36,28+lift/DEG)
          }
        }
      }else{
        a=b+m.angle;r=m.dist*aspect;h=m.alt;v=.065;off=.051
        if(this.mode==='aerial'){q.fov=41;h*=Math.sqrt(aspect)}
      }
      if(subject.airship){v=aut?v:-.006;off=aut?off:0}
      else if(subject.air){v=aut?v:.123;off=aut?off:0}
      else if(subject.visitor&&!aut)v=.121
      const side=L*off,cos=Math.cos(a),sn=Math.sin(a)
      const bob=1.-smooth(.06,.24,h)
      f.set(s.x+sn*r*L,Math.max(2.38,h*L)+bob*.31*Math.sin(t*.586),s.z-cos*r*L)
      o.set(s.x+cos*side,L*v+Math.min(0,-s.sink)*.034,s.z+sn*side)
      if(aut&&cue.name==='passing'&&!q.aim){
        const wreck=this.sim.byId.queenmary.state
        const x=wreck.x-63*Math.sin(wreck.bearing),z=wreck.z+63*Math.cos(wreck.bearing)
        o.x=mix(s.x,x,.58);o.z=mix(s.z,z,.58)
      }
      if(aut&&cue.name==='upturned'){
        const stern=L*(.19+.142*smooth(15,31,t-cue.loss.time))
        o.x-=stern*Math.sin(b);o.z+=stern*Math.cos(b)
      }
      if(aut&&(cue.name==='mineRun'||cue.name==='mineWake')){
        const r=cue.name==='mineWake'?.458:.387
        o.x=s.x-L*r*Math.sin(b);o.z=s.z+L*r*Math.cos(b)
      }
      if(subject.air){
        if(subject.airship)f.y=s.heave+h*L
        else f.y+=s.heave+1.782
        o.y+=s.heave
        q.roll=s.roll*.245
      }
      q.near=clamp(r*L*.00181,.24,4)
    }
    if(aut){
      this.currentCut=cue.key
      this.adjust(q,cue,subject)
    }else if(this.flight)this.approachFrame(q)
    return q
 }
}
