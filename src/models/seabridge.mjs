// Forward and after armoured command positions and action bridges on
// German capital ships. Source GN and the corresponding photo catalogue.
// Horizontal offsets are inferred. The detachable wheelhouse face is
// shown lowered in action. Open nav wings carry a Pelorus at either end.
import {col,tint,oval,GLASS}from './yard.mjs'
import {mainDeck,directorHouse}from './predreadnought.mjs'
import {deck}from './hull.mjs'
import {TAU,DEG}from '../sim/geo.mjs'
import {flat,walkway,ringBuoy,gangway,louvres,vent,chests,skylight}from './deckwork.mjs'
import {watch,highBridge}from './watch.mjs'
const sides=[-1,1],grey=0x7f898c,light=0x929b9a,slate=0x637177
function shell(y,x,z,a,b,base,top,shade,f=1,crown=shade,n=20){
 const rim=oval(x,top,z,a*f,b*f,n)
 y.band(oval(x,base,z,a,b,n),rim,shade,true)
 y.close(rim,crown)
 return rim
}
// Paired telescopes on an optical base. Two ten-foot units were carried
// inside each turret of the Derfflinger class. This fitting is the separate
// director on the conning tower, not an exposed turret rangefinder.
function stereoscope(y,x,b,z,s,k=1){
 const v=b+.922*k
 const P=(u,t,w)=>[x+s*u*k,v+t*k,z+w*k]
 y.drum(x,b,z,.874*k,.369*k,col.ring,14,.726*k)
 y.drum(x,b+.32*k,z,.903*k,.969*k,grey,14,.82*k,col.gun)
 y.tube(P(0,0,-1.578),P(0,0,1.578),.298*k,light,10)
 for(const j of sides){
   y.block(x,v-.322*k,z+j*1.524*k,.805*k,.419*k,.693*k,grey,.54,.977,col.plate)
   y.tube(P(.325,0,1.524*j),P(.484,0,1.524*j),.214*k,col.ring,8)
   if(!y.level){
      y.tube(P(.455,0,1.524*j),P(.493,0,1.524*j),.151*k,col.glass,9,.153*k,true,GLASS)
      y.tube(P(0,0,.899*j),P(0,0,.963*j),.335*k,col.bolt,9)
   }
 }
}
// Elliptical armour, recessed sight line and bolted overhanging cap.
function armoured(y,x,v,h,w,s=1){
 const z=0,a=.818*w,n=y.level?14:32
 const top=(r,t,wide,c,f=wide,cap=c)=>shell(y,x,0,a*wide,w*wide,r,t,c,f/wide,cap,n)
 top(v-.142,h-.831,.91,slate,1)
 top(h-.831,h-.661,1.014,col.plate,1.02)
 top(h-.66,h-.452,.977,col.glass)
 top(h-.458,h-.15,1.015,grey,1.009)
 top(h-.161,h,1.036,light,.966,col.gun)
 if(y.level>1)return
 for(let j=0;j<n;j++){
   const u=TAU*j/n,ux=Math.cos(u)*a,uz=Math.sin(u)*w
   if(!(j%2)){
     const a=[x+ux,h-.685,uz]
     y.tube(a,[a[0],h-.413,a[2]],.126,grey,6)
   }
   if(!y.level)y.tube([x+ux*.906,h-.012,uz*.906],[x+ux*.906,h+.055,uz*.906],.074,col.bolt,5)
 }
 stereoscope(y,x+.192*s,h,0,s,s<0?.856:1)
 if(!y.level){
    for(const j of sides){
      const z=w*.701*j
      y.drum(x-.137,h,z,.241,.628,col.plate,10,.195,col.gun)
      y.drum(x-.137,h+.581,z,.253,.226,col.bolt,10,.173)
      y.tube([x-.137,h+.663,z],[x+.149*s,h+.663,z],.104,col.glass,7)
    }
 }
}
function sight(y,x,v,z,j){
 y.drum(x,v,z,.34,.17,col.plate,9,.31)
 y.drum(x,v+.14,z,.197,1.03,0x635340,8,.131,col.ring)
 y.drum(x,v+1.12,z,.302,.166,col.brass,10,.246,0x8d9394)
 y.tube([x-.31,v+1.34,z],[x+.257,v+1.38,z],.054,col.plate,6)
 y.tube([x,v+.051,z+j*.498],[x,v+.852,z+j*.55],.088,col.bolt,6)
 y.block(x,v+.819,z+j*.564,.224,.347,.329,col.ring)
 y.block(x+.041,v+.891,z+j*.712,.18,.062,.217,j===1?0x507669:0x893f38)
}
// Wrap-around splash screen on the fore side of the conning tower.
// GN p.51, Moltke. The upper panels can be shipped or removed. The
// lower part of this screen remains standing.
function wheel(y,x,h,w,c){
 const start=h-2.941
 const at=(i,r,u)=>[x+(w*.818+r)*Math.cos(i*DEG),start+u,(w+r)*Math.sin(i*DEG)]
 for(let j=-106;j<=106;j+=10){
   const a=at(j,1.273,0),b=at(j+10,1.273,0)
   y.face(at(j,.16,-.029),a,b,at(j+10,.16,-.029),col.deck,0,true)
   y.face(a,at(j,1.273,.999),at(j+10,1.273,.999),b,c)
   y.face(a,at(j,1.261,.999),at(j+10,1.261,.999),b,col.plate,0,true)
   if(y.level<2){
     y.cable(at(j,1.299,1.029),at(j+10,1.299,1.029),.055,col.bolt)
     y.tube(at(j,.073,-1.139),a,.072,col.ring,5)
     if(!y.level)y.tube(a,at(j,1.296,1.035),.043,col.bolt,5)
   }
 }
}

