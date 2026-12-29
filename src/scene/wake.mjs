import * as T from 'three'
import {baseGLSL,tone}from './atmosphere.mjs'
import {sample}from '../sim/tracks.mjs'
import {KNOT,smooth,clamp,mix}from '../sim/geo.mjs'
import {torpedoAt}from '../sim/combat.mjs'
const vertex=/*glsl*/`
 uniform vec4 uWave[7];
 varying vec3 world;
 varying vec4 state;
 varying vec2 coords;
 attribute vec4 info;
 void main(){
   float h=0.;
   vec2 slope=vec2(0.);
   float d=distance(position.xz,cameraPosition.xz);
   for(int i=0;i<7;i++){
     vec4 w=uWave[i];
     float phase=dot(position.xz,w.xy)+w.w;
     float amp=w.z*(1.-smoothstep(.55,2.55,d*length(w.xy)*.00345));
     h+=amp*sin(phase);
     slope+=.37*amp*cos(phase)*normalize(w.xy);
   }
   state=info;
   world=vec3(position.x+slope.x,h+position.y+.149+min(.92,d*.00062),position.z+slope.y);
   coords=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`
const fragment=baseGLSL+/*glsl*/`
 uniform sampler2D uWater;
 varying vec3 world;
 varying vec4 state;
 varying vec2 coords;
 void main(){
    float d=length(world-cameraPosition);
    vec2 p=world.xz+uBasePhase;
    float along=coords.y;
    float lateral=abs(coords.x);
    float L=state.x,W=state.y,intensity=state.z,ttl=state.w;
    float speed=mod(uTime,128.);
    float salt=texture2D(uNoise,p*.0271+vec2(.019,.024)*speed).r;
    vec4 q=texture2D(uWater,p*.0334-vec2(.047,.018)*speed);
    vec4 n2=texture2D(uWater,p*.1031+vec2(.014,.084)*speed);
    float n=clamp(.65*q.b+.41*n2.b,0.,1.);
    float foam=n*1.44+.74*n2.a+.56*q.a-.672;
    float a=0.;
    if(L<.5){
      float width=.59+along*.0091;
      a=(1.-smoothstep(0.,width*1.46,lateral+(salt-.48)*.74))*(.4+foam*.72);
      a*=smoothstep(0.,1.5,along)*(1.-smoothstep(ttl*.23,ttl,along));
    }else{
      float t=along/L;
      float wash=max(.0,along-L*.987);
      float edge=W*pow(max(.0,sin(clamp(t,0.,1.)*PI)),.62);
      float first=along*.227+edge*.68;
      float width=2.83+.038*along;
      float noisy=lateral+(salt-.54)*(.85+along*.035)+(n-.58)*min(11.,along*.061);
      float outer=exp(-abs(noisy-first)*1.09/width)*smoothstep(.0,4.,along)*(1.-smoothstep(.21,1.92,t));
      float ridge=exp(-abs(noisy-edge-.69)/(1.6+W*.168+.01*along));
      ridge*=smoothstep(-1.,5.,along)*(1.-smoothstep(.726,1.13,t));
      float side=exp(-abs(noisy-edge-.33)*.346)*(1.-smoothstep(.73,1.17,t));
      float base=exp(-abs(noisy-edge*.57-1.)/(W*.84+.038*along))*(1.-smoothstep(.57,1.47,t));
      float prop=exp(-square(noisy/(W*.831+wash*.075)))*smoothstep(.81,1.086,t);
      float jet=exp(-abs(noisy-W*.487)/(W*.22+.057*wash))*smoothstep(.77,1.02,t);
      float Kelvin=sin(.31*along-1.12*lateral+salt*4.)*.5+.5;
      float washK=exp(-abs(noisy-W*.736-wash*.256)/(.033*wash+3.11))*Kelvin*smoothstep(.72,1.04,t);
      float trail=(prop*.69+jet*.58+washK*.68)*(1.-smoothstep(L*.15,ttl-L,wash));
      float froth=outer*.77+ridge*.661+base*.19+side*.37+trail*.881;
      a=clamp(froth*(foam+.23),0.,1.)*smoothstep(.24,.71,foam+froth*.32);
      a*=1.-smoothstep(.84*ttl,ttl,along);
    }
    a*=intensity*.867;
    if(a<.012)discard;
    vec3 white=vec3(.58,.727,.756)*(uAmbient*.806+uDaylight*.444);
    white+=flames(world)*.58;
    vec3 rgb=mix(white,fogTone(normalize(world-cameraPosition)),air(d,0.));
    gl_FragColor=vec4(shoulder(rgb),min(a,.973));
    ${tone}
 }`
