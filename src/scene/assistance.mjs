import * as T from 'three'
import {localPoint}from './fleet.mjs'
import {clamp,smooth,range}from '../sim/geo.mjs'
import {deck,hullPoint}from '../models/hull.mjs'
const p0=new T.Vector3(),p1=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3()
const v=new T.Vector3(),Y=new T.Vector3(0,1,0),piece=new T.Object3D()
const attach=(s,base,at,side,out)=>{
 const x=s.plan.h*at,h=deck(s.plan,x)+.27
 return localPoint(s,base,...hullPoint(s.plan,x,h,side),out)
}
// Render the working line and the shorter mooring lines between two decks.
// Tangents, lengths and sag are illustrative. Endpoints follow roll and trim.
export class Hawsers{
 constructor(){
    const g=new T.CylinderGeometry(1,1,1,6,1,true)
    this.mesh=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0x54493c}),320)
    this.mesh.frustumCulled=false;this.mesh.count=0
 }
 span(a,b,sag,radius,t){
    const len=a.distanceTo(b),steps=Math.min(32,Math.ceil(5+len/8))
    if(len>480||len<.2||steps+this.mesh.count>320)return
    p0.copy(a)
    for(let k=1;k<=steps;k++){
       const u=k/steps
       p1.lerpVectors(a,b,u)
       p1.y-=4*u*(1-u)*(sag+.14*Math.sin(t*.74-u*6))
       v.subVectors(p1,p0)
       piece.scale.set(radius,v.length()*1.011,radius)
       piece.position.lerpVectors(p0,p1,.5)
       piece.quaternion.setFromUnitVectors(Y,v.normalize())
       piece.updateMatrix();this.mesh.setMatrixAt(this.mesh.count++,piece.matrix)
       p0.copy(p1)
    }
 }
 update(sim,sea){
   const t=sim.time,m=this.mesh
   m.count=0
   for(const h of sim.db.assists){
     const a=sim.byId[h.a],b=sim.byId[h.b]
     if(t<h.time||t>(h.off||h.end)||(!sea.fleet.ships.has(h.a)&&!sea.fleet.ships.has(h.b)))continue
     const base=sea.base
     if(t<=h.end){
        attach(a,base,-.949,0,A)
        attach(b,base,h.astern?-.931:.949,0,B)
        const extra=1.83*smooth(h.end-40,h.end,t)
        this.span(A,B,clamp(A.distanceTo(B)*.014,.39,2.54)+extra,.105,t)
     }else if(t>=h.along){
        // Determine port/starboard at each ship, including a stern-first tow.
        const side=(a,b)=>Math.sign((b.x-a.x)*Math.cos(a.bearing)+(b.z-a.z)*Math.sin(a.bearing))
        const y=side(a.state,b.state),z=side(b.state,a.state)
        if(range(a.state,b.state)>a.plan.w+b.plan.w+24)continue
        for(const i of [-1,1]){
          attach(a,base,i*.456,y*.94,A)
          attach(b,base,i*(h.astern?-.307:.351),z*.91,B)
          this.span(A,B,.514,.062,t)
        }
     }
   }
   for(const h of sim.db.transfers){
     if(t<h.time||t>h.end||(!sea.fleet.ships.has(h.a)&&!sea.fleet.ships.has(h.b)))continue
     const a=sim.byId[h.a],b=sim.byId[h.b]
     for(const dir of [-1,1]){
       attach(a,sea.base,.22*dir+(h.fore||0)/a.plan.h,h.side*.951,A)
       attach(b,sea.base,.39*dir,-h.side*.943,B)
       this.span(A,B,.62,.073,t)
     }
   }
   const air=sim.byId.short184,tender=sim.byId.engadine
   if(air.state.visible&&(t<=54432||t>=57330)&&(sea.fleet.ships.has(air.id)||sea.fleet.ships.has(tender.id))){
      // Rigged out to port or starboard while the wing is clear of the ship.
      // The stern posts stay in place on the permanent 1915 hangar.
      const side=t<=54432?1:-1
      const hook=localPoint(tender,sea.base,-32,tender.plan.side+10.92,side*18.39,new T.Vector3())
      localPoint(tender,sea.base,-28.98,tender.plan.side+1.25,side*4.23,A)
      this.span(A,hook,-.05,.123,0)
      localPoint(tender,sea.base,-30.14,15.64,0,A)
      this.span(A,hook,.05,.054,t)
      localPoint(air,sea.base,1.39,5.35,0,B)
      this.span(hook,B,.022,.033,t)
      for(let z of [-1.21,1.21]){
         localPoint(air,sea.base,2.745,4.241,z,A)
         this.span(B,A,0,.02,0)
         localPoint(air,sea.base,-.266,2.762,z*.27,A)
         this.span(B,A,0,.02,0)
      }
   }
   m.visible=m.count!==0
   if(m.visible)m.instanceMatrix.needsUpdate=true
 }
}