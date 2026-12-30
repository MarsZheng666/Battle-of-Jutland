import {commandFlag}from '../../data/colours.mjs'
import {bearingOfBank}from '../../data/outfit.mjs'
import * as T from 'three'
import {hullMaterial} from './steel.mjs'
import {shipGeometry,geometryKey,disposePlan}from '../models/build.mjs'
import {gunPose} from '../sim/fire-control.mjs'
import {arc,smooth,mix,clamp,bearing,range,DEG}from '../sim/geo.mjs'
const attitude=new T.Euler()
const dummy=new T.Object3D(),vec=new T.Vector3()
export function localPoint(s,base,x,y,z,out=new T.Vector3()){
 const q=s.state
 attitude.set(q.roll+q.list,Math.PI*.5-q.bearing,q.pitch+q.trim,'YZX')
 out.set(x,y,z).applyEuler(attitude)
 out.x+=q.x-base.x;out.y+=q.heave-q.sink;out.z+=q.z-base.z
 return out
}
function shipTransform(root,s,base){
 const q=s.state
 root.position.set(q.x-base.x,q.heave-q.sink,q.z-base.z)
 root.rotation.set(q.roll+q.list,Math.PI*.5-q.bearing,q.pitch+q.trim,'YZX')
}
export function rig(geometry,mat,s){
 const root=new T.Group()
 root.name=s.id
 const mesh=(g,name,parent=root)=>{
    const m=new T.Mesh(g,mat);m.name=name;m.userData.ship=s.id
    parent.add(m);return m
 }
 const body=mesh(geometry.body,'Hull')
 const props=geometry.prop?(geometry.propPivots??[geometry.propPivot]).map((a,i)=>{
    const m=mesh(geometry.prop,'Propeller_'+i)
    m.position.set(...a)
    return m
 }):[]
 const turrets=[]
 if(geometry.dynamic)for(const t of geometry.guns){
    const m=mesh(t.shell,'Turret_'+t.name)
    m.position.set(t.x,t.rim,t.z)
    const gun=mesh(t.barrelsGeometry,'Ordnance_'+t.name,m)
    gun.position.set(t.pivot,t.pitchY,0)
    turrets.push({t,m,gun})
 }
 const casemates=(geometry.casemates||[]).map(g=>({g,m:mesh(g.shell,'Casemate_'+g.name),shield:g.shield?mesh(g.shield,'Shield_'+g.name):null}))
 const launchers=[]
 if(geometry.dynamic)for(const b of geometry.banks)if(!b.attached){
     const m=mesh(b.shell,'Torpedo_'+b.number)
     m.position.set(b.x,b.height,b.z)
     launchers.push({b,m})
 }
 const U=mat.uniforms
 U.country.value=s.fleet==='GB'?0:1;U.longHalf.value=s.plan.h;U.beam.value=s.plan.w
 function place(base,t,display=false){
   const q=s.state
   if(display){root.position.set(0,0,0);root.rotation.set(0,0,0)}
   else shipTransform(root,s,base)
   for(let i=0;i<props.length;i++)props[i].rotation.x=(display?.731:q.prop)*(i===2?-1:1)+i*1.27
   // GE64 reports that the screws of Queen Mary's exposed stern
   // were still revolving. Exact rpm and decay time are illustrative.
   U.shaftTurn.value=display?0:s.id==='queenmary'&&t>=s.lossAt?
      2*Math.PI*1.87*52*(1-Math.exp(-(t-s.lossAt)/52)):0
   U.flagState.value.set(display?8:q.speed*.514444,display||commandFlag(s.id,t)?1:0)
   U.centre.value.copy(root.position);U.fore.value.set(Math.sin(q.bearing),-Math.cos(q.bearing))
   U.fracture.value.set(display?0:q.split,display?0:q.fracture*s.plan.h,display?0:q.gap,display||s.loss?.style!=='double'?0:1)
   const parts=display?null:q.sections
   U.sectionMotion.value.set(parts?.roll||0,parts?.pitch||0,parts?.stern||0,parts?.bow||0)
   U.damageMask.value.set(display?0:q.blast,display?0:q.foregone,display?0:q.stern,0)
   if(!display&&(q.split||q.blast||q.foregone||q.stern)){
      root.updateMatrix()
      U.hullInverse.value.copy(root.matrix).invert()
   }
   for(const [i,k]of ['scar','scar2'].entries()){
     const hit=display?null:s.damage.filter(d=>d.time<=t&&d.kind!=='repair'&&d.kind!=='abandon'&&d.kind!=='engine'&&d.kind!=='ground'&&d.style!=='adrift').at(-1-i)
     const sc=U[k].value
     if(hit){
       const local=localPoint(s,base,hit.at*s.plan.h,s.plan.top,0,vec)
       sc.set(local.x,local.y,local.z,Math.min(s.plan.w*1.4,hit.power*24)*smooth(0,2,t-hit.time))
     }else sc.w=0
   }
   for(const {t:g,m,gun}of turrets){
     const a=display?{angle:g.home,tilt:3*DEG,kick:0}:gunPose(s,g,t)
     m.rotation.y=-a.angle;gun.rotation.z=a.tilt
     if(s.id==='shark'&&g.name!=='P'){
        // SKVC describes both end guns destroyed. Detachment, trajectory
        // and disappearance in spray are illustrative and reversible.
        const loss=s.damage.find(v=>v.kind==='turret'&&v.disabled.includes(g.name))
        const age=display||!loss?0:Math.max(0,t-loss.time),dt=Math.min(age,2.2)
        const side=g.name==='A'?-1:1
        m.visible=age<2.2
        m.position.set(g.x+.79*dt,g.rim+dt*(5.1-4.905*dt),g.z+side*dt*4.1)
        m.rotation.set(1.19*dt*side,-a.angle,dt*2.11,'YZX')
     }
     gun.position.x=g.pivot
     if(g.index<8){
        U.gunKick.value[2*g.index]=a.side>0?0:a.kick
        U.gunKick.value[2*g.index+1]=a.side<0?0:a.kick
     }else gun.position.x-=a.kick
     if(g.index<8)U.gunGrade.value[g.index]=Math.tan(a.tilt)
   }
   for(const {g,m,shield}of casemates){
     const a=display?{angle:g.home,tilt:1.6*DEG,kick:0}:gunPose(s,g,t)
     m.rotation.set(0,-a.angle,a.tilt,'YZX')
     m.position.set(g.x,g.rim,g.z)
     if(shield){shield.position.copy(m.position);shield.rotation.y=-a.angle}
     if(a.kick)m.translateX(-a.kick)
   }
   for(const {b,m}of launchers)m.rotation.y=-(display?b.home:bearingOfBank(s,b,t))
   root.updateMatrixWorld(true)
 }
 return {root,body,launchers,turrets,casemates,mat,U,geometry,s,place}
}
export class Fleet{
 constructor(shared,maps){
   this.U=shared;this.maps=maps
   this.scene=new T.Scene()
   this.ships=new Map()
   this.geometry=new Map()
   this.actors=new Map()
   this.byGeometry=new Map()
   this.frame=0
   this.visible=[]
   this.pickList=[]
   this.frustum=new T.Frustum()
   this.proj=new T.Matrix4()
   this.bound=new T.Sphere()
   this.probe=new T.Vector3()
 }
 plan(s,l,cacheKey=geometryKey(s.spec,s,l)){
   let item=this.geometry.get(cacheKey)
   if(!item){
     const data=shipGeometry(s.spec,s,l)
     item={geometry:data,last:this.frame}
     this.geometry.set(cacheKey,item)
   }
   item.last=this.frame
   return item.geometry
 }
 stand(s){
    const geometry=this.plan(s,0),mat=hullMaterial(this.U,this.maps)
    const model=rig(geometry,mat,s)
    model.place({x:0,z:0},0,true)
    return model
 }
 getActor(ship,level){
    const hash=ship.id+'_'+level
    let actor=this.actors.get(hash)
    if(!actor){
       const mat=hullMaterial(this.U,this.maps)
       actor=rig(this.plan(ship,level),mat,ship)
       actor.key=geometryKey(ship.spec,ship,level)
       this.scene.add(actor.root)
       this.actors.set(hash,actor)
    }
    actor.last=this.frame
    this.geometry.get(actor.key).last=this.frame
    return actor
 }
 batch(ship,l){
   const key=geometryKey(ship.spec,ship,l)
   let b=this.byGeometry.get(key)
   if(!b){
     const mat=hullMaterial(this.U,this.maps)
     mat.uniforms.country.value=ship.fleet==='GB'?0:1
     const mesh=new T.InstancedMesh(this.plan(ship,l,key).body,mat,64)
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
     mesh.frustumCulled=true;mesh.count=0
     mesh.name=key
     this.scene.add(mesh)
     b={mesh,ids:[],key};this.byGeometry.set(key,b)
   }
   return b
 }
 update(sim,camera,base,quality,focus){
   this.frame++
   for(const actor of this.actors.values())actor.root.visible=false
   for(const b of this.byGeometry.values()){b.mesh.visible=false;b.mesh.count=0;b.ids.length=0}
   this.visible.length=0;this.pickList.length=0;this.ships.clear()
   camera.updateMatrixWorld()
   this.frustum.setFromProjectionMatrix(this.proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const qscale=[.6,.81,1,1.37][quality],pos=camera.position
   const zoom=clamp(42/camera.fov,.73,4)
   const fog=sim.weather.visibility
   for(const ship of sim.actors){
     const q=ship.state
     if(!q.visible)continue
     this.bound.center.set(q.x-base.x,q.heave,q.z-base.z)
     this.bound.radius=ship.plan.h+50
     const d=this.bound.center.distanceTo(pos)
     const selected=ship===focus
     if(!selected&&(!this.frustum.intersectsSphere(this.bound)||d>fog*2.46+1000))continue
     const fraction=d/(ship.spec.length*zoom*qscale)
     let level=fraction<2.7?0:fraction<6.35?1:fraction<23?2:3
     if(selected)level=Math.min(level,d>2300?1:0)
     if(q.sinking&&level>1&&d<2400)level=1
     if(ship.id==='shark'&&q.disabled.length&&level===2)level=1
     if(level<=1||ship.visitor||q.sinking||q.blast||q.foregone||q.stern){
       const obj=this.getActor(ship,level)
       obj.root.visible=true
       obj.place(base,sim.time)
       this.ships.set(ship.id,obj)
       this.pickList.push(obj.body)
     }else{
       const b=this.batch(ship,level)
       shipTransform(dummy,ship,base);dummy.updateMatrix()
       b.mesh.setMatrixAt(b.mesh.count++,dummy.matrix)
       b.ids.push(ship.id)
     }
     this.visible.push({ship,d,level})
   }
   for(const b of this.byGeometry.values())if(b.mesh.count){
      b.mesh.visible=true;b.mesh.userData.ids=b.ids
      b.mesh.instanceMatrix.needsUpdate=true
      // Refit to the live instances for the narrower off-screen cameras.
      b.mesh.computeBoundingSphere()
      this.pickList.push(b.mesh)
   }
   if((this.frame%64===0||this.actors.size>34)&&this.actors.size>10){
      const keep=new Set()
      for(const [id,obj]of this.actors){
         if(this.frame-obj.last>48||this.actors.size>22&&this.frame-obj.last>2){
           this.scene.remove(obj.root);obj.mat.dispose();this.actors.delete(id)
         }else keep.add(obj.key)
      }
      for(const [key,item]of this.geometry)if(item.geometry.level<2&&!keep.has(key)&&this.frame-item.last>48){
        disposePlan(item.geometry);this.geometry.delete(key)
      }
   }
 }
}
