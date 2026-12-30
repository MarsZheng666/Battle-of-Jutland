import * as T from 'three'
import {bitreverse,DIM,waveSeed,bands,PERIOD}from '../sim/spectrum.mjs'
import {uniform}from './atmosphere.mjs'
// Pack displacement gradients and height/compression as two complex
// inverse transforms. Four scales share the same render-to-texture
// passes. No frame history: seeking to a given time also restores the sea.
const vertexShader=/*glsl*/`
 void main(){gl_Position=vec4(position.xy,0.,1.);}
`
const coefficients=/*glsl*/`
 uniform highp sampler2D seed,conjugateWave;
 uniform vec3 clockParts;
 uniform vec2 wind;
 uniform float energy[4];
 uniform float dimension;
 vec2 mul(vec2 a,vec2 b){return a.x*b+a.y*vec2(-b.y,b.x);}
 void main(){
   ivec2 p=ivec2(gl_FragCoord.xy);
   vec4 a=texelFetch(seed,p,0);
   vec2 k=a.zw;
   float q=length(k);
   if(q<.0001){gl_FragColor=vec4(0.);return;}
   vec4 other=texelFetch(conjugateWave,p,0);
   vec2 b=other.xy;
   int n=int(gl_FragCoord.y/dimension);
   // The integer frequency is rounded once on the CPU. Even a small
   // difference in the last bits can change a bin at the half-way point.
   float f=other.z;
   vec3 hz=vec3(f,mod(f,1024.)*256.,mod(f,4.)*65536.);
   float phi=6.28318530718*fract(dot(hz,clockParts)/262144.);
   vec2 cs=vec2(cos(phi),sin(phi));
   vec2 prevailing=vec2(.819,.574);
   vec2 w=normalize(mix(prevailing,wind,energy[n]));
   float dir=dot(w,k)/q;
   vec2 amp=max(vec2(0.),vec2(dir,-dir));
   amp=sqrt(.135+4.61*amp*amp*amp*amp);
   vec2 H=.5*(mul(cs*vec2(1.,-1.),a.xy)*amp.x+mul(cs,b)*amp.y);
   gl_FragColor=vec4(mul(H,vec2(-k.y,k.x)),mul(H,vec2(1.,q)));
 }
`
const inverse=/*glsl*/`
 uniform highp sampler2D field;
 uniform int stage;
 uniform bool column;
 void main(){
    ivec2 P=ivec2(gl_FragCoord.xy);
    ivec2 dir=column?ivec2(0,1):ivec2(1,0);
    int i=column?P.y:P.x;
    int m=i%(2*stage);
    ivec2 a=m>=stage?P-dir*stage:P;
    ivec2 b=a+dir*stage;
    vec4 A=texelFetch(field,a,0),B=texelFetch(field,b,0);
    float phase=3.14159265359*float(m)/float(stage);
    gl_FragColor=A+B*cos(phase)+sin(phase)*B.yxwz*vec4(-1.,1.,-1.,1.);
 }
`
const resolve=/*glsl*/`
 uniform highp sampler2D field;
 uniform int row;
 void main(){gl_FragColor=texelFetch(field,ivec2(gl_FragCoord.xy)+ivec2(0,row),0);}
`
const shader=(fragmentShader,uniforms)=>new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,
    blending:T.NoBlending,toneMapped:false
})
function seedTextures(N){
 const src=waveSeed(N),neg=new Float32Array(N*N*bands.length*4)
 const other=Array.from({length:N},(_,i)=>bitreverse((N-bitreverse(i,N))%N,N))
 for(let l=0;l<bands.length;l++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const a=4*((l*N+y)*N+x),b=4*((l*N+other[y])*N+other[x])
   neg[a]=src[b];neg[a+1]=-src[b+1]
   neg[a+2]=Math.round(PERIOD/(2*Math.PI)*Math.sqrt(9.81*Math.hypot(src[a+2],src[a+3])))
 }
 const tex=(array,format)=>{
    const t=new T.DataTexture(array,N,N*bands.length,format,T.FloatType)
    t.needsUpdate=true
    return t
 }
 return [tex(src,T.RGBAFormat),tex(neg,T.RGBAFormat)]
}
const layer=(N,repeat=false)=>new T.WebGLRenderTarget(N,repeat?N:N*bands.length,{
 depthBuffer:false,stencilBuffer:false,type:T.HalfFloatType,
 wrapS:repeat?T.RepeatWrapping:T.ClampToEdgeWrapping,wrapT:repeat?T.RepeatWrapping:T.ClampToEdgeWrapping,
 minFilter:repeat?T.LinearMipmapLinearFilter:T.NearestFilter,
 magFilter:repeat?T.LinearFilter:T.NearestFilter,generateMipmaps:repeat
})
export class WaveField{
 constructor(renderer,u){
   this.enabled=renderer.extensions.has('EXT_color_buffer_float')
   u.uSpectrum=uniform(0)
   for(let i=0;i<bands.length;i++)u['uSea'+i]=uniform(u.uWater.value)
   if(!this.enabled)return
   const [seed,neg]=seedTextures(DIM)
   this.u=u
   this.coeff=shader(coefficients,{
     seed:uniform(seed),conjugateWave:uniform(neg),dimension:uniform(DIM),
     clockParts:uniform(new T.Vector3()),wind:uniform(new T.Vector2()),energy:uniform(bands.map(b=>b.energy))
   })
   this.pass=shader(inverse,{field:uniform(null),stage:uniform(1),column:uniform(false)})
   this.finish=shader(resolve,{field:uniform(null),row:uniform(0)})
   this.a=layer(DIM);this.b=layer(DIM)
   this.out=bands.map((b,i)=>{
      const rt=layer(DIM,true)
      u['uSea'+i].value=rt.texture
      return rt
   })
   this.screen=new T.Mesh(new T.PlaneGeometry(2,2),this.coeff)
   this.screen.frustumCulled=false
   this.scene=new T.Scene();this.scene.add(this.screen)
   this.camera=new T.Camera()
   this.time=NaN
 }
 // A restored WebGL context keeps the CPU timestamp but loses every GPU texel.
 invalidate(){this.time=NaN}
 update(renderer,w,quality){
    if(!this.enabled)return
    this.u.uSpectrum.value=quality>0?1:0
    const t=w.time
    if(quality===0||this.time===t)return
    this.time=t
    const target=renderer.getRenderTarget()
    const draw=(m,rt)=>{
       this.screen.material=m
       renderer.setRenderTarget(rt)
       renderer.render(this.scene,this.camera)
    }
    const M=this.coeff.uniforms
    M.wind.value.set(w.flowX,w.flowZ)
    const high=Math.floor(t/65536),mid=Math.floor(t/256)-high*256
    M.clockParts.value.set(t-256*Math.floor(t/256),mid,high)
    let a=this.a,b=this.b
    draw(this.coeff,a)
    const P=this.pass.uniforms
    for(let axis=0;axis<2;axis++){
       P.column.value=axis===1
       for(let step=1;step<DIM;step*=2){
          P.field.value=a.texture
          P.stage.value=step
          draw(this.pass,b)
          const swap=a;a=b;b=swap
       }
    }
    const F=this.finish.uniforms
    F.field.value=a.texture
    for(const [i,rt]of this.out.entries()){
       F.row.value=i*DIM
       draw(this.finish,rt)
    }
    renderer.setRenderTarget(target)
 }
}
