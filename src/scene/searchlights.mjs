import * as T from 'three'
import {activeLantern}from '../models/illumination.mjs'
import {localPoint}from './fleet.mjs'
import {bearing,clamp,range,smooth}from '../sim/geo.mjs'
import {uniform,baseGLSL,tone}from './atmosphere.mjs'

const up=new T.Vector3(0,1,0),to=new T.Vector3(),actual=new T.Vector3(),light=new T.Vector3()
const vert=/*glsl*/`
 varying vec3 hit;
 void main(){
    hit=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(hit,1.);
 }`
const scatter=baseGLSL+/*glsl*/`
 varying vec3 hit;
 uniform mat4 projectionMatrix;
 uniform vec4 source,aim;
 uniform int slot;
 void main(){
    vec3 axis=aim.xyz;
    vec3 at=cameraPosition-source.xyz;
    vec3 ray=normalize(hit-cameraPosition);
    float farEdge=aim.w*1.48;
    float along=dot(at,axis);
    float theta=dot(ray,axis);
    vec3 across=ray-axis*theta;
    vec3 normal=at-axis*along;
    // Intersect the camera ray with both planes and the widening envelope.
    // The back side also gives a valid exit for a camera inside the beam.
    float extent=length(hit-cameraPosition);
    float lo=0.,hi=extent;
    if(abs(theta)>.00001){
        float a=-along/theta,b=(farEdge-along)/theta;
        lo=max(lo,min(a,b));
        hi=min(hi,max(a,b));
    }else if(along<0.||along>farEdge)discard;
    if(ray.y<-.00001)hi=min(hi,max(.0,-cameraPosition.y/ray.y));
    float radius=1.3+.0318*along,dr=.0318*theta;
    float A=dot(across,across)-dr*dr;
    float B=dot(across,normal)-radius*dr;
    float C=dot(normal,normal)-radius*radius;
    float H=B*B-A*C;
    if(H<=0.)discard;
    float root=sqrt(H);
    if(A>.000001){
       lo=max(lo,(-B-root)/A);
       hi=min(hi,(-B+root)/A);
    }else if(A<-.000001){
       if(theta>0.)lo=max(lo,(-B-root)/A);
       else hi=min(hi,(-B+root)/A);
    }else if(abs(B)>.00001){
       if(B>0.)hi=min(hi,-C/(2.*B));else lo=max(lo,-C/(2.*B));
    }
    if(hi<=lo)discard;
    // High quality uses the unused last row of the same atlas to clip
    // scattering at the surface of the nearest visible ship in this view.
    if(uLampTile>.001&&uDetail>1.5){
       vec3 gaze=mat3(viewMatrix)*ray;
       vec4 plane=projectionMatrix*vec4(gaze,1.);
       vec2 uv=clamp(.5+.5*plane.xy/plane.w,.001,.999);
       vec2 field=(uv*vec2(3.,1.)+vec2(0.,2.))*uLampTile;
       float depth=textureLod(uLampDepth,field,0.).r;
       float z=projectionMatrix[3].z/(2.*depth-1.+projectionMatrix[2].z);
       hi=min(hi,z/max(.0001,plane.w));
       if(hi<=lo)discard;
    }
    // Depth-test against the first illuminated point, not the bounding
    // geometry behind it (otherwise the sea slices the volume diagonally).
    vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+max(.01,lo)*ray,1.);
    gl_FragDepth=clamp(.5+.5*clip.z/max(.0001,clip.w),0.,1.);
    float span=hi-lo;
    float middle=.5*(hi+lo);
    float haze=.0;
    // Seven samples through the clipped chord. A soft outer ring and
    // forward-scattering core disappear into the North Sea haze before
    // reaching the far cap. Optical density varies with advected mist.
    for(int i=0;i<7;i++){
       float walk=lo+span*((float(i)+.5)/7.);
       float d=along+theta*walk;
       vec3 offset=normal+across*walk;
       float w=.58+.0141*d;
       float r2=dot(offset,offset)/(w*w);
       float falloff=1.-smoothstep(.826,1.234,d/aim.w);
       float pattern=.79*exp(-1.85*r2)+.21*exp(-.91*r2);
       if(d>74.)falloff*=mix(.098,1.,beamShadow(cameraPosition+ray*walk,slot,0.));
       haze+=pattern*falloff*exp(-.00058*d)*(.57+.43*exp(-.0037*d))/(w+1.7);
    }
    vec3 p=cameraPosition+middle*ray;
    vec2 uv=(p.xz+uOrigin-uWind*uTime*.73)*.0062;
    float vapour=.79+.35*texture2D(uNoise,uv).g;
    float forward=1.+1.26*pow(sat(-theta),22.);
    float density=source.w*haze*(span/7.)*vapour*forward*exp(-middle/max(1000.,uVis*.85));
    float alpha=.523*(1.-exp(-density*.253));
    gl_FragColor=vec4(.623,.737,.797,alpha);
    ${tone}
 }`
