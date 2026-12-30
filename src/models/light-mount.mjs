import {col,tint,IRON}from './yard.mjs'
import {TAU}from '../sim/geo.mjs'
// +X forward along bore. These are separate assemblies: bolted
// deck pedestal, trainable fork/sights and elevating recoil mass.
export function lightSpecs(p,t,bore,foot){
 const small=p.type==='torpedo',wide=bore>.12
 const L=p.boatGun==='NDE88S'?30:p.german?45:40
 const scale=wide?1.244:bore<.09?.903:1
 const raised=t.lvl?(small?1.144:1.953):0
 const rim=foot+raised+.589*scale,pitchY=.732*scale
 const length=small?bore*L-.636*scale:bore*(p.german?39:38.1)
 const shielded=wide||!small||p.german&&p.key==='B97'||!p.german&&(t.index===0||t.x>.26*p.length||p.id==='fortune'&&t.lvl===1)
 return {...t,big:false,small,wide,bore,pitchY,rim,foot,raised,k:.31*scale,scale,
    d:(wide?2.16:1.697)*scale,w:(wide?2.551:1.994)*scale,h:1.714*scale,
    length,pivot:.144*scale,separation:0,shielded}
}
function wheel(y,x,h,z,r,dir){
 const point=a=>[x+r*Math.cos(a),h+r*Math.sin(a),z]
 const c=[x,h,z]
 const n=12
 for(let i=0;i<n;i++){
   const a=i/n*TAU
   y.tube(point(a),point(a+TAU/n),r*.114,col.bolt,5)
   if(i%3===0)y.tube(c,point(a),r*.076,col.plate,5)
 }
 y.tube([x,h,z-dir*.213],c,r*.233,col.ring,7)
 const v=point(.5236)
 y.tube(v,[v[0],v[1],v[2]+dir*.114],r*.122,col.brass,6)
}
export function carriage(y,p,t){
 const {x,z,rim,raised,scale:s}=t,l=y.level,b=t.foot+.01
 const n=l===0?16:l===1?10:7
 const upper=b+raised
 if(raised){
    // The gun in the waist is supported by a bandstand, not a solid
    // cylinder. A weather house supports the after gun on later M boats.
    const aft=t.x<-.3*p.length
    const r=(t.wide?1.753:1.551)*s
    if(aft||t.wide)y.block(x,b-.097,z,r*2,r*1.79,raised-.014,col.plate,.416,.963,col.gun)
    else{
       y.drum(x,b-.07,z,r*.396,raised-.056,col.ring,n,r*.317)
       for(const i of [-1,1])for(const j of [-1,1]){
          const u=x+r*.507*i,v=z+r*.594*j
          y.tube([u,b-.06,v],[u,upper-.118,v],.078,col.bolt,6)
          if(!l)y.tube([u,b+.073,v],[x+r*.107*i,upper-.14,z+r*.331*j],.048,col.plate,5)
       }
    }
    y.drum(x,upper-.142,z,r*.994,.17,col.gun,n,r,col.deck)
    if(l<2){
       for(const i of [-1,1]){
          if(!aft){
             for(let k=0;k<5;k++){
                const a=k/4
                y.tube([x-.302,b+a*raised,z+i*(r+.38-.32*a)],[x+.302,b+a*raised,z+i*(r+.38-.32*a)],.033,col.bolt,5)
             }
             for(const j of [-1,1])y.tube([x+.298*j,b,z+i*(r+.38)],[x+.298*j,upper,z+i*(r+.055)],.044,col.plate,5)
          }else if(!l){
             y.block(x,upper-.976,z+i*r*.895,1.432,.08,.49,col.ring,.183)
             for(let j=0;j<4;j++)y.block(x,upper-.952+j*.124,z+i*r*.926,1.374,.139,.054,col.bolt)
          }
       }
    }
 }
 y.drum(x,upper-.046,z,.634*s,.145*s,col.ring,n,.608*s,col.plate)
 y.drum(x,upper+.084*s,z,.474*s,.394*s,col.gun,n,.291*s,col.plate)
 y.drum(x,upper+.443*s,z,.329*s,.145*s,col.ring,n,.412*s,col.dark)
 if(l===0)for(let i=0;i<12;i++){
    const a=TAU*i/12,c=Math.cos(a),q=Math.sin(a)
    y.drum(x+c*.552*s,upper+.096*s,z+q*.552*s,.031*s,.053*s,col.bolt,6)
    if(i%2===0)y.tube([x+c*.531*s,upper+.128*s,z+q*.531*s],[x+c*.279*s,upper+.458*s,z+q*.279*s],.043*s,col.plate,5)
 }
}
// The shield has a slot through the front and an open back. Side
// returns are wider and longer on cruiser-calibre guns. No rear face.
function deflector(y,p,t){
 const {scale:k,wide}=t,l=y.level
 const gun=wide?0x70797e:0x6c797f
 const path=wide?[[1.181,.253],[1.174,.789],[.852,1.191],[-1.184,1.245]]:
    [[.89,.207],[.854,.724],[.67,.992],[-.077,1.013]]
 for(const s of [-1,1]){
    const point=(j,h,off=0)=>[(path[j][0]-.121*h+off)*k,h*k,s*path[j][1]*k]
    const v=-.395,h=wide?1.475:1.454
    for(let j=1;j<path.length;j++){
       const a=point(j-1,v),b=point(j,v),c=point(j,h),d=point(j-1,h)
       y.face(a,b,c,d,gun,IRON,s>0)
       y.face(d,c,b,a,tint(gun,.721),IRON,s>0)
       if(l<2){
         y.tube(c,d,.032*k,col.bolt,6)
         y.tube(a,d,.034*k,col.plate,6)
         if(!l&&j!==3)for(let f=0;f<=6;f++){
            const v1=h-(h-v)*(f+.45)/7.4
            y.tube(point(j-1,v1,.014),point(j-1,v1,.046),.021*k,col.bolt,6)
         }
       }
       if(wide)y.face(d,c,[c[0],c[1],.219*s*k],[d[0],d[1],.219*s*k],col.plate,IRON,s<0)
    }
    if(l<2){
       y.tube(point(3,v+.178),[.07*k,.219*k,s*.302*k],.047*k,col.ring,5)
       y.tube(point(1,h-.352),[.051*k,.689*k,s*.416*k],.048*k,col.ring,6)
       const x=wide?.989:.712
       y.block(x*k,1.067*k,s*.489*k,.075*k,.317*k,.136*k,col.shadow)
       y.block(x*k,1.188*k,s*.489*k,.123*k,.356*k,.031*k,col.plate)
    }
 }
 const u=wide?1.135:.86
 y.block(u*k,-.394*k,0,.128*k,.533*k,.691*k,col.gun,.066)
}
export function fork(y,p,t){
 const l=y.level,k=t.scale,u=t.pitchY,x=t.pivot
 y.part('fork',{name:t.name})
 y.drum(0,-.022*k,0,.407*k,.167*k,col.plate,l?8:15,.396*k,col.bolt)
 if(t.shielded)deflector(y,p,t)
 for(const s of [-1,1]){
    const z=s*.259*k
    const yoke=[[-.36,.085],[.35,.085],[.365,.692],[.254,.859],[.047,.907],[-.105,.771],[-.248,.374]]
    const side=f=>yoke.map(([a,b])=>[a*k,b*k,z+f*k*s])
    const a=side(-.046),b=side(.053)
    y.close(a,col.ring,s===1);y.band(a,b,col.gun,false,0,s<0);y.close(b,col.plate,s<0)
    y.tube([x,u,z],[x,u,z+s*.127*k],.139*k,col.ring,l?7:12,.125*k)
    if(l<2){
       y.tube([x,u,z+s*.121*k],[x,u,z+s*.151*k],.083*k,col.bolt,8)
       y.tube([-.25*k,.123*k,z],[-.66*k,.587*k,z+s*.19*k],.053*k,col.plate,6)
       y.tube([-.67*k,.58*k,z+s*.19*k],[x,u,z+s*.114*k],.046*k,col.bolt,6)
       y.block(-.381*k,.257*k,z*1.429,.321*k,.228*k,.244*k,col.ring,.25)
       if(!l)wheel(y,-.387*k,.413*k,z*2.01,.175*k,s)
       y.tube([-.335*k,.437*k,z*1.36],[-.374*k,1.069*k,z*1.878],.046*k,col.bolt,6)
       y.tube([-.391*k,1.061*k,z*1.878],[.557*k,1.061*k,z*1.878],.069*k,col.ring,8)
       y.tube([-.42*k,1.061*k,z*1.878],[-.317*k,1.061*k,z*1.878],.078*k,col.brass,7)
       if(!l)y.tube([-.427*k,1.061*k,z*1.878],[-.421*k,1.061*k,z*1.878],.038*k,col.glass,7)
    }
 }
 y.tube([x,u,-.237*k],[x,u,.237*k],.077*k,col.gun,8)
}
export function breechBlock(y,p,t){
 const l=y.level,n=l===0?14:l===1?10:6,k=t.scale,r=t.bore*1.42,end=t.length
 y.part('ordnance',{name:t.name})
 const tube=(a,b,c,d,shade)=>y.tube([a,0,0],[b,0,0],r*c,shade,n,r*d)
 const bl=p.boatGun==='NB4B'
 const rear=(bl?-.887:-.758)*k
 tube(rear,.69*k,1.236,1.104,col.ring)
 tube(.674*k,end*.491,1.117,.967,col.plate)
 tube(end*.486,end*.713,.989,.749,col.gun)
 tube(end*.709,end,.748,.593,0x6c777a)
 if(l>1)return
 tube(end*.448,end*.49,1.055,1.034,col.ring)
 tube(end-.124,end+.018,.644,.645,col.ring)
 tube(end+.015,end+.062*k*.31,.397,.392,col.black)
 if(bl){
    tube(rear-.193*k,rear+.027,1.573,1.383,col.gun)
    tube(rear-.223*k,rear-.192*k,1.317,1.319,col.bolt)
    y.tube([rear-.217*k,.107*k,0],[rear-.284*k,.17*k,.24*k],.042*k,col.ring,6)
 }else{
    y.block(rear-.119*k,-.209*k,0,.449*k,.437*k,.424*k,col.gun,.366,.925,col.plate)
    y.block(rear-.319*k,-.157*k,0,.107*k,.368*k,.301*k,col.ring,.131,.946,col.shadow)
    y.tube([rear-.353*k,.046*k,-.098*k],[rear-.386*k,.059*k,.268*k],.038*k,col.bolt,6)
 }
 const cylinderY=p.german?-.217:.217
 y.tube([-.39*k,cylinderY*k,0],[.907*k,cylinderY*k,0],.087*k,col.gun,n,.077*k)
 for(const a of [-.32,.62])y.block(a*k,Math.min(0,cylinderY)*k,0,.104*k,.144*k,Math.abs(cylinderY)*k,col.bolt,.323)
 y.tube([.899*k,cylinderY*k,0],[1.037*k,cylinderY*k,0],.058*k,col.bolt,8)
 if(l===0){
    for(const i of [1,2,3])y.tube([rear+.142*k*i,0,0],[rear+.142*k*i+.038*k,0,0],r*1.273,col.plate,10)
    y.tube([rear-.188*k,0,.146*k],[rear-.233*k,-.238*k,.393*k],.033*k,col.bolt,6)
    y.tube([rear-.233*k,-.238*k,.393*k],[rear-.127*k,-.324*k,.458*k],.041*k,col.brass,7)
 }
}
