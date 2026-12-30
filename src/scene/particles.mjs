import * as T from 'three'
import {baseGLSL,tone}from './atmosphere.mjs'
/**
 * Instanced, camera-facing turbulent cross-sections. Intersecting volumes are composited
 * back to front. Their centres are sampled at emission times in the world, not in screen space.
 * kind 0 coal, 1 cordite, 2 combustion, 3 foam, 4 geyser, 5 incandescent, 6 burning smoke,
 * 7 sparks, 8 near-surface haze.
 */
const vertex=/*glsl*/`
 attribute vec4 locus;
 attribute vec4 life;
 attribute vec4 param;
 varying vec2 u;
 varying vec4 detail;
 varying vec4 colourData;
 varying vec3 pos;
 varying vec3 lightVec;
 uniform vec3 uDirection;
 void main(){
   pos=locus.xyz;
   vec4 p=viewMatrix*vec4(pos,1.);
   vec2 s=uv*2.-1.;
   float cs=cos(param.x),sn=sin(param.x);
   p.xy+=mat2(cs,sn,-sn,cs)*(s*vec2(locus.w,life.x)*.5);
   gl_Position=projectionMatrix*p;
   detail=vec4(life.y,life.z,life.w,param.y);
   colourData=param;
   lightVec=mat3(viewMatrix)*uDirection;
   u=s;
 }`
const fragment=baseGLSL+/*glsl*/`
 varying vec2 u;
 varying vec4 detail,colourData;
 varying vec3 pos,lightVec;
 void main(){
   float opacity=detail.x;
   float kind=detail.y;
   float born=detail.z;
   float id=detail.w;
   float heat=colourData.z;
   float hue=colourData.w;
   float radius=dot(u,u);
   if(radius>1.27)discard;
   float rotation=colourData.x;
   vec2 origin=vec2(id*.1732,id*.36679);
   vec2 uv=u*.284+origin-vec2(born*.013,born*.021);
   vec3 warp=texture2D(uNoise,uv*.781).rgb-.5;
   vec3 cloud=texture2D(uNoise,uv+warp.xy*.135+vec2(.0,-born*.022)).rgb;
   vec3 soot=texture2D(uNoise,uv*2.7+warp.zy*.214).rgb;
   float w=clamp(dot(cloud,vec3(.525,.263,.212))*.693+soot.x*.307,.0,1.);
   float er=length(u+.267*warp.xy);
   float crinkle=.89*w+.19*soot.y-.54;
   float f=.92-er+crinkle*.764;
   float a=smoothstep(.012,.64,f)*smoothstep(1.,.68,sqrt(radius));
   vec3 col;
   float diffuse=sat(.51+dot(lightVec,normalize(vec3(u+warp.xy*.77,.57)))*.46);
   vec3 ambient=uAmbient+uDaylight*.52;
   float lum=clamp(mix(.16,.77,diffuse)-.256*cloud.z,.036,.9);
   if(kind<.5){
     float body=pow(sat(.38+lum*.56-.24*f),2.);
     col=vec3(.078,.088,.094)*(.314+body*1.19+hue*.571)*ambient;
     col+=vec3(.036,.033,.027)*uDaylight*diffuse*max(.0,.57-f);
     a*=sat(.49+w*.86);
   }else if(kind<1.5){
     col=mix(vec3(.135,.144,.136),vec3(.38,.389,.369),lum+soot.y*.18)*ambient;
     col*=.74+.46*hue;
     col+=vec3(1.42,.487,.092)*heat*smoothstep(.17,.84,w);
   }else if(kind<2.5){
     // Emissive zones recede inside successive turbulent layers of soot.
     float hot=sat(heat*1.26+crinkle*1.49-.51*er+.27*soot.b);
     col=mix(vec3(.063,.045,.031)*ambient,vec3(.97,.123,.012),smoothstep(.06,.469,hot));
     col=mix(col,vec3(2.17,.643,.068),smoothstep(.487,.83,hot));
     col=mix(col,vec3(3.42,1.97,.69),smoothstep(.842,1.,hot));
     a=smoothstep(.0,.34,f-.04)*(1.-smoothstep(.78,1.,sqrt(radius)));
   }else if(kind<3.5){
     col=vec3(.704,.82,.863)*(.67*uAmbient+.47*uDaylight)*(.63+.87*w);
     a*=smoothstep(.257,.779,w+.09*soot.g);
   }else if(kind<4.5){
     float v=(u.y+1.)*.5;
     float x=abs(u.x+warp.x*.284*v);
     float streak=texture2D(uNoise,vec2(uv.x*11.,uv.y*.62)).g;
     float edge=.29+.43*v+crinkle;
     a=(1.-smoothstep(edge*.33,edge,x))*(1.-smoothstep(.59+.22*soot.b,1.,v))*(.7+.37*streak)*smoothstep(0.,.12,v);
     a*=1.-smoothstep(.86,1.18,er);
     col=vec3(.63,.726,.741)*(.56+lum*.75+.18*streak)*ambient;
   }else if(kind<5.5){
     float r=length(u)*1.33;
     a=(exp(-r*r*5.37)+.29*exp(-1.6*r*r))*(1.-smoothstep(.57,1.,r));
     col=vec3(1.91,.61,.074)+vec3(1.,.68,.378)*smoothstep(.34,0.,r);
   }else if(kind<6.5){
     col=vec3(.044,.043,.044)*(.26+1.73*lum+.457*soot.b)*ambient;
     col=mix(col,vec3(.121,.096,.078)*ambient,sat(hue));
     col+=heat*vec3(1.,.223,.025)*(.46+.91*w)*sat(1.-er);
     a*=.98;
   }else if(kind<7.5){
     a=1.-smoothstep(.04,.86,radius);
     col=vec3(1.94,.576,.117)*heat+vec3(.053,.052,.044)*ambient;
   }else{
     col=vec3(.31,.385,.419)*ambient;
   }
   if(a*opacity<.003)discard;
   vec3 d=pos-cameraPosition;
   float fog=air(length(d),pos.y);
   if(kind<1.51||kind>5.59)col+=flames(pos)*(.018+.063*w);
   if(uLampCount>0)col+=vec3(.224,.255,.277)*illumination(pos,vec3(0.),vec3(0.));
   col=mix(col,fogTone(normalize(d)),fog);
   gl_FragColor=vec4(shoulder(col),sat(a*opacity));
   ${tone}
 }`
