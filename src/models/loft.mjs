// Cross-sections are ordered along +X. Width/height are half dimensions.
import {TAU}from '../sim/geo.mjs'
const signed=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p)
export function loft(y,sections,origin,paint,count=12,box=.88,mat=0){
 let prev
 for(let j=0;j<sections.length;j++){
   const [x,v,w,h,c=paint]=sections[j]
   const ring=Array.from({length:count},(_,i)=>{
      const a=(i+.5)*TAU/count
      return [x,v+h*signed(Math.sin(a),box),origin+w*signed(Math.cos(a),box)]
   })
   if(prev)y.band(prev,ring,c,true,mat)
   if(!j||j===sections.length-1)y.close(ring,c,j>0,mat)
   prev=ring
 }
}
export function form(y,x,h,z,a,b,c,paint,n=10){
 const rings=[]
 for(let i=0;i<=n;i++){
    const q=Math.PI*(.001+.998*i/n)
    rings.push([x-a*Math.cos(q),h,b*Math.sin(q),c*Math.sin(q)])
 }
 loft(y,rings,z,paint,n+2,1)
}
// Compact engraved lettering, using segment paths rather than a texture.
const paths={
 D:[[0,0,3.1,0,4,1,4,5,3.1,6,0,6,0,0]],A:[[0,6,1.8,0,2.2,0,4,6],[.77,3.74,3.23,3.74]],
 N:[[0,6,0,0,4,6,4,0]],M:[[0,6,0,0,2,3.82,4,0,4,6]],R:[[0,6,0,0,3.3,0,4,.74,4,2.34,3.27,3,0,3],[2,3,4,6]],
 K:[[0,6,0,0],[0,3.79,4,0],[1.59,2.27,4,6]],J:[[.26,0,4,0,4,5.21,3.21,6,.73,6,0,5.36]],
 F:[[0,6,0,0,4,0],[0,2.91,3.3,2.91]],O:[[0,.91,.86,0,3.18,0,4,.92,4,5.16,3.12,6,.86,6,0,5.14,0,.9]],'.':[[1.68,5.86,2.32,5.86]],
 '8':[[.91,3,0,2.36,0,.69,.81,0,3.17,0,4,.69,4,2.36,3.16,3,.91,3,0,3.8,0,5.23,.79,6,3.26,6,4,5.23,4,3.8,3.16,3]],
 '3':[[0,.25,.61,0,3.12,0,4,.83,4,2.11,3,3,.81,3],[3,3,4,3.82,4,5.18,3.23,6,.72,6,.17,5.63]],
 '5':[[4,0,.05,0,0,3.03,3.26,3,4,3.84,4,5.16,3.17,6,.85,6,0,5.22]],
 '9':[[4,2.26,3.27,3.21,.74,3.21,0,2.49,0,.83,.85,0,3.1,0,4,.84,4,5.23,3.17,6,.35,6]]
}
export function legend(y,text,x,v,z,size,side,paint,bold=.38){
 let j=0
 const a=size/6,start=(text.length*6-2)*.5
 for(const l of text){
   for(const path of paths[l]||[]){
     let prev
     for(let k=0;k<path.length;k+=2){
       const pt=[x+side*(j+path[k]-start)*a,v+(3-path[k+1])*a,typeof z==='function'?z(side*(j+path[k]-start)*a):z]
       if(prev)y.tube(prev,pt,a*bold,paint,5)
       prev=pt
     }
   }
   j+=6
 }
}