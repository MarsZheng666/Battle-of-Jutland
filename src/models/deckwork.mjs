import {chamfer,col,tint,oval,plus,IRON}from './yard.mjs'
import {TAU}from '../sim/geo.mjs'
const sides=[-1,1]
// Faceted decks with matched port and starboard sheer points. Return the
// perimeter for canvas partitions and guardrails. Widths are half breadths.
export function flat(y,stations,b,h,colour=col.plate,top=col.deck){
 const points=(u)=>[...stations.map(([x,z])=>[x,u,z]),...stations.map(([x,z])=>[x,u,-z]).reverse()]
 const a=points(b),d=points(b+h)
 y.band(a,d,colour)
 // Fill one band at a time. Re-entrant edges cannot use a triangle fan.
 for(let i=1;i<stations.length;i++){
   const j=d.length-i
   y.face(d[i-1],d[j],d[j-1],d[i],top)
   if(y.level<2)y.face(a[i-1],a[i],a[j-1],a[j],tint(colour,.74))
 }
 return d
}
export function walkway(y,x,v,z,L,w,h,edge=.39){
 const hi=chamfer(x,v,z,L,w,edge)
 y.rail([...hi,hi[0]],h,1.67,.035)
}
export function ringBuoy(y,x,v,z,k=1){
 if(y.level)return
 const center=(j,r=.416)=>[x+r*k*Math.cos(TAU*j/20),v+r*k*Math.sin(TAU*j/20),z]
 for(let j=0;j<20;j++){
   y.tube(center(j),center(j+1),k*(j%5?.115:.129),j%5?0xbab5a6:0x514739,6,k*.115,false)
   y.cable(center(j,.575),center(j+1,.575),.021*k,0x9b8b73)
   if(j%5===0)y.cable(center(j,.38),center(j,.575),.031*k,col.cable)
 }
 for(const side of sides)y.tube([x+.32*k*side,v+.23*k,z],[x+.32*k*side,v+.57*k,z-.146*Math.sign(z)],.044,col.bolt,5)
}
// Angled open stairs. The inside banister may meet a planked bulkhead.
export function gangway(y,x,v,z,h,run=2.3,w=.81){
 if(y.level>1)return
 const n=Math.ceil(h/.283),pt=(u,b,j)=>[x+run*j,v+b+h*j,z+w*u]
 for(const s of sides){
   y.tube(pt(s*.5,0,0),pt(s*.5,0,1),.076,col.plate,5)
   y.cable(pt(s*.5,.91,0),pt(s*.5,.91,1),.039,col.bolt)
   for(let i=0;i<=3;i++)y.cable(pt(s*.5,0,i/3),pt(s*.5,.92,i/3),.035,col.plate)
 }
 if(y.level)return
 for(let i=1;i<n;i++){
   const [x,v]=pt(0,0,i/n)
   y.block(x,v-.041,z,Math.abs(run/n)+.068,w,.095,i%2?0x6d6658:0x736b61,.06)
 }
}
export function louvres(y,x,b,z,w,h,s,k=1){
 if(y.level>1)return
 const r=z+s*.06
 y.block(x,b,r,w,.134*k,h,0x343c40,.031)
 if(y.level)return
 const n=Math.max(3,Math.round(h/.198/k))
 for(let i=0;i<=n;i++){
   const v=b+i*h/n
   y.face([x+w/2,v-.059,r+.191*s],[x-w/2,v-.059,r+.191*s],
      [x-w/2,v+.031,r+.063*s],[x+w/2,v+.031,r+.063*s],i===0?col.gun:col.bolt,IRON,s===1)
 }
 for(let j=0;j<=2;j++)y.block(x+(j-1)*w*.496,b-.05,r+s*.129,.084,.149,h+.12,col.plate)
}
export function vent(y,x,b,z,k=1,s=1){
 if(y.level>1)return
 const r=.479*k
 y.drum(x,b,z,r*1.13,.29*k,col.ring,10,r,col.gun)
 y.drum(x,b+.21*k,z,r,1.13*k,col.plate,11,r*.92)
 if(y.level){y.drum(x,b+1.33*k,z,r*1.35,.32*k,col.bolt,10);return}
 // Quadrant elbow with the oval lip towards the lee.
 let prev
 for(let j=0;j<=5;j++){
   const a=j*Math.PI/10,cs=Math.cos(a),sn=Math.sin(a)
   const cy=b+(1.22+.63*sn)*k,cz=z+s*.63*(1-cs)*k,f=r*(.92+j*.077)
   const rim=[]
   for(let i=0;i<12;i++){
      const q=i*Math.PI/6
      rim.push([x+f*Math.cos(q),cy-s*f*Math.sin(q)*sn,cz+f*Math.sin(q)*cs])
   }
   if(prev)y.band(prev,rim,col.bolt,true)
   prev=rim
 }
 const o=d=>[x,b+1.85*k,z+s*d*k]
 y.tube(o(.6),o(.722),r*1.366,col.plate,12)
 y.tube(o(.716),o(.739),r*1.17,0x222829,12)
}
export function chests(y,x,b,z,s){
 if(y.level>1)return
 y.block(x,b,z,1.62,1.02,1.01,col.plate,.116,.972,col.gun)
 y.block(x,b+1.01,z,1.73,1.11,.114,col.bolt,.128)
 if(!y.level)for(const d of sides){
   y.block(x+.61*d,b+.838,z+.526*s,.124,.08,.24,col.ring,.22)
   y.block(x+.712*d,b+.085,z+.509*s,.066,.058,.779,tint(col.bolt,.85),.22)
 }
}
export function skylight(y,x,v,z,k=1){
 if(y.level>1)return
 y.block(x,v,z,3.21*k,1.86*k,.38*k,col.ring,.194,.981)
 for(const s of sides){
   const at=(a,t)=>[x+a*k,v+(.74-.36*t)*k,z+s*.898*k*t]
   y.face(at(-1.55,0),at(1.55,0),at(1.55,1),at(-1.55,1),0x2c383b,0,s>0)
   if(!y.level){
     for(let j=0;j<=6;j++)y.tube(at(j*.521-1.564,0),at(j*.521-1.564,1),.073*k,col.bolt,4)
     y.cable(at(-1.57,.49),at(1.57,.49),.047*k,col.bolt)
     y.tri(at(-1.55,0),at(-1.55,1),at(-1.55,-1),col.plate)
   }
 }
}