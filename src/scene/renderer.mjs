import {WaveField}from './spectrum.mjs'
import * as T from 'three'
import {common,makeSky,updateSky,loadTextures}from './atmosphere.mjs'
import {Ocean}from './ocean.mjs'
import {Effects}from './effects.mjs'
import {Fleet}from './fleet.mjs'
import {clamp}from '../sim/geo.mjs'

export class NorthSea{
 constructor(canvas,maps){
   this.canvas=canvas;this.maps=maps
   const renderer=this.renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:true,stencil:false})
   renderer.info.autoReset=false
   renderer.autoClear=false
   renderer.setClearColor(0x263846,1)
   this.camera=new T.PerspectiveCamera(39,1,.31,75000)
   this.scene=new T.Scene()
   this.U=common(maps)
   this.seaField=new WaveField(renderer,this.U)
   this.sky=makeSky(this.U);this.scene.add(this.sky)
   this.ocean=new Ocean(this.U);this.scene.add(this.ocean.mesh)
   this.fleet=new Fleet(this.U,maps)
   this.base=new T.Vector3()
   this.sun=new T.OrthographicCamera(-157,157,157,-157,10,725)
   this.mirrorCam=new T.PerspectiveCamera()
   this.look=new T.Vector3()
   this.axis=new T.Vector3()
   this.projection=new T.Matrix4()
   this.mouse=new T.Vector2()
   this.ray=new T.Raycaster()
   this.width=1;this.height=1
   this.quality=2;this.resolution=1;this.adjust(2)
   this.effects=new Effects(this.U)
 }
 adjust(level,ratio=1){
   this.resolution=ratio
   if(this.quality!==level||!this.shadow){
     this.quality=level
     this.ocean.setQuality(level)
     this.shadow?.dispose()
     this.planar?.dispose()
     const size=[256,1024,2048,3072][level],k=[.22,.28,.43,.62][level]
     this.shadow=new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:new T.DepthTexture(size,size)})
     this.U.uShade.value=this.shadow.depthTexture
     this.U.uMapSize.value=size;this.U.uShadows.value=level>0?1:0
     this.planar=new T.WebGLRenderTarget(1,1,{depthBuffer:true,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
     this.ocean.uniforms.uPlanar.value=this.planar.texture
     this.ocean.uniforms.uReflections.value=level>0?1:0
     this.reflectRatio=k
   }
   this.resize(this.width,this.height)
 }
 resize(w,h){
   this.width=w;this.height=h
   const scale=[.76,.94,1,1.14][this.quality]*this.resolution
   const r=Math.min(window.devicePixelRatio||1,[1,1.25,1.55,2][this.quality])*scale
   this.ratio=Math.max(.44,Math.min(r,(this.quality===3?4096:3392)/Math.max(w,h),this.quality===3?Math.sqrt(8294400/(w*h)):Infinity))
   this.renderer.setPixelRatio(this.ratio)
   this.renderer.setSize(w,h,false)
   this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
   const d=this.ratio*this.reflectRatio
   this.planar.setSize(Math.max(1,Math.floor(w*d)),Math.max(1,Math.floor(h*d)))
 }
 offscreen(sim,focus){
   const {U,renderer:r,sun,mirrorCam:c,camera,base}=this
   U.uLampDepth.value=null;U.uLampTile.value=0
   if(this.quality===0)return
   // Diffuse skylight at night casts no hard directional shadows.
   U.uShadows.value=Number(U.uDirection.value.y>-.012)
   if(U.uShadows.value){
   // High precision local orthographic shadow around the current subject.
   const q=focus.state
   this.look.set(q.x-base.x,focus.air?q.heave+2.4:6,q.z-base.z)
   this.axis.copy(U.uDirection.value);this.axis.y=Math.max(.217,this.axis.y);this.axis.normalize()
   sun.position.copy(this.look).addScaledVector(this.axis,356)
   sun.lookAt(this.look);sun.updateMatrixWorld(true)
   U.uMap.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
   U.uMode.value=2;U.uShade.value=null
   r.setRenderTarget(this.shadow);r.clear()
   r.render(this.fleet.scene,sun)
   }
   if(!U.uShadows.value&&U.uLampCount.value>0)this.effects.lights.shadows(r,this.fleet.scene,this.shadow,camera)
   // Reflected viewpoint, no artificial clone of the subject below water.
   c.copy(camera,false)
   c.position.y=-camera.position.y
   const v=camera.getWorldDirection(this.look);v.y*=-1
   c.up.copy(camera.up);c.up.y*=-1
   c.lookAt(v.add(c.position));c.updateMatrixWorld(true)
   this.ocean.uniforms.uMirror.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
   U.uMode.value=1
   U.uShade.value=this.shadow.depthTexture
   r.setClearColor(0x000000,0)
   r.setRenderTarget(this.planar);r.clear()
   r.render(this.fleet.scene,c)
   if(this.effects?.plumes.n)r.render(this.effects.plumes.mesh,c)
   r.setRenderTarget(null)
   U.uMode.value=0
 }
 draw(sim,shot){
    const {renderer:r,camera,base,U}=this
    const focus=sim.byId[shot.id]
    base.set(Math.floor(shot.position.x/2048)*2048,0,Math.floor(shot.position.z/2048)*2048)
    camera.position.copy(shot.position).sub(base)
    camera.up.set(0,1,0)
    camera.lookAt(this.look.copy(shot.look).sub(base))
    if(shot.roll)camera.rotateZ(shot.roll)
    const near=shot.near||.41
    if(camera.fov!==shot.fov||camera.near!==near){
       camera.fov=shot.fov;camera.near=near;camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
    updateSky(U,sim.weather,base,this.quality)
    this.fleet.update(sim,camera,base,this.quality,focus)
    this.ocean.orient(camera,focus,base)
    this.effects?.update(sim,this,focus)
    r.info.reset()
    this.seaField.update(r,sim.weather,this.quality)
    this.offscreen(sim,focus)
    r.setClearColor(0x263846,1);r.clear()
    r.render(this.scene,camera)
    r.render(this.fleet.scene,camera)
    if(this.effects)r.render(this.effects.scene,camera)
    this.stat={calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,onscreen:this.fleet.visible.length}
 }
 async submitted(){
   const gl=this.renderer.getContext()
   if(gl.isContextLost())return
   // Poll an actual WebGL2 fence instead of synchronously reading the
   // framebuffer, or assuming that WebGLRenderer.compile warms all variants.
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   if(!fence)return
   gl.flush()
   const limit=performance.now()+1200
   try{
     while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()<limit){
       await new Promise(resolve=>requestAnimationFrame(resolve))
     }
   }finally{gl.deleteSync(fence)}
 }
 select(px,py){
    this.mouse.set(px/this.width*2-1,1-py/this.height*2)
    this.ray.setFromCamera(this.mouse,this.camera)
    const r=this.ray.intersectObjects(this.fleet.pickList,false)[0]
    return r&&(r.object.userData.ship||r.object.userData.ids?.[r.instanceId])
 }
 project(x,y,z){
   const p=new T.Vector3(x,y,z).sub(this.base).project(this.camera)
   return {x:(p.x*.5+.5)*this.width,y:(.5-p.y*.5)*this.height,visible:p.z>=-1&&p.z<1&&Math.abs(p.x)<1.08&&Math.abs(p.y)<1.1}
 }
}
