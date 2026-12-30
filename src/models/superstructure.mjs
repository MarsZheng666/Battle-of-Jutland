import {boatBridge,destroyerDeck}from './destroyer-works.mjs'
import {cruiserWorks,lightTop}from './ca-deck.mjs'
import {wingWorks}from './wing-works.mjs'
import {earlyWorksDeck}from './early-works.mjs'
import {seabridge}from './seabridge.mjs'
import {leaders,leaderDeck}from './leaders.mjs'
import {poleGear,aerialHeight}from '../../data/high-seas.mjs'
import {pole}from './poles.mjs'
import {watch}from './watch.mjs'
import {dreadnought}from './dreadnought-works.mjs'
import {cats,battlecruiser}from './battlecruisers.mjs'
import {lightGear}from './illumination.mjs'
import {ranks,atlasUV,clothStation}from '../../data/colours.mjs'
import {Yard,oval,chamfer,col,tint,plus,scale,cross,norm,WOOD,GLASS,FLAG,IRON}from './yard.mjs'
import {deck,hullPoint}from './hull.mjs'
import {arc,smooth,mix,clamp,DEG,TAU,seed}from '../sim/geo.mjs'
const sides=[-1,1]
const skin=p=>p.type==='torpedo'?(p.german?0x4b585d:0x647177):p.german?0x8b9394:0x7b898c
const unit=p=>p.large?1:p.med?.855:p.type==='torpedo'?.509:.712
function ladder(y,x,a,z,b,d=1,r=.051){
 if(y.level||b<=a)return
 for(let i of sides)y.tube([x,a,z+.345*i],[x+d*.081,b,z+.345*i],r,col.plate,5)
 for(let i=a+.11;i<b;i+=.36)y.tube([x,i,z-.345],[x,i,z+.345],r*.81,col.bolt,4)
}
function windows(y,p,x,v,z,w,d,h){
 if(y.level>1)return
 const c=skin(p)
 y.block(x,v,z,w+.02,d+.02,h,col.glass,.4,1,col.black,GLASS)
 const post=(u,b)=>y.block(u,v-.03,b,.17,.19,h+.048,c,.17)
 if(!y.level){
   for(let i of sides){
     const n=Math.ceil(w*.68/.81),m=Math.ceil(d*.69/.92)
     for(let j=0;j<=n;j++)post(x+(.72*j/n-.36)*w,z+i*d*.5)
     for(let j=0;j<=m;j++)post(x+w*i*.5,z+(.72*j/m-.36)*d)
   }
 }
}
function finder(y,p,x,v,z,k,w=5){
 const c=skin(p)
 y.drum(x,v,z,1.16*k,.67*k,col.plate,12,.94*k)
 y.drum(x,v+.64*k,z,1.43*k,1.34*k,c,12,1.22*k,col.gun)
 y.tube([x,v+1.31*k,z-.54*w*k],[x,v+1.31*k,z+.54*w*k],.41*k,col.bolt,8,.43*k)
 if(y.level<2)for(let s of sides){
   y.block(x,v+.89*k,z+.516*w*s*k,1.1*k,.84*k,.881*k,c,.24,.92,col.ring)
   y.tube([x+.51*k,v+1.26*k,z+.516*w*s*k],[x+.6*k,v+1.26*k,z+.516*w*s*k],.261*k,col.black,8)
 }
}
function bridge(y,p){
 const k=unit(p),x=p.bridge,v=deck(p,x)-.086,w=p.w,c=skin(p),u=p.mod,j=p.german
 const nearBow=p.tors.findLast(t=>!t.z&&t.x>x)
 const close=nearBow&&nearBow.x-x<13.3&&p.large
 const towerDepth=(j?close?5.49:7.28:8.38)*k
 const tier=p.large?3:p.med?3:p.type==='torpedo'?1:2
 const depth=(p.layout==='HEX'||close?6.32:u.includes('extendedBridge')?12.57:p.german?9.89:11.23)*k
 const beam=Math.min(w*1.33,13.23*k),armour=p.large?1:.687
 const raised=x>p.step&&p.raise>0
 // Sheltered forecastle battery and deckhouse under the flying bridge.
 const blockBottom=v+(raised?0:.12)
 y.block(x-k*2,blockBottom,0,depth*1.61,beam,k*2.7,tint(c,.811),.45,.963,col.ring)
 y.block(x-.75*k,v+2.52*k,0,depth*1.53,beam*1.038,.3*k,col.bolt,.43,1,col.deck)
 y.block(x+.29*k,v+2.8*k,0,towerDepth*.911,beam*.69,k*(tier===1?1.6:4.67),c,.42,.88,tint(c,.84))
 if(y.level<2){
   windows(y,p,x-.66*k,v+1.51*k,0,depth*1.32,beam+.046,.62*k)
   if(tier>1)windows(y,p,x+.31*k,v+4.4*k,0,towerDepth*.945,beam*.72,.72*k)
   if(p.type!=='torpedo')for(let s of sides)y.rail([[x+depth*.48,v+2.88*k,s*beam*.51],[x-depth*.52,v+2.88*k,s*beam*.525]],.93*k,2.5,y.wire)
 }
 const top=v+(tier===1?4.15:tier===2?6.29:7.33)*k
 // Conning tower, slit armour, flared bridge wings with inclined supports.
 const nearest=p.tors.filter(t=>!t.z&&t.x>x).at(-1)
 const rx=Math.min(x+depth*.445,nearest?nearest.x-(p.large?11.42:8.13)*k:Infinity)
 if(p.large||p.med){
   y.drum(rx,v,0,3.38*k,4.6*k,tint(c,.77),16,3.08*k)
   y.drum(rx,v+4.47*k,0,3.33*k,.38*k,col.shadow,16)
   y.drum(rx,v+4.82*k,0,3.42*k,.49*k,col.plate,16,3.23*k)
   if(!y.level)finder(y,p,rx,v+5.32*k,0,.76*k,p.german?5.7:3.86)
 }
 const wings=Math.min(p.w*1.76,(j&&p.large?14.05:16.11)*k)
 y.block(x,top-.32*k,0,towerDepth,wings,.48*k,col.ring,.31,1,col.deck)
 const wh=top+.14*k
 const cabinWidth=(u.includes('flagship')?.69:.603)*wings
 y.block(x+.23*k,wh,0,towerDepth*.76,cabinWidth,1.36*k,c,.44,.98)
 windows(y,p,x+.23*k,wh+1.3*k,0,towerDepth*.76,cabinWidth,1*k)
 y.block(x+.23*k,wh+2.32*k,0,towerDepth*.873,cabinWidth*1.105,.32*k,col.bolt,.41,1,col.gun)
 if(y.level<2){
    const roof=chamfer(x+.23*k,wh+2.65*k,0,towerDepth*.845,cabinWidth*1.065,.41)
    y.rail([...roof,roof[0]],.94*k,1.62,.058,true)
    for(let s of sides){
       const z=s*wings*.461
       y.tube([x+1.39*k,top-3.31*k,s*beam*.267],[x+1.3*k,top-.24*k,z],.146*k,col.plate,6)
       y.tube([x-2.83*k,top-3.51*k,s*beam*.27],[x-2.6*k,top-.24*k,z],.146*k,col.plate,6)
       const pt=(u,w)=>[x+u*towerDepth,wh,s*w*wings]
       y.rail([pt(-.43,.344),pt(-.42,.472),pt(-.3,.497),pt(.306,.497),pt(.45,.46),pt(.45,.31)],1*k,1.75,.045,true)
       y.drum(x+1.41*k,wh,z,.31*k,.98*k,0x674e36,7,.25*k,col.brass)
       if(!y.level){
         y.block(x-.58*k,wh+1.3*k,z,.49,.38,.41,col.plate)
         y.drum(x-.58*k,wh+1.7*k,z,.177,.32,s>0?0x537e6b:0x79463b,8)
         ladder(y,x-towerDepth*.44,v+.1,s*cabinWidth*.41,top)
       }
    }
    for(let i=0;i<3;i++)y.tube([x+.95*k,wh+2.46*k,(i-1)*1.84*k],[x+.95*k,wh+3.79*k,(i-1)*1.84*k],.067*k,col.plate,5)
 }
 if(p.large||p.med)finder(y,p,x-.69*k,wh+2.67*k,0,.93*k,p.german?5.78:3.94)
 return watch(p)
}
function funnel(y,p,fp,i){
 const [x,d,w,h]=fp,l=y.level,k=unit(p),g=p.german
 const v=deck(p,x)-.18,r=d*.5,b=w*.5,c=tint(skin(p),g?.87:.927),rake=p.type==='tender'?.176:p.type==='torpedo'?.068:p.med?.041:0
 const n=[30,16,10,6][l],rx=t=>x-rake*(t-v)
 const circle=(t,f=1)=>{
   const section=oval(rx(t),t,0,r*f,b*f,n)
   if(p.pattern==='ThornycroftM')for(const a of section)a[2]=Math.sign(a[2])*Math.min(Math.abs(a[2])*1.274,b*f)
   return section
 }
 const band=(base,top,r0,r1,shade,inv=false)=>y.band(circle(base,r0),circle(top,r1),shade,true,0,inv)
 const tight=p.layout==='HEX'||p.med||p.type==='cruiser'
 const boot=v+.164*(h-v)
 band(v,boot,tight?1.09:1.39,tight?1.05:1.16,col.plate)
 if(g&&i===p.stacksPlan.length-1){
    // Recognition paint appears on the after funnel. The extent varied in
    // descriptions. Keep forward casing grey, feather the red along the beam.
    const lower=circle(boot),upper=circle(h,.956),base=y.tag.length
    const wash=(t)=>Math.cos(t)<(p.key==='Moltke'?.64:0)
    for(let j=0;j<n;j++){
       const shade=wash(j*TAU/n),next=base+(j+1)%n*2,v0=base+j*2
       const paint=shade?(p.key==='Moltke'?0xa25549:0x985f55):c
       y.vertex(lower[j],tint(paint,.81));y.vertex(upper[j],paint)
       y.index.push(v0,v0+1,next+1,v0,next+1,next)
    }
 }else band(boot,h,1,.956,c)
 const crown=(p.key==='Lion'||p.key==='QueenMary')?.24*k:.517*k
 band(h-crown*1.54,h-crown*1.15,1,1,col.ring)
 band(h-crown*1.15,h,1,.988,col.plate)
 if(l>=2){y.close(circle(h,.99),col.black);return}
 // Rim, blackened interior and curved anti-grenade grille.
 y.band(circle(h,.989),circle(h+.055,.845),col.bolt,true)
 band(h-3.15*k,h+.066,.84,.846,col.black,true)
 y.close(circle(h-3.14*k,.84),0x0e1215)
 band(boot-.076*k,boot+.09*k,1.18,1.2,col.ring)
 band(boot+.09*k,boot+.83*k,1.2,1.004,col.gun)
 const centre=rx(h)
 if(!l){
   for(let j=-3;j<=3;j++){
     const u=j*.236,extent=Math.sqrt(1-u*u)*r*.954,delta=u*b
     for(let s of sides)y.cable([centre+s*extent,h,delta],[centre,h+.53*k,delta],.063*k,col.shadow)
   }
   y.cable([centre,h+.576*k,b*.988],[centre,h+.576*k,-b*.988],.085*k,col.shadow)
   for(let j=0;j<8;j++){
     const a=TAU*j/8,dx=Math.cos(a)*r,dz=Math.sin(a)*b
     y.cable([x+dx*1.024,boot,dz*1.024],[centre+dx*.972,h-.56*k,dz*.972],.027,col.gun)
   }
 }
 for(let j=0;j<(l?2:5);j++){
   const t=mix(boot+1.05*k,h-2.11*k,j/(l?1:4)),f=mix(1.02,.987,j/(l?1:4))
   band(t,t+.137*k,f,f,j%2===0?col.ring:col.plate)
 }
 // Engine-room steam pipes, braces and ladder.
 for(let s of sides){
   const dx=(g?r:-r)*.69,dz=b*.798*s,t=h-(s>0?.7:1.93)*k
   y.tube([x+dx,v,dz],[rx(t)+dx,t,dz],.197*k,col.bolt,8)
   y.tube([rx(t)+dx,t-.044*k,dz],[rx(t)+dx,t+.34*k,dz],.226*k,col.plate,8)
   if(!l){
     const a=[x+dx*.5,boot+.38*k,dz*1.125],b0=[rx(h)+dx*.5,h-1.12*k,dz*1.125]
     y.tube(a,b0,.097*k,col.bolt,6)
     for(let d of [1,-1])y.cable([rx(t)+d*.59*r,t-1.3*k,s*b*.933],[x+d*.99*r,v+.42*k,s*(p.large?p.w*(p.layout==='HEX'?.148:.306):p.med?p.w*.278:p.w*.421)],.046*k,col.plate)
   }
 }
 if(!l)ladder(y,x+r*1.013,boot,0,h-.35,-1,.046)
}
function mast(y,p,mp,idx){
 const [x,h,legs,spot,sign=-1]=mp,k=unit(p),l=y.level,c=tint(skin(p),.899)
 if(legs===0)return
 if(poleGear(p))return pole(y,p,mp,idx)
 const upper=(p.boatGun?.192:p.med?.209:p.german?.312:.337)*k,lower=(p.boatGun?.36:p.med?.451:p.german?.562:.689)*k
 const v=deck(p,x)
 const main=idx===0,wide=main?1:.76
 const top=Math.min(spot,h*.852)
 const flagPole=main?h*.935:h*.893
 const paintLine=p.stacksPlan.at(-1)[3]
 if(p.german&&!main&&top>paintLine){
   y.tube([x,v,0],[x,paintLine,0],lower*wide,c,l<1?11:6,upper*1.13*wide)
   y.tube([x,paintLine,0],[x,top+2.77*k,0],upper*1.13*wide,col.shadow,l<1?11:6,upper*wide)
 }else y.tube([x,v,0],[x,top+2.77*k,0],lower*wide,c,l<1?11:6,upper*wide)
 y.tube([x,top,0],[x,h,0],(l>1?.337:.183)*k,col.gun,l?4:7,(l>1?.167:.069)*k)
 if(legs===3){
   for(let s of sides){
    const f=main&&p.mod.includes('foreStruts')?.76:1
    const dz=p.key==='Invincible'&&!main?4.03:p.shelter?(idx===0?3.93:4.36):p.med?4.76:6.61
    y.tube([x+sign*6.44*k,v,k*dz*s],[x,top,0],.521*k*f,col.plate,l?5:9,.39*k*f)
    if(l<2)y.cable([x+sign*3.22*k,(v+top)*.5,s*dz*k*.5],[x,(v+top)*.5,0],.149*k,c)
   }
 }
 if(p.med&&main)lightTop(y,p,x,top,k)
 else if(main&&!p.boatGun||legs===3||p.german&&p.large){
   const w=k*(main?6.18:p.shelter?5.103:4.1)*(p.german?.76:1)
   const a=[x,top,0],abi=main?2.94:1.62
   y.block(x,top-.4*k,0,w*.86,w,.43*k,col.gun,.27,1,col.deck)
   y.block(x,top,0,w*.74,w*.87,abi*k,c,.34,.95,col.plate)
   if(l<2){
      windows(y,p,x,top+(abi-.86)*k,0,w*.78,w*.901,.59*k)
      y.block(x,top+abi*k,0,w*.866,w,.24*k,col.ring,.396,1,col.bolt)
      for(let s of sides)y.tube([x,top-2.63*k,0],[x,top-.3*k,s*w*.435],.119*k,col.bolt,6)
      if(main&&p.large&&!p.shelter)finder(y,p,x+.62*k,top+(abi+.24)*k,0,.749*k,4.68)
   }
 }else if(l<2&&!p.boatGun){
    y.drum(x,top,0,1.93*k,.47*k,col.bolt,12)
    if(!l){const edge=oval(x,top+.44*k,0,1.89*k,1.89*k,10);y.rail([...edge,edge[0]],.8*k)}
 }
 if(l>2)return
 // Tie the halyards to a pin rail on the mast, the cap shrouds to
 // an existing yard, and the standing rigging to actual chainplates.
 const footing=v+(main?5.494:3.939)*k
 const fixed=Math.min(k*2.911,p.w*.372)
 if(!l){
    y.tube([x,footing,-fixed],[x,footing,fixed],.071*k,col.bolt,5)
    for(const s of sides)y.tube([x,footing-1.583*k,0],[x,footing,s*fixed],.073*k,col.plate,5)
 }
 const levels=main?[top-2.66*k,top+(h-top)*.451,flagPole]:[top-.58*k,top+(h-top)*.571,flagPole]
 for(let [i,yy]of levels.entries()){
   if(main&&i===0&&p.id==='warspite')continue
   if(main&&i===1&&p.id==='royaloak')continue
   const wd=(main?[1.04,.732,.437]:[.716,.627,.394])[i]*p.w
   y.tube([x,yy,-wd],[x,yy,wd],(l===2?.16:.09)*k,col.cable,l?4:6)
   if(l<2)for(let s of sides){
     const A=[x,yy,wd*s]
     y.cable(A,[x,Math.min(h,yy+wd*.61),0],y.wire*.81)
     y.cable(A,[x,yy-wd*.24,0],y.wire*.78)
     if(!l&&(i===0||i===1&&main&&p.id==='warspite'))for(let m of [0,1,2,3,4]){
       y.cable([x,yy,s*wd*(.38+.137*m)],[x,footing,s*fixed*(.52+m*.113)],.026*k,col.cable,.263*k)
     }
   }
 }
 if(l<2){
   const flank=p.med||p.tors.some(t=>t.z&&Math.abs(t.x-x)<16*k)
   for(let s of sides){
    const pin=(u,r)=>{
       const a=[u,deck(p,u)+.042,s*p.w*(flank?.083:r)]
       if(!l)y.block(u,a[1]-.094,a[2],.52*k,.252*k,.298*k,col.plate,.266)
       return a
    }
    const shortLead=p.key==='Colossus'&&main||p.key==='Faulknor'&&!main
    // The aft K-class launcher must clear both the chainplate and stay.
    const spacing=shortLead?p.key==='Colossus'?.91:.22:p.key==='Acasta'&&!main?.492:p.h*.044
    const anchor=pin(x,.649),back=pin(x+(main?-1:1)*spacing,.513)
    y.cable([x,top-.16*k,.22*s],anchor,y.wire*.87)
    y.cable([x,top-.39*k,.21*s],back,y.wire*.74)
    if(!l&&main)y.cable([x,h-.34*k,0],[x,flagPole,s*p.w*.419],.031*k,col.cable)
   }
   if(!main){
     y.tube([x,top-4*k,0],[x-p.h*.163,top+2.5*k,0],.146*k,col.plate,6,.084*k)
     y.cable([x-p.h*.163,top+2.5*k,0],[x,top+9.18*k,0],.043,col.shadow)
   }
   if(!l&&main)ladder(y,x+.69*k,v,0,top-.16*k,-1,.044*k)
 }
}
function boat(y,x,v,z,size,c,covered=false){
 const strip=(h,w,ratio)=>[[-.51,0],[-.45,-.69],[-.28,-.98],[.278,-1],[.405,-.71],[.53,0],[.406,.71],[.276,1],[-.28,.98],[-.45,.69]].map(([a,b])=>[x+size*ratio*a,v+size*(h+.033*a*a*4),z+w*size*b])
 const keel=strip(-.016,.026,.72),belt=strip(.076,.111,.96),rim=strip(.124,.124,1)
 y.band(keel,belt,col.gun,true)
 y.band(belt,rim,c,true)
 y.close(rim,covered?col.canvas:0x514b42)
 if(y.level)return
 if(!covered)for(let i=0;i<4;i++){
    y.block(x+(i-1.5)*size*.167,v+size*.124,z,size*.042,size*.218,.073,col.boat,.187)
 }
 for(let s of sides){
   y.cable([x-size*.35,v+size*.132,z+s*size*.122],[x+size*.341,v+size*.132,z+s*size*.122],.052,col.bolt)
   y.block(x+s*size*.291,v-.22,z,.25,size*.261,.31,col.plate)
 }
}
function utilityDeck(y,p){
 if(leaders(p))return leaderDeck(y,p,boat)
 const k=unit(p),l=y.level,c=skin(p)
 let x1=p.stacksPlan[0][0]+p.stacksPlan[0][1]*.63,x2=p.stacksPlan.at(-1)[0]-p.stacksPlan.at(-1)[1]*.69
 const small=p.type==='torpedo',w=p.w,wing=p.tors.some(t=>t.z!==0&&p.large)
 if(p.type==='tender'){
    const v=p.side
    // Engadine after the permanent 1915 hangar conversion. A clear bay
    // separates the after guns from the hangar. Open at the stern end.
    y.part('hangar')
    const stern=-28.32,fore=-.55,beam=5.36
    for(const s of sides){
       y.block(-14.435,v,s*beam,fore-stern,.18,6.39,col.plate,.044)
       for(let i=0;i<=12;i++){
          const x=stern+i*2.311
          y.block(x,v,s*(beam+.135),.165,.141,6.59,col.bolt,.17)
          if(!l&&i>0&&i%2)y.tube([x+1.01,v+1.18,s*beam],[x+1.01,v+1.18,s*(beam+.153)],.155,col.black,6)
       }
       y.tube([stern-.66,v,s*4.23],[stern-.66,v+9.77,s*4.23],.178,col.gun,9,.114)
       y.tube([stern-.66,v+2.04,s*4.23],[stern-7.86,v+8.56,s*5.52],.128,col.plate,7)
       y.cable([stern-.66,v+9.74,s*4.23],[stern-7.86,v+8.56,s*5.52],.065)
       y.cable([stern-7.86,v+8.56,s*5.52],[stern-7.86,v+4.34,s*5.52],.054)
    }
    y.block(fore,v,0,.24,10.72,6.51,col.plate,.12)
    y.block(-14.43,v+6.38,0,28.1,11.18,.332,col.bolt,.023,.996,0x797b76)
    for(let s of sides)y.block(stern,v,s*4.21,.36,2.35,6.49,col.bolt,.1)
    y.block(-22.47,v+.1,0,.16,10.38,6.35,col.dark)
    if(l<2){
       y.drum(-4,v+6.68,0,.433,.91,col.gun,10)
       y.tube([-4,v+7.59,0],[-4.85,v+8.8,-1.54],.113,col.dark,7)
       y.rail([[-7,v+6.72,-4.94],[fore,v+6.72,-4.94],[fore,v+6.72,4.94],[-7,v+6.72,4.94]],.826,1.87,y.wire)
    }
 }
 if(!small){
   for(let i=0;i<p.stacksPlan.length;i++){
     const [x,d,b]=p.stacksPlan[i],v=deck(p,x)
     const cramped=p.layout==='HEX'
     const beam=cramped?w*.315:wing?w*.51:p.type==='cruiser'?w*.798:Math.min(w*1.33,b+6.05*k)
     y.block(x,v-.09,0,d+3.64*k,beam,1.93*k,tint(c,.842),.32,1,col.gun)
     y.block(x,v+1.85*k,0,d+3.92*k,beam+.25,.2*k,col.plate,.32,1,col.deck)
     if(l<2&&!wing&&!cramped&&p.type!=='cruiser')for(let s of sides){
       const n=beam*s*.41
       for(let h of [-1,1]){
          y.block(x+h*.289*d,v+1.96*k,n,1.64*k,1.36*k,k,col.ring,.38,1,col.plate)
          if(!l)for(let j=0;j<3;j++)
           y.block(x+h*.289*d,v+(2.18+j*.311)*k,n+s*.61*k,1.4*k,.32*k,.091*k,col.shadow)
       }
     }
   }
 }
 const rear=p.masts[1][0],v=deck(p,rear)
 const room=p.tors.every(t=>Math.abs(t.x-rear)>12.24*k||Math.abs(t.z)>2.11*k)
 if(room&&!small&&p.type!=='tender'){
   const w2=p.layout==='HEX'?6.04:wing?8.21:10.59
   y.block(rear,v,0,k*9.14,k*w2,k*3.51,tint(c,.913),.35,.94,col.plate)
   y.block(rear,v+3.41*k,0,k*9.77,k*(w2+1.7),.35*k,col.plate,.31,1,col.deck)
   y.block(rear+k,v+3.72*k,0,k*5.47,k*6.34,k*2.17,c,.41,.91,col.gun)
   if(l<2){
     windows(y,p,rear+k,v+4.61*k,0,k*5.54,k*6.38,.641*k)
     if(p.large)finder(y,p,rear-(p.key==='Indefatigable'?.63:1.88)*k,v+5.89*k,0,.833*k)
   }
 }
 if(l>1)return
 if(!small){
   const places=p.key==='Invincible'?[18.86,-32.2]:p.type==='tender'?[5.41]:p.key==='IronDuke'?[12.7,.13,-30.44]:p.key==='Konig'?[16.44,-16.3]:p.key==='Agincourt'?[29,-21.61]:wing?[p.masts[0][0]-2.1,rear]:p.large?
     (p.stacksPlan.length===1?[x1-.77,-11.4]:p.stacksPlan.map(t=>t[0])):p.key==='Arethusa'?[7.28,-9.8]:[4.22,-9.8]
   for(let i=0;i<places.length;i++)for(let s of sides){
      const x=places[i],sz=(p.large?10.4:9.31)*k,v=deck(p,x)+k*1.75,z=(p.large?.666:.738)*w*s
      if(p.tors.some(t=>Math.abs(t.x-x)<sz*1.07&&Math.abs(t.z-z)<(p.large?5.26:4.26)*k))continue
      if(p.banks.some(t=>Math.abs(t.x-x)<sz*.58+3.9&&Math.abs(t.z-z)<4*k))continue
      y.block(x,v-.3*k,z,sz*1.13,sz*.29,.246*k,col.plate,.15)
      if(!(p.german&&p.large))boat(y,x,v,z,sz,i%2?col.bolt:col.white,!!(i%2))
      if(!l&&p.large&&!wing&&!p.german)boat(y,x-.39,v-.36,z+3.17*s,sz*.82,col.bolt,true)
      for(let u of sides){
        const x0=x+u*sz*.313,z0=z-s*sz*.222
        y.tube([x0,v-1.79*k,z0],[x0,v+2.24*k,z0],k*.126,col.bolt,6,.093*k)
        y.tube([x0,v+2.22*k,z0],[x0,v+3.49*k,z0+1.05*k*s],k*.101,col.bolt,6)
        y.tube([x0,v+3.49*k,z0+1.05*k*s],[x0,v+3.54*k,z],k*.1,col.bolt,6)
        y.cable([x0,v+3.54*k,z],[x0,v+1.04*k,z],.052)
      }
   }
   if(p.large||p.med){
     const x=p.key==='Tiger'?x1+2.18:p.key==='Invincible'?rear-9.61:wing?(p.german&&['Seydlitz','Moltke'].includes(p.key)?p.stacksPlan.at(-1)[0]:rear-1.77):['KGV','Orion','IronDuke','Konig','Erin','Canada'].includes(p.key)?rear+2.43:Math.min(-5,x2),u=deck(p,x)
     for(let s of sides){
        const z=s*w*(p.key==='Invincible'?.296:.42),h=u+9.64*k
        y.tube([x,u-1,z],[x,h,z],.416*k,col.plate,9,.312*k)
        // Stow the fall clear of D turret's training arc.
        const tip=[x+(p.key==='Agincourt'?7.89:12.51)*k,h-.961*k,z+s*1.22]
        y.tube([x,h-3.41*k,z],tip,.188*k,col.gun,7,.114*k)
        y.cable([x,h,z],tip,.079)
        y.cable([x,h,z],[x-3.92*k,u+.5,z],.056)
        y.cable(tip,plus(tip,[0,-2.21*k,0]),.049)
     }
   }
 }else for(let s of sides)boat(y,p.stacksPlan[0][0]-3.16,p.side+.81,s*p.w*.659,5.83,col.bolt)
}
function colours(y,p){
 if(y.level>1)return
 const {x,y:v,k,w,staff}=clothStation(p)
 const cloth=(row,x,h,z,wide,hi)=>{
    y.part('ensign',{row})
    const start=y.tag.length
    const strips=y.level?7:17
    for(let i=0;i<strips;i++){
       const pt=(j,b)=>{
         const u=j/strips,d=wide*u
         const flutter=.066*d*Math.sin(u*9.1+b*.73)
         return y.vertex([x-d,h-hi*b-d*.077+.025*d*Math.sin(u*7.1+b*2),z+flutter],0xffffff,FLAG,...atlasUV(row,u,b))
       }
       const a=pt(i,0),b=pt(i+1,0),c=pt(i+1,1),d=pt(i,1)
       y.index.push(a,b,c,a,c,d)
    }
    y.attach(start,row<2?staff?x:p.masts[1][0]:p.masts[0][0])
 }
 if(!staff){
    const start=y.tag.length
    y.cable([x,v,0],[x,v-.63*w-.38*k,0],.031*k,col.bolt)
    y.attach(start,p.masts[1][0])
 }
 cloth(p.german?1:0,x,v,0,w,p.german?w*.6:w*.5)
 const [a,h]=p.masts[0]
 const rank=ranks[p.id]
 if(rank)cloth(rank,a-.12*k,h-.17*k,0,3.71*k,rank>5?3.71*k:2.49*k)
 if(p.mod.includes('ownColours'))cloth(2,a-.12*k,h-.17*k,0,4.572,2.286)
}
export function superstructure(y,p){
 y.part('bridge')
 const tools={windows,ladder,finder,boat}
 const bridgePoint=p.boatGun?boatBridge(y,p,tools):p.med?cruiserWorks(y,p,tools):p.shelter?wingWorks(y,p,tools):p.early?earlyWorksDeck(y,p,tools):p.high?seabridge(y,p,tools):p.battery?dreadnought(y,p,tools):cats(p)?battlecruiser(y,p,tools):bridge(y,p)
 if(!p.med&&!cats(p)&&!p.battery&&!p.high&&!p.early&&!p.shelter){
   y.part('utility')
   if(p.boatGun&&!leaders(p))destroyerDeck(y,p,tools)
   else utilityDeck(y,p)
 }
 p.stacksPlan.forEach((s,i)=>{y.part('funnel',{i});funnel(y,p,s,i)})
 p.masts.forEach((s,i)=>{
   y.part('mast',{i})
   const start=y.tag.length
   mast(y,p,s,i)
   y.attach(start,s[0])
 })
 lightGear(y,p)
 y.part('rig')
 if(y.level<2&&p.masts[1][2]===0){colours(y,p)}
 if(y.level<2&&p.masts[1][2]!==0){
    const [[x1,h1],[x2,h2]]=p.masts
    for(let u of [-1,1]){
      for(let j=0;j<(y.level?1:3);j++){
        const z=p.w*u*(.256+j*.082)
        y.cable([x1,aerialHeight(p,0),z],[x2,aerialHeight(p,1),z*.83],(y.level?.049:.028),col.cable,2.41+j*.32)
      }
      const stem=p.h*.963,stern=-p.h*.951,k=p.large?1:p.type==='torpedo'?.53:.76
      if(u===1)y.cable([x1,h1*.91,0],[stem+.57*k,deck(p,stem)+3.91*k,0],y.level?.018:.012,col.ring,.57)
      if(u===1)y.cable([x2,h2*.931,0],[stern-.377*k,deck(p,stern)+4.551*k,0],y.level?.023:.014,col.cable,.17)
    }
    colours(y,p)
 }
 return bridgePoint
}
