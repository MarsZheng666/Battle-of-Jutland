import * as T from 'three'
import {Particles}from './particles.mjs'
import {WakeField}from './wake.mjs'
import {sample}from '../sim/tracks.mjs'
import {torpedoAt,elevate}from '../sim/combat.mjs'
import {trainLimits,emplacement}from '../models/gunnery.mjs'
import {localPoint}from './fleet.mjs'
import {mix,clamp,seed,smooth,range,arc,KNOT,TAU,DEG} from '../sim/geo.mjs'
import {seaLevel}from '../sim/weather.mjs'
import {baseGLSL,tone}from './atmosphere.mjs'

const temp=new T.Vector3(),tail=new T.Vector3(),origin=new T.Vector3(),aim=new T.Vector3()
const matrix=new T.Matrix4(),dummy=new T.Object3D(),axisY=new T.Vector3(0,1,0)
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
    this.scene=new T.Scene();this.p=new Particles(U)
    this.wake=new WakeField(U)
    this.scene.add(this.p.mesh,this.wake.mesh)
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
   if(q.speed<.7&&q.damage?.kind==='disable'||q.progress>.12||q.lost||d>this.w.visibility*1.62)return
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
     if((d>2700&&i%2===1)||(d>4900&&i))continue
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
   if(d>4900||q.speed<3.5||q.progress>.072)return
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
   const age=t-v.time,s=v.from,gun=s.gun,k=clamp(v.calibre/343,.235,1.26)
   const sn=Math.sin(v.hdg),cs=Math.cos(v.hdg),dt=v.dt
   const tilt=elevate(gun,range(v.a,v.b))
   const mx=v.a.x-base.x,mz=v.a.z-base.z
   const near=Math.hypot(mx-this.camera.x,mz-this.camera.z)<7200
   const a=v.a
   if(age<18&&near){
     const hd=Math.sin(a.bearing),cd=Math.cos(a.bearing)
     let emitted=0
     for(const [i,g]of s.plan.tors.entries()){
       const angle=trainLimits(g,s.plan,arc(v.hdg-a.bearing))
       if(!angle.fire)continue
       const A=emplacement(s.plan,g)
       const u=age-.086*i
       if(u<0)continue
       const length=A.pivot+A.length
       const gx=mx+hd*g.x+cd*g.z+sn*length
       const gz=mz-cd*g.x+hd*g.z-cs*length
       const gy=A.rim+A.pitchY+Math.sin(tilt)*A.length
       const seed0=v.id*71.61+i*12.79
       const heat=(1-smooth(.021,.69,u))
       if(u<.91){
         const expansion=clamp(.264+u*2.87),b=expansion*k
         for(let j=0;j<9;j++){
           const r=j/9,se=seed0+j*.41
           const dx=roll(se)*6.27*r*b,speed=17*r*b
           const size=(7+11*r+4*seed(se))*b
           p.add(gx+sn*speed+cd*dx,gy+speed*.187+roll(se-1.11)*3.25*b,gz-cs*speed+hd*dx,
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
       emitted++
     }
     if(!emitted&&s.plan.type==='torpedo')this.flash(mx,6,mz,.87*(1-smooth(0,.52,age)))
   }
   for(const star of v.stars){
     const e=t-star.time
     if(e<0&&t>=star.start&&this.shells.count<290){
       const elapsed=t-star.start,duration=star.time-star.start,u=elapsed/duration
       const x=mix(mx,star.x-base.x,u),z=mix(mz,star.z-base.z,u)
       const y=mix(s.plan.top+2,star.y,u)+4.905*elapsed*(duration-elapsed)
       dummy.position.set(x,y,z)
       dummy.scale.set(v.calibre*.00056,v.calibre*.00056,v.calibre*.00232)
       dummy.rotation.set(0,-v.hdg,0)
       dummy.updateMatrix()
       this.shells.setMatrixAt(this.shells.count++,dummy.matrix)
     }else if(!star.hit&&e>=0&&e<9)this.splash(star.x-base.x,star.z-base.z,e,k,v.id+star.id*2.19)
   }
 }
 splash(x,z,e,k,id){
    const {p,windX,windZ}=this
    const d=Math.hypot(x-this.camera.x,z-this.camera.z)
    if(d>13500)return
    const m=.6+.4*k,life=clamp(e/(5.49*m))
    const h=(13.6+32.9*k)*(.86+.28*seed(id))*Math.pow(Math.max(0,1-(life*1.47-.47)**2),1.446)*smooth(0,.5,e)
    const v=(4.1+1.95*e)*m
    if(life<1){
      const n=d<2300?14:7
      for(let i=0;i<n;i++){
         const key=id+61.327*i,f=seed(key),off=(v*.78)*(1+life)
         const a=roll(key+.44),height=h*(.32+.688*f),r=a*off*(1.56-f)
         p.add(x+r+windX*e*.51,height*.5,z+off*roll(key+3.41)+windZ*e*.51,v*(1.127+.812*f),height*1.27,
            .743*(1.-smooth(.42,1,life)),4,e,key%74,-a*(.1+.23*(1-f)))
      }
    }
    for(let i=0;i<6;i++){
       const t=id*3+i*43.23
       p.add(x+roll(t)*v*.82+windX*e*.4,1.6+e*.71,z+roll(t+1.2)*v*.818+windZ*e*.4,
          v*1.69,v*.72,.38*(1-smooth(2.1,8.38,e)),3,e,t%89,roll(t)*.77)
    }
    for(let i=0;i<24&&d<1600;i++){
       const a=TAU*i/24,R=(.4+e*4.74)*m
       p.add(x+Math.sin(a)*R,.21,z+Math.cos(a)*R,1.81+.34*R,1.72+.26*e,.632*(1-smooth(.226,6.8,e)),3,e,id+i,0)
    }
 }
 eruption(s,h,e,at,gain,phase=0){
   const {p,base,windX,windZ}=this
   if(e<0||e>146)return
   const k=h.power*gain*(s.plan.large?1:s.plan.med?.83:.58),power=clamp(k*1.44)
   const q=sample(s.track,h.time+phase*8,this.q),hd=Math.sin(q.bearing),cd=Math.cos(q.bearing)
   const x=q.x-base.x+hd*at*s.plan.h,z=q.z-base.z-cd*at*s.plan.h
   const y=s.plan.top-1
   if(h.style==='torpedo'||h.style==='scuttle'||h.style==='capsize'||h.style==='bow')this.splash(x,z,e,k*1.53,s.serial)
   const major=['forward','double','split','chain','magazine'].includes(h.style)
   const water=['scuttle','waterline','torpedo','capsize','bow'].includes(h.style)
   const flashTime=major?3.81:water?.44:1.52
   const r=major?(64*k):water?8*k:28*k
   const f=clamp(e/flashTime),flash=1-smooth(.065,.91,f)
   if(e<flashTime){
      this.flash(x,y+6+e*11,z,(major?6.93:2.16)*flash*k)
      p.add(x,y+r*.2,z,r*4.16,r*3.26,flash*.681,5,e,s.serial+phase)
      for(let i=0;i<(major?36:15);i++){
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
       const id=i*21.31+s.serial*11.32,e2=e-.86*seed(id+3.11)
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
   if(water||!major)return
   // Several rolls rise into a large obscuring column. Short hot lobes at its foot
   // subside, leaving a soot cloud which drifts from the wreck site.
   const ttl=major?134:38
   for(let i=0;i<120;i++){
     const id=s.serial+i*33.173+phase*7.17
     const age=e-seed(id)**2*4.82,b=seed(id+17.11),c=seed(id-7.41)
     if(age<0)continue
     const expand=clamp(1-Math.exp(-age*.364)),u=age/ttl
     const span=(39+67*b+1.14*age)*expand*k
     const h1=k*((10+204*c)*expand+Math.log(1+age)*8.44+age*.82)
     const wx=(.17+.81*b)*k*(66+.76*age)*expand,wz=wx*.82
     p.add(x+roll(id+1.1)*wx+windX*age*.778,y+h1,z+roll(id+2.1)*wz+windZ*age*.778,span*1.28,span*1.26,
       .741*(1-smooth(.061,.99,u)),6,age,id%135,roll(id+5.8)*3.11+age*.024,
       (1.-smooth(.0,6.15,age))*(1.-c)*.56,b*.37)
   }
 }
 burning(s,h,e){
   const {time,windX,windZ,base,p}=this
   const major=['chain','double','split','forward','magazine'].includes(h.style),blast=major||h.kind!=='lost'
   const extent=s.plan.h*h.at,k=h.power*(s.plan.large?1:s.plan.med?.794:.53)
   if(blast||['scuttle','bow','torpedo','capsize'].includes(h.style))this.eruption(s,h,e,h.at,h.style==='double'?.64:1)
   if(h.style==='double')this.eruption(s,h,e-8.4,.57,1.008,1)
   if(h.style==='chain')this.eruption(s,h,e-1.83,.37,.81,1)
   if(!['fire','flash','machinery','minor','gunfire','forward','chain','split','double','magazine'].includes(h.style))return
   const current=localPoint(s,base,extent,s.plan.top,0,temp)
   const q0=s.state
   const opacity=clamp(smooth(0,1,e)*(1-smooth(h.duration*.642,h.duration,e))*(1-smooth(.162,.57,q0.progress)))
   const small=h.style==='machinery'||h.style==='minor'
   if(!small&&opacity>.03){
     for(let i=0;i<(major?25:13);i++){
       const id=s.serial+.346+i*5.3,t=time*(.44+.36*seed(id))+seed(id+2),u=t-Math.floor(t)
       const span=(8+14*seed(id+3.99))*k*(.87+.38*u),rise=(3+u*13)*k
       const x=current.x+roll(id-2.1)*9*k+windX*u,z=current.z+roll(id+5.1)*8*k+windZ*u
       p.add(x,current.y+rise,z,span,span*(1.46+u*.46),opacity*(1-smooth(.26,.99,u)),2,2*u,id,roll(id*2)*.59,1.017-.78*u)
     }
     this.flash(current.x,current.y+3,current.z,.521*k*opacity*(.8+.13*Math.sin(time*13.92)))
   }
   let dt=major?.313:.493
   for(let m=Math.floor(time/dt);m*dt>time-47;m--){
     const u=time-m*dt
     if(u>e||major&&u<2.36)continue
     const id=s.serial+2.61*(m%431)
     const q=sample(s.track,time-u,this.q)
     const x=q.x-base.x+Math.sin(q.bearing)*extent+windX*u*.788,z=q.z-base.z-Math.cos(q.bearing)*extent+windZ*u*.788
     const span=(12+2.16*u)*(.941+.25*seed(id))*Math.max(.43,k)
     const fade=clamp(1-smooth(7,47,u))*(1-smooth(h.duration*.6,h.duration,e-u))
     p.add(x+roll(id-.37)*span*.191,s.plan.top+2+Math.pow(u,.83)*6.31*k,z+roll(id+.47)*span*.21,span,span*1.1,
       (.46+.26*seed(id+4))*fade*(small?.53:.92),6,u,id%179,roll(id+9.19)*2.96+u*.04,small?0:.56*(1-smooth(0.,3.43,u)),seed(id)*.44)
   }
 }
 smokeScreen(ship){
   const {time,base,windX,windZ,p}=this
   const hdg=ship.state.bearing
   for(let m=Math.floor(time);m>time-136;m-=2){
     const u=time-m
     if(m<69370||m>70120||m>=ship.lossAt)continue
     const q=sample(ship.track,m,this.q)
     const x=q.x-base.x+windX*u*.86,z=q.z-base.z+windZ*u*.86
     const size=28+u*.89
     p.add(x+roll(m+1)*4,11+u*.32,z,size*1.9,size,.642*(1-smooth(56,135,u)),0,u,(m%173)+ship.serial,roll(m)*.82,0,.19)
   }
 }
 lamp(s,t){
   const q=s.state
   if(!q.target||this.beams>=this.lights.length||this.w.sun.altitude>-3.25)return
   const phase=Math.sin(t*.193+s.serial*.346)
   if(phase<-.47||range(q,q.target.state)>5600)return
   const spot=this.lights[this.beams++],target=q.target
   localPoint(s,this.base,s.plan.bridge,s.plan.top+(s.plan.large?8:5),0,origin)
   localPoint(target,this.base,target.plan.h*phase*.81,9,0,aim)
   aim.sub(origin)
   const len=aim.length()
   spot.visible=true;spot.position.copy(origin)
   spot.quaternion.setFromUnitVectors(axisY,aim.normalize())
   spot.scale.set(len*.028,len,len*.028)
   this.p.add(origin.x,origin.y,origin.z,20,20,.89,3,t,311)
   this.flash(origin.x+aim.x*len,11,origin.z+aim.z*len,.122)
 }
 update(sim,sea,focus){
   this.time=sim.time;this.w=sim.weather;this.base=sea.base;this.quality=sea.quality
   this.windX=this.w.windSpeed*this.w.flowX;this.windZ=this.w.windSpeed*this.w.flowZ
   this.camera=sea.camera.position;this.beams=0;this.shells.count=0
   for(let m of this.lights)m.visible=false
   this.brightness=[0,0,0,0]
   for(let u of this.shocks)u.w=0
   this.p.begin(sea.camera)
   this.wake.update(sim,sea)
   for(let h of sim.active)this.shot(h)
   for(let {ship,d,level}of sea.fleet.visible){
     this.bow(ship,d);this.stacks(ship,d,level);this.lamp(ship,sim.time)
   }
   // Smoke can remain on screen even when its source has sunk or moved off frame.
   for(let s of sim.ships){
     if(s.unit==='T9'&&sim.time>=69370&&sim.time<=70256)this.smokeScreen(s)
     for(let h of s.damage){
       const e=sim.time-h.time
       if(e<0||e>Math.max(h.duration+44,156))continue
       this.burning(s,h,e)
     }
   }
   this.shells.instanceMatrix.needsUpdate=true
   this.p.finish()
 }
}