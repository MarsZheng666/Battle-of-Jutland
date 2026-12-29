// Tileable, multi-scale wind ripples. Red/green gradients, blue fBm, alpha crest source.
import sharp from 'sharp'
import fs from 'node:fs'
let state=1316
function rnd(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
const grid=Float32Array.from({length:512*512},rnd)
const H=(i,j,n)=>grid[((i+n)%n)+((j+n)%n)*512]
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>x*x*(3-2*x)
function value(x,y,n){
 x*=n;y*=n
 let i=Math.floor(x),j=Math.floor(y),s=smooth(x-i),t=smooth(y-j)
 return mix(mix(H(i,j,n),H(i+1,j,n),s),mix(H(i,j+1,n),H(i+1,j+1,n),s),t)
}
function foam(u,v,n){
 const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y)
 let m=9,m2=9
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const i=ix+a,j=iy+b
   const dx=i+H(i,j,n)-x,dy=j+H(i+17,j+35,n)-y,v=dx*dx+dy*dy
   if(v<m){m2=m;m=v}else if(v<m2)m2=v
 }
 return Math.max(0,1-4.65*(Math.sqrt(m2)-Math.sqrt(m)))
}
const N=768,B=N*N,buf=Buffer.alloc(B*4)
const height=new Float32Array(B)
const waves=[]
// Finite, anisotropic spectrum. Integer wave numbers make the tile seamless.
for(let j=0;j<6;j++)for(let i=0;i<19;i++){
  const a=2*(rnd()+rnd()-.91),w=(3+rnd()*3)*2**j,kx=Math.round(w*Math.cos(a)),kz=Math.round(.81*w*Math.sin(a))
  waves.push([kx*2*Math.PI,kz*2*Math.PI,rnd()*6.28,(4+rnd()*5)/Math.pow(w,1.36)])
}
const byte=v=>Math.round(Math.min(1,Math.max(0,v))*255)
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const i=y*N+x,u=x/N,v=y/N
 let h=0,b=0,w=0
 for(const [a,c,r,k]of waves)h+=Math.sin(a*u+c*v+r)*k
 height[i]=h
 for(let k=0;k<8;k++){const amp=.69**k;b+=amp*value(u,v,4<<k);w+=amp}
 const q=foam(u,v,62)*.59+foam(u,v,113)*.26+value(u,v,426)*.24
 buf[i*4+2]=byte((b/w-.5)*1.16+.5)
 buf[i*4+3]=byte(q)
}
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const i=y*N+x
 const u=height[y*N+(x+1)%N]-height[y*N+(x+N-1)%N]
 const v=height[(y+1)%N*N+x]-height[(y+N-1)%N*N+x]
 buf[i*4]=byte(.5+u*1.1);buf[i*4+1]=byte(.5+v*1.1)
}
await sharp(buf,{raw:{width:N,height:N,channels:4}}).png().toFile('public/textures/breakers.png')
const M=512,puff=Buffer.alloc(M*M*3)
for(let y=0;y<M;y++)for(let x=0;x<M;x++){
 const n=y*M+x
 for(let j=0;j<3;j++){
   let sum=0,w=0
   const u=x/M,v=y/M,warp=.057
   const p=u+warp*(value(u,v,8)-.5)+j*.315,q=v+warp*(value(u+.11,v-.07,8)-.5)+j*.117
   for(let i=0;i<8;i++){const k=.67**i;w+=k;sum+=k*value(p,q,4<<i)}
   puff[n*3+j]=byte((sum/w-.5)*1.62+.5)
 }
}
await sharp(puff,{raw:{width:M,height:M,channels:3}}).webp({quality:96}).toFile('public/textures/turbulence.webp')