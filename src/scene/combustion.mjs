import * as T from 'three'
import {baseGLSL,tone,uniform}from './atmosphere.mjs'

/* Local volumes in metres. A parcel is sheared by wind with altitude.
 * Advection, temperature and material extinction are functions of incident
 * age. No frame buffers or accumulated particle history are required.
 * Flame shape and all growth constants are an illustration, not measurements. */
const limit=10,side=48
function turbulence(){
   const data=new Uint8Array(side*side*side*4)
   let a=0x398a672e
   for(let n=0;n<data.length;n++){
      a^=a<<13;a^=a>>>17;a^=a<<5
      data[n]=(a>>>10)&255
   }
   const field=new T.Data3DTexture(data,side,side,side)
   field.format=T.RGBAFormat
   field.minFilter=field.magFilter=T.LinearFilter
   field.wrapS=field.wrapT=field.wrapR=T.RepeatWrapping
   field.unpackAlignment=1;field.needsUpdate=true
   return field
}
const vary=/*glsl*/`
   varying vec3 shell,span,localCoord;
   varying vec4 phase,axis;
`
const vertex=vary+/*glsl*/`
   attribute vec4 site,sizeTime;
   attribute vec4 heading;
   uniform vec2 uWind;
   void main(){
      span=sizeTime.xyz;localCoord=position;
      phase=vec4(uWind*sizeTime.w,sizeTime.w,site.w);
      axis=heading;
      shell=site.xyz+vec3(
         span.x*dot(position.xz,axis.xy),span.y*position.y,
         span.z*dot(position.xz,vec2(-axis.y,axis.x)));
      shell.xz+=phase.xy*(.716+.126*position.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(shell,1.);
   }`
const fragment=baseGLSL+vary+/*glsl*/`
   uniform highp sampler3D uCells;
   uniform mat4 projectionMatrix;

   // Local domain X toward the bow, Z to starboard. As the debris spreads,
   // shorter eddies rise through a much slower layer of dense soot.
   vec3 orient(vec3 v){
      v.xz-=phase.xy*(.126*v.y/span.y);
      return vec3(dot(v.xz,vec2(axis.x,-axis.y)),v.y,dot(v.xz,axis.yx))/span;
   }
   vec4 cells(vec3 v){return textureLod(uCells,v*(1./48.),0.)-.5;}
   vec2 matter(vec3 v,float advect,float decay,float drift,bool fine){
      float h=sat(.5+.5*v.y);
      vec3 p=vec3(v.x,v.y*1.123-advect,v.z)*3.067+vec3(phase.w,drift,phase.w*.751);
      vec4 warp=cells(p*.667);
      vec3 q=p+warp.xyz*.876;
      vec4 billow=cells(q*1.45);
      vec4 ridge=cells(q.zxy*3.67+billow.yzx*.872);
      float detail=billow.x*.429+ridge.y*.298;
      if(fine)detail+=cells(q.zxy*10.84+ridge.zxy*2.012).w*.184;
      vec2 path=v.xz+warp.xy*.338+billow.yz*.131;
      path.y*=1.14;
      float crown=1.-square((h-.697)*4.36);
      float foot=1.-square((h-.23)*3.41);
      float width=.376+.184*max(0.,crown)+.051*max(0.,foot)+decay*.103;
      float r=length(path);
      float cap=min(h*6.55,(1.-h)*3.09);
      float density=min(.711,cap)-.711+width-r+warp.z*.366+detail;
      density=min(density,(1.-max(max(abs(v.x),abs(v.y)),abs(v.z)))*2.);
      float fuel=.882-r*.726-h*.184+warp.w*.639+billow.w*.517+ridge.w*.267+detail*.35;
      return vec2(smoothstep(-.023,.249,density)*sat(cap*4.2),fuel);
   }
   void main(){
      float age=phase.z;
      vec3 ray=normalize(shell-cameraPosition);
      // Back-facing surface is the exit point. Undo wind shear before
      // intersecting its six faces, also when the viewer is inside it.
      vec3 ds=orient(ray);
      vec3 back=localCoord;
      vec3 distances=mix(vec3(1e8),(1.+back*sign(ds))/max(abs(ds),vec3(1.e-8)),step(vec3(1e-8),abs(ds)));
      float integral=min(length(shell-cameraPosition),min(min(distances.x,distances.y),distances.z));
      if(integral<.15)discard;
      vec3 from=back-ds*integral;
      vec3 front=shell-ray*integral;
      float advect=1.77*log(1.+1.16*age)+age*.017;
      float decay=smoothstep(3.,49.,age);
      float drift=phase.w*.642+.14*log(1.+.123*age);
      float hold=(1.-smoothstep(21.,139.,age))*smoothstep(0.,.064,age);
      float scorch=.172*age+smoothstep(.0,.57,age)*.089;
      vec3 sunDir=normalize(uDirection+vec3(0.,.21,.01));
      vec3 lighting=normalize(orient(sunDir))*.132;
      float steps=floor(mix(14.,45.,uDetail/3.));
      if(length(shell-cameraPosition)>1800.)steps=min(steps,24.);
      if(uMode>.5)steps=18.;
      float stepMetres=integral/steps;
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float factor=hold*stepMetres*mix(.147,.015,decay);
      float depth=integral;
      vec4 sum=vec4(0.);
      for(int i=0;i<45;i++){
         if(float(i)>=steps||sum.a>.996)break;
         float travel=(float(i)+jitter)*stepMetres;
         vec3 v=from+ds*travel;
         if(dot(v.xz,v.xz)>.876)continue;
         vec2 d=matter(v,advect,decay,drift,uDetail>.5);
         if(d.x<=.004)continue;
         float extinction=1.-exp(-factor*d.x);
         float heat=smoothstep(-.214,.963,d.y-scorch);
         float transmittance=matter(v+lighting,advect,decay,drift,false).x;
         float shade=exp(-transmittance*2.416);
         float rim=1.-.57*d.x;
         vec3 soot=mix(vec3(.094,.083,.081),vec3(.184,.167,.149),decay);
         vec3 col=soot*(uAmbient*(.389+.192*v.y)+uDaylight*shade*rim*1.364);
         if(uLampCount>0)col+=vec3(.097,.107,.116)*illumination(front+ray*travel,vec3(0.),vec3(0.));
         vec3 glow=vec3(4.16,1.48,.41)*vec3(heat*heat,pow(heat,3.6),pow(heat,5.6));
         col+=glow+vec3(1.,.324,.089)*.143*max(.0,1.-age*.163)*d.x;
         float w=(1.-sum.a)*extinction;
         sum+=vec4(col,1.)*w;
         if(sum.a>.041)depth=min(depth,travel);
      }
      if(sum.a<.006)discard;
      vec3 intersect=front+ray*depth;
      vec4 clip=projectionMatrix*viewMatrix*vec4(intersect,1.);
      gl_FragDepth=.5+.5*clip.z/clip.w;
      vec3 color=mix(sum.rgb/sum.a,fogTone(ray),air(length(intersect-cameraPosition),intersect.y));
      gl_FragColor=vec4(shoulder(color),sum.a);
      ${tone}
   }`
