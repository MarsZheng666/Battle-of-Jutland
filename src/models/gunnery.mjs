import {cpHood,cpTube}from './cruiser-mount.mjs'
import {gunhouse}from './gunhouse.mjs'
import {Yard,col,tint,oval,GLASS,IRON} from './yard.mjs'
import {deck,hullPoint} from './hull.mjs'
import {DEG,TAU,arc,clamp,mix}from '../sim/geo.mjs'
export function emplacement(p,t){
 const big=p.large||p.med
 const bore=.001*p.calibre,k=p.large?Math.sqrt(bore/.343):p.med?(p.key==='Minotaur'?.74:.59):bore>.12?.386:.305
 const early=p.shelter||p.key==='Invincible'||p.key==='Indefatigable'
 if(p.med){
    const twin=t.barrels===2,light=p.key==='Devonshire'
    const w=twin?7.01:light?4.75:5.28,d=twin?7.36:light?5.05:5.69,h=twin?2.84:light?2.38:2.61
    const foot=deck(p,t.x)-.043,rim=foot+(twin?.637:.441),pivot=.286*d
    return {...t,big,bore,k,w,d,h,foot,rim,pitchY:h*.462,pivot,
       length:bore*(p.key==='Minotaur'?43.7:38.6)-.22*d,separation:twin?1.063:0}
 }
 const w=big?(early?9.24:10)*k:7.1*k,d=big?(early?9.73:10.45)*k:6.8*k,h=(p.high?2.841:big?early?3.37:3.59:5.3)*k
 const foot=deck(p,t.x)-.02
 const pitchY=h*(big?.454:.59)
 const rim=t.axis!=null?Math.max(foot+.317*k,t.axis-pitchY):foot+(big?.13:.362)+(big?.953:.17)*k+t.lvl*(big?4.48:p.type==='torpedo'?1.99:3.5)*k**.6
 // Bore length includes the section inside the gunhouse. The visible
 // run here starts at the trunnion, forward of the breech.
 const length=bore*(p.preDread?32.055:p.german&&p.large?42:p.type==='torpedo'?35:p.large?38:39)
 return {...t,big,bore,k,w,d,h,foot,rim,length,pitchY,separation:t.barrels===2?(p.german?1.35:p.calibre===381?1.245:p.med?1.07:1.24):0,pivot:d*.31}
}
export function trainLimits(t,p,desired){
 if(t.cruiserHood){
    const a=Math.sign(t.z)*arc(desired)/DEG
    return {yaw:desired,fire:a>=35&&a<=145}
 }
 if(t.seventeen){
    // GN6/7. Limit each mounting to its own broadside.
    const a=Math.sign(t.z)*arc(desired)/DEG
    return {yaw:desired,fire:a>=t.low&&a<=t.high}
 }
 if(t.light&&t.bl){
    const u=Math.sign(t.z)*arc(desired)/DEG
    return {yaw:desired,fire:u>=31&&u<=147}
 }
 if(t.light){
    const rel=Math.sign(t.z)*arc(desired)/DEG
    return {yaw:desired,fire:rel>=(t.bow?3:t.front?10:42)&&rel<=(t.bow?109:t.front?130:146)}
 }
 if(t.six)return {yaw:desired,fire:Math.abs(arc(desired-t.home))<=(t.inCase?24:35)*DEG&&Math.sign(t.z)*Math.sin(desired)>.568}
 if(t.secondary)return {yaw:desired,fire:Math.abs(arc(desired-t.home))<=39*DEG&&Math.abs(Math.sin(desired))>.61}
 const a=arc(desired),dir=Math.sign(t.z),ab=Math.abs(a)
 if(dir){
   // Faulknor has four separate end guns, two abreast at each end.
   // D324 describes firing the port after gun at the port quarter.
   if((p.poop||p.key==='Faulknor')&&Math.abs(t.x)>p.length*.25){
     const mid=t.x<0?Math.PI:0
     const off=dir*(t.x<0?-1:1)*arc(a-mid)
     return {yaw:a,fire:off>=-6*DEG&&off<138*DEG}
   }
   const cross=dir*a<0
   const wing=p.key==='Indefatigable'||p.key==='Invincible'
   const span=p.key==='Indefatigable'?21:p.key==='Invincible'?9:
        p.key==='VonDerTann'?16:p.shelter?.offset?14:0
   if(cross&&span&&Math.abs(ab-Math.PI/2)<span*DEG){
      // The two Invincible barbettes are offset by less than eight metres.
      // The muzzle alongside the neighbour loses part of the cross-deck arc.
      if(p.key==='Invincible'&&(t.name==='P'?ab>94*DEG:ab<86*DEG))return {yaw:a,fire:false}
      return {yaw:a,fire:true}
   }
   const lo=(wing?t.name==='P'?58:39:p.layout==='HEX'?41:p.large?48:31)*DEG
   const hi=(wing?t.name==='P'?143:128:p.layout==='HEX'?139:p.large?137:151)*DEG
   return {yaw:dir*clamp(dir*a,lo,hi),fire:dir*a>=lo&&dir*a<=hi}
 }
 if(p.shelter&&!p.shelter.offset&&t.name==='X'){
    // The rear gunhouse of the flying deck screens the innermost
    // barrel before the other one reaches the forward stop.
    const stop=(p.key==='StVincent'?48.22:46.96)*DEG
    return {yaw:(a>=0?1:-1)*clamp(ab,stop,151*DEG),fire:ab>=stop&&ab<=151*DEG}
 }
 if((p.large||p.med)&&(Math.abs(t.x)<p.length*.175||t.name==='Q'||t.name==='T'||p.key==='Agincourt'&&t.name==='E')){
   const [near,far]=({Konig:[39,141],IronDuke:[48,142],Tiger:[36,141]})[p.key]||[38,142]
   return {yaw:(a>=0?1:-1)*clamp(ab,near*DEG,far*DEG),fire:ab>=near*DEG&&ab<=far*DEG}
 }
 if(!p.large&&!p.med&&Math.abs(t.x)<p.length*.244){
   const bearing=clamp(ab,39*DEG,141*DEG)
   return {yaw:(a>=0?1:-1)*bearing,fire:ab>=39*DEG&&ab<=141*DEG}
 }
 const angle=t.aft?Math.PI:0,max=(p.key==='Konig'&&t.aft?124:p.large?t.lvl?p.key==='Konig'?124:p.key==='Colossus'?121:p.german?130:138:150:137)*DEG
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
 if(p.med)return cpHood(y,t)
 const {k,w,d,h,big}=t,l=y.level
 const facets=p.german&&big?[[.53,.25],[.395,.464],[.22,.50],[-.38,.50],[-.58,.333],[-.58,-.333],[-.38,-.5],[.22,-.50],[.395,-.464],[.53,-.25]]:
 big?[[.515,.31],[.28,.469],[-.12,.505],[-.47,.463],[-.61,.265],[-.61,-.265],[-.47,-.463],[-.12,-.505],[.28,-.469],[.515,-.31]]:
 [[.47,.42],[.315,.50],[-.415,.50],[-.47,.415],[-.47,-.415],[-.415,-.50],[.315,-.50],[.47,-.42]]
 const ring=(v,r,off,slant)=>facets.map(([x,z])=>[(x*r+off)*d,h*(v-Math.max(0,x-.16)*slant),z*w*r])
 const paint=p.german?0x758188:0x657279,top=p.german?0x434d54:0x5b6366
 const a=ring(0,.973,0,0),b=ring(.13,1,0,0),c=ring(.87,.946,-.024,.15),e=ring(1,p.german?.78:.87,-.048,.1)
 if(l>=2){y.band(a,c,paint);y.close(c,top);return}
 if(p.large)return gunhouse(y,p,t,paint)
 y.close(a,col.shadow,false);y.band(a,b,tint(paint,.76));y.band(b,c,paint);y.band(c,e,tint(paint,1.08));y.close(e,top)
 if(!big){
   y.block(-.44*d,.29*h,0,.23*k,w*.73,.61*h,col.shadow,.4)
   return
 }
 if(!l){
   y.drum(-1.55*k,h-.025,0,.694*k,.139*k,col.plate,12,.646*k,col.ring)
   for(let s of [-1,1])y.block(.03*d,h-.06*k,s*w*.26,1.191*k,.85*k,.364*k,paint,.55,.781,top)
 }
}
function barrelBank(y,p,t){
 if(p.med)return cpTube(y,t,t.pivot)
 const {bore,k,big,separation,length,pivot,d}=t,l=y.level
 const n=[p.large?20:12,8,6,4][l],r=bore*(big?1.66:1.34)
 for(let s of (t.barrels===2?[-1,1]:[0])){
   const z=separation*s,tip=length
   const shaft=(a,b)=>[a,0,z]
   if(l>=2){y.tube(shaft(.24*k),shaft(tip),r*1.13,col.gun,n,r*.57);continue}
   const sleeve=(a,b,r0,r1,c)=>y.tube(shaft(a),shaft(b),r0*r,c,n,r1*r,false)
   if(p.large)sleeve(.264*k,d*.29,1.108,1.135,col.ring)
   else {
      sleeve(.25*k,d*.241,1.57,1.21,col.shadow)
      sleeve(d*.204,d*.303,1.45,1.132,col.plate)
   }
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
export function addAt(y,part,x,y0,z,yaw=0,tilt=0){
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
   y.part('mount',{name:t.name});fixedBarbette(y,p,t)
   turretShell(h,p,t);barrelBank(bar,p,t)
   if(!dynamic){
     addAt(y,h,t.x,t.rim,t.z,t.home)
     addAt(y,bar,t.x+Math.cos(t.home)*t.pivot,t.rim+t.pitchY,t.z+Math.sin(t.home)*t.pivot,t.home,.027)
     return t
   }
   // The vertex shader indexes each gun tube separately for recoil. The
     // two members of a twin mounting need not discharge in the same salvo.
     if(t.index>=0&&t.index<8)bar.tag.fill(10+t.index)
     return {...t,shell:h.geo(),barrelsGeometry:bar.geo()}
 })
}


