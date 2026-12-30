import {Yard,col,tint}from './yard.mjs'
import {loft,legend,form}from './loft.mjs'
import {TAU,clamp}from '../sim/geo.mjs'
// S184, S18V and S18W. A two-bay outer section, unarmed reconnaissance
// configuration with the under-slung wire aerial. No torpedo aboard.
const linen=0xb9af91,khaki=0x746f57,seal=0x564435,dark=0x31291f,varnish=0x906643,frame=0x92724e
const blue=0x243b5c,red=0x953e32,white=0xe1ddc8
const sides=[-1,1]
const root=2.99
function airfoil(y,upper){
 const l=y.level,alt=upper?4.076:2.197,cx=root+(upper?.093:0)
 const paint=upper?0x88836a:0x989475
 const zs=l>1?[-9.68,-9.23,-.58,.58,9.23,9.68]:[]
 if(!zs.length)for(let i=-29;i<=29;i++)zs.push(i*9.68/29)
 const point=(z,f,top)=>{
   const t=Math.abs(z)
   const tip=clamp((t-9.03)/.65)
   const chord=(2.43-.068*t/9.68)*(1-.212*tip**3)
   const v=alt+Math.max(0,t-.625)*.027+.084*4*f*(1-f)
   const dy=(.008+.128*Math.sqrt(Math.max(0,f))*(1-f)**1.37*3.33)*(1-.47*tip)
   return [cx+(.5-f)*chord-t*.022,v+.068*(.5-f)+(top?.642:-.391)*dy,z]
 }
 const fs=l>=2?[0,.21,1]:[0,.017,.046,.112,.22,.365,.55,.76,.905,1]
 let prev
 for(let j=0;j<zs.length;j++){
   const z=zs[j]
   const ring=fs.map(f=>point(z,f,false)).concat(fs.map(f=>point(z,f,true)).reverse())
   if(prev){
      const c=j%2?paint:tint(paint,.982)
      for(let k=0;k<ring.length;k++){
        const m=(k+1)%ring.length
        y.face(prev[k],ring[k],ring[m],prev[m],k<fs.length-1?linen:c)
      }
   }
   if(j===0||j===zs.length-1)y.close(ring,seal,j>0)
   if(!l){
      for(let k=1;k<fs.length;k++)y.tube(point(z,fs[k-1],true),point(z,fs[k],true),.0098,tint(paint,1.078),4)
      if(prev)y.tube(prev[0],ring[0],.019,frame,6)
      if(prev&&Math.abs(z)>5.19)y.tube(prev[fs.length+1],ring[fs.length+1],.0098,dark,4)
   }
   prev=ring
 }
 // Segmented roundel conforming to the varying camber on both outer panels.
 if(l>=3)return
 for(const side of sides){
    const dye=(r,a)=>{
      const p=point(side*7.127+Math.sin(a)*r,.5+Math.cos(a)*r/2.366,upper)
      p[1]+=upper?.016:-.015
      return p
    }
    const n=l?18:36
    for(let j=0;j<n;j++){
       const a=j*TAU/n,b=a+TAU/n
       for(const [r0,r1,c]of [[0,.283,red],[.283,.578,white],[.578,.866,blue]]) {
         const p=dye(r0,a),q=dye(r1,a),r=dye(r1,b),s=dye(r0,b)
         if(r0)y.face(p,q,r,s,c,0,!upper)
         else y.tri(p,q,r,c)
       }
    }
 }
}
function empennage(y){
 // Fixed fin, rudder and elevator gaps.
 const fin=0x75715d
 const arc=[[-6.19,2.24,2.81],[-6.12,2.03,3.018],[-5.98,1.96,3.17],[-5.79,1.94,3.25],
   [-5.49,1.94,3.317],[-5.18,1.94,3.33],[-5.145,2.3,3.33],[-4.7,2.36,3.30],[-4.21,2.38,3.214],[-3.7,2.46,3.02],[-3.08,2.48,2.717]]
 for(let i=0;i<arc.length-1;i++){
   const [x,a,b]=arc[i],[x2,c,d]=arc[i+1]
   const paint=i<3?red:i===3?white:i===4?blue:i===5?dark:fin
   for(let s of sides)y.face([x,a,s*.038],[x2,c,s*.038],[x2,d,s*.038],[x,b,s*.038],paint)
   y.face([x,b,-.038],[x2,d,-.038],[x2,d,.038],[x,b,.038],paint)
   y.face([x,a,-.038],[x2,c,-.038],[x2,c,.038],[x,a,.038],paint)
 }
 for(let s of sides){
    const shape=[[-5.77,.12],[-5.81,1.94],[-5.63,2.31],[-5.23,2.76],[-4.82,2.85],[-4.18,2.79],[-3.85,2.5],[-3.12,.16]]
    const plane=v=>shape.map(([x,w])=>[x,v,s*w])
    y.band(plane(2.273),plane(2.35),dark)
    y.close(plane(2.35),khaki,s<0);y.close(plane(2.273),linen,s>0)
    if(y.level<2){
       y.tube([-5.14,2.353,s*.09],[-5.14,2.353,s*2.72],.011,dark)
       y.tube([-4.56,3.214,0],[-4.56,2.356,s*1.996],.012,col.ring)
       y.tube([-4.56,1.553,0],[-4.56,2.275,s*1.996],.018,frame)
       y.tube([-5.066,2.15,s*.032],[-5.038,.646,s*.196],.028,seal)
       y.tube([-4.11,2.09,s*.129],[-4.38,.712,s*.171],.034,seal)
       y.tube([-4.128,2.08,s*.127],[-5.05,.718,s*.144],.01,col.ring)
    }
 }
 loft(y,[[-5.62,.427,.074,.091],[-5.42,.458,.19,.198],[-4.47,.616,.246,.204],[-4.13,.732,.168,.143],[-4.02,.786,.039,.054]],0,seal,8,.426)
 y.block(-5.466,.102,0,.32,.046,.512,seal,.24,.75)
}
function floats(y){
 const l=y.level
 for(const side of sides){
    const z=side*1.23
    const pts=[[-.61,.034,.242,.058],[-.47,.17,.355,.202],[.17,.195,.382,.309],[1.68,.202,.392,.365],[1.712,.132,.392,.424],[3.94,.171,.382,.427],[4.84,.288,.39,.343],[5.61,.435,.381,.212],[6.043,.571,.271,.094],[6.16,.618,.076,.029]]
    loft(y,pts,z,l>1?seal:0x715137,12,.336)
    if(l<2)for(let i=1;i<pts.length;i++){
       const make=([x,v,w,h],s)=>[x,v+h,z+s*w*.84]
       for(const s of sides)y.tube(make(pts[i-1],s),make(pts[i],s),.024,0x412e22,5)
       y.face(make(pts[i-1],1),make(pts[i],1),make(pts[i],-1),make(pts[i-1],-1),varnish)
    }
    for(let x of [1.461,3.85]){
       const a=[x,2.203,side*.465],b=[x,.59,z]
       y.tube(a,b,.051,seal,7)
       if(l<2){
         y.tube([x,.56,z],[x,2.24,side*1.48],.038,seal,6)
         y.tube([x,2.18,-side*.375],b,.012,col.ring)
         y.tube(b,[x<2?3.87:1.45,2.146,.452*side],.013,col.ring)
         y.tube([x,.612,-1.22],[x,.612,1.22],.026,dark)
       }
    }
    if(l<2){
       y.tube([4.91,2.25,side*.315],[4.77,.587,z],.044,seal,6)
       y.tube([3.72,2.305,side*.421],[4.77,.587,z],.024,seal,6)
    }
    const w=8.49*side
    loft(y,[[2.106,1.623,.068,.064],[2.332,1.628,.112,.116],[3.08,1.797,.19,.192],[3.65,1.936,.112,.124],[3.782,1.961,.061,.069]],w,0x574c40,8,.72)
    for(let x of [2.53,3.43])y.tube([x,1.815,w],[x,2.397,w],.03,frame)
 }
}