export class PlumeField{
   constructor(U,scene){
      const cube=new T.BoxGeometry(2,2,2)
      const g=this.geometry=new T.InstancedBufferGeometry()
      g.setIndex(cube.index)
      g.setAttribute('position',cube.attributes.position)
      for(const name of ['site','sizeTime','heading']){
         const attr=new T.InstancedBufferAttribute(new Float32Array(limit*4),4)
         g.setAttribute(name,attr.setUsage(T.DynamicDrawUsage))
      }
      g.instanceCount=0
      const material=new T.ShaderMaterial({
         vertexShader:vertex,fragmentShader:fragment,uniforms:{...U,uCells:uniform(turbulence())},
         transparent:true,side:T.BackSide,depthWrite:false
      })
      this.mesh=new T.Mesh(g,material)
      this.mesh.frustumCulled=false;this.mesh.renderOrder=8
      scene.add(this.mesh)
   }
   begin(camera){
      this.n=0;this.split=Infinity
      this.view=camera.matrixWorldInverse.elements
   }
   add(x,y,z,k,e,id,hd,cd){
      if(this.n>=limit||e>=139||e<=0)return
      const {site,sizeTime,heading}=this.geometry.attributes
      const j=this.n++
      const w=(6.19+93.4*(1-Math.exp(-e*.802))+e*1.271)*k
      const h=(8.32+249.5*(1-Math.exp(-e*.477))+e*1.96)*k*.5
      const rise=Math.max(0,e-4)*.79*k
      const m=this.view
      const depth=-m[2]*x-m[6]*(y+h+rise)-m[10]*z-m[14]
      if(depth>0)this.split=Math.min(this.split,depth-.36*w)
      site.setXYZW(j,x,Math.max(.42,y-4)+h+rise,z,(id*25.71)%41.48)
      sizeTime.setXYZW(j,w,h,w,e)
      heading.setXYZW(j,hd,cd,k,0)
   }
   finish(){
      this.geometry.instanceCount=this.n
      this.mesh.visible=this.n>0
      if(this.n)for(const a of ['sizeTime','heading','site'])this.geometry.attributes[a].needsUpdate=true
   }
}