function forward(y,p,{windows,ladder}){
 const {x,v,w,ct,d,r,h,base}=highBridge(p),l=y.level
 const pole=p.masts[0][0],flag=p.mod.includes('flagship')
 const wing=p.layout==='HEX',narrow=p.key==='Seydlitz'||p.key==='Konig',old=p.calibre===280&&p.stacks===3
 const fore=ct+r*.659,aft=pole-(wing?1.195:1.756),half=wing?3.45:5.173
 const shelter=base+(old?2.382:2.315)
 // The shelter deck has narrow returns aft. Keep clear of the forward
 // wing barbettes. The protected tube continues through the hull.
 const frame=[[fore,r*.482],[ct-.318,half*.901],[x,half],[pole+.9,half],[aft,half*.445]]
 flat(y,frame,Math.min(base,deck(p,pole))-.135,shelter-Math.min(base,deck(p,pole)),slate)
 flat(y,frame.map(([a,b])=>[a,b+.211]),shelter-.144,.223,col.bolt)
 const cabin=[ [x+.21,2.36],[x-.63,3.62],[pole+.07,3.747],[aft-.334,2.576] ]
 const b=shelter+.084,mid=v-(flag?3.054:2.933)
 flat(y,cabin,b-.021,mid-b,grey,col.gun)
 const span=old?4.99:5.54
 flat(y,[[ct-.34,2.789],[x+.076,span-.43],[pole+.99,span],[aft-.406,span-.714]],mid-.141,.273,light)
 const nav=[[x+d,w*.33],[x+d*.653,w*.722],[x+.065,w*.922],[x-.659,w],[pole+.711,w-.173],[aft-.069,w*.61]]
 // Protected foundation, chart room and lookouts.
 armoured(y,ct,base-.133,h,r)
 if(p.preDread)directorHouse(y,p,ct,h,r)
 if(!narrow&&p.key!=='Helgoland'&&p.key!=='VonDerTann')wheel(y,ct,h,r,light)
 const navCabin=(flag?7.195:6.38),offset=x-(flag?2.12:1.91)
 y.block(offset,mid+.12,0,3.801,navCabin,v-mid-.21,grey,.44,.933,slate)
 windows(y,p,offset,v-1.377,0,3.818,navCabin,.822)
 flat(y,nav,v-.206,.206,col.ring)
 if(l>=2)return
 const backHalf=flag?2.316:1.967
 y.block(pole-.214,v,0,2.773,backHalf*2,1.468,grey,.51,1,col.ring)
 windows(y,p,pole-.214,v+1.442,0,2.778,backHalf*2,.617)
 y.block(pole-.214,v+2.058,0,3.047,backHalf*2+.347,.194,col.bolt,.4,1,col.plate)
 if(!l){
   walkway(y,pole-.214,v+2.269,0,2.911,backHalf*2+.31,.733)
   ladder(y,aft+.293,b,-2.603,v)
   y.drum(x-.896,v,0,.271,1.239,col.ring,10,.23)
   y.drum(x-.896,v+1.228,0,.56,.29,0x76614b,12,.392,col.brass)
   // Bearing repeaters and canvas lashings.
   for(let j=0;j<16;j++){
     const a=TAU*j/16
     y.drum(x-.896+.33*Math.cos(a),v+1.513,.33*Math.sin(a),.023,.029,col.ring,4)
   }
 }
 const frontFace=nav.map(([a,b])=>[a,v,b])
 const rim=[...frontFace.slice(0,2).reverse(),...frontFace.slice(0,2).map(([a,b,c])=>[a,b,-c])]
 y.rail(rim,1.038,1.31,.046,true)
 for(const s of sides){
   const edge=frontFace.slice(1).map(([a,b,c])=>[a,b,s*c])
   edge.push([aft-.066,v,s*2.42])
   y.rail(edge,1.015,1.37,.042,true)
   for(let j=0;j<4;j++){
      const a=edge[j],b=edge[j+1]
      const anchor=[Math.min(a[0],x+.27),mid+.114,s*(span-.89)]
      y.tube(anchor,[a[0],a[1]-.05,a[2]],.121,col.plate,6)
      if(!l){
         y.tube(anchor,[b[0],b[1]-.085,b[2]],.089,slate,5)
         y.tube(a,[a[0],a[1]+1.051,a[2]],.045,col.plate,5)
      }
   }
   sight(y,x-.914,v,s*(w-1.016),s)
   y.rail([[x+1.31,mid+.149,s*4.036],[x+.09,mid+.148,s*(span-.432)],[pole+.915,mid+.145,s*(span-.094)],[aft-.293,mid+.151,s*(span-.714)]],.961,1.22,.047)
   if(!l){
     const origin=pole+1.986
     gangway(y,pole+.361,b,(half-.692)*s,mid-b,1.585,.67)
     ringBuoy(y,origin,mid+1.024,s*(span-.31))
     for(let j=0;j<3;j++){
       const u=x-.55+j*1.013
       y.tube([u,base+1.371,s*(half-.482)],[u,base+1.371,s*(half+.041)],.183,col.plate,8)
       y.tube([u,base+1.371,s*(half+.04)],[u,base+1.371,s*(half+.079)],.137,col.glass,9,.137,true,GLASS)
     }
     louvres(y,origin,b+.52,s*3.73,1.72,.981,s)
     chests(y,pole+.348,b,s*(wing?3.496:4.43),s)
     const sig=[x-.704,v+1.643,s*(w-.311)]
     y.tube([sig[0],v,sig[2]],sig,.047,col.ring,6)
     y.drum(sig[0],sig[1],sig[2],.094,.186,col.bolt,8)
   }
 }
}
function after(y,p,{windows,ladder}){
 const pole=p.masts[1][0],x=pole+.941,v=deck(p,pole),n=p.layout==='HEX'
 const flag=p.mod.includes('flagship'),old=p.stacks===3&&p.calibre===280
 const big=p.key==='Kaiser'||p.key==='Konig'||p.key==='Lutzow'||p.key==='Derfflinger'
 const w=n?3.352:big?4.578:4.031,upper=v+(old?6.83:5.88)
 const forward=x+(n?2.79:4.11),last=x-(n?4.63:big?4.379:5.18),cut=x-1.622
 const casing=[[forward,2.142],[x+1.4,w],[cut,w],[last,2.411]]
 const length=flag?6.545:6.287,b=v+2.391
 flat(y,casing,v-.552,2.84,slate)
 flat(y,casing.map(([u,w])=>[u,w+.138]),b-.106,.224,light)
 armoured(y,pole-.669,b-.11,upper,big?2.558:2.41,-1)
 y.block(x+.53,b,0,length*.44,w*1.521,upper-b-.791,grey,.41,.99,col.gun)
 windows(y,p,x+.53,upper-1.942,0,length*.447,w*1.561,.623)
 y.block(x+.53,upper-.791,0,length*.51,w*1.698,.186,col.bolt,.41,1,col.plate)
 if(y.level>1)return
 for(const s of sides){
    y.rail([[last+.067,b+.119,s*2.314],[cut,b+.119,s*w],[x+1.462,b+.119,s*w],[forward-.121,b+.119,s*2.114]],.92,1.69,.037)
    y.rail([[pole+.358,upper-.601,s*(w*.811)],[x+1.349,upper-.601,s*(w*.811)],[x+2.086,upper-.601,s*(w*.562)]],.851,1.189,.034,true)
    louvres(y,x,v+.517,w*s,2.31,1.183,s)
    if(!y.level)ringBuoy(y,x-.18,b+.81,(w+.176)*s,.881)
 }
 if(!y.level)ladder(y,forward-.115,v,.781,b)
}

