import {col,oval,norm,cross,diff,plus,scale,tint}from './yard.mjs'
import {deck,hullPoint}from './hull.mjs'
import {TAU,mix,clamp}from '../sim/geo.mjs'
// GN individual tables, GA p.26. For RN, Hampshire wreck survey sec. 11.3.5,
// battle-period hull photographs and forecastle drawings. Remaining
// arrangements including fairleads, scale and number of links inferred.
export function anchorOutfit(p){
 const large=p.large||p.med
 const late=['Derfflinger','Lutzow'].includes(p.key)
 const starboard=p.german?p.key==='Nassau':p.key!=='Invincible'
 const spare=!large||late?0:starboard?1:-1
 const pick=p.type==='torpedo'&&p.german
 return {side:spare,port:pick?0:spare===-1?2:1,starboard:spare===1?2:1,stern:!!p.high,
     size:p.large?Math.min(1.053,p.w*.0786):p.med?.811:p.type==='torpedo'?.421:.626}
}
function stockless(y,map,k){
 const n=y.level?5:9
 // Pivoted head and shank drawn in the local tangent plane of the plating.
 y.tube(map(.04,.123,.031),map(-.429,-1.363,.555),.224*k,col.dark,n,.164*k)
 y.tube(map(-1.451,-1.291,.51),map(.623,-1.519,.503),.234*k,col.dark,n,.235*k)
 for(const s of [-1,1]){
    // Each fluke flattens at its tip against the curved shell.
    const ring=(j,v,w)=>{
      const x=-.431+j*s
      return [map(x-w,v-.015,.377),map(x,v-.031,.692),map(x+w,v+.015,.377),map(x,v+.031,.217)]
    }
    const a=ring(.754,-1.46,.218),b=ring(.896,-.94,.334),c=ring(1.091,-.444,.041)
    y.band(a,b,0x313a3e);y.band(b,c,0x424b4f);y.close(c,col.dark)
    if(!y.level){
       y.tube(map(-.428+.961*s,-1.465,.506),map(-.428+1.124*s,-1.181,.454),k*.153,col.ring,7)
       y.tube(map(-.432+.249*s,-1.43,.35),map(-.432+.259*s,-1.43,.779),k*.156,col.plate,8)
    }
 }
}
export function hawses(y,p,s){
 const outfit=anchorOutfit(p),k=outfit.size
 const count=s<0?outfit.port:outfit.starboard
 for(let i=0;i<count;i++){
   const x=p.h*(i?.802:.867),h=deck(p,x)-1.941*k
   y.part('anchor',{x,s,i})
   const map=(u,v,w)=>{
     const a=hullPoint(p,x+k*u,h+k*v,s)
     a[2]+=s*k*w
     return a
   }
   const n=y.level?7:16
   const rim=(q,t)=>Array.from({length:n},(_,j)=>map(Math.cos(j*TAU/n)*.849*q,Math.sin(j*TAU/n)*.588*q,t))
   y.band(rim(1.133,-.239),rim(1,.247),col.bolt,true)
   y.band(rim(1,.247),rim(.818,.269),col.plate,true)
   y.close(rim(.817,.244),col.black,s>0)
   stockless(y,map,k)
 }
 if(s===1&&outfit.stern){
    const v=p.key==='VonDerTann',z=v?p.w*.224:0
    const end=p.h*(-.968+(v?.025:0))
    const h=p.key==='Moltke'?1.391:1.79
    const map=(l,u,r)=>[end-r*.689,h+u*.702,z+l*.728]
    y.part('sternAnchor')
    y.tube(map(0,0,-.412),map(0,0,.137),.476,col.plate,10,.446)
    y.tube(map(0,0,.114),map(0,0,.156),.352,col.black,9)
    stockless(y,map,.726)
 }
 y.part('plating')
}
// Stud-link chain. A link is swept about an oval centreline with the
// cross section normal to the tangent. Successive links turn 90 degrees.
function link(y,centre,dir,wide,k,colr){
 const up=norm(cross(dir,wide)),u=scale(dir,k*.197),v=scale(wide,k*.115)
 let prev
 for(let j=0;j<=10;j++){
    const a=TAU*j/10,x=Math.cos(a),z=Math.sin(a)
    const q=plus(centre,plus(scale(u,x),scale(v,z)))
    const normal=norm(plus(scale(dir,.115*x),scale(wide,.197*z)))
    const ring=[normal,up,scale(normal,-1),scale(up,-1)].map(n=>plus(q,scale(n,.039*k)))
    if(prev)y.band(prev,ring,colr,true)
    prev=ring
 }
 y.tube(plus(centre,v),plus(centre,scale(v,-1)),.029*k,colr,4,.029*k,false)
}
function chain(y,p,begin,end,k){
 const a=begin[0],b=end[0],dir=norm(diff(end,begin)),side=norm(cross(dir,[0,1,0]))
 const rise=norm(cross(side,dir))
 if(y.level||p.type==='torpedo'){
   let last=begin
   for(let j=1;j<=8;j++){
     const x=mix(a,b,j/8),next=[x,deck(p,x)+.199*k,mix(begin[2],end[2],j/8)]
     y.tube(last,next,.103*k,j%2?col.dark:col.ring,5)
     last=next
   }
   return
 }
 const links=Math.max(3,Math.round(Math.abs(b-a)/(.303*k)))
 for(let j=0;j<links;j++){
    const f=j/links,x=mix(a,b,f)
    const pt=[x,deck(p,x)+.105+.151*k,mix(begin[2],end[2],f)]
    link(y,pt,dir,j%2?side:rise,k,j%5===0?0x3c4245:0x30373a)
 }
}

