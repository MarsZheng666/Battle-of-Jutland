import * as T from 'three'
import {Yard,col,oval}from '../models/yard.mjs'
import {trackZ,railY}from '../models/leaders.mjs'
import {localPoint}from './fleet.mjs'
import {baseGLSL,tone}from './atmosphere.mjs'
import {smooth,mix,clamp,TAU,seed}from '../sim/geo.mjs'
// Order of release, silhouette and operation of the trolleys are illustrative.
// D298 records 80 in two groups, not the particular order of the working rails.
export function mooredMine(){
 const y=new Yard(1)
 y.part('sinker')
 y.block(0,0,0,.852,.766,.243,col.ring,.136,.91,col.dark)
 for(let i of [-1,1])for(let j of [-1,1]){
    const x=i*.298,z=j*.324
    y.tube([x,-.016,z-.084],[x,-.016,z+.084],.098,col.black,7)
 }
 y.drum(0,.221,0,.223,.148,col.gun,9,.332)
 y.part('case')
 let previous
 for(let i=-4;i<=4;i++){
   const a=i*Math.PI/9,r=.482*Math.cos(a)
   const band=oval(0,.761+Math.sin(a)*.487,0,r,r,11)
   if(previous)y.band(previous,band,0x363d41,true)
   previous=band
 }
 y.drum(0,.719,0,.493,.061,0x485655,11)
 y.drum(0,1.21,0,.122,.076,col.ring,7,.086)
 for(let i=0;i<5;i++){
    const a=i*TAU/5,c=Math.cos(a),s=Math.sin(a)
    y.tube([c*.35,1.04,s*.35],[c*.464,1.164,s*.464],.045,col.plate,5,.024)
 }
 return y.geo()
}
const vertex=/*glsl*/`
 varying vec3 n,albedo;
 void main(){
   n=mat3(instanceMatrix)*normal;
   albedo=color;
   gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
 }
`
const fragment=baseGLSL+/*glsl*/`
 varying vec3 n,albedo;
 void main(){
   vec3 N=normalize(n);
   vec3 lit=uAmbient*(.52+.441*N.y)+uDaylight*sat(dot(N,uDirection));
   gl_FragColor=vec4(albedo*(lit+.062),1.);
   ${tone}
 }
`
const setup=new T.Object3D()
export class Laying{
 constructor(U){
   this.mesh=new T.InstancedMesh(mooredMine(),new T.ShaderMaterial({uniforms:U,vertexColors:true,vertexShader:vertex,fragmentShader:fragment}),80)
   this.mesh.frustumCulled=false;this.mesh.count=0;this.mesh.visible=false
 }
 update(sim,sea,p){
    const m=this.mesh,t=sim.time,order=sim.db.operationM
    m.count=0;m.visible=false
    const s=sim.byId[order.ship]
    if(t>order.end+6||!sea.fleet.ships.has(s.id))return
    const {plan:plan,state:q}=s
    if(Math.hypot(q.x-sea.base.x-sea.camera.position.x,q.z-sea.base.z-sea.camera.position.z)>832)return
    const {drops}=sim.barrier
    for(let i=Math.max(0,sim.laid-1);i<drops.length;i++){
       const a=drops[i],age=t-a.time,lane=i%4,slot=i>>2
       if(age>7)continue
       // Pull the short train up one pitch after its leading unit moves off.
       const gone=Math.min(slot,Math.max(0,Math.floor((sim.laid+3-lane)/4)))
       const ahead=slot-gone
       const leader=gone?drops[(gone-1)*4+lane].time:-Infinity
       const fed=gone&&t<leader+9?1-smooth(leader,leader+9,t):0
       const departure=smooth(-22,2,age)
       const x=mix(-38.8+(ahead+fed)*1.199,-50.575,departure)
       const z=trackZ(x,lane),h=railY(plan,x)+.17
       if(age<1.61){
          localPoint(s,sea.base,x-1.16*clamp(age+.32,0,2),h-4.905*Math.max(0,age)**2,z,setup.position)
          setup.rotation.set(q.roll,Math.PI*.5-q.bearing,q.pitch+q.trim+clamp(age+.1,0,2)*.44,'YZX')
          setup.updateMatrix();m.setMatrixAt(m.count++,setup.matrix)
       }
       if(age>.64){
          const ax=a.x-sea.base.x+(lane%2?1:-1)*.86*Math.cos(a.bearing)
          const az=a.z-sea.base.z+(lane%2?1:-1)*.86*Math.sin(a.bearing)
          for(let j=0;j<9;j++){
             const u=age-.673-j*.039
             if(u<0||u>3)continue
             const k=i*31+j,b=seed(k)*TAU,r=.19+u*(.51+seed(k+5))
             p.add(ax+r*Math.sin(b),.11+Math.max(0,u*(3.8-4.91*u)),az+r*Math.cos(b),.47+r*.33,.625+u*.11,
                .71*(1-smooth(0,2.64,u)),3,u,k%489,b)
          }
       }
    }
    if(m.count){m.visible=true;m.instanceMatrix.needsUpdate=true}
 }
}