function volume(U,i){
 const shape=new T.CylinderGeometry(1,.0,1,20,1,false)
 shape.translate(0,.5,0)
 const material=new T.ShaderMaterial({
   uniforms:{...U,slot:uniform(i),source:uniform(U.uLamp.value[i]),aim:uniform(U.uAim.value[i])},
   vertexShader:vert,fragmentShader:scatter,side:T.BackSide,
   transparent:true,depthWrite:false,blending:T.AdditiveBlending
 })
 const m=new T.Mesh(shape,material)
 m.renderOrder=7;m.visible=false
 return m
}
function pointSource(){
 const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   uniforms:{tint:uniform(new T.Vector3()),span:uniform(1),level:uniform(1)},
   vertexShader:`
     varying vec2 coord;
     uniform float span;
     void main(){
        coord=position.xy*2.;
        vec4 centre=modelViewMatrix[3];
        gl_Position=projectionMatrix*(centre+vec4(position.xy*span,0.,0.));
     }`,
   fragmentShader:`
     varying vec2 coord;
     uniform vec3 tint;
     uniform float level;
     void main(){
        float r=length(coord);
        float halo=.319*exp(-4.5*r)+.46*exp(-49.*r*r);
        float disk=1.-smoothstep(.046,.103,r);
        gl_FragColor=vec4(tint,min(1.,(halo+disk)*level)*(1.-smoothstep(.78,1.,r)));
        ${tone}
     }`,
   depthWrite:false,transparent:true,blending:T.AdditiveBlending
 }))
 m.renderOrder=8;m.frustumCulled=false;m.visible=false
 return m
}
export class Searchlights{
 constructor(U,scene){
    this.U=U
    this.beams=U.uLamp.value.map((_,i)=>volume(U,i))
    this.glints=Array.from({length:9},()=>pointSource())
    scene.add(...this.beams,...this.glints)
    this.fixed=new WeakMap()
    this.coneCamera=new T.PerspectiveCamera(4.78,1,74,6500)
 }
 // Use the unused night-time sun shadow texture for a 3 × 2 atlas.
 // The emitter itself is outside the near plane. Off-screen vessels are
 // not included in the occluder set, to match the main fleet culling.
 shadows(r,scene,atlas,camera){
    const U=this.U,c=this.coneCamera,count=U.uLampCount.value
    if(!count)return
    U.uMode.value=2;U.uShade.value=null;U.uLampDepth.value=null
    const tile=Math.floor(atlas.width/3)
    r.setRenderTarget(atlas);r.clear()
    for(let i=0;i<count;i++){
       const v=U.uLamp.value[i],d=U.uAim.value[i]
       c.position.set(v.x,v.y,v.z)
       c.lookAt(v.x+d.x,v.y+d.y,v.z+d.z);c.updateMatrixWorld(true)
       U.uLampMap.value[i].multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
       atlas.viewport.set((i%3)*tile,Math.floor(i/3)*tile,tile,tile)
       r.setRenderTarget(atlas)
       r.render(scene,c)
    }
    if(U.uDetail.value>1.5){
       atlas.viewport.set(0,2*tile,3*tile,tile)
       r.setRenderTarget(atlas);r.render(scene,camera)
    }
    atlas.viewport.set(0,0,atlas.width,atlas.height)
    U.uLampDepth.value=atlas.depthTexture;U.uLampTile.value=tile/atlas.width
 }
 lantern(sim,cue,s){
    let station=this.fixed.get(cue)
    if(!station){
       // Keep a single mounting through a passage across the bows.
       const t=(cue.start+cue.end)*.5,q=sim.at(cue.from,t)
       station=activeLantern(s.plan,bearing(q,sim.at(cue.to,t))-q.bearing)
       this.fixed.set(cue,station)
    }
    return station
 }
 glint(x,y,z,span,level,r,g,b){
    const glow=this.glints[this.n++],m=glow.material.uniforms
    glow.visible=true;glow.position.set(x,y,z)
    m.tint.value.set(r,g,b);m.span.value=span;m.level.value=level
 }
 update(sim,sea){
    const {time:t}=sim,base=sea.base,eye=sea.camera.position,U=this.U
    for(const m of this.beams)m.visible=false
    for(const m of this.glints)m.visible=false
    this.n=0;U.uLampCount.value=0
    for(const cue of sim.db.searchlights){
       if(t<cue.start||t>=cue.end)continue
       const s=sim.byId[cue.from],v=sim.byId[cue.to],q=s.state,target=v.state
       if(!q.visible||!target.visible||range(q,target)>4650)continue
       const age=t-cue.start,remain=cue.end-t
       const power=smooth(0,.229,age)*(1-smooth(-.328,0,-remain))
       if(cue.mode==='signal'){
          const [x,h]=s.plan.masts[0]
          // D227 describes two red over green. D226 reports a white lower
          // lamp. Separation and station are for scale, not measured values.
          for(let j=0;j<3;j++){
             localPoint(s,base,x,h*.729-j*2.286,1.54,light)
             const r=light.distanceTo(eye)
             this.glint(light.x,light.y,light.z,5.3+clamp(r/264,0,10),power*1.87*Math.exp(-r/4800),j<2?1:.17,j<2?.059:1,j<2?.038:.451)
          }
          continue
       }
       const station=this.lantern(sim,cue,s)
       localPoint(s,base,station.x,station.y,station.z,light)
       const phase=s.serial*.981,seek=1-smooth(.13,2.81,age)
       const stern=cue.to==='pelican'
       const height=target.sinking?3.5:v.plan.top+.62
       const area=stern?-.775:.36*Math.sin(.246*age+phase)+.229*Math.sin(.143*age)-.07
       localPoint(v,base,v.plan.h*area,height+1.16*Math.sin(age*.284+phase),0,to)
       to.z+=seek*Math.sin(phase)*v.plan.h*1.479
       to.x+=seek*Math.cos(phase)*v.plan.h*1.479
       to.sub(light)
       const length=to.length()
       to.normalize()
       const i=U.uLampCount.value++,m=this.beams[i]
       U.uLamp.value[i].set(light.x,light.y,light.z,power)
       U.uAim.value[i].set(to.x,to.y,to.z,length)
       // Bound possible illumination of waves and lower hulls, accounting
       // for the ray's descent and its widening envelope at water level.
       const enter=clamp((light.y-7.32)/Math.max(.00001,.0284-to.y),0,length*1.48)
       const reach=length*1.48,far=1.35+.0284*reach
       U.uLampWater.value[i].set(light.x+to.x*(enter+reach)*.5,light.z+to.z*(enter+reach)*.5,
           Math.abs(to.x)*(reach-enter)*.5+far,Math.abs(to.z)*(reach-enter)*.5+far)
       // The mesh only bounds the ray integral. Its tip is behind the
       // reflector so that the bright cylindrical root is never clipped.
       const extent=length*1.48+42
       m.position.copy(light).addScaledVector(to,-42)
       m.quaternion.setFromUnitVectors(up,to)
       m.scale.set(extent*.033,extent,extent*.033)
       m.visible=true
       actual.subVectors(eye,light)
       const r=actual.length(),front=clamp(actual.normalize().dot(to),.0,1)
       const gain=power*(.072+.76*front+1.46*Math.pow(front,57))*Math.exp(-r/4700)
       this.glint(light.x+to.x*.88,light.y+to.y*.88,light.z+to.z*.88,7.7+r*.0099,gain,.85,.931,1)
    }
 }
}
