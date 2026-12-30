import {col,tint,GLASS}from './yard.mjs'
import {roofPair}from './roof-guns.mjs'
import {TAU,DEG,mix,clamp}from '../sim/geo.mjs'
// Roof and face geometry follows the photographic families, not a
// shared scale model. The seam paths, fasteners and fabric are inferred.
// The inclined British plate and its curved equivalent on the Cats are
// deliberately carried under the canvas rim (the interior is not modelled).
const mkI=[[.515,.222],[.454,.343],[.297,.459],[.146,.489],[-.17,.489],[-.429,.445],[-.596,.308]]
const early=[[.496,.243],[.439,.343],[.311,.443],[.168,.484],[-.194,.487],[-.43,.396],[-.535,.214]]
const drh=[[.529,.248],[.386,.463],[.214,.496],[-.32,.496],[-.405,.476],[-.561,.33]]
const krupp=[[.521,.265],[.403,.414],[.249,.487],[-.252,.487],[-.44,.416],[-.547,.263]]
const cat=[[.528,0],[.519,.123],[.489,.234],[.434,.324],[.352,.397],[.24,.455],[.122,.486],[-.045,.496],[-.222,.493],[-.401,.453],[-.535,.364],[-.584,.254]]
const ends=v=>[...v,...v.filter(a=>a[1]>0).reverse().map(([x,z])=>[x,-z])]
const profiles=[mkI,early,drh,krupp,cat].map(ends)
export function gunStyle(p){
 if(p.german)return p.calibre===305?2:3
 if(p.calibre<=305)return 1
 return p.key==='Lion'||p.key==='QueenMary'||p.key==='Tiger'?4:0
}
function plate(y,t,f,paint){
 const {k,d,h,w}=t,gn=f===2||f===3,cat=f===4,nose=f===1?.496:f===3?.521:gn?.529:cat?.528:.515
 const edge=gn?.793:.973,faceDrop=gn?.028:cat?.114:.083
 const xy=profiles[f]
 const ramp=x=>Math.max(0,Math.min(1,(x-.03)/.461))
 const height=x=>h*(1-(gn?.036:cat?.134:.074)*ramp(x))
 const ring=(a,v,q,r)=>xy.map(([x,z])=>[(x*v-q*ramp(x))*d,a*height(x),z*w*r])
 const sill=ring(.005,.974,0,.959),foot=ring(.078,1,0,1)
 const brow=ring(edge,gn?.996:1,faceDrop,gn?.989:.948)
 const roof=ring(1,gn?.882:.988,faceDrop+(gn?.053:.012),gn?.807:.937)
 const top=gn?0x434c4f:f===1?0x666c6c:0x62696b
 y.close(sill,col.shadow,false)
 y.band(sill,foot,tint(paint,.661))
 y.band(foot,brow,paint,cat)
 y.band(brow,roof,gn?tint(paint,1.065):col.bolt)
 y.close(roof,top)
 const upper=x=>height(x/d*1.137)
 if(!y.level){
    const lip=roof.map(([x,v,z])=>[x,v+.046*k,z])
    y.band(roof,lip,tint(top,1.17))
    y.close(lip,top)
    if(!cat)for(let i=1;i<xy.length-1;i++){
       const a=foot[i],b=brow[i]
       if(Math.abs(xy[i][0])<.409||(!gn&&xy[i][0]<0))
         y.cable(a,b,.025*k,tint(paint,.756))
    }
    for(const r of [-.168,.086]){
       const half=(gn?.386:.445)*w
       const A=[r*d,upper(r*d)+.047*k,-half],B=[r*d,upper(r*d)+.047*k,half]
       y.cable(A,B,.049*k,col.bolt)
       for(let j=-5;j<=5;j++)y.drum(r*d,A[1]+.031*k,half*j/5.5,.042*k,.031*k,col.ring,5)
    }
 }
 const face=(a,z)=>d*(nose-faceDrop*clamp((a-.078)/(edge-.078),0,1)-(cat?.744*(z/w)**2:0))
 return {upper,face}
}
// Folded gunport seal. The end ring follows the sleeve pitch. The
// interpolation weight is stored separately from the visual surface id.
// Rest elevation and the exported mesh both use three degrees.
function seal(y,p,t,z,face){
 const {d,h,k,bore,index,pivot,pitchY}=t,gn=p.german,L=y.level
 const n=L?10:24,start=pivot+d*(gn?.315:.348),step=Math.tan(3*DEG)
 const r=bore*1.66,ry=h*(gn?.324:.341)
 const offset=gn?.478:.493,rim=(theta,size=1,trim=0)=>{
    const c=Math.cos(theta),s=Math.sin(theta)
    const v=h*offset+ry*size*Math.sign(c)*Math.pow(Math.abs(c),.747)
    const w=z+k*.831*size*Math.sign(s)*Math.pow(Math.abs(s),.747)
    return [face(v/h,w)+trim*k,v,w]
 }
 const axis=start-pivot
 const cloth=gn?0x484b47:p.calibre>=381?0xb3ad9e:p.calibre<310?0x8a8a7d:0x787d76
 const ring=(u=0,thick=0)=>Array.from({length:n},(_,j)=>{
   const a=-TAU*j/n,[x0,y0,z0]=rim(a,1,.064),pleat=(Math.sin(a*9+u*2.83)*.047+Math.cos(5*a+u*3.92)*.035)*k
   const bulge=pleat*Math.sin(u*3.14)+.039*k*Math.sin(u*15.57)
   const R=r*1.166+thick*k
   return [mix(x0,start,u),mix(y0,pitchY+axis*step+Math.cos(a)*R,u)+Math.cos(a)*bulge-k*.076*Math.sin(u*3.1416),mix(z0,z+Math.sin(a)*R,u)+Math.sin(a)*bulge]
 })
 const edge=(q,w)=>Array.from({length:n},(_,j)=>rim(-TAU*j/n,q,w))
 const base=edge(1.149,-.037)
 y.band(base,edge(1.069,.091),col.ring)
 y.band(edge(1.069,.091),ring(),col.bolt)
 if(!L)for(let j=0;j<n;j+=2){
    const a=-TAU*j/n
    y.tube(rim(a,1.058,.08),rim(a,1.058,.137),.041*k,col.dark,6)
 }
 const bands=L?[0,.61,1]:[0,.14,.28,.414,.553,.687,.812,.92,.949,.986,1]
 const color=[.78,1.06,.996,1.031,.912,.934,1.035,.792]
 let last=ring()
 for(let i=1;i<bands.length;i++){
    const u=bands[i-1],v=bands[i],next=ring(v,i===9||i===10?.044:0)
    const j=y.tag.length
    y.band(last,next,i>=9?col.ring:tint(cloth,L?.94:color[i-1]),true,7)
    for(let a=j;a<y.tag.length;a++){
       y.uv[a*2]=index
       y.uv[a*2+1]=axis*((a-j)%2?v:u)
    }
    last=next
 }
}

