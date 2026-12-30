import {textures as names,backup}from '../../data/texture-table.mjs'
import {bands,flows,phaseUniforms}from '../sim/spectrum.mjs'
import * as T from 'three'
import {DEG,TAU,clamp,mix} from '../sim/geo.mjs'
import {waves}from '../sim/weather.mjs'
export const uniform=value=>({value})
export async function loadTextures(progress=()=>{}){
 const manager=new T.LoadingManager(),loader=new T.TextureLoader(manager),textures={}
 manager.onProgress=(_,a,b)=>progress(a/b)
 const degraded=[]
 Object.defineProperty(textures,'degraded',{value:degraded})
 await Promise.all(Object.entries(names).map(async([key,file])=>{
   let t
   try{t=await loader.loadAsync('./textures/'+file)}
   catch{
      try{t=await loader.loadAsync('./textures/'+backup(key))}
      catch{throw Error('主材质和备用材质均未载入（'+file+'）')}
      degraded.push(file)
   }
   t.wrapS=key==='flags'?T.ClampToEdgeWrapping:T.RepeatWrapping
   t.wrapT=['sky','morning','cloud','flags'].includes(key)?T.ClampToEdgeWrapping:T.RepeatWrapping
   if(key==='deck'||key==='hull'||key==='waves')t.anisotropy=4
   if(key==='flags'){t.flipY=false;t.anisotropy=4}
   textures[key]=t
 }))
 return textures
}
export function common(textures){
 const U={
   uLight:1,uWarm:0,uTwilight:0,uTime:0,uHour:0,uDrift:0,uCover:0,uScud:0,uSwell:.75,uVis:15000,uWind:new T.Vector2(),
   uOrigin:new T.Vector2(),uWaterUV:Array.from({length:flows.length+bands.length},()=>new T.Vector2()),uDirection:new T.Vector3(),uHor:0,
   uAmbient:new T.Vector3(),uDaylight:new T.Vector3(),uDome:new T.Vector3(),uMist:new T.Vector3(),
   uLampCount:0,uLamp:Array.from({length:6},()=>new T.Vector4()),
   uLampWater:Array.from({length:6},()=>new T.Vector4()),uLampTile:0,uLampMap:Array.from({length:6},()=>new T.Matrix4()),uLampDepth:null,
   uAim:Array.from({length:6},()=>new T.Vector4()),
   uShock:Array.from({length:4},()=>new T.Vector4(0,0,0,0)),
   uDetail:2,uMode:0,uShadows:0,uMapSize:1024,uMap:new T.Matrix4(),uShade:null,
   uWaveStep:.032,uWave: Array.from({length:7},()=>new T.Vector4()),uShowroom:0,
   uSky:textures.sky,uMorning:textures.morning,uCloud:textures.cloud,uNoise:textures.noise,uWater:textures.waves
 }
 return Object.fromEntries(Object.entries(U).map(([k,v])=>[k,uniform(v)]))
}
export function updateSky(U,w,base,level){
 const {time:t,sun,light:l,warm:r,blueHour:b,windSpeed,flowX,flowZ}=w
 U.uTime.value=t
 U.uDrift.value=(t%1e7)*.000042
 U.uHour.value=t/3600
 U.uDetail.value=level
 U.uOrigin.value.set(base.x,base.z)
 phaseUniforms(U.uWaterUV.value,w,base)
 U.uWind.value.set(flowX*windSpeed,flowZ*windSpeed)
 U.uLight.value=l;U.uWarm.value=r;U.uTwilight.value=b;U.uSwell.value=w.swell
 U.uCover.value=w.cloud;U.uScud.value=w.scud||0;U.uVis.value=w.visibility
 U.uHor.value=sun.azimuth/TAU
 U.uDirection.value.set(sun.x,sun.y,sun.z)
 U.uMist.value.set(.012+.079*b+.242*l+.088*r,.021+.102*b+.291*l-.008*r,.041+.13*b+.322*l-.063*r)
 U.uDome.value.set(.007+.021*b+.082*l,.014+.049*b+.131*l,.027+.071*b+.201*l)
 U.uAmbient.value.set(.066+.139*b+.389*l+.082*r,.108+.164*b+.421*l,.166+.209*b+.45*l)
 U.uDaylight.value.set(.024+.806*l+.576*r,.031+.73*l+.343*r,.051+.637*l+.157*r)
 for(let i=0;i<waves.length;i++){
    const q=waves[i]
    U.uWave.value[i].set(q.kx,q.kz,q.a*w.swell,(q.f+q.kx*base.x+q.kz*base.z-t*q.w)%TAU)
 }
}
export const baseGLSL=/*glsl*/`
 uniform float uTime, uHour,uDrift,uCover,uScud,uSwell,uLight,uWarm,uTwilight,uVis,uHor,uShowroom,uMode,uShadows,uDetail;
 uniform vec2 uOrigin,uWind;
 uniform vec3 uDirection,uAmbient,uDaylight,uDome,uMist;
 uniform vec4 uShock[4];
 uniform int uLampCount;
 uniform vec4 uLamp[6],uAim[6],uLampWater[6];
 uniform sampler2D uLampDepth;
 uniform mat4 uLampMap[6];
 uniform float uLampTile;
 // From 74 m to 6500 m in the lamp's frustum. Express the depth bias in
 // metres. An unlit shadow map must not obscure a deck in the model viewer.
 float beamShadow(vec3 p,int i,float width){
   if(uLampTile<.001||uMode>1.5)return 1.;
   vec4 c=uLampMap[i]*vec4(p,1.);
   if(c.w<=74.)return 1.;
   vec3 uv=c.xyz/c.w*.5+.5;
   if(max(abs(uv.x-.5),abs(uv.y-.5))>.494||uv.z>=1.)return 1.;
   vec2 centre=(uv.xy+vec2(float(i%3),float(i/3)))*uLampTile;
   float k=c.w*c.w/74.85;
   float bias=.043+.000155*c.w;
   float lamp=0.;
   for(int j=0;j<4;j++){
      vec2 offset=(vec2(float(j%2),float(j/2))-.5)*width;
      float z=textureLod(uLampDepth,centre+offset,0.).r;
      lamp+=smoothstep(-bias*2.,bias,(z-uv.z)*k+bias);
      if(width==0.)return lamp;
   }
   return lamp*.25;
 }
 // A beam widens from a reflector at its actual station. Share the same
 // directions and radial irradiance profile across water, smoke and steel.
 float illumination(vec3 point, vec3 normal, vec3 reflected){
   float light=0.;
   for(int i=0;i<6;i++){
     if(i>=uLampCount)break;
     if(point.y<=6.&&any(greaterThan(abs(point.xz-uLampWater[i].xy),uLampWater[i].zw)))continue;
     vec3 delta=point-uLamp[i].xyz;
     vec3 axis=uAim[i].xyz;
     float d=dot(delta,axis);
     if(d<.28||d>uAim[i].w*1.48)continue;
     vec3 transverse=delta-d*axis;
     float radius=.58+.0141*d;
     float r=dot(transverse,transverse)/(radius*radius);
     if(r>4.2)continue;
     float span=1.-smoothstep(1.02,1.48,d/uAim[i].w);
     float incidence=clamp(-dot(normal,axis),.0,1.);
     float highlight=pow(max(0.,-dot(reflected,axis)),59.);
     light+=beamShadow(point,i,.92/max(1.,float(textureSize(uLampDepth,0).x)))*uLamp[i].w*span*(.11+.89*incidence+highlight*.96)
        *exp(-r*1.572-d*.000284)/(1.+.00000069*d*d);
   }
   return light;
 }
 uniform sampler2D uNoise;
 const float PI=3.14159265359;
 float sat(float x){return clamp(x,0.,1.);}
 float square(float x){return x*x;}
 vec3 shoulder(vec3 c){vec3 x=max(c,vec3(0.));vec3 e=max(vec3(0.),x-.59);return min(x,vec3(.59))+.41*(1.-exp(-e*2.44));}
 vec3 fogTone(vec3 v){
   float against=smoothstep(.36,1.,dot(v,uDirection));
   return uMist+vec3(1.,.775,.541)*against*(.096*uLight+.176*uWarm);
 }
 float air(float d,float h){
   // The haze lies chiefly on the surface. A high target can be lit
   // against the dawn even when a ship below it is nearly invisible.
   float q=d/max(uVis,1250.);
   q*=1.-.56*smoothstep(380.,1110.,h);
   return 1.-exp(-q*(1.52+.46*exp(-max(h,0.)*.039))-.32*q*q);
 }
 vec3 flames(vec3 p){
   float l=0.;
   for(int i=0;i<4;i++){
     vec4 f=uShock[i];vec3 d=f.xyz-p;
     l+=f.w/(1.+dot(d,d)*.00144);
   }
   return vec3(1.,.326,.072)*l;
 }
`
export const tone=/*glsl*/`
 #include <colorspace_fragment>
`
export const skyFunctions=/*glsl*/`
 uniform sampler2D uSky,uMorning,uCloud;
 vec2 skyCoord(vec3 n){
   float u=atan(n.x,-n.z)/(2.*PI)-uHor;
   float v=asin(clamp(n.y,0.,1.))/(PI*.5);
   return vec2(u,v);
 }
 vec3 skyDye(vec3 n,float lod){
    vec2 uv=skyCoord(n);
    float angle=uv.x;
    float v=pow(max(.0,uv.y),.815);
    float sunrise=smoothstep(-.22,.36,uDirection.x);
    float yaw=.003*sin(uDrift*6.)+sin(uDrift*.46)*.055;
    float tu=angle+yaw;
    vec3 cloud=textureLod(uSky,vec2(tu+.58,.095+.905*v),lod).rgb;
    vec3 morning=textureLod(uMorning,vec2(tu+.005,.075+.925*v),lod).rgb;
    vec3 overhead=textureLod(uCloud,vec2(tu+.724,.235+.765*v),lod).rgb;
    vec3 tex=mix(cloud,morning,.224+.46*sunrise);
    float value=dot(tex,vec3(.32,.53,.15));
    float layer=dot(overhead,vec3(.3,.56,.14));
    float mid=clamp((value-.54)*1.72+.27,.07,.97);
    float bright=clamp((layer-.54)*1.7+.087,.02,.99);
    float facing=max(0.,dot(n,normalize(uDirection+vec3(.0,.0001,0.))));
    float direct=pow(facing,14.);
    float zenith=pow(sat(n.y),.52);
    vec3 haze=fogTone(n);
    vec3 sky=mix(haze,uDome,sat(zenith*1.13));
    float textureStrength=clamp(1.+(mid-.575)*2.34+(bright-.336)*.48,.198,2.46);
    sky*=mix(vec3(textureStrength),tex*tex*2.5,.12);
    sky+=vec3(.53,.528,.523)*smoothstep(.48,.91,mid)*(.12+.88*uLight);
    sky+=vec3(1.,.848,.705)*direct*(.193+.372*mid)*uLight;
    float nearSun=pow(facing,5.);
    sky=mix(sky,sky*vec3(1.47,.885,.572)+vec3(.157,.07,.013)*nearSun,uWarm*.9);
    sky+=vec3(1.,.608,.292)*uWarm*pow(facing,56.)*(.45+.59*mid);
    sky+=vec3(1.,.815,.615)*smoothstep(.99956,.99999,facing)*smoothstep(.55,.74,mid)*uTwilight*.74;
    sky=mix(sky,haze,(1.-smoothstep(-.026,.14,n.y))*.91);
    return sky;
 }
`
export function makeSky(U){
 const geo=new T.SphereGeometry(62000,48,24)
 const mat=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthTest:false,depthWrite:false,
   vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
   fragmentShader:baseGLSL+skyFunctions+`
   varying vec3 dir;
   void main(){
      vec3 d=normalize(dir);
      vec3 sky=skyDye(d,0.);
      float m=textureLod(uNoise,vec2(atan(d.x,-d.z)/PI+uDrift,d.y*3.4),.3).r;
      if(uScud>.01){
         // Soft broken ceiling just above the reconnaissance aeroplane.
         vec2 uv=d.xz/(.108+max(.0,d.y));
         vec2 f=uv*.11+vec2(uDrift,uDrift*.54);
         float scud=.57*texture2D(uNoise,f).g+.31*texture2D(uNoise,f*2.35).r+.12*texture2D(uNoise,f*6.8).g;
         vec3 bank=mix(uMist*vec3(.56,.6,.611),uMist*1.389,smoothstep(.147,.76,scud));
         sky=mix(sky,bank,uScud*.81*smoothstep(.0,.209,d.y));
      }
      sky+=uMist*(m-.51)*.23*(1.-smoothstep(0.,.19,d.y));
      gl_FragColor=vec4(shoulder(sky),1.);
      ${tone}
   }`})
 const sky=new T.Mesh(geo,mat);sky.frustumCulled=false;sky.renderOrder=-100
 return sky
}
