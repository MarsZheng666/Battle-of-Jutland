import {armourWidth}from '../../data/dreadnoughts.mjs'
import {propulsion}from './propulsion.mjs'
import {oval,chamfer,col,tint,WOOD,GLASS,IRON,NET,WATER} from './yard.mjs'
import {mix,clamp,smooth,seed,TAU} from '../sim/geo.mjs'
// Half-breadth coefficients at waterline stations. Fore-and-aft asymmetric curves.
const stations=[-1,-.99,-.97,-.935,-.88,-.8,-.7,-.6,-.48,-.35,-.18,0,.17,.33,.48,.6,.72,.82,.91,.97,1]
const shapes={
 BB:[.019,.135,.238,.357,.491,.62,.753,.854,.936,.987,1,1,.998,.968,.895,.792,.642,.441,.22,.084,.006],
 BC:[.012,.105,.196,.297,.43,.57,.709,.829,.918,.975,1,1,.996,.952,.851,.729,.543,.346,.155,.05,.005],
 CA:[.016,.12,.224,.33,.46,.58,.727,.837,.922,.977,1,1,.998,.963,.875,.769,.604,.41,.195,.072,.009],
 CL:[.025,.144,.238,.331,.448,.591,.732,.845,.931,.98,1,1,.995,.956,.854,.726,.546,.351,.162,.056,.01],
 DD:[.04,.168,.285,.382,.521,.658,.8,.905,.96,.991,1,1,.99,.928,.817,.666,.49,.332,.148,.053,.01]
}
function width(plan,x){
 const t=clamp(x/plan.h,-1,1),v=shapes[plan.type==='torpedo'?'DD':plan.large?(plan.beam/plan.length<.141?'BC':'BB'):plan.med?'CA':'CL']
 let i=0;while(stations[i+1]<t&&i<stations.length-2)i++
 const u=(t-stations[i])/(stations[i+1]-stations[i])
 return plan.w*mix(v[i],v[i+1],u)
}
export function sheer(p,t){
 if(p.high){
    const flush=p.raise===0
    // On the flush-decked Derfflinger the long rise starts abaft the
    // bridge. Seydlitz has a second, abrupt break before the last turret.
    const f=flush?.546*smooth(-.55,.29,t)+.454*smooth(.31,1,t):smooth(.43,1,t)
    return f*p.high.foreRise+(p.key==='Seydlitz'?(t*p.h< -51.56?1:0):smooth(-.39,-1,t))*p.high.afterRise
 }
 const up=p.large?1.45:p.med?1:.82
 const levelDeck=p.raise===0
 return up*(Math.pow(clamp((t-.57)/.43),2.1)+(levelDeck?.99*smooth(-.35,1,t):.29*smooth(-.67,-1,t)))
}
export function deck(p,x){
 const poop=p.poop&&x>=p.length*p.poop[0]&&x<=p.length*p.poop[1]
 return p.side+(x>=p.step?p.raise:poop?1.87:0)+sheer(p,x/p.h)
}
export function hullPoint(p,x,y,s){
 const t=x/p.h,b=width(p,x)
 const z=b*(1+(.08*smooth(.35,1,t)-.015)*smooth(.5,p.top,y))
 return [x,y,s*(p.recess&&y>p.side+.083?armourWidth(p.recess,x,z):z)]
}
function hullShell(y,p){
 const low=y.level>1,far=y.level>2,w=p.w,tall=p.draught
 const dark=p.type==='torpedo'&&p.german
 const blue=dark?(['V1','G7','S13','V189'].includes(p.key)?0x273238:0x404d55):p.german?0x6c787d:0x5a686f
 const farBlue=dark?blue:p.german?0x646e72:0x495660
 const base=low?farBlue:blue,bl=tint(base,.87)
 const list=far?[-1,-.947,-.8,-.56,-.24,0,.35,.61,.79,1]:y.level===2?[...stations]:stations.flatMap((t,i)=>i?[mix(stations[i-1],t,.5),t]:[t])
 if(!low&&p.recess)for(const [x]of p.recess)list.push(x/p.h)
 if(p.key==='Seydlitz')list.push(-51.56/p.h-.00012,-51.56/p.h+.00012)
 if(p.poop)for(const x of p.poop)list.push(2*x-.00012,2*x+.00012)
 if(p.raise&&Math.abs(p.step)<p.h){list.push(p.step/p.h-.00012,p.step/p.h+.00012);list.sort((a,b)=>a-b)}
 const forms=list.map(t=>{
    const x=t*p.h,h=deck(p,x),b=width(p,x),f=smooth(.66,1,t),a=smooth(-.55,-1,t)
    const upper=hullPoint(p,x,h,1)[2],r=p.type==='torpedo'?.016:.009
    const keelX=x-p.h*f*.05+p.h*a*.17
    const wl=x+p.h*f*(p.large&&p.german?.007:-r)+p.h*a*.037
    const upperwl=x+p.h*f*(p.large&&p.german?.004:-r*.72)+p.h*a*.026
    const sternLift=smooth(-.68,-1,t)*.41
    const sections=far?[[wl,-2,b*.94,bl],[x,h,upper,base]]:low?
     [[keelX,-3.8,b*.8,col.boot],[wl,.56,b,col.boot],[x,h,upper,base]]:
     [[keelX,-tall*(1-.09*f-sternLift),b*.017,col.copper],
      [keelX,-tall*(.986-.09*f-sternLift),b*.51*(1-a*.84-f*.36),col.copper],
      [mix(keelX,wl,.13),-tall*(.936-.08*f-sternLift),b*.728*(1-a*.84-f*.29),col.copper],
      [mix(keelX,wl,.26),-tall*(.8-.07*f-sternLift*.76),b*.86*(1-a*.77-f*.1),col.copper],
      [mix(keelX,wl,.62),-tall*(.56-.06*f-sternLift*.5),b*.965*(1-a*.57),col.copper],
      [mix(keelX,wl,.94),-tall*.22,b*.992*(1-a*.27),0x633831],
      [wl,-.42,b*.998,col.copper],[upperwl,.53,b,col.boot],
      [mix(upperwl,x,.25),h*.31,b*1.001,bl],
      [mix(upperwl,x,.34),h*.344,b*1.0015,tint(bl,1.12)],
      [mix(upperwl,x,.74),h*.76,mix(b,upper,.59),base],[x,h-.22,upper*.997,tint(base,1.05)],
      [x,h-.09,upper+.037,bl],[x,h,upper+.042,tint(base,1.22)]]
    if(p.recess&&!low){
       // The full beam carries the armour belt. Above its shelf the hull
       // itself steps in around the gun ports. A standing ledge remains.
       const sill=Math.min(h-.513,p.side)
       sections.splice(10,1,[x,sill-.107,b,base],[x,sill,b*1.002,col.plate],
          [x,sill+.006,upper,col.gun],[x,sill+.196,upper,bl])
    }
    return {x,h,b,upper,sections}
 })
 // Continuous loft with hard chines at changes of plate or paint. Separate rings
 // for port and starboard preserve a clean edge at the stem.
 for(let s of [-1,1]){
   for(let j=0;j<forms[0].sections.length-1;j++){
     let last
     for(const f of forms){
       const a=f.sections[j],b=f.sections[j+1]
       const bi=y.vertex([a[0],a[1],s*a[2]],b[3],IRON)
       const ti=y.vertex([b[0],b[1],s*b[2]],b[3],IRON)
       if(last!=null){
        if(s>0)y.index.push(last,bi,ti,last,ti,last+1)
        else y.index.push(last,ti,bi,last,last+1,ti)
       }
       last=bi
     }
   }
   for(let i=1;i<forms.length;i++){
    const a=forms[i-1],b=forms[i]
    const inner=(f,u)=>[f.x,f.h+(1-u)*.108,s*f.upper*u]
    y.face(inner(a,1),inner(b,1),inner(b,.938),inner(a,.938),tint(base,.83),0,s<0)
    y.face(inner(a,.938),inner(b,.938),inner(b,0),inner(a,0),p.german?0x81786b:0x83796c,WOOD,s<0)
    if(!low&&s===1){
      const [x,h,w]=a.sections[0],[u,v,r]=b.sections[0]
      y.face([x,h,-w],[u,v,-r],[u,v,r],[x,h,w],col.copper)
    }
   }
 }
 for(const f of [forms[0],forms.at(-1)]){
   for(let i=1;i<f.sections.length;i++){
     const [x,h,w]=f.sections[i-1],[u,v,r,c]=f.sections[i]
     y.face([x,h,-w],[u,v,-r],[u,v,r],[x,h,w],c,0,f.x<0)
   }
 }
 if(!low)for(let s of [-1,1]){
    const edge=forms.filter(f=>Math.abs(f.x/p.h)<.99).map(f=>[f.x,f.h+.03,s*f.upper])
    // Gaps for gun sponsons and trainable above-water torpedo batteries.
    y.part('rails')
    for(let j=0;j<edge.length-1;j++){
       const l=edge[j][0],h=edge[j+1][0]
       const nearby=(u,d)=>u>=l-d&&u<h+d
       if(p.banks.some(g=>nearby(g.x,3.98))||p.tors.some(g=>g.z*s>0&&nearby(g.x,p.large?6.779:p.med?4.66:1.9)))continue
       y.rail([edge[j],edge[j+1]],p.key==='Nassau'&&h>32?.382:p.large?1.07:.921,2.31,y.level?.073:.041)
    }
 }
}
function sideDetail(y,p){
 const spacing=p.large?2.17:p.med?2.31:2.72
 const radius=p.large?.187:.151
 for(let s of [-1,1]){
   for(let j=0,x=-p.h*.89;x<p.h*.855;x+=spacing,j++){
    for(let row=0;row<(p.large||p.med?2:1);row++){
     const h=deck(p,x)-1.25-row*2.55
     if(h<1.8||Math.abs(x)<.21*p.h&&row||row&&j%3===0||!row&&j%11===0)continue
     if(row===0&&p.second.some(d=>Math.abs(d-x)<2.4)&&p.calibre>230)continue
     if(row===0&&p.recess&&x<=p.battery.ends[0]&&x>=p.battery.ends[1])continue
     const a=hullPoint(p,x,h,s)
     const at=w=>[a[0],a[1],a[2]+s*w]
     if(!y.level)y.tube(at(-.09),at(.085),radius*1.26,col.edge,8)
     y.tube(at(y.level?-.075:.071),at(.107),radius,col.black,y.level?4:8,radius,true,GLASS)
    }
   }
   // Bow hawseholes, chased edge and stocks.
   for(let i=0;i<(p.large?2:1);i++){
     const x=p.h*(.869-i*.061),h=deck(p,x)-(p.large?2.2:1.1),u=p.large?.98:p.med?.76:.48
     const a=hullPoint(p,x,h,s)
     const end=(tx,ty,tz)=>[x+tx*u,h+ty*u,a[2]+s*u*(tz-.4*tx)]
     y.tube(end(0,0,-.45),end(0,0,.18),u*.73,col.ring,10,u*.67)
     y.tube(end(0,0,.11),end(0,0,.27),u*.5,col.black,10)
     y.tube(end(.4,.4,.42),end(-.63,-1.18,.37),.18*u,col.shadow,7)
     y.tube(end(-1.56,-.92,.4),end(.21,-1.61,.44),.204*u,col.shadow,7)
     for(let d of [-1,1])y.tube(end(-.62+.8*d,-1.21-.31*d,.39),end(-.24+.98*d,-.6-.18*d,.45),.27*u,col.ring,6,.1*u)
   }
   if((p.key==='Lion'||p.key==='QueenMary')&&y.level<2){
      // RN 1916 stowage. RMG 116756 and 116801 date the removal of the
      // nets to the repairs after Jutland. The after bank steps down.
      y.part('nets',{side:s})
      for(let j=0;j<16;j++){
        const x=76.64-j*9.76
        const side=(x,h,t=.235)=>{
          const pt=hullPoint(p,x,h,s)
          pt[2]+=s*t
          return pt
        }
        const top=j<11?6.13:4.26,foot=side(x,2.17,.184)
        const head=side(x-(j<11?7.78:8.75),top-.14,.254)
        const a=side(x+.19,top,.263),b=side(x-9.64,top,.263)
        y.tube(foot,head,.127,0x434d51,6,.106)
        y.tube(a,b,.204,0x303838,7,.204,true,NET)
        if(j===10)y.tube(b,side(x-9.57,4.26,.263),.18,col.dark,6)
        if(!y.level){
          y.tube(side(x,2.17,-.042),side(x,2.17,.33),.241,col.plate,7)
          y.tube(side(x,top-.27),side(x-9.75,top-.27),.091,col.bolt,5)
          y.cable(side(x,top,.31),foot,.031)
          y.cable(side(x+.7,top+.48),head,.026)
          for(let d=0;d<9;d+=1.75)y.tube(side(x-d,top,.26),side(x-d-.125,top,.26),.223,col.plate,7,.223,false)
        }
      }
      y.part('plating')
   }
   if(!y.level&&(p.large||p.med)){
    const path=t=>hullPoint(p,p.h*t,1.24,s)
    for(let j=0;j<22;j++){
      const a=path(-.73+j*.065),b=path(-.73+(j+1)*.065)
      y.tube(a,b,.066,col.plate,4,.065,false)
    }
    // German capital ship net shelves and secured booms (removed from most British ships).
    const booms=({Konig:13,Kaiser:13,Nassau:11,Helgoland:12,Seydlitz:14,VonDerTann:12,Derfflinger:15,Lutzow:15,Moltke:13})[p.key]||0
    if(p.german&&p.large)for(let j=0;j<booms;j++){
      const x=(j-(booms-1)*.5)*9.997
      const outer=(d,h)=>{const u=hullPoint(p,x+d,h,s);u[2]+=s*.18;return u}
      const a=outer(0,1.6),b=outer(-6.75,4.22)
      y.tube(a,b,.114,col.plate,5)
      y.tube(outer(.12,4.28),outer(-10.02,4.28),.192,col.ring,6)
      y.cable(outer(0,4.22),a,.035)
    }
   }
 }
}
function deckGear(y,p){
 const h=p.h,b=p.w,d=p.draught,small=p.type==='torpedo',s=small?.53:p.large?1:.76
 for(let a of [-1,1]){
   // Capstans, mooring bitts and chain runs. Proportions vary with bow fullness.
   const at=(u,k=0)=>[u*h,deck(p,u*h)+.17,k*a]
   const lane=x=>p.key==='Invincible'&&(a>0?x<4&&x>-25:x>-4&&x<18)
   let last=at(.755,.14*b)
   for(let j=0;j<=7;j++){
     const u=.755+.016*j
     const q=at(u,(.14+j*.008)*b)
     if(j)y.tube(last,q,.166*s,col.ring,7)
     if(!y.level)for(let m=0;m<4;m++){
       const t=at(u+.0037*m,(.14+(j+m/4)*.008)*b)
       y.block(t[0],t[1],t[2],.27*s,.23*s,.18*s,m%2?col.plate:col.ring,.7)
     }
     last=q
   }
   for(let u of [.779,.851,-.828,-.872]){
    const [x,v,z]=at(u,s*b*(u>0?.128:.18))
    const r=(Math.abs(u)<.84?.533:.38)*s
    y.drum(x,v-.18,z,r*1.18,.25*s,col.ring,9)
    y.drum(x,v,z,r*.83,.65*s,col.gun,10,r)
    y.drum(x,v+.6*s,z,r*1.23,.13*s,col.plate,10)
   }
   for(let u of [.856,.793,.725,.6,.31,-.43,-.61,-.721,-.796]){
     const [x,v,z]=at(u,armourWidth(p.recess,u*h,width(p,u*h))*.79)
     if(lane(x)||p.tors.some(t=>Math.hypot(t.x-x,t.z-z)<(p.large?7:p.med?4.5:1.97))||p.banks.some(g=>Math.hypot(g.x-x,g.z-z)<4.3))continue
     y.block(x,v-.16,z,1.53*s,.71*s,.17*s,col.plate)
     for(let k of [-1,1])y.drum(x+k*.37*s,v-.02,z,.18*s,.54*s,col.ring,7,.22*s)
   }
   if(!y.level)for(let i=0;i<16;i++){
     const x=(-.65+i*.08)*h,w=armourWidth(p.recess,x,width(p,x))
     if(p.tors.some(t=>Math.abs(x-t.x)<5&&t.z*a>0))continue
     const v=deck(p,x),z=w*a*.78
     if(lane(x)||p.banks.some(g=>Math.hypot(g.x-x,g.z-z)<4.91))continue
     if(i%3===2)y.block(x,v,z,2.4*s,1.12*s,.44*s,col.ring,.36,1,col.plate)
     else{
       y.drum(x,v,z,.43*s,.65*s,col.plate,8)
       y.drum(x,v+.65*s,z,.55*s,.23*s,col.ring,8,.4*s,col.bolt)
     }
   }
 }
 propulsion(y,p)
 y.part('staff')
 for(let sign of [-1,1]){
   const xpos=p.h*(sign===1?.963:-.951),v=deck(p,xpos)
   y.tube([xpos,v,0],[xpos+sign*.64*s,v+(sign>0?4.43:7.7)*s,0],.088*s,col.plate,6,.059*s)
 }
}
export function buildHull(y,p){
 y.part('hull');hullShell(y,p)
 if(y.level<2){y.part('plating');sideDetail(y,p);y.part('fittings');deckGear(y,p)}
}