function airframe(y){
 const l=y.level
 y.part('fuselage')
 loft(y,[[-5.17,2.36,.05,.168],[-4.26,2.38,.137,.238],[-2.21,2.437,.299,.296],[-.18,2.494,.475,.389],[.85,2.532,.509,.445],[2.58,2.623,.566,.527],[3.702,2.64,.584,.553,0x78766b],[4.87,2.706,.568,.534,0x96958b],[5.236,2.73,.542,.464,0x929088],[5.51,2.78,.383,.399,0x77796e],[5.619,2.792,.271,.301,0x596268]],0,khaki,l>1?8:14,.423)
 if(l<2){
    for(let s of sides){
       y.tube([-4.992,2.26,.066*s],[.32,2.172,.432*s],.017,seal)
       y.tube([.32,2.172,.432*s],[4.23,2.172,.472*s],.022,seal)
       for(let i=0;i<5;i++){
          const f=4.458+i*.131
          y.tube([f,2.781,.536*s],[f,2.603,.589*s],.038,col.ring,7)
       }
       for(let i=0;i<5;i++){
          const f=3.535+i*.23
          y.tube([f,3.085,.261*s],[f+.027,3.355,.31*s],.058,col.shadow,7)
          y.tube([f+.027,3.355,.31*s],[f-.086,3.407,.331*s],.047,seal,7)
       }
       y.tube([4.534,3.377,.331*s],[3.29,3.412,.331*s],.076,col.ring)
       y.tube([3.29,3.412,.331*s],[3.178,3.70,.339*s],.071,col.dark)
       y.tube([3.133,3.701,.374*s],[3.077,3.958,.33*s],.027,col.brass)
       y.tube([-.09,2.691,.44*s],[-5.122,2.751,.148*s],.009,col.cable,4)
       // Painted identification lettering, approximate placement.
       if(!l)legend(y,'8359',-.783,2.51,dx=>(.438+dx*.086)*s,.215,s,white,.33)
    }
    // Elevated radiator, two open cockpits and helmeted aircrew.
    y.block(4.141,3.581,0,.42,.893,.708,col.dark,.29,.84)
    for(let i=-5;i<=5;i++)y.tube([4.346,3.679,i*.067],[4.346,4.237,i*.067],.017,seal,5)
    y.tube([4.17,4.273,0],[4.17,4.376,0],.046,col.brass)
    for(let i of [0,1]){
       const x=.272+i*1.048,v=2.932+i*.099
       form(y,x,v,0,.44,.36,.065,dark)
       form(y,x,v+.026,0,.383,.315,.061,col.black)
       form(y,x-.04,v+.087,0,.16,.238,.263,0x48382e)
       form(y,x+.013,v+.387,0,.111,.12,.141,0xa88062)
       form(y,x+.003,v+.431,0,.126,.134,.118,seal)
       y.tube([x+.105,v+.391,-.126],[x+.105,v+.391,.126],.043,col.dark)
       y.block(x+.365,v+.024,0,.073,.43,.162,col.edge,.33,.829)
       if(!i){
         y.tube([x-.112,v+.335,.246],[x-.112,v+.335,-.246],.021,col.ring)
         y.drum(x-.17,v+.367,.322,.144,.036,col.dark)
       }
    }
 }
 y.part('stabilizers')
 empennage(y)
 y.part('wings')
 airfoil(y,false);airfoil(y,true)
 for(let side of sides){
    for(const base of [2.14,3.855]){
       let prev,prevBottom
       for(const t of [.56,2.769,4.805,6.983,8.488]){
          const inc=.027*Math.max(0,t-.625)
          const a=[base-.022*t,2.25+inc,t*side],b=[a[0]+.092,4.126+inc,t*side]
          y.tube(a,b,.0353,l?dark:varnish,l?5:7)
          if(l<2){
             y.tube(a,[a[0]-.014,a[1]+.147,a[2]],.042,seal)
             y.tube(b,[b[0]-.011,b[1]-.143,b[2]],.042,seal)
             y.tube(a,[b[0]+(base===2.14?1.715:-1.715),b[1],b[2]],.009,col.ring,4)
             if(prev){
                y.tube(prev,a,.0094,col.ring,4)
                y.tube(prevBottom,b,.0094,col.ring,4)
                if(!l)y.tube([prevBottom[0]+.034,prevBottom[1],prevBottom[2]],[b[0]+.034,b[1],b[2]],.006,col.cable,4)
             }
          }
          prev=b;prevBottom=a
       }
    }
 }
 y.part('pontoons')
 floats(y)
}
export const propPivot=[5.92,2.79,0]
function propeller(y){
 y.part('propeller')
 y.tube([-.46,0,0],[.27,0,0],.16,seal,12,.119)
 y.tube([.24,0,0],[.265,0,0],.133,col.brass,12,.138)
 for(let side of sides){
    let prev
    for(const [r,z,w,tw]of [[.068,0,.071,1.23],[.39,.048,.101,.76],[.77,.093,.124,.55],[1.31,.081,.136,.39],[1.92,.036,.103,.25],[2.11,0,.061,.18],[2.15,0,.012,.18]]){
       const ring=[]
       for(let i=0;i<8;i++){
          const u=Math.cos(i*TAU/8)*w,v=Math.sin(i*TAU/8)*.028
          ring.push([v*Math.cos(tw)+u*Math.sin(tw),side*r,side*(z+u*Math.cos(tw)-v*Math.sin(tw))])
       }
       if(prev)y.band(prev,ring,r>1.92?0xb8985e:0x764727,true)
       prev=ring
    }
 }
}
export function seaplane(y,s,level){
 airframe(y)
 const prop=new Yard(level)
 propeller(prop)
 return {p:s.plan,body:y.geo(),level,guns:[],banks:[],dynamic:false,prop:prop.geo(),propPivot}
}