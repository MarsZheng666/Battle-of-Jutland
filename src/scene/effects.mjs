import {activeLantern}from '../models/illumination.mjs'
import * as T from 'three'
import {SprayField}from './spray.mjs'
import {PlumeField}from './combustion.mjs'
import {Particles}from './particles.mjs'
import {Laying}from './laying.mjs'
import {Hawsers}from './assistance.mjs'
import {hullPoint}from '../models/hull.mjs'
import {bursts,emission,ruptures,leavesFlame}from '../sim/destruction.mjs'
import {WakeField}from './wake.mjs'
import {sample}from '../sim/tracks.mjs'
import {shellAt}from '../sim/ballistics.mjs'
import {localPoint}from './fleet.mjs'
import {mix,clamp,seed,smooth,range,arc,KNOT,TAU,DEG} from '../sim/geo.mjs'
import {seaLevel}from '../sim/weather.mjs'
import {baseGLSL,tone}from './atmosphere.mjs'

const temp=new T.Vector3(),tail=new T.Vector3(),origin=new T.Vector3(),aim=new T.Vector3()
const axisZ=new T.Vector3(0,0,1),dummy=new T.Object3D(),axisY=new T.Vector3(0,1,0)
const roll=e=>2*seed(e)-1
const tex=/*glsl*/`
 varying float depth;
 varying vec3 world;
 void main(){
   depth=uv.y;
   world=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`
