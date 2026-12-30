import {Yard,GLASS,tint,col}from './yard.mjs'
import {TAU,DEG,mix,seed}from '../sim/geo.mjs'

// LZ 41, Marine-Luftschiff L 11. Z11F: stations measured forward of
// rudder axes. Intermediate radii faired by eye against Z11P/C; this is
// neither a surviving lines plan nor evidence for the livery on June 1.
export const stations=[
 [-8.5,0.0815],[0,2.8692],[5,3.8204],[10,4.8675],[15,5.74],[20,6.521],
 [25,7.1836],[30,7.7776],[35,8.2252],[40,8.6609],[45,9.0081],[50,9.2078],
 [57.5,9.365],[62.5,9.365],[67.5,9.365],[72.5,9.365],[77.5,9.365],[82.5,9.365],
 [87.5,9.365],[92.5,9.365],[97.5,9.365],[102.5,9.365],[107.5,9.365],[112.5,9.2901],
 [117.5,9.1466],[122.5,8.9499],[127.5,8.698],[132.5,8.3073],[137.5,7.7563],[142.5,6.974],
 [147.5,5.8609],[151.4,4.2417],[153.2,2.9826],[154.6,1.5029],[155,0.0486]]
const sides=[1,-1],origin=-73.25,step=DEG*(360-16.8)/18
const angle=k=>k<10?k*step:(k-19)*step
const stringer=(x,r,k)=>[x,r*Math.cos(angle(k)),r*Math.sin(angle(k))]
const lerp=(a,b,u)=>a.map((q,i)=>mix(q,b[i],u))
const aluminum=0x827f70,flax=0xc8c2ab,ink=0x292923,clamp=0x504e40