export class Particles{
 constructor(U,max=7200,primary=true){
   const g=this.g=new T.InstancedBufferGeometry()
   const unit=new T.PlaneGeometry(2,2)
   g.setAttribute('position',unit.getAttribute('position'))
   g.setAttribute('uv',unit.getAttribute('uv'));g.setIndex(unit.index)
   this.attrs=['locus','life','param'].map(name=>{
     const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
     g.setAttribute(name,a);return a
   })
   if(primary)this.objects=Array.from({length:max},()=>new Float32Array(13))
   this.count=0;this.active=[]
   this.mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:fragment,
      transparent:true,depthTest:true,depthWrite:false}))
   this.mesh.frustumCulled=false;this.mesh.renderOrder=primary?9:7.8
   if(primary)this.distant=new Particles(U,max,false)
 }
 begin(camera){
   this.count=0;this.active.length=0
   this.x=camera.position.x;this.y=camera.position.y;this.z=camera.position.z
   this.view=camera.matrixWorldInverse.elements
   this.tan=Math.tan(camera.fov*Math.PI/360);this.ax=this.tan*camera.aspect
 }
 add(x,y,z,w,h,alpha,kind,age,salt,rot=0,heat=0,hue=0){
   if(alpha<.014||w<=.02||h<=.02||this.count===this.objects.length)return
   const dx=x-this.x,dy=y-this.y,dz=z-this.z
   const m=this.view,d=-(m[2]*dx+m[6]*dy+m[10]*dz),r=Math.max(w,h)
   if(d<.01||d<r*.061||Math.abs(m[0]*dx+m[4]*dy+m[8]*dz)>this.ax*d+r||Math.abs(m[1]*dx+m[5]*dy+m[9]*dz)>this.tan*d+r)return
   const q=this.objects[this.count++]
   q[0]=x;q[1]=y;q[2]=z;q[3]=w;q[4]=h;q[5]=alpha;q[6]=kind;q[7]=age
   q[8]=rot;q[9]=salt;q[10]=heat;q[11]=hue;q[12]=d
   this.active.push(q)
 }
 finish(split=Infinity){
   this.active.sort((a,b)=>b[12]-a[12])
   let far=0
   while(far<this.count&&this.active[far][12]>split)far++
   this.distant.upload(this.active,0,far)
   this.upload(this.active,far,this.count-far)
 }
 upload(rows,start,count){
   const [a,b,c]=this.attrs
   for(let i=0;i<count;i++){
     const q=rows[start+i]
     a.setXYZW(i,q[0],q[1],q[2],q[3]);b.setXYZW(i,q[4],q[5],q[6],q[7]);c.setXYZW(i,q[8],q[9],q[10],q[11])
   }
   if(count)for(let t of this.attrs){t.clearUpdateRanges();t.addUpdateRange(0,count*4);t.needsUpdate=true}
   this.g.instanceCount=count;this.mesh.visible=count>0
 }
}
