import {Yard,col,IRON,GLASS,oval}from './yard.mjs'
import {DEG}from '../sim/geo.mjs'
import {louvres,chests}from './deckwork.mjs'
// Outboard trunnion keeps the moving jacket inside an open, tapered
// mantlet, even at full recoil and maximum traverse.
const portPivot=2.118
const sides=[-1,1]
const panel=0x66747b
// British BL Mk VII and Mk XII six-inch batteries. Low central-pivot mountings in
// the battery, separate pedestal guns above. The open backs had no box
// enclosing the crew. See RMG 35173 and NB6VII / NB6XII.
export function sixInchMount(y,port,x,z,s,v,angle,mode='fixed'){
 const l=y.level,d=Math.sin(angle*DEG),c=Math.cos(angle*DEG)
 y.part(mode==='fixed'?'secondary':'shelter',{x,z,inside:port,calibre:.152})
 const pt=(a,h,b=0)=>[x+c*a-d*b,v+h,z+s*(d*a+c*b)]
 const axis=(a,b=0)=>pt(a,1.326+.033*a+b)
 if(port){
    if(l<2){
       const n=l?12:24
       y.drum(x,v+.114,z,1.564,2.319,0x465158,n,1.484,col.dark)
       y.drum(x,v+.24,z,1.622,2.045,panel,n,1.57,col.bolt)
       y.drum(x,v+.173,z,1.696,.167,col.plate,n,1.646,col.gun)
       y.drum(x,v+2.192,z,1.609,.269,col.plate,n,1.552)
       y.drum(x,v+2.42,z,1.609,.237,panel,n,1.471,panel)
       const plane=(h,w,n)=>pt(n,h,w)
       for(const e of sides){
          const inboard=[x+1.277*e,v+.14,z-.836*s],outboard=[x+1.572*e,v+.14,z+.72*s]
          y.face(inboard,outboard,[outboard[0],v+2.463,outboard[2]],[inboard[0],v+2.463,inboard[2]],col.ring,IRON,e*s<0)
          y.tube([x+1.654*e,v+2.412,z+.721*s],[x+2.719*e,v+2.412,z-.166*s],.139,col.plate,6)
       }
       y.face(plane(.582,-.412,1.638),plane(1.98,-.412,1.638),plane(1.98,.412,1.638),plane(.582,.412,1.638),col.shadow,0,s<0)
       for(const e of sides)y.tube(pt(1.645,.58,.567*e),pt(1.64,2.066,.567*e),.086,col.bolt,5)
       if(mode!=='fixed'){
          y.tube(axis(1.609),axis(2.048),.601,col.gun,16,.39,false)
          y.tube(axis(2.042),axis(2.118),.395,col.bolt,16,.369,false)
          y.tube(axis(2.118),axis(1.647),.363,col.shadow,16,.605,false)
       }
       if(!l){
          y.tube(pt(1.628,1.69,-.942),pt(1.676,1.69,-.942),.157,col.glass,8)
          for(let i=-3;i<=3;i++)y.tube([x+i*.36,v+2.471,z+1.25*s],[x+i*.36,v+2.471,z+1.346*s],.041,col.bolt,6)
       }
    }
 }else if(l<2){
    if(mode!=='shield'){
    y.drum(x,v,z,.976,.223,col.ring,12,.96)
    y.drum(x,v+.18,z,.673,.77,col.gun,12,.446,col.bolt)
    }
    if(mode==='base')return
    y.tube(pt(-1.28,1.29),pt(.95,1.34),.33,col.ring,9,.38)
    y.tube(pt(.31,1.24,-.585),pt(.31,1.24,.585),.24,col.bolt,9)
    for(const e of sides){
       const edge=(i,h)=>{
          const a=[[1.18,0],[1.113,.911],[.746,1.384],[-1.34,1.418]][i]
          return pt(a[0],h,e*a[1])
       }
       for(let j=0;j<3;j++){
          const a=edge(j,.122),b=edge(j+1,.122),u=edge(j+1,2.491),r=edge(j,2.491)
          y.face(a,r,u,b,panel,IRON,s*e<0)
          y.face(b,u,r,a,0x535c60,IRON,s*e<0)
          y.tube(r,u,.062,col.bolt,5)
          y.tube(a,r,.037,col.gun,4)
          if(!l)for(let k=1;k<=7;k++){
             const a=edge(j,k*.29+.22)
             y.tube(a,[a[0]+.048*c,a[1],a[2]+s*.048*d],.046,col.edge,5)
          }
       }
       if(!l){
          y.tube(edge(3,.265),edge(2,2.011),.049,col.plate,5)
          y.tube(pt(1.197,1.697,.621*e),pt(1.239,1.697,.621*e),.117,col.black,8)
          y.tube(pt(-.6,1.37,.627*e),pt(-.6,1.37,.741*e),.223,col.bolt,8)
          y.tube(pt(-.98,1.32,.247*e),pt(-.91,.74,.684*e),.058,col.gun,6)
       }
    }
    y.tube(axis(1.134),axis(1.281),.601,col.bolt,16)
    y.tube(axis(1.277),axis(1.286),.487,col.shadow,16)
 }
 if(mode!=='fixed')return
 const barrel=(a,b,r1,r2,c)=>y.tube(axis(a),axis(b),r1,c,l?6:10,r2)
 barrel(.851,2.367,.293,.223,col.gun)
 barrel(2.341,4.127,.238,.17,col.plate)
 barrel(4.08,5.311,.181,.139,panel)
 if(!l){
    barrel(5.224,5.36,.157,.164,col.gun)
    barrel(5.359,5.374,.092,.09,col.black)
    barrel(2.27,2.382,.243,.251,col.bolt)
 }
}
export function sixStations(p){
 const arr=[]
 for(const side of sides)for(const [j,spec] of [...p.battery.ports,p.battery.deck].entries()){
    const [x,z,a,h]=spec,inCase=h==null
    const base=inCase?p.side:p.top+h+.049,home=a*DEG*side
    const r=inCase?portPivot:0
    arr.push({name:(side<0?'P':'S')+(j+1)+'-6',x:x+r*Math.cos(home),z:z*side+r*Math.sin(home),
       rim:base+1.326+.033*r,home,pivot:0,pitchY:0,length:5.343-r,bore:.152,
       secondary:true,six:true,inCase,barrels:1,separation:0,k:.47,d:2.4,h:1.11})
 }
 return arr
}
export function movingSix(t,l){
 const y=new Yard(l)
 y.part('ordnance',{name:t.name,secondary:true})
 const r=t.inCase?portPivot:0
 const tube=(a,b,from,to,c)=>y.tube([a-r,0,0],[b-r,0,0],from,c,l?6:10,to)
 tube(t.inCase?portPivot-.09:.851,2.367,.279,.223,col.gun)
 tube(2.341,4.127,.238,.17,col.plate)
 tube(4.08,5.311,.181,.139,panel)
 if(!l){
    tube(5.224,5.36,.157,.164,col.gun)
    tube(5.359,5.374,.092,.09,col.black)
    tube(2.27,2.382,.243,.251,col.bolt)
 }
 if(t.inCase)return {...t,shell:y.geo()}
 const sh=new Yard(l)
 sixInchMount(sh,false,0,0,1,-1.326,0,'shield')
 return {...t,shell:y.geo(),shield:sh.geo()}
}
export function sixBattery(y,p,mobile){
 const mode=mobile?'base':'fixed'
 const spec=p.battery
 for(const s of sides){
    for(const [x,z,a]of spec.ports)sixInchMount(y,true,x,z*s,s,p.side,a,mode)
    const [dx,z,a,h]=spec.deck,top=p.top+h
    if(y.level<2&&h>0){
       y.part('gunPlatform')
       y.block(dx,p.top-.08,8.406*s,5.171,6.166,h-.026,col.plate,.24,.971)
       y.block(dx,top-.232,9.153*s,5.768,6.367,.263,col.gun,.38,1,0x757e7f)
       for(const r of sides)y.tube([dx+1.588*r,p.top+.074,9.348*s],[dx+2.176*r,top-.21,s*12.127],.136,col.plate,6)
       louvres(y,dx,p.top+.79,11.391*s,3.964,1.21,s)
    }
    sixInchMount(y,false,dx,s*z,s,top+.049,a,mode)
    if(y.level===0)chests(y,dx+(p.key==='IronDuke'?-2.11:2.39),top+.069,s*(z-2.23),s)
 }
 return mobile?sixStations(p).map(t=>movingSix(t,y.level)):[]
}