function trainableTubes(b,rack){
 const {length:L,diameter:dia,mult}=rack,l=b.level
 const x=L*.5,r=dia*.598,n=l?7:12
 // Twin or single tube frames, breech closures, collars, firing manifold,
 // trainer's seat and the guide spindle on the foundation pivot.
 b.block(-.15,-.13,0,L*.57,.78*mult,.244,col.plate,.13,.94,col.gun)
 for(let i=0;i<mult;i++){
    const z=(i-(mult-1)*.5)*.778
    const axis=u=>[x*u,.281,z]
    b.tube(axis(-.93),axis(.989),r,col.plate,n,r*.958)
    b.tube(axis(-1),axis(-.928),r*1.158,col.ring,n)
    b.tube(axis(.957),axis(1.01),r*1.106,col.gun,n)
    b.tube(axis(1.01),axis(1.016),r*.844,col.black,n)
    if(l)continue
    for(const u of [-.82,-.471,-.039,.51,.77])b.tube(axis(u),axis(u+.038),r*1.106,col.bolt,n)
    b.tube(axis(-1.016),axis(-.99),r*.861,col.bolt,n)
    b.tube([-.5,.61,z],[1.3,.61,z],.065,col.ring,6)
 }
 if(l<2){
    b.block(-.53,.516,0,.34,.81,.237,col.gun,.31)
    b.tube([-.52,.583,0],[-.52,1.158,0],.086,col.gun,7)
    b.tube([-.82,1.144,0],[-.217,1.144,0],.071,col.ring,6)
    b.drum(-1.13,.67,0,.24,.135,col.boat,7)
 }
}
export function torpedoTubes(y,p,dynamic){
 if(y.level>2)return []
 return p.banks.map(bank=>{
   const {x,z,mult,number,home}=bank
   const b=new Yard(y.level),v=deck(p,x)
   y.part('tubeBank',{x,z,mult,number})
   y.drum(x,v-.07,z,bank.fixed?.37:.835,.441,col.ring,y.level?8:13,bank.fixed?.332:.69)
   y.drum(x,v+.37,z,bank.fixed?.37:.973,.184,col.gun,y.level?8:13)
   trainableTubes(b,bank)
   if(!dynamic||bank.fixed){addAt(y,b,x,v+.66,z,home);return {...bank,attached:true}}
   return {...bank,height:v+.66,shell:b.geo()}
 })
}
