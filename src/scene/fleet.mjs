import * as T from 'three'
import {hullMaterial} from './steel.mjs'
import {shipGeometry,geometryKey,disposePlan}from '../models/build.mjs'
import {trainLimits} from '../models/gunnery.mjs'
import {arc,smooth,mix,clamp,bearing,range,DEG}from '../sim/geo.mjs'
import {elevate}from '../sim/combat.mjs'
import {sample}from '../sim/tracks.mjs'
const dir=new T.Vector3(),mid=new T.Vector3()
const dummy=new T.Object3D(),vec=new T.Vector3()
function training(s,turret,t,display){
 if(display)return {angle:turret.home,tilt:3*DEG,kick:0}
 const q=s.state,v=q.salvo
 if(!v||q.disabled.includes(turret.name))return {angle:turret.home,tilt:1.6*DEG,kick:0}
 const aim=arc(v.hdg-q.bearing)
 const target=trainLimits(turret,s.plan,aim)
 const e=smooth(v.window.start-48,v.window.start-2,t)*(1-smooth(v.window.end+5,v.window.end+42,t))
 const angle=turret.home+arc(target.yaw-turret.home)*e
 const tilt=mix(.017,elevate(s.gun,range(v.a,v.b)),e)
 const age=t-v.time,kick=target.fire?smooth(-.022,.168,age)*(1.-smooth(.27,2.28,age))*(s.spec.calibre*.002714):0
 return {angle,tilt,kick}
}
export function localPoint(s,base,x,y,z,out=new T.Vector3()){
 const q=s.state,angle=q.bearing
 return out.set(q.x-base.x+Math.sin(angle)*x+Math.cos(angle)*z,y+q.heave-q.sink+x*(q.pitch+q.trim)-z*(q.roll+q.list),
         q.z-base.z-Math.cos(angle)*x+Math.sin(angle)*z)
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
 const turrets=[]
 if(geometry.dynamic)for(const t of geometry.guns){
    const m=mesh(t.shell,'Turret_'+t.name)
    m.position.set(t.x,t.rim,t.z)
    const gun=mesh(t.barrelsGeometry,'Ordnance_'+t.name,m)
    gun.position.set(t.pivot,t.pitchY,0)
    turrets.push({t,m,gun})
 }
 const U=mat.uniforms
 U.country.value=s.fleet==='GB'?0:1;U.longHalf.value=s.plan.h;U.beam.value=s.plan.w
 function place(base,t,display=false){
   const q=s.state
   if(display){root.position.set(0,0,0);root.rotation.set(0,0,0)}
   else shipTransform(root,s,base)
   U.centre.value.copy(root.position);U.fore.value.set(Math.sin(q.bearing),-Math.cos(q.bearing))
   U.fracture.value.set(display?0:q.split,q.fracture*s.plan.h,q.gap,0)
   for(const [i,k]of ['scar','scar2'].entries()){
     const hit=display?null:s.damage.filter(d=>d.time<=t).at(-1-i)
     const sc=U[k].value
     if(hit){
       const local=localPoint(s,base,hit.at*s.plan.h,s.plan.top,0,vec)
       sc.set(local.x,local.y,local.z,Math.min(s.plan.w*1.4,hit.power*24)*smooth(0,2,t-hit.time))
     }else sc.w=0
   }
   for(const {t:g,m,gun}of turrets){
     const a=training(s,g,t,display)
     m.rotation.y=-a.angle;gun.rotation.z=a.tilt
     gun.position.x=g.pivot-a.kick
   }
   root.updateMatrixWorld(true)
 }
 return {root,body,turrets,mat,U,geometry,s,place}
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
     mesh.frustumCulled=false;mesh.count=0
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
   for(const ship of sim.ships){
     const q=ship.state
     if(!q.visible)continue
     this.bound.center.set(q.x-base.x,0,q.z-base.z)
     this.bound.radius=ship.plan.h+50
     const d=this.bound.center.distanceTo(pos)
     const selected=ship===focus
     if(!selected&&(!this.frustum.intersectsSphere(this.bound)||d>fog*2.46+1000))continue
     const fraction=d/(ship.spec.length*zoom*qscale)
     let level=fraction<2.7?0:fraction<6.35?1:fraction<23?2:3
     if(selected)level=Math.min(level,d>2300?1:0)
     if(q.sinking&&level>1&&d<2400)level=1
     if(level<=1||q.sinking){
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
      b.mesh.boundingSphere=null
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