import * as T from 'three'
import {baseGLSL,skyFunctions,tone,uniform}from './atmosphere.mjs'
import {DEG,clamp}from '../sim/geo.mjs'
export const shadowGLSL=/*glsl*/`
 uniform mat4 uMap;
 uniform sampler2D uShade;
 uniform float uMapSize;
 float occlusion(vec3 p,float bias){
   if(uShadows<.5||uMode>1.5)return 1.;
   vec4 l=uMap*vec4(p,1.);
   vec3 q=l.xyz/l.w*.5+.5;
   if(max(abs(q.x-.5),abs(q.y-.5))>.498||q.z<=0.||q.z>=1.)return 1.;
   float sun=0.;
   for(int i=0;i<4;i++){
      vec2 offset=vec2(float(i-i/2*2),float(i/2))-.5;
      float z=textureLod(uShade,q.xy+offset/uMapSize,0.).r;
      sun+=step(q.z-bias,z);
   }
   return sun*.25;
 }
`
const waterVert=/*glsl*/`
 uniform vec4 uWave[7];
 uniform vec2 axis;
 uniform float spread,logRange;
 varying vec3 pWorld;
 varying vec3 vSlope;
 varying float vDepth;
 varying float vFoam;
 void main(){
   float yaw=(uv.x*2.-1.)*spread;
   float t=uv.y;
   float d=18.*(exp2(t*logRange)-1.);
   vec2 east=vec2(-axis.y,axis.x);
   vec2 base=cameraPosition.xz+d*(axis*cos(yaw)+east*sin(yaw));
   vec2 horizontal=vec2(0.);
   vec2 slope=vec2(0.);
   float h=0.,crest=0.;
   for(int i=0;i<7;i++){
      vec4 wave=uWave[i];
      float phase=dot(base,wave.xy)+wave.w;
      float si=sin(phase);
      float weight=1.-smoothstep(.55,2.55, d*length(wave.xy)*.00345);
      float amp=wave.z*weight;
      vec2 dir=normalize(wave.xy);
      float dx=cos(phase)*amp;
      h+=amp*si;
      slope+=wave.xy*dx;
      crest+=si*length(wave.xy)*amp*1.59;
      horizontal+=.37*dir*dx;
   }
   vSlope=vec3(-slope.x,1.,-slope.y);
   vFoam=crest;
   pWorld=vec3(base.x+horizontal.x,h,base.y+horizontal.y);
   vDepth=d;
   gl_Position=projectionMatrix*viewMatrix*vec4(pWorld,1.);
 }
`
const waterFrag=baseGLSL+skyFunctions+shadowGLSL+/*glsl*/`
 uniform mat4 uMirror;
 uniform sampler2D uPlanar;
 uniform float uReflections;
 uniform vec4 uShip; // centre xz, relative half length and beam
 uniform vec2 uBow;
 varying vec3 pWorld;
 varying vec3 vSlope;
 varying float vDepth;
 varying float vFoam;
 vec2 sampleSlope(vec2 p){return texture2D(uWater,p).rg*2.-1.;}
 vec3 nearSky(vec3 R){
    float sky=smoothstep(-.05,.78,R.y);
    float facing=sat(dot(R,uDirection));
    vec3 s=mix(fogTone(R),uDome,sky);
    return s+uDaylight*(pow(facing,17.)*.42+pow(facing,64.)*.71);
 }
 void main(){
   vec3 d=pWorld-cameraPosition;
   float distanceToEye=length(d);
   vec3 I=d/distanceToEye;
   vec2 u=pWorld.xz+uBasePhase;
   float phase=mod(uTime,4096.);
   // Independently advected, nonparallel components reduce repetition and glint aliasing.
   vec2 wind=mix(vec2(.74,.37),uWind*.168,.53);
   mat2 turn=mat2(.8,.6,-.6,.8);
   vec2 p1=u*(1./92.)-wind*(phase*.041);
   vec2 p2=turn*(u*(1./37.)-wind*(phase*.064));
   vec2 p3=(u.yx*(1./12.6))-wind.yx*(phase*.099);
   vec4 C=texture2D(uWater,p1);
   vec4 B=texture2D(uWater,p2);
   vec4 W=texture2D(uWater,p3);
   vec2 grad=(C.rg-.5)*.37+turn*(B.rg-.5)*.277+(W.gr-.5)*.159;
   if(uDetail>1.5)grad+=sampleSlope(turn*u*.243+phase*.143*wind)*.041;
   float rough=sat(1.-.38*abs(I.y));
   vec3 N=normalize(vSlope+vec3(grad.x,0.,grad.y)*(.83+uSwell*.37));
   vec3 R=reflect(I,N);
   float facing=clamp(dot(-I,N),.019,1.);
   float fresnel=.023+.955*pow(1.-facing,4.74);
   float shadow=occlusion(pWorld,.00053);
   vec3 reflection=nearSky(R);
   if(uDetail>.5&&distanceToEye<5500.){
     reflection=mix(reflection,skyDye(normalize(vec3(R.x,abs(R.y),R.z)),2.65),.684);
   }
   vec2 rel=pWorld.xz-uShip.xy;
   float front=dot(rel,uBow),side=dot(rel,vec2(-uBow.y,uBow.x));
   float beside=length(vec2(max(0.,abs(front)-uShip.z*.57)*.33,side));
   float nearHull=1.-smoothstep(uShip.w*.61,uShip.w*2.23,beside);
   float lead=front/max(.1,uShip.z);
   float silhouette=1.-smoothstep(.7,1.31,abs(lead));
   float shipMask=0.;
   if(uReflections>.5){
      vec4 clip=uMirror*vec4(pWorld.x,0.,pWorld.z,1.);
      vec2 uv=clip.xy/clip.w*.5+.5;
      float x=.035+.021*abs(I.y);
      vec2 rg=N.xz*vec2(x,x*2.07)+grad*.054;
      vec2 off=uv+rg;
      if(min(off.x,off.y)>0.&&max(off.x,off.y)<1.){
        vec4 tex=texture2D(uPlanar,off);
        shipMask=tex.a;
        reflection=mix(reflection,tex.rgb,tex.a*.89);
      }
   }
   float scattering=.54+.35*sat(N.y+N.z*.55)+.21*sat(pWorld.y*.75+.3);
   vec3 deep=mix(vec3(.005,.031,.053),vec3(.014,.069,.09),scattering);
   deep*=uAmbient*mix(.31,1.,shadow);
   deep+=vec3(.042,.11,.126)*(uTwilight*.61+.088)*max(0.,vFoam*2.9+pWorld.y*.3)*shadow;
   deep*=mix(1.,.45,nearHull*silhouette);
   vec3 water=mix(deep,reflection*(.415+.254*shadow),.123+.74*fresnel);
   float spec=pow(sat(dot(R,uDirection)),146.);
   water+=uDaylight*(.36*spec+min(2.25,5.6*pow(spec,8.)))*(.31+.87*uWarm)*shadow;
   float fractal=C.b*.56+B.b*.44;
   float fleck=(W.a+.73*B.a)*clamp(W.b*1.9,0.,1.);
   float crest=smoothstep(.21,.452,vFoam*.78+fractal*.51+W.b*.123-.22)*sat(fleck);
   float foam=pow(crest,1.35)*.916;
   vec3 white=vec3(.656,.755,.747)*(.873*uAmbient+.53*uDaylight*shadow);
   water=mix(water,white,foam);
   // Fragmented highlights from flashes and nearby burning ships.
   for(int i=0;i<4;i++){
     vec4 f=uShock[i];
     vec3 q=f.xyz-pWorld;
     float l=dot(q,q);
     float shine=pow(sat(dot(normalize(q),R)),23.);
     water+=vec3(1.,.364,.115)*f.w*(.088+shine*1.38)/(1.+l*.00054);
   }
   water=mix(water,fogTone(I),air(distanceToEye,0.));
   gl_FragColor=vec4(shoulder(water),1.);
   ${tone}
 }
`
export class Ocean{
 constructor(U){
   this.uniforms={...U,axis:uniform(new T.Vector2(0,-1)),spread:uniform(1.56),logRange:uniform(11.74),
      uShip:uniform(new T.Vector4(0,0,100,13)),uBow:uniform(new T.Vector2()),uPlanar:uniform(null),
      uMirror:uniform(new T.Matrix4()),uReflections:uniform(0)}
   this.mat=new T.ShaderMaterial({uniforms:this.uniforms,vertexShader:waterVert,
     fragmentShader:'uniform sampler2D uWater;\n'+waterFrag,side:T.DoubleSide})
   this.mesh=new T.Mesh(new T.PlaneGeometry(1,1,238,229),this.mat)
   this.mesh.frustumCulled=false;this.mesh.renderOrder=-80
   this.view=new T.Vector3()
 }
 setQuality(i){
   const [m,n]=[[126,128],[178,177],[255,239],[359,332]][i]
   this.mesh.geometry.dispose()
   this.mesh.geometry=new T.PlaneGeometry(1,1,m,n)
 }
 orient(camera,focus,base){
   const u=this.uniforms
   const d=camera.getWorldDirection(this.view)
   u.axis.value.set(d.x,d.z).normalize()
   if(u.axis.value.length()<.5)u.axis.value.set(0,-1)
   const half=Math.atan(Math.tan(camera.fov*.5*DEG)*camera.aspect)
   u.spread.value=Math.min(Math.PI,half*1.31+.21+Math.abs(d.y)**3*2.56)
   u.uShip.value.set(focus.state.x-base.x,focus.state.z-base.z,focus.plan.h,focus.plan.w)
   u.uBow.value.set(Math.sin(focus.state.bearing),-Math.cos(focus.state.bearing))
 }
}