export class WakeField{
 constructor(U){
   const geo=this.geometry=new T.BufferGeometry()
   const n=64000,idx=384000
   this.position=new Float32Array(n*3);this.uv=new Float32Array(n*2)
   this.info=new Float32Array(n*4);this.order=new Uint16Array(idx)
   const attribute=(k,a,size)=>geo.setAttribute(k,new T.BufferAttribute(a,size).setUsage(T.DynamicDrawUsage))
   attribute('position',this.position,3);attribute('uv',this.uv,2);attribute('info',this.info,4)
   geo.setIndex(new T.BufferAttribute(this.order,1).setUsage(T.DynamicDrawUsage))
   const mat=new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
   this.mesh=new T.Mesh(geo,mat)
   this.mesh.renderOrder=1;this.mesh.frustumCulled=false
   this.q={}
 }
 strip(start,x,z,b,r,y,along,L,W,m,total,slices=3){
   if(this.cursor+slices+1>=64000||this.k+slices*6>=384000)return
   const sn=Math.sin(b),cs=Math.cos(b)
   for(let j=0;j<=slices;j++){
     const sign=2*j/slices-1
     const i=this.cursor++,w=sign*r
     this.position[3*i]=x+w*cs;this.position[3*i+1]=y;this.position[3*i+2]=z+w*sn
     this.uv[i*2]=w;this.uv[i*2+1]=along
     this.info[i*4]=L;this.info[i*4+1]=W;this.info[i*4+2]=m;this.info[i*4+3]=total
   }
   if(!start)for(let a=0;a<slices;a++){
     const j=this.cursor-2*(slices+1)+a,b=j+slices+1,o=this.order
     o[this.k++]=j;o[this.k++]=j+1;o[this.k++]=b+1;o[this.k++]=j;o[this.k++]=b+1;o[this.k++]=b
   }
 }
 update(sim,sea){
   this.cursor=0;this.k=0
   const {base}=sea
   for(let {ship,d,level}of sea.fleet.visible){
     const q=ship.state
     if(q.speed<.73||q.lost||q.adrift)continue
     const L=ship.spec.length,w=ship.spec.beam*.5,h=L*.5,m=clamp(q.speed/19,.21,1.04)*(1-smooth(.05,.37,q.progress))
     if(m<.01)continue
     const trail=q.speed*KNOT*55,dist=trail+L,steps=d<720?154:d<2400?68:22,slices=d<720?22:d<2400?10:3
     for(let i=0;i<=steps;i++){
        const n=i/steps,a=dist*n**1.45,l=Math.min(a,L),b=q.bearing
        const astern=Math.max(a-L,0)
        const theta=astern/(q.speed*KNOT+.001)
        const ps=astern<.05?q:sample(ship.track,sim.time-theta,this.q)
        const yaw=ps.bearing
        const x=ps.x-base.x+(h-l)*Math.sin(yaw),z=ps.z-base.z-(h-l)*Math.cos(yaw)
        const radius=7+w*1.31+l*.359+astern*.33
        this.strip(!i,x,z,yaw,radius,0,a,L,w,m,dist,slices)
     }
   }
   for(const torp of sim.torpedoes){
     const total=Math.min((sim.time-torp.start)*torp.speedMS,810)
     const n=48
     for(let i=0;i<=n;i++){
       const along=total*i/n,q=torpedoAt(torp,sim.time-along/torp.speedMS)
       this.strip(!i,q.x-base.x,q.z-base.z,torp.heading,2.1+along*.018,0,along,.1,.45,.911,total)
     }
   }
   const g=this.geometry
   g.setDrawRange(0,this.k)
   for(const attr of Object.values(g.attributes)){attr.clearUpdateRanges();attr.addUpdateRange(0,this.cursor*attr.itemSize);attr.needsUpdate=true}
   g.index.clearUpdateRanges();g.index.addUpdateRange(0,this.k);g.index.needsUpdate=true
   this.mesh.visible=this.k>0
 }
}