// Spatial periods in metres. The carrier (long swell) is also sampled
// by ship dynamics. This shorter, wind-driven sea is a reconstruction,
// not a digital recording of the actual North Sea in May 1916.
import {TAU,smooth}from './geo.mjs'
export const bands=[
 {L:311.31,lo:3.95,hi:26.1,rms:.053,energy:.22},
 {L:76.37,lo:.972,hi:6.74,rms:.069,energy:.58},
 {L:14.921,lo:.168,hi:1.87,rms:.061,energy:.89},
 {L:959.73,lo:16.87,hi:79.8,rms:.037,energy:.06}
]
export const DIM=256
export const PERIOD=262144 // seconds, longer than the entire exhibit
export function bitreverse(n,width){
 let out=0
 for(let j=1;j<width;j*=2){out=2*out+(n&1);n>>=1}
 return out
}
// Pre-reversed coefficients for a radix 2 decimation-in-time IFFT.
// Fixed phases are independent of frame count, playback direction or LOD.
// Fourier amplitudes decay as k^-2 (Phi proportional to k^-4), with
// tapered band edges and an additional directional term in the GPU pass.
// RG stores a complex Gaussian variate, BA the physical wave vector.
export function waveSeed(N=DIM,layers=bands){
 let seed=401991
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296}
 const out=new Float32Array(N*N*layers.length*4)
 const offsets=Array.from({length:N},(_,j)=>bitreverse(j,N))
 for(let j=0;j<layers.length;j++){
   const {L,lo,hi,rms}=layers[j],offset=4*N*N*j
   let variance=0
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const kx=(x<N/2?x:x-N)*TAU/L,kz=(y<N/2?y:y-N)*TAU/L
     const i=offset+4*(offsets[x]+N*offsets[y]),k=Math.hypot(kx,kz)
     if(k===0||k>.936*Math.PI*N/L)continue
     const lambda=TAU/k
     const shape=smooth(lo*.74,lo*1.32,lambda)*(1-smooth(hi*.72,hi*1.14,lambda))
     if(shape===0)continue
     const a=TAU*rand(),w=Math.sqrt(-2*Math.log(rand()))*shape/(k*k)
     variance+=w*w*k*k*.5
     out[i]=w*Math.cos(a);out[i+1]=w*Math.sin(a)
     out[i+2]=kx;out[i+3]=kz
   }
   if(variance===0)continue
   const mul=rms/Math.sqrt(variance)
   for(let i=offset;i<offset+4*N*N;i+=4){out[i]*=mul;out[i+1]*=mul}
 }
 return out
}
// Reduction after multiplying by actual frequency. This preserves the
// phase as the view crosses a floating-origin boundary or the clock
// crosses an integral power of two. No accumulated per-frame drift.
export function tileOffset(result,base,L,vx=0,vz=0,time=0){
 const x=(base.x+vx*time)/L,z=(base.z+vz*time)/L
 result.set(x-Math.floor(x),z-Math.floor(z))
 return result
}
export const flows=[
 [638.277,.183,-.174],[151.992,-.747,-.221],
 [35.271,-1.459,-.643],[9.699,.136,.815],[5.819,-.653,.427],
 [1/.0271,.019/.0271,.024/.0271],[1/.0334,-.047/.0334,-.018/.0334],[1/.1031,.014/.1031,.084/.1031]
]
export function phaseUniforms(flow,w,base){
 for(const [i,[L,vx,vy]]of flows.entries())tileOffset(flow[i],base,L,vx,vy,w.time)
 for(const [i,{L}]of bands.entries())tileOffset(flow[flows.length+i],base,L)
}