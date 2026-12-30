import * as T from 'three'
import {baseGLSL,tone}from './atmosphere.mjs'
import {surfaceVertex}from './wave-vertex.mjs'
import {clamp,seed,TAU,smooth}from '../sim/geo.mjs'

// One hit has three stages: a cavity rim that rides the displaced sea,
// oblique liquid jets and the wind-borne droplets shed by their heads.
// The constants describe an optical reconstruction, not experimental
// penetration data. No mutable integrator is required when rewinding.
const washVert=surfaceVertex+/*glsl*/`
 attribute vec4 rim;
 attribute vec4 liquor;
 varying vec2 offset;
 varying vec3 world;
 varying vec4 age;
 void main(){
    vec2 slope;float crest;
    vec2 p=rim.xy+position.xy*rim.z;
    float d=distance(p,cameraPosition.xz);
    world=vec3(p.x,0.,p.y)+displacement(p,d,slope,crest);
    world.y+=.09+min(.77,d*.00061);
    age=liquor;
    offset=position.xy*rim.z;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }
`
const washFrag=baseGLSL+/*glsl*/`
 uniform sampler2D uWater;
 uniform vec2 uWaterUV[12];
 varying vec2 offset;
 varying vec3 world;
 varying vec4 age;
 void main(){
   float t=age.x,scale=age.y,phase=age.z;
   vec2 q=offset-uWind*.083*t;
   float r=length(q),l=length(world-cameraPosition);
   vec3 surf=texture2D(uWater,world.xz*.109+uWaterUV[6]).rgb;
   vec3 n=texture2D(uNoise,q*.046+phase+uWind*t*.003).rgb;
   float f=n.g*.65+n.b*.35;
   float dist=r+(f-.45)*(1.75+.45*t)*scale;
   float width=.62+.15*t;
   float ridge=dist-age.w;
   float h=exp(-abs(ridge)/width);
   h+=.36*exp(-abs(ridge+2.05*width)/(.69*width));
   float froth=1.-smoothstep(.32*age.w,.92*age.w,dist);
   float alpha=(h*.76+froth*.86)*(1.-smoothstep(.34,8.98,t))*smoothstep(.19,1.1,f+surf.b);
   if(alpha<.012)discard;
   vec3 col=vec3(.71,.813,.82)*(uAmbient*.88+uDaylight*.56);
   col*=.8+.44*n.g;
   col+=flames(world)*.11;
   col=mix(col,fogTone(normalize(world-cameraPosition)),air(l,.3));
   gl_FragColor=vec4(shoulder(col),sat(alpha));
   ${tone}
 }
`
const jetVert=/*glsl*/`
 attribute vec4 foot,head,tipped;
 varying vec3 world;
 varying vec3 jet;
 varying vec3 meta;
 void main(){
   // h labels the speed class along the stream, not world height.
   float h=uv.y;
   float phi=uv.x*6.2831853;
   float phase=tipped.w;
   float v=h*(1.-.335*h*(1.-h));
   float r=foot.w*(.38+.69*sqrt(h))*(1.-.89*exp2(log2(max(.0001,h))*13.05));
   r*=1.+.19*sin(h*18.+phase)+.16*sin(3.*phi+h*24.+phase);
   vec2 drift=vec2(sin(phase+h*8.),cos(2.*phase+h*11.))*foot.w*.34*h;
   vec2 radial=vec2(cos(phi),sin(phi));
   vec2 xz=foot.xz+tipped.xy*h+drift+radial*r;
   float py=foot.y+v*head.x;
   py+=h*r*(sin(5.*phi+phase+21.*h)+.39*cos(phi+43.*h));
   world=vec3(xz.x,py,xz.y);
   jet=vec3(radial.x,h,radial.y);
   meta=vec3(head.yz,phase);
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }
`
const jetFrag=baseGLSL+/*glsl*/`
 varying vec3 world;
 varying vec3 jet;
 varying vec3 meta;
 void main(){
   float age=meta.x,opacity=meta.y,h=jet.y;
   vec2 uv=jet.xz*.06+vec2(meta.z,.13*h-.14*age);
   vec3 n=texture2D(uNoise,uv).rgb;
   vec3 q=texture2D(uNoise,uv*3.9+n.gb*.061).rgb;
   float body=smoothstep(.14,.79,n.r*.697+.39*q.g+q.r*.18);
   float edge=sat((.97-h)*6.+q.b-.311)*smoothstep(-.42,.33,world.y);
   vec3 eye=normalize(cameraPosition-world);
   vec3 face=normalize(vec3(jet.x,.19+.42*h,jet.z)+(n-.5)*.93);
   float density=opacity*edge*(.24+.78*body)*(.48+.64*abs(dot(eye,face)));
   float drift=1.-smoothstep(.41,.98,h)*smoothstep(.9,3.74,age)*.81;
   if(density<.012)discard;
   float diffuse=sat(.58+.54*dot(face,uDirection));
   vec3 col=vec3(.675,.762,.773)*(uAmbient*.935+uDaylight*(.35+.57*diffuse));
   col*=.398+.084*n.g+.276*h+.21*body;
   col+=flames(world)*.29;
   col=mix(col,fogTone(-eye),air(distance(world,cameraPosition),world.y));
   gl_FragColor=vec4(shoulder(col),sat(density*drift));
   ${tone}
 }
`