function searchlight(U){
 const g=new T.CylinderGeometry(1,.008,1,18,1,true)
 g.translate(0,.5,0)
 const m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   forceSinglePass:true,vertexShader:tex,fragmentShader:baseGLSL+`
    varying float depth;
    varying vec3 world;
    void main(){
       float l=(1.-smoothstep(.0,1.,depth))*.084+.011;
       gl_FragColor=vec4(vec3(.699,.774,.827),l*exp(-length(world-cameraPosition)/4000.));
       ${tone}
    }`})
 const n=new T.Mesh(g,m);n.frustumCulled=false;n.renderOrder=7
 return n
}
export class Effects{
 constructor(U){
    this.scene=new T.Scene();this.p=new Particles(U);this.spray=new SprayField(U,this.scene)
    this.plumes=new PlumeField(U,this.scene)
    this.wake=new WakeField(U)
    this.laying=new Laying(U);this.scene.add(this.laying.mesh)
    this.hawsers=new Hawsers()
    this.scene.add(this.p.mesh,this.p.distant.mesh,this.wake.mesh,this.hawsers.mesh)
    this.lights=Array.from({length:8},()=>searchlight(U))
    for(let m of this.lights)this.scene.add(m)
    this.shells=new T.InstancedMesh(new T.SphereGeometry(1,7,4),new T.MeshBasicMaterial({color:0x222226}),300)
    this.shells.frustumCulled=false
    this.scene.add(this.shells);this.q={};this.shocks=U.uShock.value
 }
 flash(x,y,z,strength){
   const cam=this.camera
   const v=strength/(1+((x-cam.x)**2+(z-cam.z)**2)/70000)
   let j=0
   for(let i=1;i<4;i++)if(this.brightness[i]<this.brightness[j])j=i
   if(v>this.brightness[j]){
     this.brightness[j]=v
     this.shocks[j].set(x,y,z,strength)
   }
 }
 stacks(s,d,l){
   const q=s.state
   if((q.deadMachinery&&(!q.sinking||q.speed<.7))||q.progress>.12||q.lost||d>this.w.visibility*1.62)return
   const {time:t,windX,windZ,base,p}=this
   const slots=s.plan.stacksPlan
   const body=s.plan.large,active=clamp(.07+q.speed/s.spec.speed)
   const step=d<1350?.215:d<3500?.275:d<6000?.316:.428
   const mult=d<1300?1:d<4500?1.22:1.83
   let total=d<1900?37:d<4400?31:25
   if(l===3&&d>5400)total=24
   const count=slots.length
   const rate=step*(this.quality===0?1.49:1)
   for(let i=0;i<count;i++){
     if((q.blast>.2&&i===0)||(d>2700&&i%2===1)||(d>4900&&i))continue
     const [a,,width,h]=slots[i],offset=seed(s.serial*31+i*7)*.61
     let cadence=rate*(i===0?1:1.27)
     for(let j=0;j<3;j++){
       let begin=[0,4,13][j],end=[4,13,total][j]
       const first=Math.floor((t-offset-begin)/cadence)
       for(let m=first;m*cadence+offset>t-end;m--){
         const start=m*cadence+offset,age=t-start
         const key=(m%60053)+i*182.17+s.serial*121.36
         const u=age/total,birth=smooth(-.46,.44,age),rho=seed(key)
         const span=(width*(.99+.117*rho)+age*(1.84+.65*rho))*mult
         const dt=age*(1.-.59*Math.exp(-age*.685))
         const prev=sample(s.track,t-dt,this.q)
         const x=prev.x+Math.sin(prev.bearing)*a-base.x+windX*age*.883
         const z=prev.z-Math.cos(prev.bearing)*a-base.z+windZ*age*.883
         const vy=body?1:.866
         const rise=vy*(4.53*Math.log(1+age*1.35)+age*.72)
         const y=h+rise+q.heave-.16+roll(key+1.43)*age*.266
         const wobble=age*.262
         const opacity=(.345+.116*rho)*(.16+.87*active)*birth*(1-smooth(.01,.965,u))
         p.add(x+wobble*roll(key+3),y,z+wobble*roll(key+7),span*1.23,span*1.09,
          opacity*(j===2?.49:j===1?.73:1),0,age,key%103,roll(key+4)*2.74+age*.063,0,seed(key+.02))
       }
       cadence*=1.84
     }
   }
 }
 bow(s,d){
   const {p,base,time:t,w}=this,q=s.state
   if(d>4900||q.adrift||q.speed<3.5||q.progress>.072||q.foregone>.2)return
   const h=s.plan.h,width=s.plan.w,boost=clamp(q.speed/24,0,1.286),r=clamp(s.plan.w/11,.48,1.37)
   const sn=Math.sin(q.bearing),cs=Math.cos(q.bearing)
   const n=d<750?49:d<2200?22:9
   for(let a of [-1,1]){
     for(let i=0;i<n;i++){
       const k=i*6.711+a*211.81+s.serial*73
       const j=t*(.85+.47*seed(k))+seed(k*1.61)
       const f=j-Math.floor(j)
       const u=seed(k+Math.floor(j)),v=seed(k+4.3)
       const L=(h*(1-.243*f-.188*u))
       const b=width*(.033+u*.35+f*(.55+.36*v))*a
       const x=q.x+sn*L+cs*b,z=q.z-cs*L+sn*b
       const height=(d<850?seaLevel(x,z,t,w.swell,3):0)+.21+4*f*(1-f)*(1.14+1.67*u)*r*boost
       const size=(1.66+3.37*f+2.8*u)*r*boost
       p.add(x-base.x,height,z-base.z,size*(1.03+f),size*(.41+.235*u),
         (.314+.187*v)*Math.sin(f*Math.PI)*boost,3,f,k%103,roll(k)*.58)
     }
     for(let i=0;i<8;i++){
       const u=i/8,k=t*.814+i*.161
       const x=q.x-h*(1+u)*sn+cs*width*.62*a,z=q.z+h*(1+u)*cs+sn*width*.62*a
       p.add(x-base.x,.676+Math.sin(k)*.44,z-base.z,(15+u*13)*r,4.6*r,(.47-.43*u)*boost,3,k%20,24+i,0)
     }
   }
 }
 shot(v){
   const {p,time:t,base,windX,windZ}=this
   const age=t-v.time,s=v.from,k=clamp(v.calibre/343,.235,1.26)
   const near=Math.hypot(v.a.x-base.x-this.camera.x,v.a.z-base.z-this.camera.z)<7200
   for(const star of v.stars){
     const u=t-star.start
     if(u<0)continue
     if(near&&u<18){
       const i=star.index,sn=Math.sin(star.azimuth),cs=Math.cos(star.azimuth)
       const hd=sn,cd=cs
       const gx=star.muzzle.x-base.x,gz=star.muzzle.z-base.z,gy=star.muzzle.y
       const seed0=v.id*71.61+i*12.79
       const heat=(1-smooth(.021,.69,u))
       if(u<.91){
         const expansion=clamp(.264+u*2.87),b=expansion*k
         for(let j=0;j<9;j++){
           const r=j/9,se=seed0+j*.41
           const dx=roll(se)*6.27*r*b,speed=17*r*b
           const size=(7+11*r+4*seed(se))*b
           p.add(gx+sn*speed+cd*dx,gy+speed*Math.sin(star.pitch)+roll(se-1.11)*3.25*b,gz-cs*speed+hd*dx,
              size*1.17,size*(.86+.28*seed(se+.8)),heat*.966,2,u,se%113,roll(se-2.2)*3,heat*.83+.211-r*.242)
         }
         p.add(gx+sn*7*k,gy+.51,gz-cs*7*k,k*64,k*49,heat*.49,5,u,seed0%173)
         this.flash(gx,gy,gz,heat*2.31*k)
       }
       const f=1-smooth(.3,16,u)
       const n=k>.62?9:4
       for(let j=0;j<n;j++){
         const id=seed0+j*3.37,jitter=seed(id),dist=k*(.74+10*jitter+14*(1.-Math.exp(-u*1.18)))
         const radial=(roll(id+7)*(.133+.39*j/n)*(.59+dist*.96+u*2.2))
         const span=k*(7.4+10.2*jitter+u*3.1)*(.57+.43*smooth(0,.369,u))
         p.add(gx+dist*sn+radial*cd+u*windX*.81,gy+u*1.26+dist*.178+roll(id+3)*span*.265,gz-dist*cs+radial*hd+u*windZ*.81,
           span*1.33,span,f*.459*smooth(.0,.218,u),1,u,id%109,roll(id)*2+u*.116,heat*.84,jitter)
       }
     }
     const e=t-star.time
     if(e<0&&this.shells.count<290){
       const a=shellAt(star,t,this.q)
       dummy.position.set(a.x-base.x,a.y,a.z-base.z)
       dummy.scale.set(v.calibre*.00056,v.calibre*.00056,v.calibre*.00232)
       dummy.quaternion.setFromUnitVectors(axisZ,temp.set(a.vx,a.vy,a.vz).normalize())
       dummy.updateMatrix()
       this.shells.setMatrixAt(this.shells.count++,dummy.matrix)
     }else if(!star.hit&&e>=0&&e<9)this.splash(star.x-base.x,star.z-base.z,e,k,(v.from.serial+1)*109+v.time+star.id*2.19,star.azimuth)
   }
 }
 splash(x,z,e,k,id,course){
    this.spray.impact(x,z,e,k,id,course)
 }
 eruption(s,h,e,stage,phase){
   e-=stage.delay
   const gain=stage.gain
   const {p,base,windX,windZ}=this
   if(e<0||e>146)return
   const k=h.power*gain*(s.plan.large?1:s.plan.med?.83:.58),power=clamp(k*1.44)
   const q=emission(s,h,stage,this.q),hd=Math.sin(q.bearing),cd=Math.cos(q.bearing)
   const x=q.x-base.x,z=q.z-base.z
   const y=s.plan.top-1
   if(stage.kind==='underwater'){
     if(e<9)this.splash(x,z,e,k*1.48,s.serial,q.bearing)
     if(e<1)this.flash(x,.16,z,1.68*(1-smooth(.05,.56,e)))
     return
   }
   if(h.style==='break'){
     if(e>=28)return
     // S35: the ship broke in two. Spray at the hit and from water
     // rushing into the fracture, no magazine column is attested.
     if(e<8)this.splash(x,z,e,.39,s.serial)
     for(let j=0;j<63;j++){
        const id=s.serial+j*12.716,u=e-seed(id)*1.37
        if(u<=0)continue
        const r=(1-Math.exp(-u*1.2))*(.63+.57*seed(id+7))
        const w=3.2+r*7+u*.9
        const h=y+3+(8+6*seed(id+1))*r+u*1.27+roll(id+3)*u*.41
        p.add(x+r*roll(id+5)*7+windX*u*.81,h,z+r*roll(id+8)*7+windZ*u*.81,w,w*1.32,
           .61*(1-smooth(2,26,u)),6,u,id%161,roll(id+1)*2.89,.65*(1-smooth(0,1.1,u)))
     }
     for(let j=0;j<14;j++){
        const u=e-.33-j*1.05
        if(u<=0||u>7.74)continue
        const d=roll(j*44+s.serial)*(2.51+j*2.16),v=roll(j*73+s.serial)*5.6
        this.splash(x+d*hd+v*cd,z-d*cd+v*hd,u,.054,j*53+s.serial)
     }
     return
   }
   if(h.style==='dud'){
     // D172. A cold strike with no shell detonation and no sustained flame.
     if(e>=2)return
     for(let i=0;i<18;i++){
       const j=i*19.74+s.serial,f=e-seed(j)*.094
       if(f<0)continue
       const yp=y+f*(seed(j+4)*6.14-4.905*f)
       if(yp<0)continue
       const r=.05+.12*seed(j+2)
       p.add(x+cd*3+roll(j+5)*f*7,yp,z+hd*3+roll(j+7)*f*7,r,r*2.7,.92,7,f,j%117,.86*roll(j-3),.62*(1-smooth(0,.74,f)))
     }
     return
   }
   if(e<9&&['waterline','torpedo','scuttle','capsize','bow'].includes(h.style))this.splash(x,z,e,k*1.53,s.serial)
   const major=ruptures.has(h.style)
   const water=['scuttle','waterline','torpedo','capsize','bow'].includes(h.style)
   const flashTime=major?3.81:h.style==='forehit'?.173:water?.44:1.52
   const r=major?(64*k):water?8*k:28*k
   const f=clamp(e/flashTime),flash=1-smooth(.065,.91,f)
   if(e<flashTime){
      this.flash(x,y+6+e*11,z,(major?6.93:2.16)*flash*k)
      p.add(x,y+r*.2,z,r*4.16,r*3.26,flash*(major?.34:.681),5,e,s.serial+phase)
      for(let i=0;i<(major?0:15);i++){
        const id=s.serial+i*43.17+phase
        const a=seed(id),u=seed(id+1.3)
        const w=r*clamp(.041+f*3.7),span=w*(.37+.696*u)
        const dx=w*roll(id-.67)*.466,dz=w*roll(id+.26)*.425
        const baseRise=w*(.11+1.064*a)
        p.add(x+dx*hd+dz*cd,y+baseRise*(.653+.72*a)+f*w*.35,z-dx*cd+dz*hd,
          span*.968,span*(1.11+.41*a),.96*(1-smooth(.16,.99,f)),2,e,id%151,roll(id+.72)*2.27,1.23-1.16*f-u*.512)
      }
   }
   if(major&&e<14.6){
     for(let i=0;i<112;i++){
       const id=i*21.31+s.serial*11.32+phase*277.831,e2=e-.86*seed(id+3.11)
       if(e2<=0)continue
       const r=.867*seed(id+.87)*k+.194,theta=TAU*seed(id+7.2)
       const height=(39+84*seed(id))*k*e2-4.905*e2*e2
       if(height<0)continue
       const drift=(11+36*seed(id-.52))*e2*k
       const xx=x+Math.sin(theta)*drift,zz=z+Math.cos(theta)*drift
       p.add(xx,y+height,zz,r,r*1.42,1-smooth(6.2,12.74,e),7,e,id%93,theta+e*.96,seed(id)*.82*(1-smooth(.16,4.7,e)))
       if(i%4===0&&e<5.43){
         p.add(xx,y+height*.986,zz,1.4+r*e*.472,2.16+r*e,.423*(1-smooth(.42,2.47,e)),6,e,id%71,.22*Math.cos(theta))
       }
     }
   }
   if(major)this.plumes.add(x,y,z,k,e,s.serial+phase,hd,cd)
 }
 burning(s,h,e){
   const {time,windX,windZ,base,p}=this
   const major=ruptures.has(h.style)
   const extent=s.plan.h*h.at,k=h.power*(s.plan.large?1:s.plan.med?.794:.53)
   if(e<195)for(const [phase,burst]of bursts(h).entries())this.eruption(s,h,e,burst,phase)
   if(h.style==='steam'&&e<h.duration+16){
      for(let i=0;i<44;i++){
        const t=Math.floor(time*3-i)/3,u=time-t
        if(h.time>t||t>h.time+h.duration)continue
        const a=sample(s.track,t,this.q),size=3.1+1.18*u
        const x=a.x+Math.sin(a.bearing)*extent+Math.cos(a.bearing)*5+windX*u*.91
        const z=a.z-Math.cos(a.bearing)*extent+Math.sin(a.bearing)*5+windZ*u*.91
        p.add(x-base.x,s.plan.top+8+u*1.72,z-base.z,size,size*1.52,.72*(1-smooth(6,15,u)),3,u,i*.53,Math.sin(t))
      }
   }
   if(h.style==='foregone'&&e<65){
      const a=localPoint(s,base,extent+6,.8,0,temp)
      for(let j=0;j<9;j++)if(e>j*5&&e-j*5<8)this.splash(a.x,a.z,e-j*5,.11,j)
   }
   if(!leavesFlame(h)&&h.style!=='machinery'&&(h.style!=='minor'||h.kind==='repair'))return
   const current=localPoint(s,base,extent,s.plan.top,0,temp)
   const q0=s.state
   const detached=h.ship==='pommern'&&h.kind==='lost'
   if(detached&&e>2&&e<58){
      // A short shower of splinters is followed by jets at the rupture,
      // then water washing over the capsizing stern and the rudder.
      const cs=Math.cos(q0.bearing),sn=Math.sin(q0.bearing)
      for(let i=0;i<37;i++){
        const w=s.serial*171+i*34.6
        const u=e-(i<8?3+i*.78:i<25?12+(i-8)*1.03:33+(i-25)*1.046)
        if(u<0||u>8.6)continue
        const aft=i<8?roll(w)*6:i<25?-s.plan.h*(.12+.806*seed(w+4)):-s.plan.h*(.8+.31*seed(w+4))
        const side=i<8?roll(w+3)*5:(i%2?1:-1)*(s.plan.w*.65+2*roll(w))
        this.splash(q0.x-base.x+aft*sn+side*cs,q0.z-base.z-aft*cs+side*sn,u,.016,w,q0.bearing)
      }
   }
   const aft=h.style==='double'||detached
   const opacity=(aft?1-smooth(detached?7:4,15,e):1)*clamp(smooth(0,1,e)*(1-smooth(h.duration*.642,h.duration,e))*(1-smooth(.162,.57,q0.progress)))
   const small=h.style==='machinery'||h.style==='minor'
   if(!small&&opacity>.03){
     const burn=major?(1-.54*smooth(2,18,e)):.82-.13*smooth(2,46,e)
     for(let i=0;i<(major?25:13);i++){
       const id=s.serial+.346+i*5.3,t=time*(.44+.36*seed(id))+seed(id+2),u=t-Math.floor(t)
       const span=(6+13*seed(id+3.99))*k*(.81+.41*u)*burn
       const rise=(2+u*16)*k*burn
       const x=current.x+roll(id-2.1)*9*k+windX*u,z=current.z+roll(id+5.1)*8*k+windZ*u
       p.add(x,current.y+rise,z,span,span*(1.47+u*.57),opacity*(1-smooth(.19,.96,u)),2,2*u,id,roll(id*2)*.53,.53+.31*burn-.81*u)
     }
     this.flash(current.x,current.y+3,current.z,.44*k*opacity*burn*(.8+.13*Math.sin(time*13.92)))
   }
   let dt=major?.313:.493
   for(let m=Math.floor(time/dt);m*dt>time-47;m--){
     const u=time-m*dt
     if(u>e||major&&u<2.36)continue
     const id=s.serial+2.61*(m%431)
     const q=sample(s.track,time-u,this.q)
     const x=q.x-base.x+Math.sin(q.bearing)*extent+windX*u*.788,z=q.z-base.z-Math.cos(q.bearing)*extent+windZ*u*.788
     const span=(12+2.16*u)*(.941+.25*seed(id))*Math.max(.43,k)
     const fade=(aft?1-smooth(5,14,e-u):1)*clamp(1-smooth(7,47,u))*(1-smooth(h.duration*.6,h.duration,e-u))
     p.add(x+roll(id-.37)*span*.191,s.plan.top+2+Math.pow(u,.83)*6.31*k,z+roll(id+.47)*span*.21,span,span*1.1,
       (.46+.26*seed(id+4))*fade*(small?.53:.92),6,u,id%179,roll(id+9.19)*2.96+u*.04,small?0:.56*(1-smooth(0.,3.43,u)),seed(id)*.44)
   }
 }
 contact(sim,c){
    const e=this.time-c.time,s=sim.byId[c.b]
    const at=c.station*s.plan.h
    const a=localPoint(s,this.base,...hullPoint(s.plan,at,0,c.side),temp)
    const power=c.a==='posen'||c.a==='nassau'?1:.74
    if(e<2.58){
      this.flash(a.x,2.6,a.z,.24*power*(1-e/2.58))
      for(let i=0;i<58;i++){
        const j=i*21.61+s.serial,f=e-seed(j)*.66
        if(f<0)continue
        const y=2.89+f*(2.67+seed(j+3)*8.82-4.905*f)
        if(y<0)continue
        const r=.16+.17*seed(j+5)
        this.p.add(a.x+roll(j+6)*f*5.2,y,a.z+roll(j-.411)*f*5.2,r,r*2.2,.93,7,f,j%137,.93*roll(j+1),.81*(1-smooth(0,.9,f)))
      }
    }
    for(let i=0;i<19;i++){
      const j=i*71.55+s.serial,d=e-seed(j)*3.51
      if(d<0||d>7)continue
      const h=(2.7+seed(j+1)*2)*power*(1+d*.317)
      this.p.add(a.x+roll(j+2)*d,1.42+Math.sin(Math.min(3.14,d*1.27))*2.85,a.z+roll(j+3)*d,h*1.8,h*1.43,
       .688*(1-smooth(0,6,d)),3,d,i+27,.42*roll(j))
    }
 }
 smokeScreen(ship,start,end){
   const {time,base,windX,windZ,p}=this
   const hdg=ship.state.bearing
   for(let m=Math.floor(time);m>time-136;m-=2){
     const u=time-m
     if(m<start||m>end||m>=ship.lossAt)continue
     const q=sample(ship.track,m,this.q)
     const x=q.x-base.x+windX*u*.86,z=q.z-base.z+windZ*u*.86
     const size=28+u*.89
     p.add(x+roll(m+1)*4,11+u*.32,z,size*1.9,size,.642*(1-smooth(56,135,u)),0,u,(m%173)+ship.serial,roll(m)*.82,0,.19)
   }
 }
 lamp(s,t){
   const q=s.state
   if((s.id==='birmingham'||s.id==='nottingham')&&t>=79980&&t<=81450)return
   if(!q.target||this.beams>=this.lights.length||this.w.sun.altitude>-3.25)return
   const phase=Math.sin(t*.193+s.serial*.346)
   if(phase<-.47||range(q,q.target.state)>5600)return
   const spot=this.lights[this.beams++],target=q.target
   const sight=Math.atan2(q.target.state.x-q.x,q.z-q.target.state.z)
   const lamp=activeLantern(s.plan,sight-q.bearing)
   localPoint(s,this.base,lamp.x,lamp.y,lamp.z,origin)
   localPoint(target,this.base,target.plan.h*phase*.81,9,0,aim)
   aim.sub(origin)
   const len=aim.length()
   spot.visible=true;spot.position.copy(origin)
   spot.quaternion.setFromUnitVectors(axisY,aim.normalize())
   spot.scale.set(len*.028,len,len*.028)
   this.p.add(origin.x,origin.y,origin.z,20,20,.89,3,t,311)
   this.flash(origin.x+aim.x*len,11,origin.z+aim.z*len,.122)
 }
 seaplane(s){
   const {p,time:t,windX,windZ,base}=this,q=s.state
   if(!q.visible)return
   if(q.altitude<.91&&q.speed>6){
     // Three different float sizes; the two main steps throw most of the spray.
     for(let i=0;i<42;i++)for(let side of [-1,1]){
        const seed0=i*22.931+side*.71,phase=(t*1.621+seed(seed0))%1
        const v=seed(seed0+Math.floor(t*1.621+seed(seed0)))
        const pos=localPoint(s,base,1.6-phase*q.speed*.245,.12+2.33*phase*(1-phase)*v,side*(1.57+phase*v*1.66),temp)
        const r=.214+phase*1.21
        p.add(pos.x,pos.y,pos.z,r,r*.83,(1-phase)*clamp(q.speed/33),3,phase,seed0,v*6)
     }
   }
 }
 barrage(sim){
   const {p,time:t,windX,windZ,base}=this
   for(const {time,x:x0,y:y0,z:z0,id,i,large}of sim.flak){
      const age=t-time
      if(age<0||age>24)continue
      const x=x0-base.x+windX*age*.84,z=z0-base.z+windZ*age*.84
      const y=y0+age*.381,scale=large?1.54:1
      if(age<.26)p.add(x,y,z,scale*13,10,(1-age/.26)*.9,5,age,id)
      const v=1.-Math.exp(-age*4.2)
      for(let j=0;j<18;j++){
         const k=id+j*1.137,r=scale*((3.6+seed(k+1)*3.2)*v+.93*age)
         const spread=scale*(4.2+.28*age)*v
         p.add(x+roll(k+4)*spread,y+roll(k+2)*spread,z+roll(k+3)*spread,
          r,r*.946,(.86-.33*seed(k))*(1-smooth(.023,13+j*.62,age)),i%4?6:1,age,k,roll(k+1)*2.6+.076*age,0,.244)
      }
   }
 }
 steam(s,d){
   const {p,time:t,windX,windZ,base}=this
   if(t<51120||t>51754||d>9000)return
   for(let k=Math.floor(t*7);k>=Math.floor(t*7)-169;k--){
      const v=k/7
      if(v<51120||v>51720)continue
      const a=sample(s.track,v,this.q),u=t-v,n=k%421
      const x=a.x+Math.sin(a.bearing)*6.1-base.x+windX*u*.67
      const z=a.z-Math.cos(a.bearing)*6.1-base.z+windZ*u*.67
      const h=12.6+Math.log(1+u*.92)*10.97+roll(n-.6)*u*.402
      const w=1.93+u*1.676
      p.add(x+roll(n)*u*.653,h,z+roll(n+1)*u*.724,w,w*1.342,.733*(1-smooth(1,23,u)),3,u,n,u*.241+n*.62)
   }
 }
 update(sim,sea,focus){
   this.time=sim.time;this.w=sim.weather;this.base=sea.base;this.quality=sea.quality
   this.windX=this.w.windSpeed*this.w.flowX;this.windZ=this.w.windSpeed*this.w.flowZ
   this.camera=sea.camera.position;this.beams=0;this.shells.count=0
   for(let m of this.lights)m.visible=false
   this.brightness=[0,0,0,0]
   for(let u of this.shocks)u.w=0
   this.p.begin(sea.camera);this.spray.begin(this);this.plumes.begin(sea.camera)
   this.wake.update(sim,sea)
   this.hawsers.update(sim,sea)
   this.laying.update(sim,sea,this.p)
   this.seaplane(sim.byId.short184);this.barrage(sim)
   for(const c of sim.db.contacts)if(this.time>=c.time&&this.time<c.time+12)this.contact(sim,c)
   for(let h of sim.active)this.shot(h)
   for(let {ship,d,level}of sea.fleet.visible){
     if(ship.air)continue
     if(ship.id==='fjord')this.steam(ship,d)
     this.bow(ship,d);this.stacks(ship,d,level);this.lamp(ship,sim.time)
   }
   // Smoke can remain on screen even when its source has sunk or moved off frame.
   for(let s of sim.ships){
     // GE 127. Lead ships lay smoke to screen the crowded turn.
     if(s.unit==='T9'&&sim.time>=70024&&sim.time<=70660)this.smokeScreen(s,70024,70524)
     if(s.unit==='T6'&&s.order<4&&sim.time>=69934&&sim.time<=70426)this.smokeScreen(s,69934,70290)
     if(s.unit==='T3'&&s.id!=='v48'&&sim.time>=71220&&sim.time<=71806)this.smokeScreen(s,71220,71670)
     if(['g37','v45','g40','g38'].includes(s.id)&&sim.time>=67870&&sim.time<=68716)this.smokeScreen(s,67870,68580)
     if(s.id==='konig'&&sim.time>=69540&&sim.time<=69916)this.smokeScreen(s,69540,69780)
     if(s.id==='kaiser'&&sim.time>=70080&&sim.time<=70456)this.smokeScreen(s,70080,70320)
     for(let h of s.damage){
       const e=sim.time-h.time
       if(e<0||e>Math.max(h.duration+44,195))continue
       this.burning(s,h,e)
     }
   }
   this.shells.instanceMatrix.needsUpdate=true
   this.plumes.finish();this.spray.finish();this.p.finish(this.plumes.split)
 }
}