export function davitPost(p,s){
 const front=p.stacksPlan[0][0],rear=p.stacksPlan.at(-1)[0]
 // GN pp 10–11, 14–15, 18–19, 22–23, 42, 46, 50, 54.
 const side=s<0,kaiser=p.key==='Kaiser',vdt=p.key==='VonDerTann'
 const x=kaiser?(side?front+.157:rear-4.136):p.key==='Nassau'?.29:p.key==='Helgoland'?rear-4.326:p.key==='Konig'?rear+1.93:rear
 const z=({Kaiser:5.337,Helgoland:1.798,Nassau:5.463,Moltke:4.637,Seydlitz:4.789,VonDerTann:4.527,Konig:5.211})[p.key]||5.348
 const length=kaiser?side?-12.14:13.37:vdt?11.19:p.key==='Moltke'||p.key==='Seydlitz'?side?11.15:-10.21:p.key==='Nassau'?7.92:p.calibre===280&&p.stacks===3?9.81:12.281
 return {x,z:z*s,length}
}
function derricks(y,p,s){
 const {x,z,length}=davitPost(p,s)
 const port=s<0,base=deck(p,x)
 const pd=p.stacks===3&&p.calibre===280
 const mid=p.layout==='HEX'||p.key==='Kaiser'
 const top=base+(pd?11.3:p.key==='Nassau'?9.17:mid?10.62:10.056)
 const reach=top-(pd?1.28:.191),dx=length
 const foot=base+1.48
 const stump=top-1.5
 const q=(h,r=0,a=0)=>[x+r,h,z+a*s]
 const end=q(reach,dx,mid?.86:1.224)
 y.part('davit',{s,x,z})
 y.drum(x,base-.206,z,.766,1.36,slate,12,.673,col.plate)
 y.drum(x,base+1.053,z,pd?.512:.423,top-base-.957,light,12,pd?.458:.312)
 if(p.key==='Helgoland'&&port)y.tube(q(top-.43),[x,top-.43,-z],.18,col.plate,7)
 if(pd||p.key==='Nassau'){
    const arm=(f,a=0)=>[x+dx*(f-Math.sin(Math.PI*f)*.313),foot+(reach-foot)*(1-(1-f)**2)+a,z+s*f*.86]
    for(let j=0;j<12;j++){
      y.tube(arm(j/12),arm(j/12+1/12),.286,grey,7,.284)
      if(!y.level&&j>2){
         y.cable(arm(j/12,.671),arm((j+1)/12,.66),.046,col.plate)
         y.cable(arm(j/12,.671),arm(j/12),.05)
      }
    }
    end[2]=z+.86*s
 }else{
    y.tube(q(foot+.843),end,.294,grey,9,.156)
    y.tube(q(foot+.791),q(foot+.884,.322*Math.sign(dx)),.334,col.plate,9)
    y.cable(q(top),end,.061)
    y.cable(q(top-.533),end,.037,col.cable,.143)
 }
 for(const h of [base+1.246,foot+.918,stump,top-.151])y.drum(x,h,z,h<top-2?.557:.474,.154,col.ring,10)
 y.cable(end,[end[0],end[1]-2.984,end[2]],.039)
 y.tube([end[0],end[1]-.094,end[2]-.201],[end[0],end[1]-.094,end[2]+.201],.178,col.ring,8)
 if(y.level)return
 for(let j=0;j<7;j++){
   const loop=t=>[end[0],end[1]-3.154+.184*Math.cos(t*DEG),end[2]+.184*Math.sin(t*DEG)]
   y.tube(loop(j*40),loop((j+1)*40),.038,col.bolt,4)
 }
 const offset=Math.sign(dx)
 for(let j=1;j<9;j++){
    const h=base+2+j*.762
    y.tube(q(h,-.435*offset,-.306),q(h,-.435*offset,.306),.045,slate,5)
 }
 for(const a of [-1,1]){
    y.tube(q(base+2.45,-.454*offset,.276*a),q(stump,-.454*offset,.276*a),.047,col.plate,5)
    y.cable(q(stump-.65),q(base+.26,-1.663*offset,(p.key==='Helgoland'?.393:.983)*a),.043,col.plate)
 }
}
// Uptakes, air trunks, skylights and the boat supports left empty when
// anticipating action. Centreline width leaves the waist open to the
// echelon guns. Aftermarket platforms and aircraft are intentionally absent.
function casing(y,p,fp,i){
 const [x,d,w]=fp,base=deck(p,x)
 const hex=p.layout==='HEX',wing=p.layout==='AEFXY'||p.key==='VonDerTann',tight=hex||wing
 const beam=hex?5.91:wing?w+1.26:w+4.41
 const extra=hex?1.91:p.key==='Konig'&&!i?.81:3.04
 const h=hex?1.34:wing?1.437:1.893,roof=base+h
 const len=d+extra
 y.part('uptake',{i})
 y.block(x,base-.41,0,len,beam,h+.369,slate,.432,.963,col.gun)
 y.block(x,roof-.051,0,len+.24,beam+.091,.151,col.bolt,.421,1,grey)
 if(y.level>1)return
 for(const s of sides){
    const z=beam*s*.498
    louvres(y,x,base+.291,z,d*.621,h-.421,s,.923)
    if(!tight){
       const a=x+len*.21,b=s*(w*.5+.866),v=roof+.134
       vent(y,a,v,b,.81,s)
       vent(y,a-2.21,v,b,.793,s)
       if(!y.level){
         const edge=[[x+len*.287,roof+.123,z],[x-len*.249,roof+.123,z],[x-len*.455,roof+.123,z*.814]]
         y.rail(edge,.853,1.37,.027)
       }
    }
 }
}
function chocks(y,p,s){
 if(y.level>1)return
 const key=p.key
 const clear=key==='Derfflinger'||key==='Lutzow'
 const places=p.preDread?[1.163]:clear?[14.7,.34,-13.816]:key==='Nassau'||key==='Helgoland'?[.21]:key==='Konig'?[15.371,-16.431]:key==='Kaiser'?[26.71,-25.318]:p.stacks===3?[3.844,-8.742]:[p.masts[0][0]-2.586,p.masts[1][0]+2.076]
 const z=s*p.w*(clear?.596:.647)
 for(const [idx,x]of places.entries()){
    const v=p.preDread?p.side+2.871:deck(p,x),size=p.layout==='HEX'?8.76:10.797
    const gap=p.tors.some(g=>Math.abs(g.x-x)<size*.55+7.38&&Math.abs(g.z-z)<7.82)
    if(gap)continue
    y.part('chocks',{x,z})
    for(const d of sides){
       const u=x+size*.29*d,b=p.preDread?v:deck(p,u)
       const be=idx%2?.878:1
       for(const j of sides)y.tube([u,b,z+j*1.21],[u,v+1.235,z+j*.873],.101,col.plate,6)
       y.block(u,v+1.15,z,.388,2.682,.288,grey,.316,.933,col.gun)
       y.tube([u,v+1.31,z-.11],[u,v+1.866,z+1.109],.081,slate,6)
       y.tube([u,v+1.31,z+.11],[u,v+1.866,z-1.109],.081,slate,6)
       if(!p.preDread&&(!clear||idx===1)){
          const edge=z+s*(1.224+be)
          y.drum(u,b-.077,edge,.186,2.088,col.bolt,8,.141)
          const curve=j=>[u,v+2.008+Math.sin(j*.256)*1.548,edge-s*(1-Math.cos(j*.256))*1.71]
          for(let j=0;j<7;j++)y.tube(curve(j),curve(j+1),.142,grey,7,.131)
          y.cable(curve(7),[u,v+1.719,z+s*.187],.042)
       }
    }
    if(!y.level){
      const centre=x+(idx%2?.31:-.64)
      skylight(y,centre,v,z-.286*s,.871)
      if(clear)chests(y,centre+1.951,v,z-s*.377,s)
    }
 }
}
export function seabridge(y,p,tools){
 if(p.preDread){mainDeck(y,p);y.part('bridge')}
 forward(y,p,tools)
 y.part('afterBridge')
 after(y,p,tools)
 p.stacksPlan.forEach((fp,i)=>casing(y,p,fp,i))
 if(y.level<2)for(const s of sides){
   derricks(y,p,s)
   chocks(y,p,s)
   if(p.preDread)tools.boat(y,1.163,p.side+4.677,s*7.182,10.364,col.bolt,s<0)
 }
 return watch(p)
}
