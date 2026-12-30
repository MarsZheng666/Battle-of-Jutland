import {col,tint,GLASS,plus,scale,chamfer,oval}from './yard.mjs'
import {deck}from './hull.mjs'
import {arc}from '../sim/geo.mjs'
// Optical stations. Heights are measured or estimated in metres above water.
// ONI 15 / Admiralty (1917), pp 46–55, with later tripod equipment excluded.
// s = -1 to port. The group at each end is deliberately not symmetric for
// Moltke and Seydlitz. The lower decks form shields for the men below.
const index=new WeakMap()
export function lightStations(p){
 if(index.has(p))return index.get(p)
 const out=[]
 const k=p.large?1:p.med?.855:p.type==='torpedo'?.509:.712
 const v=deck(p,p.bridge),a=p.masts[1][0],f=p.stacksPlan[0],e=p.stacksPlan.at(-1)
 const aft=deck(p,a)
 const post=(x,y,z,az,size=1,pivot=[x,z],shelf=true)=>{
   out.push({x,y:y+1.37*size,z,base:y,az,k:size,pivot,shelf})
 }
 for(const s of [-1,1]){
   const angled=(x,b,h,z,az=.93,pivot=x)=>{
     for(const j of [0,1])post(x,b+h*j,s*z,s*(az+.325*j),1,[pivot,s*1.1])
   }
   if(p.boatGun){
      post(p.bridge-2.181,v+3.317,s*p.w*.554,s*1.16,.361,null,false)
   }else if(p.med){
     post(p.bridge-1.477,p.top+5.09,s*6.133,s*1.04,.578,null,false)
     post(a+1.982,aft+3.254,s*3.163,s*2.06,.552,null,false)
   }else if(p.german&&p.large){
     if(['Moltke','Seydlitz'].includes(p.key)){
       angled(f[0]-2.64*s,f[3]-6.95,2.98,3.85,1.09,f[0])
       angled(a-.86,aft+7.15,3.04,2.7,1.87,a)
     }else if(p.key==='VonDerTann'){
       angled(p.bridge-3.71,v+6.27,3.94,5.53,.91,p.bridge-2)
       angled(a+.41,aft+5.97,3.41,3.26,1.92,a)
     }else if(p.key==='Lutzow'||p.key==='Derfflinger'){
       // Before the 1916–17 tripod conversion. Attach the forward pairs
       // to the casing, not to the later legs shown on the ONI plate.
       angled(f[0]+2.65,f[3]-7.06,3.01,3.86,.992,f[0])
       post(e[0]+3.7,e[3]-4.8,2.43*s,s*1.71,1,[e[0],.97*s])
       post(a+.89,aft+8.77,2.83*s,s*2.18,1,[a,1.08*s])
     }else if(p.preDread){
       post(p.masts[0][0],f[3]-3.5,s*2.66,s*.57)
       post(a+1.16,aft+9.53,s*2.46,s*2.25)
       post(f[0]+1.17,f[3]-7.42,s*3.26,s*1.18,1,[f[0],s])
     }else{
       const ahead=p.key==='Kaiser'||p.key==='Konig'
       angled(ahead?f[0]+2.91:p.bridge-2.67,ahead?f[3]-8.69:v+5.791,2.97,ahead?3.56:5.43,.91,ahead?f[0]:p.bridge-1.27)
       angled(a-.98,aft+7.36,3.15,3.24,1.81,a)
     }
   }else if(p.shelter){
       const x=p.shelter.station
       post(x-.429,p.top+5.256,s*(p.key==='Neptune'?6.12:6.424),s*.913,.78,null,false)
       post(p.shelter.offset?-28.55:-8.363,p.shelter.walk,s*(p.shelter.offset?3.52:3.739),s*2.11,.815,null,false)
   }else if(p.early){
       const inv=p.key==='Invincible',old=p.id==='indomitable'
       post(p.masts[0][0]+(inv?-.61:1.45),v+5.147,s*(inv?6.89:7.02),1.04*s,.81,null,false)
       post(a+.286,aft+5.716,s*(inv?4.45:4.12),s*2.491,.911,null,false)
       if(inv&&!old)post(f[0]-1.629,v+3.011,s*3.791,1.571*s,.868,[f[0],1.481*s])
       if(!inv)post(e[0]+.692,aft+4.029,s*3.821,1.924*s,.886,[e[0],1.671*s])
     }else if(['Lion','QueenMary','Tiger'].includes(p.key)){
     const tiger=p.key==='Tiger'
     post((tiger?28.9:30.43)-1.39,v+5.982,s*6.56,s*1.04,.761,null,false)
     if(tiger){
        post(a,v+9.13,s*2.22,1.37*s,1,[a,.05*s])
        post(e[0]+3.69,v+6.94,3.744*s,1.959*s,.926,[e[0]+1.189,2.2*s])
     }else for(const d of [-1,1]){
        post(e[0]+d*3.76,v+(p.key==='QueenMary'?4.74:5.14),s*3.699,s*(d===1?1.21:1.96),.937,[e[0]+d*2.675,2*s])
     }
   }else{
     // Navigation wings. Bridge-mounted stations on smaller craft are
     // incorporated into the same platform as the chart house.
     const w=Math.min(p.w*1.76,16.11*k)
     const rise=p.large||p.med?7.33:p.type==='torpedo'?4.15:6.29
     post(p.battery?p.masts[0][0]-.69:p.bridge-1.79*k,p.battery?v+7.137:v+(rise+.14)*k-.086,s*w*.461,s*1.04,k*.67,null,false)
     if(!p.large)continue
     if(p.key==='QE'){
       post(e[0]-3.51,e[3]-7.356,s*3.77,s*1.98,1,[e[0]-.86,s*1.29])
       post(e[0]+2.85,e[3]-7.53,s*3.88,s*1.16,1,[e[0]+.87,s*1.39])
       if(p.id==='barham')post(p.masts[0][0]-.266,v+15.17,2.36*s,s*.849,.878,[p.masts[0][0],s*.347])
       post(a-1.61,aft+6.23,3.71*s,s*2.31,.923,[a,1.41*s])
     }else if(p.key==='IronDuke'){
       post(e[0]+4.19,e[3]-6.85,s*2.81,s*1.67,1,[e[0]+2.13,s])
       post(a-2.27,v+3.91,s*4.1,s*2.38,.914,[a,s])
     }else post(a-.33,p.battery?v+3.86:aft+6.26,s*3.52,s*2.19,.936,[a,s])
   }
 }
 index.set(p,out)
 return out
}
export function activeLantern(plan,relative){
 let best=null,max=-Infinity
 for(const v of lightStations(plan)){
   const q=Math.cos(arc(v.az-relative))+.006*v.y
   if(q>max){max=q;best=v}
 }
 return best
}
export function lightGear(y,p){
 if(y.level>1)return
 const colour=p.german?0x747f80:0x687780
 for(const light of lightStations(p)){
   const {x,base:v,z,az:heading,k,pivot,shelf}=light,s=Math.sign(z)
   y.part('lamp',{x,z,height:v+1.37*k})
   if(shelf){
     const [a,b]=pivot,r=1.27*k,u=(a+x)*.5,w=(b+z)*.5
     const spanX=Math.abs(x-a),spanZ=Math.abs(z-b)
     const shape=oval(x,v,z,r*1.26,r,10)
     y.block(u,v-.275,w,spanX+2.29*k,spanZ+1.78*k,.244,colour,.53,1,col.dark)
     if(p.key==='QE'&&x<4&&x>-11&&v>p.top+8){
       // RMG 35192, enclosed look-out at the stern side of the funnels.
       y.drum(x,v-2.358,z,r*1.087,2.342,colour,12,r*1.13,col.gun)
       if(!y.level)for(const e of [-1,1])y.tube([x+.47*e,v-1.054,z+s*1.139],[x+.461*e,v-1.054,z+s*1.42],.183,col.glass,8)
     }
     y.band(shape,oval(x,v+.18,z,1.32*r,r*1.06,10),col.plate)
     y.close(oval(x,v+.18,z,1.32*r,r*1.06,10),col.ring)
     if(!y.level){
       const run=[-1.51,-.9,0,.9,1.51].map(t=>[x+Math.sin(t)*r*1.19,v+.185,z+s*Math.cos(t)*r*.91])
       y.rail(run,.765,1.08,.036)
     }
     for(const d of [-1,1]){
       const leg=[a+d*.515,v-(spanZ<.18?3.7:2.65),b]
       y.tube(leg,[x+1.025*d,v-.17,z+.44*s],.108*k,col.plate,6)
       y.tube([a+d*.365,v-4,b*.45],[a+d*.545,v-.216,b],.13*k,col.bolt,6)
     }
   }
   const dir=[Math.cos(heading),.042,Math.sin(heading)]
   const a=[x,v+1.37*k,z],f=u=>plus(a,scale(dir,u*k))
   y.drum(x,v,z,.55*k,.37*k,col.ring,9,.4*k)
   y.tube([x,v+.25*k,z],a,.198*k,col.bolt,6)
   y.tube(f(-.674),f(.45),.534*k,0x374248,14,.66*k)
   y.tube(f(-.659),f(-.498),.612*k,colour,14)
   y.tube(f(.323),f(.51),.685*k,col.ring,14)
   y.tube(f(.507),f(.546),.55*k,0x849393,14,.55*k,true,GLASS)
   if(!y.level){
      const side=[Math.sin(heading),0,-Math.cos(heading)]
      for(const d of [-1,1]){
         const leg=plus([x,v+.34*k,z],scale(side,d*.33*k))
         y.tube(leg,plus(a,scale(side,d*.666*k)),.098*k,col.plate,6)
         y.tube(plus(a,scale(side,d*.59*k)),plus(a,scale(side,d*.754*k)),.171*k,col.bolt,7)
      }
      for(let j=-2;j<=2;j++){
         const h=j*.164*k,rad=Math.sqrt(.294*k*k-h*h),q=plus(f(.561),[0,h,0])
         y.cable(plus(q,scale(side,rad)),plus(q,scale(side,-rad)),.039,col.plate)
      }
   }
 }
}