// Sighting hoods differ from the observation and range-taking station.
// RMG 35445 shows the narrower flanking pair on a Mk I gunhouse.
function instruments(y,p,t,paint,upper){
 const {k,d,w,h,rangeFinder:base}=t,L=y.level
 const early=p.calibre<=305,gn=p.german
 const roofPair=!!(p.early?.roof&&t.z)
 if(gn){
    for(const s of [-1,1]){
       const z=s*w*.253
       y.drum(.182*d,h-.09*k,z,.32*k,.314*k,col.ring,9,.261*k,paint)
       y.tube([.182*d,h+.135*k,z],[.247*d,h+.135*k,z],.107*k,col.plate,8)
       y.tube([.244*d,h+.135*k,z],[.253*d,h+.135*k,z],.077*k,col.black,7)
    }
 }else for(const s of [-1,0,1]){
    const x=d*(s?.237:.268),z=s*w*(early?.282:.259)
    const bottom=upper(x)-.085*k,l=(s?1.166:1.425)*k,half=(s?.206:.316)*k,a=(s?.357:.426)*k
    const section=(u,v,r)=>{
       const x1=x+l*u,h1=bottom-Math.max(0,u)*k*.178
       return [[x1,h1-a*.275,z-r*half],[x1,h1-a*.275,z+r*half],[x1,h1+v*.766*a,z+r*half],[x1,h1+v*a,z+r*half*.647],
            [x1,h1+v*a*1.107,z],[x1,h1+v*a,z-r*half*.647],[x1,h1+v*.766*a,z-r*half]]
    }
    const a0=section(-.5,.5,1.14),b0=section(-.27,.791,1.06),c0=section(.401,1.393,.981),e0=section(.5,1.286,.893)
    y.close(a0,col.ring,false);y.band(a0,b0,paint);y.band(b0,c0,paint);y.band(c0,e0,col.bolt);y.close(e0,paint)
    const scope=(u)=>[x+l*u,bottom+.51*a,z]
    y.tube(scope(.454),scope(.573),half*.52,col.ring,8)
    y.tube(scope(.566),scope(.578),half*.416,col.black,8,half*.399,true,GLASS)
    if(!L)for(const j of [-1,1]){
       y.cable([x-.438*l,bottom+.084*k,z+j*half*1.1],[x+.48*l,bottom-.012*k,z+j*half],.035*k,col.edge)
    }
 }
 if(roofPair)return
 if(base){
   const x=-.338*d,v=h+.036*k,z=base*.5,r=gn?.352*k:.419*k
   // Protected inside the footprint of the turret. No 30-ft extensions.
   y.block(x,v-.089*k,0,k*1.375,base+k*.961,k*.255,col.ring,.42,.931,paint)
   y.tube([x,v+.222*k,-z-.19*k],[x,v+.222*k,z+.19*k],r,paint,L?6:12)
   for(const s of [-1,1]){
     const q=a=>[x+a*k,v+.228*k,z*s]
     y.tube(q(-.174),q(.496),k*.254,paint,L?6:10)
     y.tube(q(.467),q(.529),k*.193,col.ring,L?6:10)
     if(!L){
        y.tube(q(.527),q(.541),k*.139,col.glass,9,k*.143,true,GLASS)
        const at=u=>[x,v+.222*k,s*(z+k*u)]
        y.tube(at(-.264),at(-.196),r*1.052,col.bolt,10)
     }
   }
   if(!L){
      y.block(x,v+.48*k,0,.796*k,.964*k,.197*k,col.bolt,.57,.875,paint)
      y.tube([x-.38*k,v+.635*k,-.266*k],[x-.38*k,v+.635*k,.266*k],.065*k,col.ring)
   }
 }
 if(!L){
    const x=(-.044)*d
    y.drum(x,h+.035*k,0,.496*k,.065*k,col.dark,14,.478*k)
    y.drum(x,h+.099*k,0,.445*k,.092*k,col.ring,14,.383*k,paint)
    y.tube([x-.391*k,h+.164*k,-.223*k],[x-.391*k,h+.164*k,.223*k],.073*k,col.plate)
    for(let j=0;j<8;j++)y.drum(x+.353*k*Math.cos(j*TAU/8),h+.186*k,.353*k*Math.sin(j*TAU/8),.026*k,.027*k,col.bolt,5)
    if(!gn)for(const s of [-1,1]){
       const mid=-.119*d,q=u=>[mid+u*k,.0,s*w*.498]
       const grab=(u,v)=>{const [x,,z]=q(u);return [x,h*v,z+s*.075*k]}
       for(const side of [-.237,.237])y.tube(grab(side,.115),grab(side,1.021),.031*k,col.ring,5)
       for(let i=0;i<10;i++){
          const a=i*.087+.159
          y.cable(grab(-.237,a),grab(.237,a),.028*k,col.plate)
          if(i%4===0)for(const side of [-.21,.21])y.cable(grab(side,a),[mid+side*k,h*a,s*w*.444],.028*k,col.plate)
       }
    }
 }
}
export function gunhouse(y,p,t,paint){
 const {face,upper}=plate(y,t,gunStyle(p),paint)
 for(const sign of [-1,1])seal(y,p,t,sign*t.separation,face)
 instruments(y,p,t,paint,upper)
 if(p.early?.roof&&t.z)roofPair(y,t)
}