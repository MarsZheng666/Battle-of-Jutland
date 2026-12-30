import {StandGauge}from './stand-gauge.mjs'
import * as T from 'three'
import {common,updateSky}from './atmosphere.mjs'
import {Fleet}from './fleet.mjs'
import {disposePlan}from '../models/build.mjs'
import {clamp,DEG}from '../sim/geo.mjs'
import {weather}from '../sim/weather.mjs'
export class Stand{
 constructor(maps){
    this.canvas=document.createElement('canvas');this.canvas.ariaLabel='旋转或缩放三维舰艇'
    this.r=new T.WebGLRenderer({canvas:this.canvas,alpha:true,antialias:true})
    this.r.setPixelRatio(Math.min(devicePixelRatio,2))
    this.r.setClearColor(0,0)
    const depth=(w,h)=>new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,
       magFilter:T.NearestFilter,depthTexture:new T.DepthTexture(w,h)})
    this.shadow=depth(2048,2048)
    this.relief=depth(2048,512)
    const u=this.u=common(maps)
    updateSky(u,weather(56000),new T.Vector3(),2)
    u.uShowroom.value=1
    const f=this.fleet=new Fleet(u,maps)
    this.scene=f.scene
    this.gauge=new StandGauge()
    this.camera=new T.PerspectiveCamera(27,1,.01,2000)
    this.flat=new T.OrthographicCamera(-100,100,100,-100,.01,2000)
    this.observe=new ResizeObserver(()=>this.draw())
    const c=this.canvas
    const pointers=new Map()
    const separation=()=>{
       const [a,b]=pointers.values()
       return Math.hypot(a[0]-b[0],a[1]-b[1])
    }
    c.onpointerdown=e=>{
       pointers.set(e.pointerId,[e.clientX,e.clientY])
       c.setPointerCapture(e.pointerId)
    }
    c.oncontextmenu=e=>e.preventDefault()
    c.onpointermove=e=>{
       if(!pointers.has(e.pointerId))return
       const two=pointers.size>=2,old=pointers.get(e.pointerId),prev=two?separation():0
       pointers.set(e.pointerId,[e.clientX,e.clientY])
       const dx=e.clientX-old[0],dy=e.clientY-old[1]
       if(two)this.mag=clamp(this.mag*separation()/Math.max(prev,1),.51,8.5)
       else if(e.buttons===2||e.shiftKey||this.flatMode){
         this.px=clamp(this.px+dx/this.width,-.8*this.mag,.8*this.mag)
         this.py=clamp(this.py+dy/this.height,-.8*this.mag,.8*this.mag)
       }else{
         this.az-=dx*.009;this.el=clamp(this.el+dy*.0075,-1.53,1.566)
       }
       this.draw()
    }
    c.onpointerup=c.onpointercancel=e=>pointers.delete(e.pointerId)
    c.addEventListener('wheel',e=>{
       e.preventDefault()
       const next=clamp(this.mag*Math.exp(-e.deltaY*.0018),.51,8.5),a=next/this.mag
       this.px=(e.offsetX/this.width-.5)*(1-a)+this.px*a
       this.py=(e.offsetY/this.height-.5)*(1-a)+this.py*a
       this.mag=next
       this.draw()
    },{passive:false})
    c.ondblclick=()=>this.view(this.mode)
 }
 show(box,s){
    this.hide()
    this.s=s;this.annotated=false;box.append(this.canvas,this.gauge.dom)
    this.actor=this.fleet.stand(s)
    this.scene.add(this.actor.root)
    this.light()
    this.observe.observe(box)
    this.view('three')
 }
 light(){
    // Stable, vessel-local shadow and height fields. A rotation or pan
    // reuses both. Only a change of ship needs new auxiliary passes.
    const {r,scene,u,shadow,relief,actor}=this
    const p=this.s.plan,L=Math.max(this.s.spec.beam,p.length)
    const dir=u.uDirection.value.set(.476,.83,-.687).normalize()
    const w=L*.565,h=L*.325
    const sun=new T.OrthographicCamera(-w,w,w,-w,.04,L*2.4)
    sun.position.copy(dir).multiplyScalar(L*1.2)
    sun.lookAt(0,L*.069,0);sun.updateMatrixWorld(true)
    u.uMode.value=2;u.uShade.value=null
    r.setRenderTarget(shadow);r.clear()
    r.render(scene,sun)
    u.uMap.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
    const axis=new T.OrthographicCamera(-w,w,h*.5,-h*.5,.01,L*1.5)
    axis.position.set(0,L,0)
    axis.up.set(0,0,-1);axis.lookAt(0,0,0);axis.updateMatrixWorld()
    r.setRenderTarget(relief);r.clear()
    r.render(scene,axis)
    r.setRenderTarget(null)
    const U=actor.mat.uniforms
    U.uRoof.value=relief.depthTexture
    U.uRoofSpan.value.set(2*w,h,L-.01,L*1.5-.01)
    u.uMode.value=0;u.uShadows.value=1
    u.uMapSize.value=shadow.width;u.uShade.value=shadow.depthTexture
 }
 hide(){
    this.observe.disconnect()
    if(this.actor){
       this.scene.remove(this.actor.root);this.actor.mat.dispose();this.actor=null
       for(const p of this.fleet.geometry.values())disposePlan(p.geometry)
       this.fleet.geometry.clear()
       this.r.renderLists.dispose()
    }
    this.canvas.remove();this.gauge.dom.remove();this.s=null
 }
 view(mode){
    if(!this.s)return
    this.mode=mode;this.flatMode=mode!=='three'
    this.az=mode==='three'?2.537:Math.PI
    this.el=mode==='three'?.285:mode==='top'?Math.PI*.5:0
    this.mag=1;this.px=this.py=0
    this.draw()
 }
 draw(){
    const s=this.s,box=this.canvas.parentElement
    if(!s||!box||box.offsetWidth<1||box.offsetHeight<1)return
    const w=this.width=box.offsetWidth,h=this.height=box.offsetHeight
    this.r.setSize(w,h,false)
    const a=w/h,L=Math.max(s.spec.beam,s.spec.length),k=1.133*(s.air&&this.mode!=='three'?s.spec.length:L)
    const cam=this.flatMode?this.flat:this.camera
    const span=Math.max(k/a,s.air&&this.mode==='three'?13:0,(this.mode==='top'?s.spec.beam:L*(s.plan.large?.34:.427))*1.32)
    if(this.flatMode){
       cam.left=-span*.5*a;cam.right=-cam.left;cam.top=span*.5;cam.bottom=-cam.top
    }else cam.aspect=a
    cam.zoom=this.mag
    cam.clearViewOffset()
    if(this.px||this.py)cam.setViewOffset(w,h,-this.px*w,-this.py*h,w,h)
    const radius=this.flatMode?L*2:Math.max(.84*L,.506*span/Math.tan(cam.fov*DEG*.5))
    // Tight depth range eliminates interior flue surfaces bleeding through
    // the skin at long focal lengths. Zoom changes only the projection.
    cam.near=Math.max(.23,radius-.68*L)
    cam.far=radius+.68*L
    const y=this.mode==='top'?0:s.airship?-1.022:s.air?2.381:s.plan.large?L*.067:L*.083
    const alpha=this.az,e=this.el
    cam.position.set(Math.sin(alpha)*radius*Math.cos(e),y+Math.sin(e)*radius,Math.cos(alpha)*radius*Math.cos(e))
    cam.up.set(0,1,0)
    if(this.mode==='top')cam.up.set(0,0,1)
    cam.lookAt(0,y,0);cam.updateProjectionMatrix()
    this.r.render(this.scene,cam)
    this.gauge.draw(this,cam)
 }
}