function capstan(y,p,x,z,k,warping=false){
 const b=deck(p,x)+.023
 const n=y.level?8:16
 const disk=(u,d,r,r2,c)=>y.drum(x,b+k*u,z,r*k,d*k,c,n,r2*k,c)
 disk(-.039,.152,.791,.769,col.ring)
 disk(.074,.232,.698,.639,col.plate)
 disk(.283,.136,.651,.428,col.bolt)
 disk(.356,.267,.426,.481,col.plate)
 disk(.614,.151,.469,.651,col.bolt)
 disk(.757,.093,.657,.643,col.plate)
 disk(.82,.071,.441,.318,col.ring)
 if(!y.level){
   for(let i=0;i<8;i++){
     const a=TAU*i/8,dx=Math.cos(a),dz=Math.sin(a)
     y.drum(x+.557*dx*k,b+.829*k,z+.557*dz*k,.048*k,.053*k,col.bolt,6)
     if(!warping)y.tube([x+.643*dx*k,b+.159*k,z+.643*dz*k],[x+.644*dx*k,b+.268*k,z+.644*dz*k],.075*k,col.gun,5)
   }
 }
}
export function groundTackle(y,p){
 const {size:k,port,starboard}=anchorOutfit(p)
 const bow=Math.min(p.h*.781,Math.max(p.h*.704,p.tors[0].x+7.343*k))
 const lateral=Math.min(k*2.193,p.w*.22)
 const short=p.type==='torpedo'||p.type==='cruiser'&&p.length<117
 if(short)capstan(y,p,bow,0,k)
 for(const s of [-1,1]){
    if(s<0&&!port)continue
    const size=p.key==='Nassau'?.753*k:k
    if(!short)capstan(y,p,bow,s*lateral,size)
    const t=p.h*.864,z=s*Math.min(p.w*.112,.69*lateral)
    y.part('cables',{side:s})
    const plugs=(x,w)=>{
       const v=deck(p,x)+.075
       y.drum(x,v,w,.581*k,.143*k,col.plate,10,.462*k,col.ring)
       y.drum(x,v+.117*k,w,.357*k,.043*k,col.black,10,.34*k)
    }
    plugs(t,z)
    const a=[bow,deck(p,bow)+.244*k,s*(short?.391*k:lateral-.44*k)]
    chain(y,p,a,[t,deck(p,t)+.253*k,z],k)
    // The spare sheet anchor does not have a second working cable.
    if((s<0?port:starboard)>1)plugs(.801*p.h,s*lateral*1.53)
    if(!y.level&&!short){
       const x=bow+.49*(t-bow),w=.51*a[2]+.49*z
       for(const j of [-1,1]){
          const r=w+.263*k*j
          y.block(x,deck(p,x)+.091,r,.766*k,.181*k,.3*k,col.plate,.261)
          y.tube([x,deck(p,x)+.356*k,r],[x+.273*k,deck(p,x)+.394*k,r],.078*k,col.bolt,5)
       }
    }
 }
 if(!short){
    y.part('capstan')
    capstan(y,p,-.819*p.h,0,k*.891,true)
 }
 y.part('fittings')
}