function envelope(y){
 y.part('skin')
 const detail=y.level<2
 // A subtle dip on either side of each stringer, and a narrow doubler
 // around each ring. Separate faces leave the silhouette faceted.
 for(let i=1;i<stations.length;i++){
    const [x0,r0]=stations[i-1],[x1,r1]=stations[i]
    for(let n=0;n<19;n++){
       const shade=tint(flax,.947+seed(n*352+i)*.039+.027*Math.sin(n*3.1))
       const a=stringer(origin+x0,r0,n),b=stringer(origin+x0,r0,n+1)
       const d=stringer(origin+x1,r1,n),c=stringer(origin+x1,r1,n+1)
       if(!detail){
         y.face(a,b,c,d,shade)
         continue
       }
       function seam(a,b,u,ring){
          const p=lerp(a,b,u)
          const k=ring?1.0011:(1-.0034*Math.sin(u*Math.PI))
          return [p[0],p[1]*k,p[2]*k]
       }
       let v=0
       for(let u of y.level?[.5,.982,1]:[.045,.5,.945,.986,1]){
          const k=[seam(a,b,v,true),seam(a,b,u,true),seam(d,c,u,false),seam(d,c,v,false)]
          const h=lerp(k[0],k[3],.031),j=lerp(k[1],k[2],.031)
          y.face(k[0],k[1],j,h,tint(shade,i%2?.89:.96))
          y.face(h,j,k[2],k[3],u===1?tint(shade,.86):shade)
          v=u
       }
    }
 }
 y.tube([80.84,0,0],[81.45,0,0],2.12,aluminum,19,1.32)
 y.tube([81.33,0,0],[81.74,0,0],1.48,tint(flax,.86),19,.34)
 y.tube([-81.75,0,0],[-81.27,0,0],.031,col.ring,9,.273)
 if(y.level===3)return
 for(let i=0;i<19;i++){
    const a=stringer(81.41,1.423,i)
    y.cable([81.73,0,0],a,.016,clamp)
    if(i%2===1)y.cable(a,stringer(78.15,4.26,i),.019,clamp)
 }
 // Stencilled "L 11" in the lower side panel, as in Z11P. The right
 // and left stencils are read in their own external elevation.
 for(let side of sides){
    const point=(u,h)=>{
       const a=stringer(-2+u*side,9.429,5),b=stringer(a[0],9.429,6)
       const q=lerp(a,b,h)
       return [q[0],q[1],q[2]*side]
    }
    const bar=(a,b,c,d)=>y.face(point(a,b),point(a,d),point(c,d),point(c,b),ink,0,side<0)
    bar(-2.65,.06,-2.23,.94);bar(-2.23,.806,-.88,.94)
    for(const u of [.35,1.95]){
       bar(u,.06,u+.407,.94);bar(u-.351,.101,u,.223)
    }
    for(let n=-5;n<=4;n++){
       const x=n*5.05
       y.tube([x,-9.234,side*.639],[x+1.13,-9.234,side*.639],.112,clamp,5,.107)
    }
 }
}
function empennage(y){
 y.part('fins')
 for(let vertical of [0,1])for(let k of sides){
    const h=vertical?(k===1?9.26:10.54):12.895
    function p(x,r,u=0){
       return vertical?[x,r*k,u]:[x,u+(x+72)*.029,k*r]
    }
    // Swept fixed planes and independent hinged trapezoidal control
    // surfaces. Keep the two outriggers positive in incidence.
    const panel=(outline,thick,moving=false)=>{
       const ring=v=>outline.map(([x,r,w])=>p(x,r,w*thick*v))
       const a=ring(-1),b=ring(1)
       const reverse=k>0?!vertical:!!vertical
       y.band(a,b,aluminum,false,0,reverse)
       y.close(a,flax,reverse);y.close(b,flax,!reverse)
       if(y.level>1)return
       for(let s of sides){
          const points=ring(s)
          for(let i=0;i<points.length;i++)y.cable(points[i],points[(i+1)%points.length],.045,aluminum)
          for(let j=1;j<(moving?6:13);j++){
             const a=lerp(points[0],points[1],j/(moving?6:13)),b=lerp(points[3],points[2],j/(moving?6:13))
             y.cable(a,b,.022,tint(flax,.762))
          }
       }
    }
    panel([[-72.96,1.1,.87],[-48,4,.08],[-52.58,h*.634,.14],[-72.96,h,1]],.231)
    panel([[-73.31,1.31,1],[-81.37,1.55,.18],[-80.6,h*.664,.09],[-73.31,h,.98]],.215,true)
    y.tube(p(-73.15,.4),p(-73.15,h),.104,clamp,7,.062)
    if(vertical&&k<0){
       y.tube(p(-73.3,h),p(-71.14,h-.071),.134,clamp,9,.112)
       y.cable(p(-71.19,h),p(-67.13,h-.91),.095,col.ring)
    }
    if(y.level>1)continue
    for(let m of sides){
       for(let x of [-71.5,-62.13]){
          const rad=x<-70?.919:.751
          const u=vertical?[x,1.4*k,3.8*m]:[x,3.67*m,1.53*k]
          y.cable(p(x,h*rad,.14*m),u,.024,col.ring)
       }
    }
 }
}
const drives=[[28.12,-11.18,0],[-34.75,-11.06,0],[-26.82,-5.25,-10.55],[-29.44,-5.25,10.55]]
function car(y,forward){
 y.part(forward?'control':'engine')
 const x=forward?37.74:-26.12
 const y0=-11.05
 const stations=forward?
   [[-9.2,.1,-.41,.36],[-8.26,.73,-.91,.54],[-6.51,.952,-1.05,.811],[-3.8,.974,-1.03,1.15],[-1.95,.83,-1.04,1.239],[.86,.853,-1.052,1.269],[5.36,1.011,-1.02,1.374],[7.97,.96,-.832,1.3],[8.68,.71,-.457,.71],[9.245,.35,-.16,.13],[9.38,.074,-.101,.05]]:
   [[-8.21,.09,-.28,.2],[-7.21,.591,-.721,.695],[-5.58,.913,-.86,1.09],[-1.8,1.074,-.98,1.214],[1.38,1.102,-1.02,1.198],[5.44,1.106,-1.012,1.101],[6.68,.983,-.539,.845],[7.57,.371,.055,.55],[7.83,.162,.111,.21]]
 const ring=([u,w,lo,hi])=>[[.24,1],[.75,.95],[1,.804],[1,.322],[.86,.085],[.42,0],[-.42,0],[-.86,.085],[-1,.322],[-1,.804],[-.75,.95],[-.24,1]].map(([k,v])=>[x+u,y0+mix(lo,hi,v),-w*k])
 let prev
 for(let i=0;i<stations.length;i++){
    const curr=ring(stations[i])
    if(prev){
       for(let n=0;n<12;n++){
          const j=(n+1)%12
          const glass=(n===2||n===8)&&(!forward||i!==5)||forward&&i>=8&&(n<2||n>=9)
          const c=glass?col.glass:n===5?clamp:n===11?aluminum:tint(flax,.68+.048*(i%2))
          const a=prev[n],b=curr[n],d=prev[j],e=curr[j]
          if(!glass||y.level>1)y.face(a,b,e,d,c,glass?GLASS:0)
          else{
             const count=Math.max(1,Math.round((b[0]-a[0])/.74))
             for(let k=0;k<count;k++){
                const u=k/count,v=(k+1)/count,m=lerp(a,b,v),p=lerp(d,e,v)
                const h=lerp(a,b,u),l=lerp(d,e,u)
                const line=forward&&i>=7?.893:.699
                y.face(h,m,lerp(m,p,line),lerp(h,l,line),c,GLASS)
                y.face(lerp(h,l,line),lerp(m,p,line),p,l,aluminum)
                y.cable(m,p,.044,clamp)
                y.cable(lerp(h,l,line),lerp(m,p,line),.04,col.bolt)
             }
          }
          if(!y.level&&[1,2,3,5,8,9,10].includes(n))y.cable(a,b,.034,clamp)
       }
       if(y.level<2&&i%2===0)for(let n=0;n<12;n++)y.cable(curr[n],curr[(n+1)%12],.031,col.ring)
    }else y.close(curr,aluminum,false)
    prev=curr
 }
 y.close(prev,col.dark,true)
 const a=forward?drives[0]:drives[1]
 y.tube([a[0]-.17,a[1],0],[a[0]+1.36,a[1],0],.151,clamp,9,.34)
 // Short skids, cable bridle, ventilation, exhaust branches and ladders.
 for(let k of [-4.9,3.54]){
    y.tube([x+k-1.16,-12.435,0],[x+k+1.44,-12.435,0],.165,clamp,7,.16)
    for(let side of sides){
       const u=x+k+side*1.08
       y.tube([u,-12.441,0],[u+side*.261,-11.76,0],.109,aluminum,7)
       y.tube([u,-9.884,.586*side],[u,-8.15,.58*side],.073,col.ring,6)
    }
 }
 if(y.level>1)return
 for(let k of sides){
    for(let u of [-6.69,-3.65,.71,4.61,6.23]){
       const root=[x+u,-10.382,.74*k]
       for(let d of [-2.39,2.39]){
          y.cable(root,[x+u+d,-7.28,4.57*k],.026,col.dark)
          if(y.level===0)y.cable([x+u,-11.77,.812*k],[x+u+d,-8.77,2.68*k],.016,col.ring)
       }
    }
    const n=forward?[-4.86]:[-5.066,-1.397,2.01]
    for(const e of n){
       const a=[x+e,-11.02,k*1.47]
       y.tube([x+e+.562,-11.251,k*.85],a,.121,col.ring,7)
       y.tube(a,[x+e-1.319,-11.02,k*1.47],.16,clamp,7,.121)
       y.tube([x+e-1.315,-11.02,k*1.47],[x+e-1.33,-11.02,k*1.47],.095,col.black)
    }
    const q=x+(forward?-.51:4.89)
    for(let dx of [-.367,.367])y.tube([q+dx,-12,1.03*k],[q+dx,-9.061,1.03*k],.034,col.ring,5)
    for(let i=0;i<=8;i++)y.cable([q-.371,-11.79+.32*i,1.031*k],[q+.371,-11.79+.32*i,1.031*k],.029,col.ring)
    if(!forward){
       const [u,h,z]=drives[k>0?3:2]
       const hub=[u+.78,h,z]
       y.tube([u+.78,-11.1,k*.8],hub,.116,clamp,7)
       y.tube([u-.067,h,z],[u+1.31,h,z],.167,aluminum,8,.219)
       for(let dx of [-1.5,1.9])for(let p of [[-8.07,4.57],[-3.5,8.16]]){
          const a=[u+dx,p[0],p[1]*k]
          y.tube(hub,a,.065,col.ring,6)
          y.cable(a,[u+1.81,-9.9,k*.9],.019,col.dark)
       }
    }
 }
}
function props(y){
 y.part('propeller')
 y.tube([-.29,0,0],[.35,0,0],.18,col.brass,10,.157)
 for(let k of sides){
    let prev
    for(const [r,z,w,pitch]of [[.082,0,.096,.94],[.382,.024,.144,.77],[.891,.052,.213,.493],[1.279,.067,.203,.314],[1.594,.038,.134,.216],[1.668,0,.049,.159]]){
       const ring=[]
       for(let j=0;j<8;j++){
          const p=TAU*j/8,a=Math.cos(p)*w,b=Math.sin(p)*.039
          ring.push([b*Math.cos(pitch)+a*Math.sin(pitch),k*r,k*(z+a*Math.cos(pitch)-b*Math.sin(pitch))])
       }
       if(prev)y.band(prev,ring,r>1.601?0x9e814c:0x67462e,true)
       prev=ring
    }
 }
}
export function airship(y,s,level){
 envelope(y);empennage(y);car(y,true);car(y,false)
 const prop=new Yard(level)
 props(prop)
 return {p:s.plan,body:y.geo(),level,guns:[],banks:[],dynamic:false,prop:prop.geo(),propPivot:drives[0],propPivots:drives}
}