function batch(base,names,n,U,vs,fs,order){
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',base.getAttribute('position'))
 g.setAttribute('uv',base.getAttribute('uv'))
 g.setIndex(base.index)
 const attrs=names.map(k=>{
   const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
   g.setAttribute(k,a)
   return a
 })
 const mesh=new T.Mesh(g,new T.ShaderMaterial({
   vertexShader:vs,fragmentShader:fs,transparent:true,uniforms:U,depthWrite:false,
   side:T.DoubleSide,forceSinglePass:true
 }))
 mesh.renderOrder=order
 mesh.frustumCulled=false
 return {g,mesh,attrs,count:0,cap:n,done(){
   mesh.visible=this.count>0
   g.instanceCount=this.count
   for(const a of attrs){
      a.clearUpdateRanges();a.addUpdateRange(0,4*this.count);a.needsUpdate=true
   }
 }}
}
export class SprayField{
 constructor(U,scene){
    this.wash=batch(new T.PlaneGeometry(2,2,19,19),['rim','liquor'],142,U,washVert,washFrag,3)
    this.jet=batch(new T.PlaneGeometry(1,1,8,13),['foot','head','tipped'],1872,U,jetVert,jetFrag,6)
    scene.add(this.jet.mesh,this.wash.mesh)
 }
 begin(e){
   this.wash.count=0;this.jet.count=0
   this.e=e
 }
 finish(){this.jet.done();this.wash.done()}

 impact(x,z,t,k,id,course=0){
    const {p,camera,windX,windZ,quality}=this.e
    const d=Math.hypot(x-camera.x,z-camera.z)
    if(d>14500||t<0||t>9)return
    const a=seed(id+103)
    const m=clamp(.052+1.07*Math.pow(k,.656),.16,1.42)*(.87+.28*a)
    const force=.58+.42*Math.sqrt(m)
    const r=(.15+4.97*Math.pow(t,.793))*force
    const wx=windX*t,wz=windZ*t
    const wash=this.wash
    if(d<4400&&wash.count<wash.cap){
       const j=wash.count++
       wash.attrs[0].setXYZW(j,x,z,1.35*r+2,0)
       wash.attrs[1].setXYZW(j,t,force,a*11.2,r)
    }
    const v0=29.6*Math.sqrt(m),gravity=4.905
    const n=d>5600?4:d>2200?7:d>870?11:quality<1?11:quality===3?24:19
    const jet=this.jet
    const sn=Math.sin(course),cs=Math.cos(course)
    for(let i=0;i<n;i++){
       const h=id*6.161+i*33.21
       const j=seed(h+3.39),v=seed(h-1.2)
       const e=t-.238*v
       if(e<=0)continue
       const theta=TAU*(i*.61803+.183*j+a)
       const sin=Math.sin(theta),cos=Math.cos(theta)
       const f=i===0?1:.394+.601*v
       // The fast, compact core climbs higher than the radial skirt.
       const speed=v0*f,span=1.1+5.8*(1.-f)*j
       const h1=speed*e-gravity*e*e
       if(h1<=.17)continue
       const proj=e*(span+.624*v)*force
       const x0=x+sin*.623*m,z0=z+cos*.623*m
       const radius=(.553+1.137*j+e*.28)*m
       const drift=e*e*.106
       const xd=sin*proj+sn*e*m*1.47+windX*drift
       const zd=cos*proj-cs*e*m*1.47+windZ*drift
       const alpha=(.64-.16*v)*(1-smooth(.21,1,e*gravity/speed))
       if(jet.count<jet.cap&&alpha>.028){
         const a=jet.count++
         jet.attrs[0].setXYZW(a,x0,-1.16,z0,radius)
         jet.attrs[1].setXYZW(a,h1+1.16,e,alpha,m)
         jet.attrs[2].setXYZW(a,xd,zd,0,h%173)
       }
       const w=radius*(.94+e*1.14)
       p.add(x0+xd,.88*h1,z0+zd,w*1.7,w*1.3,alpha*.66,3,e,h%137,.698*sin)
       if(d<1750&&i%2){
          const j=(h+1.69)%263
          p.add(x0+xd*.72,h1*.62,z0+zd*.69,w*1.82,w*1.89,alpha*.48,3,e,j,-.47*cos)
       }
    }
    // A broad base of suspended spray. The smaller droplets fall behind
    // the ballistic core and are entrained by the wind.
    const count=d<1200?18:9
    for(let j=0;j<count;j++){
       const v=seed(id+13.7*j)
       const age=t-v*.52
       if(age<=0)continue
       const f=seed(id+5.4*j)
       const theta=TAU*(j*.61803+a),w=force*(3.42+2.86*age+v*2.33)*smooth(0,.62,age)
       const dx=(.24+.76*f)*r
       const amp=(1-smooth(1+v,6.12+2.42*f,age))*(.54-.25*v)
       const h=.25+force*(.72+1.91*f)*age+Math.min(2.4,w*.22)
       p.add(x+Math.sin(theta)*dx+wx*(.24+.26*v),h,z+Math.cos(theta)*dx+wz*(.24+.26*v),
          w*1.34,w*(.68+.22*f),amp,3,age,(id+j)%163,.49*Math.sin(theta))
    }
 }
}