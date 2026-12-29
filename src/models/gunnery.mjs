import {Yard,col,tint,oval,GLASS,IRON} from './yard.mjs'
import {deck,hullPoint} from './hull.mjs'
import {DEG,TAU,arc,clamp,mix}from '../sim/geo.mjs'
export function emplacement(p,t){
 const big=p.large||p.med
 const bore=.001*p.calibre,k=p.large?Math.sqrt(bore/.343):p.med?(p.key==='Minotaur'?.74:.59):bore>.12?.386:.305
 const w=big?10*k:7.1*k,d=big?10.45*k:6.8*k,h=(big?3.59:5.3)*k
 const foot=deck(p,t.x)-.02
 const rim=foot+.13+(big?.953:.17)*k+t.lvl*(big?4.48:2.53)*k**.6
 const length=bore*(p.german&&p.large?48:p.type==='torpedo'?39:43)
 const pitchY=h*(big?.454:.59)
 return {...t,big,bore,k,w,d,h,foot,rim,length,pitchY,separation:t.barrels===2?k*1.83:0,pivot:d*.31}
}
export function trainLimits(t,p,desired){
 const a=arc(desired),dir=Math.sign(t.z),ab=Math.abs(a)
 if(dir){
   const cross=dir*a<0
   const wing=p.key==='Indefatigable'||p.key==='Invincible'
   const span=p.key==='Indefatigable'?21:p.key==='Invincible'?9:
        p.key==='VonDerTann'?16:p.layout==='AEFXY'?14:0
   if(cross&&span&&Math.abs(ab-Math.PI/2)<span*DEG)return {yaw:a,fire:true}
   const lo=(wing?t.name==='P'?40:30:p.large?25:13)*DEG
   const hi=(wing?t.name==='P'?150:140:p.large?155:166)*DEG
   return {yaw:dir*clamp(dir*a,lo,hi),fire:dir*a>=lo&&dir*a<=hi}
 }
 if((p.large||p.med)&&(Math.abs(t.x)<p.length*.175||t.name==='Q'||t.name==='T'||p.key==='Agincourt'&&t.name==='E')){
   const bearing=clamp(ab,30*DEG,150*DEG)
   return {yaw:(a>=0?1:-1)*bearing,fire:ab>=30*DEG&&ab<=150*DEG}
 }
 if(!p.large&&!p.med&&Math.abs(t.x)<p.length*.244){
   const bearing=clamp(ab,39*DEG,141*DEG)
   return {yaw:(a>=0?1:-1)*bearing,fire:ab>=39*DEG&&ab<=141*DEG}
 }
 const angle=t.aft?Math.PI:0,max=(p.large?150:137)*DEG
 const delta=arc(a-angle)
 return {yaw:angle+clamp(delta,-max,max),fire:Math.abs(delta)<max}
}
export function fixedBarbette(y,p,t){
 const {k,x,z,w,d,h,foot,rim,big}=t,l=y.level,n=[24,16,10,7][l]
 const r=w*(big?.48:.365)
 y.drum(x,foot-.14,z,r*1.06,rim-foot+.07,p.german?0x647176:0x58676e,n,r,col.plate)
 if(l<2){
   y.drum(x,foot-.036,z,r*1.14,.26*k,col.ring,n,r*1.08)
   y.drum(x,rim-.24*k,z,r*1.032,.2*k,col.shadow,n)
   if(t.lvl||big)y.drum(x,rim-.49*k,z,r*1.031,.18*k,col.bolt,n)
 }
}
function turretShell(y,p,t){
 const {k,w,d,h,big}=t,l=y.level
 const facets=p.german&&big?[[.53,.25],[.395,.464],[.22,.50],[-.38,.50],[-.58,.333],[-.58,-.333],[-.38,-.5],[.22,-.50],[.395,-.464],[.53,-.25]]:
 big?[[.515,.31],[.28,.469],[-.12,.505],[-.47,.463],[-.61,.265],[-.61,-.265],[-.47,-.463],[-.12,-.505],[.28,-.469],[.515,-.31]]:
 [[.47,.42],[.315,.50],[-.415,.50],[-.47,.415],[-.47,-.415],[-.415,-.50],[.315,-.50],[.47,-.42]]
 const ring=(v,r,off,slant)=>facets.map(([x,z])=>[(x*r+off)*d,h*(v-Math.max(0,x-.16)*slant),z*w*r])
 const paint=p.german?0x758188:0x657279,top=p.german?0x434d54:0x5b6366
 const a=ring(0,.973,0,0),b=ring(.13,1,0,0),c=ring(.87,.946,-.024,.15),e=ring(1,p.german?.78:.87,-.048,.1)
 if(l>=2){y.band(a,c,paint);y.close(c,top);return}
 y.close(a,col.shadow,false);y.band(a,b,tint(paint,.76));y.band(b,c,paint);y.band(c,e,tint(paint,1.08));y.close(e,top)
 if(!big){
   y.block(-.44*d,.29*h,0,.23*k,w*.73,.61*h,col.shadow,.4)
   return
 }
 // Sighting hoods, periscopes and transverse rangefinder.
 for(let s of [-1,1]){
   y.block(.032*d,h-.08*k,s*w*.266,1.39*k,.98*k,.52*k,paint,.5,.76,top)
   y.block(.092*d,h+.1*k,s*w*.266,.146*k,.78*k,.171*k,col.black)
   y.block(-.441*d,.37*h,s*w*.46,1.56*k,.55*k,.86*k,tint(paint,.82),.26,1,top)
   if(!l){
     for(let j=0;j<6;j++){
       const q=-d*.53+j*k*.42
       y.tube([q,h+.035,s*w*.22],[q,h+.091,s*w*.22],.078*k,col.bolt,6)
     }
     y.tube([-d*.535,.12*h,s*w*.294],[-d*.556,h*.85,s*w*.294],.062,col.plate,5)
   }
 }
 if(t.rangeFinder){
    y.block(-.44*d,.66*h,0,1.53*k,w*1.062,.298*h,paint,.34,1,top)
    for(let s of [-1,1])y.block(-.38*d,.75*h,s*w*.5,.47*k,k*.76,.46*k,col.glass)
 }
 if(!l){
   y.drum(-1.55*k,h-.025,0,1.09*k,.185*k,col.plate,16,1.06*k,col.ring)
   y.drum(-1.55*k,h+.16,0,.84*k,.075*k,col.bolt,16)
   for(let a of [.09,-.24])y.cable([a*d,h+.04,-w*.39],[a*d,h+.04,w*.39],.044,col.ring)
 }
}
function barrelBank(y,p,t){
 const {bore,k,big,separation,length,pivot,d}=t,l=y.level
 const n=[12,8,6,4][l],r=bore*(big?1.66:1.34)
 for(let s of (t.barrels===2?[-1,1]:[0])){
   const z=separation*s,tip=length
   const shaft=(a,b)=>[a,0,z]
   if(l>=2){y.tube(shaft(.24*k),shaft(tip),r*1.13,col.gun,n,r*.57);continue}
   const sleeve=(a,b,r0,r1,c)=>y.tube(shaft(a),shaft(b),r0*r,c,n,r1*r,false)
   sleeve(.25*k,d*.241,1.57,1.21,col.shadow)
   sleeve(d*.204,d*.303,1.45,1.132,col.plate)
   sleeve(d*.28,length*.478,1.12,.964,col.gun)
   sleeve(length*.458,length*.49,1.031,1.034,col.ring)
   sleeve(length*.49,length*.675,.887,.777,col.gun)
   sleeve(length*.673,length*.69,.802,.79,col.ring)
   sleeve(length*.69,tip,.71,.566,col.plate)
   sleeve(tip-.43*k,tip+.04*k,.616,.62,col.ring)
   y.tube(shaft(tip+.02*k),shaft(tip+.047*k),r*.61,col.bolt,n,r*.61)
   y.tube(shaft(tip+.044*k),shaft(tip+.066*k),bore*.596,col.black,n,bore*.596)
 }
}
function addAt(y,part,x,y0,z,yaw=0,tilt=0){
 const c=Math.cos(yaw),s=Math.sin(yaw),g=Math.cos(tilt),a=Math.sin(tilt),j=y.tag.length
 for(let i=0;i<part.pos.length;i+=3){
   const u=part.pos[i]*g-part.pos[i+1]*a,v=part.pos[i+2]
   y.pos.push(x+c*u-s*v,y0+part.pos[i]*a+part.pos[i+1]*g,z+s*u+c*v)
 }
 for(let i of part.index)y.index.push(j+i)
 for(let i of part.uv)y.uv.push(i)
 for(let i of part.tag)y.tag.push(i)
 for(let i of part.rgb)y.rgb.push(i)
}
export function armament(y,p,dynamic=true){
 return p.tors.map(t0=>{
   const t=emplacement(p,t0),h=new Yard(y.level),bar=new Yard(y.level)
   fixedBarbette(y,p,t)
   turretShell(h,p,t);barrelBank(bar,p,t)
   if(!dynamic){
     addAt(y,h,t.x,t.rim,t.z,t.home)
     addAt(y,bar,t.x+Math.cos(t.home)*t.pivot,t.rim+t.pitchY,t.z+Math.sin(t.home)*t.pivot,t.home,.027)
     return t
   }
   return {...t,shell:h.geo(),barrelsGeometry:bar.geo()}
 })
}
export function secondary(y,p){
 const l=y.level,big=p.large||p.med,small=p.type==='torpedo'
 if(l>2)return
 for(const x of p.second)for(const s of [-1,1]){
   const ported=p.large&&(!p.german&&['QE','IronDuke','Erin','Canada','Revenge','Tiger','Agincourt'].includes(p.key)||p.german||p.key==='Edinburgh')
   const batteryLow=ported&&x>p.step&&p.raise>0
   const base=deck(p,x)+(batteryLow?-2.67:.066),h=base+(big?1.28:.99)
   const w=(ported?hullPoint(p,x,h,s)[2]-s*.52:p.w*.69*s),r=ported?1.43:p.med?1.66:1.06
   const dir=x/Math.max(1,Math.abs(x)),arm=ported?5.32:p.med?6.23:3.88
   const a=[x,h,w],b=[x+dir*arm*.33,h+.175,w+s*arm*.96]
   if(ldist(p,x,w)<(big?5.9:2.4)&&!batteryLow)continue
   if(l<2){
     y.drum(x,base,w,r*1.08,h-base+.81,col.ring,10,r,col.plate)
     y.drum(x,h-.52,w,r*1.035,.37,col.shadow,10)
     y.block(x+.11*dir,h-.48,w+s*r*.76,1.32,.72,1.01,col.plate,.38)
     if(ported)y.drum(x,h+.97,w,r*1.17,.18,col.plate,9,r*1.16,col.bolt)
     else if(!l)y.drum(x,h+.82,w,.36,.27,col.ring,9,.42,col.bolt)
   }
   y.tube(a,b,ported?.275:.235,col.gun,l?5:8,ported?.151:.126)
   if(!l)y.tube(b,[b[0]+dir*.075,b[1],b[2]+s*.117],.089,col.black,7)
 }
 if(small||p.type==='cruiser'){
   const mult=['G101','B97','V43','G37','V48','G41','V67','S49','S31','G85','V25'].includes(p.key)?2:p.key==='M'?2:2
   const X=small?[-.15*p.length,-.27*p.length]:[-.122*p.length]
   for(let x of X)for(let s of (small?[0]:[-1,1])){
     const z=s*.59*p.w,v=deck(p,x)
     y.drum(x,v,z,1.13,.71,col.plate,8)
     for(let i=0;i<mult;i++){
       const a=z+(i-(mult-1)*.5)*.698
       y.tube([x-2.76,v+.89,a-.26],[x+2.76,v+.89,a+.26],.32,col.ring,7)
       if(!l)y.tube([x+2.66,v+.89,a+.25],[x+2.83,v+.89,a+.27],.37,col.shadow,8)
     }
   }
 }
}
function ldist(p,x,z){return Math.min(...p.tors.map(t=>Math.hypot(t.x-x,t.z-z)))}