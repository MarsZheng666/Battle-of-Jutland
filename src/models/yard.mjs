/**
 * Local ship axes: +X bow, +Y up from design waterline, +Z starboard.
 * A compact indexed polygon builder. All static fittings form one renderable surface.
 * Round sections have shared normals, armour edges have intentionally hard normals.
 */
import {BufferGeometry,BufferAttribute,Color} from 'three'
import {TAU} from '../sim/geo.mjs'
export const WOOD=1,GLASS=2,FLAG=3,IRON=4,NET=5,WATER=6,LINO=9
export const col={
 shadow:0x212a30,black:0x121b22,dark:0x354047,bolt:0x7b8586,plate:0x546168,
 ring:0x454d52,edge:0x909797,white:0xc9c6b8,brass:0x947247,deck:0x887765,
 canvas:0x989788,copper:0x533330, boot:0x262e32,slate:0x3b494e,gun:0x535c5f,
 hull:0x63737a,upper:0x859096,boat:0x837868,glass:0x182a33, cable:0x283033
}
const shades=new Map()
const color=new Color()
export function tint(c,v){
 return (Math.min(255,((c>>16)&255)*v)<<16)+(Math.min(255,((c>>8)&255)*v)<<8)+(Math.min(255,(c&255)*v)|0)
}
export const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const diff=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const norm=a=>scale(a,1/(Math.hypot(...a)||1))
export function oval(x,y,z,w,d,n=12,a0=0){
 const p=[]
 for(let i=0;i<n;i++){const a=a0+i*TAU/n;p.push([x+Math.cos(a)*w,y,z+Math.sin(a)*d])}
 return p
}
export function chamfer(x,y,z,w,d,bevel=.16){
 const a=w*.5,b=d*.5,v=Math.min(a,b)*bevel
 return [[a,b-v],[a-v,b],[-a+v,b],[-a,b-v],[-a,-b+v],[-a+v,-b],[a-v,-b],[a,-b+v]].map(([u,t])=>[x+u,y,z+t])
}
export class Yard{
 constructor(level=0){
  this.level=level;this.pos=[];this.rgb=[];this.index=[];this.tag=[];this.uv=[];this.parts=[];this.joints=[]
  this.wire=level===0?.053:level===1?.087:.15
 }
 // Semantic index spans keep the batched mesh at one draw call. Used by
 // the offline collection exporter, and the barrel and fitting clearance tests.
 part(kind,meta={}){
    this.parts.push({kind,start:this.index.length,...meta})
 }
 vertex(p,c,mat=0,u=0,v=0){
  let shade=shades.get(c)
  if(!shade){color.setHex(c);shade=[color.r,color.g,color.b];shades.set(c,shade)}
  this.pos.push(p[0],p[1],p[2]);this.rgb.push(...shade)
  this.uv.push(u,v);this.tag.push(mat)
  return this.tag.length-1
 }
 face(a,b,c,d,hue,mat=0,flip=false){
   const i=this.vertex(a,hue,mat,0,0)
   this.vertex(b,hue,mat,1,0);this.vertex(c,hue,mat,1,1);this.vertex(d,hue,mat,0,1)
   if(flip)this.index.push(i,i+2,i+1,i,i+3,i+2)
   else this.index.push(i,i+1,i+2,i,i+2,i+3)
 }
 tri(a,b,c,hue,mat){
   const i=this.vertex(a,hue,mat);this.vertex(b,hue,mat);this.vertex(c,hue,mat);this.index.push(i,i+1,i+2)
 }
 close(p,hue,top=true,mat=0){
   if(!p.length)return
   const j=this.vertex(p[0],hue,mat)
   for(let i=1;i<p.length;i++){
    this.vertex(p[i],hue,mat)
    if(i>1)top?this.index.push(j,j+i,j+i-1):this.index.push(j,j+i-1,j+i)
   }
 }
 // lower and upper points in clockwise order as seen from overhead
 band(a,b,hue,soft=false,mat=0,inside=false){
   const n=a.length,base=this.tag.length
   if(soft){
    for(let i=0;i<n;i++){
      this.vertex(a[i],hue,mat);this.vertex(b[i],hue,mat)
      const j=base+i*2,k=base+((i+1)%n)*2
      if(inside)this.index.push(j,k+1,j+1,j,k,k+1)
      else this.index.push(j,j+1,k+1,j,k+1,k)
    }
   }else for(let i=0;i<n;i++){
      const j=(i+1)%n
      this.face(a[i],b[i],b[j],a[j],hue,mat,inside)
   }
 }
 block(x,y,z,w,d,h,c,bevel=.26,ratio=1,top=c,mat=0){
   const a=chamfer(x,y,z,w,d,bevel),b=chamfer(x,y+h,z,w*ratio,d*ratio,bevel)
   this.band(a,b,c,false,mat);this.close(b,top,true,mat)
   if(this.level<2)this.close(a,tint(c,.69),false,mat)
 }
 drum(x,y,z,r,h,c,n=12,r2=r,top=c,mat=0){
   const a=oval(x,y,z,r,r,n),b=oval(x,y+h,z,r2,r2,n)
   this.band(a,b,c,true,mat);this.close(b,top,true,mat)
 }
 tube(a,b,r,c=col.cable,n=6,r2=r,cap=true,mat=0){
   const dir=norm(diff(b,a))
   if(!dir[0]&&!dir[1]&&!dir[2])return
   const u=norm(cross(dir,Math.abs(dir[1])<.8?[0,1,0]:[0,0,1])),v=cross(u,dir)
   const p=[],q=[]
   for(let i=0;i<n;i++){
     const angle=i*TAU/n,base=plus(scale(u,Math.cos(angle)),scale(v,Math.sin(angle)))
     p.push(plus(a,scale(base,r)));q.push(plus(b,scale(base,r2)))
   }
   this.band(p,q,c,true,mat)
   if(cap){this.close(q,c,true,mat);if(this.level===0)this.close(p,c,false,mat)}
 }
 cable(a,b,r=this.wire,c=col.cable,sag=0){
   const strips=sag>0&&this.level===0?5:1
   let start=a
   for(let i=1;i<=strips;i++){
     const k=i/strips,q=plus(a,scale(diff(b,a),k))
     q[1]-=4*k*(1-k)*sag
     this.tube(start,q,r,c,3,r,false);start=q
   }
 }
 rail(path,h=1.05,spacing=2.8,r=this.wire,beige=false){
   if(this.level>1)return
   for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i],d=diff(b,a)
     const n=Math.max(1,Math.round(Math.hypot(...d)/spacing))
     const up=[0,h,0],A=plus(a,up),B=plus(b,up)
     if(beige){
       this.face(a,b,B,A,col.canvas);this.face(b,a,A,B,col.canvas)
     }else if(!this.level){
       for(let j=0;j<n;j++){
         const p=plus(a,scale(d,j/n))
         this.cable(p,plus(p,up),r,col.plate)
       }
       this.cable(plus(a,scale(up,.5)),plus(b,scale(up,.5)),r*.62,col.plate)
     }
     this.cable(A,B,r,beige?col.boat:col.bolt)
   }
 }
 // Attached rigging stays on the side of the break that supports it.
 attach(first,station){
   if(first<this.tag.length)this.joints.push([first,this.tag.length,station])
 }
 geo(){
   const geo=new BufferGeometry()
   const put=(name,data,n)=>geo.setAttribute(name,new BufferAttribute(new Float32Array(data),n))
   put('position',this.pos,3);put('color',this.rgb,3);put('surface',this.tag,1);put('uv',this.uv,2)
   const attachment=new Float32Array(this.tag.length)
   for(const [a,b,x]of this.joints)attachment.fill(x||1e-5,a,b)
   geo.setAttribute('attachment',new BufferAttribute(attachment,1))
   geo.userData.parts=this.parts.map((p,i)=>({...p,count:(this.parts[i+1]?.start??this.index.length)-p.start})).filter(p=>p.count>0)
   geo.setIndex(this.index);geo.computeVertexNormals();geo.computeBoundingSphere()
   return geo
 }
}
