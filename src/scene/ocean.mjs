import {surfaceVertex}from './wave-vertex.mjs'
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
   float direct=max(uShowroom,smoothstep(-.012,.19,uDirection.y)*(1.-uCover*.17));
   return mix(1.,sun*.25,direct);
 }
`
const waterVert=/*glsl*/`
${surfaceVertex}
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
   vec2 slope;
   float crest;
   pWorld=vec3(base.x,0.,base.y)+displacement(base,d,slope,crest);
   vSlope=vec3(-slope.x,1.,-slope.y);
   vFoam=crest;
   vDepth=d;
   gl_Position=projectionMatrix*viewMatrix*vec4(pWorld,1.);
 }
`
const waterFrag=baseGLSL+skyFunctions+shadowGLSL+/*glsl*/`
 uniform mat4 uMirror;
 uniform vec4 uWave[7];
 uniform sampler2D uSea0,uSea1,uSea2,uSea3;
 uniform vec2 uWaterUV[12];
 uniform float uSpectrum;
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
   // Cascades are sampled in geographically fixed coordinates with
   // independent phases. The slowly drifting long waves refract the
   // short wind sea. The high-frequency band is filtered by footprint.
   vec2 u=pWorld.xz;
   vec3 basin=texture2D(uNoise,u/638.277+uWaterUV[0]).rgb-.5;
   vec3 eddy=texture2D(uNoise,(u+basin.xy*16.)/151.992+uWaterUV[1]).rgb-.5;
   vec2 p1=(u+basin.xy*31.+eddy.zx*6.)/311.31+uWaterUV[8];
   vec2 p2=(u+basin.zy*22.+eddy.xy*6.)/76.37+uWaterUV[9];
   vec2 p3=(u+basin.yx*8.+eddy.yz*2.71)/14.921+uWaterUV[10];
   vec4 C=texture2D(uWater,u/35.271+uWaterUV[2]+eddy.zx*.16);
   vec4 B=texture2D(uWater,u/9.699+uWaterUV[3]+eddy.xy*.24);
   vec4 W=texture2D(uWater,u/5.819+uWaterUV[4]+basin.zx*.46);
   float capillaries=1.-smoothstep(112.,418.,distanceToEye);
   float steep=vFoam*.396;
   vec2 grad;
   float streak=clamp(1.+basin.x*.51+eddy.y*.64,.58,1.47);
   float windSea=clamp(.814+.061*(length(uWind)-2.),.68,1.25);
   if(uSpectrum>.5){
      vec4 sw=texture2D(uSea3,(u+basin.xy*24.)/959.73+uWaterUV[11]);
      vec4 L=texture2D(uSea0,p1);
      vec4 M=texture2D(uSea1,p2+L.rg*.24);
      vec4 S=texture2D(uSea2,p3+M.rg*.12+L.rg*.345);
      float modulate=streak*windSea;
      grad=-(sw.xy*1.127+1.072*L.xy+1.12*modulate*M.xy+.984*modulate*S.xy);
      grad+=((W.gr-.5)*.057+(B.rg-.5)*.046)*capillaries;
      steep+=sw.w*.572+L.w+M.w*.867+S.w*.681+(streak-1.)*.118;
   }else{
      grad=((C.rg-.5)*.271+(B.gr-.5)*.186+(W.rg-.5)*.13)*streak;
      steep+=(C.b-.51)*.32+(B.b-.483)*.187+basin.x*.26;
   }
   // Evaluate the short Gerstner normals per pixel. A radial mesh can
   // undersample the crests at high altitude even on an ultra preset.
   vec2 major=vec2(0.);
   vec2 dx=dFdx(pWorld.xz),dz=dFdy(pWorld.xz);
   float coverage=max(length(dx),length(dz));
   float farSea=smoothstep(112.,963.,distanceToEye);
   float stepOut=smoothstep(42.,178.,distanceToEye);
   vec2 bent=u+stepOut*(basin.xy*15.+eddy.yz*3.59);
   for(int i=0;i<7;i++){
      vec4 q=uWave[i];
      float envelope=max(abs(dot(dx,q.xy)),abs(dot(dz,q.xy)));
      float w=1.-smoothstep(.62,3.26,envelope);
      float spread=dot(bent,q.xy)+q.w;
      major-=cos(spread)*w*q.z*q.xy;
   }
   vec2 m=mix(vSlope.xz,major,stepOut);
   float soften=smoothstep(7.,74.,coverage);
   m*=mix(.96,.244,farSea)*mix(1.,.37,soften);
   vec2 total=m+grad*(.914+uSwell*.38);
   vec3 N=normalize(vec3(total.x,1.,total.y));
   vec3 R=reflect(I,N);
   float facing=clamp(dot(-I,N),.019,1.);
   float fresnel=.022+.961*pow(1.-facing,4.78);
   fresnel=mix(fresnel,.022+.952*pow(1.-clamp(abs(I.y)+.068,.06,.93),4.72),soften*.95);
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
   vec3 deep=mix(vec3(.006,.021,.035),vec3(.018,.056,.079),scattering);
   deep*=uAmbient*mix(.31,1.,shadow);
   deep+=vec3(.042,.11,.126)*(uTwilight*.58+.063)*max(0.,steep*1.895+pWorld.y*.23)*shadow;
   deep*=mix(1.,.45,nearHull*silhouette);
   vec3 water=mix(deep,reflection*(.411+.328*shadow),.104+.803*fresnel);
   float spec=pow(sat(dot(R,uDirection)),146.);
   water+=uDaylight*(.36*spec+min(2.25,5.6*pow(spec,8.)))*(.31+.87*uWarm)*shadow;
   // White water on locally breaking crests, with shorter remnants
   // dispersed into a much darker, finer wind texture. Do not push
   // the average of every minified texture through a binary threshold.
   float fleck=clamp((W.a+.5*B.a-.154)*.89,0.,1.);
   float frontEdge=smoothstep(.241,.413,steep+(B.b-.5)*.159);
   float foam=frontEdge*mix(.41,.973,fleck)*smoothstep(.14,.64,C.b+eddy.z*.42);
   foam*=windSea*(1.-smoothstep(280.,1330.,distanceToEye));
   vec3 white=vec3(.657,.753,.744)*(.837*uAmbient+.477*uDaylight*shadow);
   water=mix(water,white,foam);
   // Fragmented highlights from flashes and nearby burning ships.
   for(int i=0;i<4;i++){
     vec4 f=uShock[i];
     vec3 q=f.xyz-pWorld;
     float l=dot(q,q);
     float shine=pow(sat(dot(normalize(q),R)),23.);
     water+=vec3(1.,.364,.115)*f.w*(.088+shine*1.38)/(1.+l*.00054);
   }
   if(uLampCount>0){
      float spot=illumination(pWorld,N,R);
      water+=spot*(vec3(.187,.213,.235)+.71*foam);
   }
   float opticalDepth=distanceToEye;
   vec3 fog=fogTone(I);
   if(cameraPosition.y>232.){
      // Looking down from a gondola or an aircraft, thin moving strata
      // break the sea into small windows. Sample in a fixed world frame.
      float aerial=smoothstep(232.,740.,cameraPosition.y);
      float frac=clamp(1.-157./cameraPosition.y,.0,1.);
      vec2 drift=mix(cameraPosition.xz,pWorld.xz,frac)+uOrigin-uWind*uTime*.91;
      float veil=.67*texture2D(uNoise,drift*.000078).r+.33*texture2D(uNoise,drift*.000292).g;
      opticalDepth*=mix(1.,.38+1.11*smoothstep(.388,.71,veil),aerial);
      fog*=1.+aerial*(veil-.49)*.48*(1.-smoothstep(9000.,16600.,distanceToEye));
   }
   water=mix(water,fog,air(opticalDepth,0.));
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
   this.uniforms.uWaveStep.value=Math.log(2)*this.uniforms.logRange.value/n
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
   u.uShip.value.set(focus.air?1e5:focus.state.x-base.x,focus.state.z-base.z,focus.plan.h,focus.plan.w)
   u.uBow.value.set(Math.sin(focus.state.bearing),-Math.cos(focus.state.bearing))
 }
}
