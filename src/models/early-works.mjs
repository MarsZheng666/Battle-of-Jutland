import {col,oval,chamfer,tint,GLASS,plus}from './yard.mjs'
import {deck}from './hull.mjs'
import {flat,walkway,ringBuoy,gangway,louvres,vent,chests,skylight}from './deckwork.mjs'
import {casemate,boatSkids}from './battlecruisers.mjs'
import {watch}from './watch.mjs'
import {DEG}from '../sim/geo.mjs'
// Both battlecruiser classes have two superstructure islands, a central
// waist with wing guns and an overhanging boat deck. The locations and
// loads differ between the two types. NPB4636, NPB4638, NPB4384.
const sides=[-1,1],paint=0x707d81,cedar=0x796859,cap=0x59666d
function shield(y,x,v,z,s,k){
 y.block(x,v,z,1.176*k,.783*k,1.204*k,col.gun,.516,.933,paint)
 y.block(x,v+.825*k,z+s*.421*k,.836*k,.122*k,.224*k,col.glass,.21)
 if(y.level)return
 y.block(x,v+1.166*k,z,1.301*k,.916*k,.123*k,col.bolt)
 y.rail([[x-.51*k,v+1.23*k,z],[x+.51*k,v+1.23*k,z]],.271,.41,.028)
}
// Base of the 4-inch battery. In the ships with guns moved from the
// turret roofs, the precise arrangement of shields is uncertain.
function gunDeck(y,p,fore){
 const m=p.early,stations=fore?m.front:m.aft,ports=fore?m.f:m.a
 const inv=p.key==='Invincible',u=fore?p.top:p.side
 const v=u+2.385
 const rim=stations.map(([x,w])=>[x,w+.116])
 y.part('fourInchGallery',{forward:fore})
 flat(y,stations,u-.079,2.426,paint,col.gun)
 flat(y,rim,v-.15,.29,0x858e8d,cedar)
 for(const s of sides){
    for(const [x,w,heading]of ports){
      const dx=Math.cos(heading*DEG)*.623,dz=Math.sin(heading*DEG)*.719
      casemate(y,p,x-dx,u-.019,s*(w-dz),s,heading*DEG)
    }
    if(y.level>1)continue
    y.part('casings')
    const guard=rim.map(([a,b])=>[a,v+.141,s*(b-.035)])
    const skip=inv&&fore?1:0
    y.rail(guard.slice(0,guard.length-skip),.897,1.447,.032)
    if(!y.level){
      for(let j=1;j<stations.length;j++){
         const [x,a]=stations[j-1],[u,b]=stations[j]
         y.tube([x,v-.157,a*s],[u,v-.157,b*s],.091,col.plate,6)
         y.tube([x,v-2.211,a*s],[u,v-2.211,b*s],.061,col.plate,6)
         y.cable([x,v-2.218,s*a],[x,v-.159,s*a],.05,col.ring)
      }
    }
    if(!fore){
       const x=inv?-31.332:-42.11
       gangway(y,x,u,s*(inv?5.671:6.453),2.532,-1.61,.693)
       if(!inv&&p.id!=='newzealand')louvres(y,-39.365,u+.533,s*6.426,2.16,1.336,s)
       else ringBuoy(y,x,v+.533,(inv?4.916:5.942)*s,.738)
    }else{
       const x=inv?24.55:27.497
       gangway(y,x,u,s*(inv?6.718:6.754),2.523,-2.715,.732)
       vent(y,x+2.047,v+.131,s*4.916,.755,s)
       if(!inv){
          chests(y,x+7.182,v+.141,s*6.011,s)
          louvres(y,25.516,u+.642,5.078*s,1.87,1.137,s)
       }
    }
 }
}
// Armoured fore command tube. On the longer Indefatigable the
// observation house stands farther forward of the tripod.
function forward(y,p,{windows,finder,ladder}){
 const inv=p.key==='Invincible',x=p.masts[0][0],u=p.top,deck=u+2.525
 const [nav,crown,width]=p.early.nav
 const tower=inv?35.507:41.741
 const r=inv?2.399:2.907,wh=u+5.147
 const floor=inv?u+7.986:u+8.133
 const blue=p.id==='newzealand'?0x818c8e:paint
 const leading=inv?x+3.267:x+8.536
 const wings=[[leading,2.506],[leading-1.56,5.46],[x+1.529,7.849],[x-1.22,7.785],[x-3.089,4.693]]
 y.part('conning')
 y.drum(tower,u-.031,0,r*1.09,5.711,cap,18,r*1.061)
 y.drum(tower,u+5.679,0,r*1.142,.192,paint,18)
 y.drum(tower,u+5.842,0,r*1.092,.288,col.glass,18)
 y.drum(tower,u+6.113,0,r*1.135,.41,0x808b8d,18,r*1.041,col.plate)
 if(!inv)finder(y,p,tower+.774,u+6.551,0,.827,4.43)
 // Lower signal bridge.
 y.part('signal')
 y.block(x+.26,deck,0,5.376,8.147,2.623,blue,.437,.954,col.gun)
 windows(y,p,x+.26,deck+1.476,0,5.356,8.143,.713)
 flat(y,wings,wh-.209,.215,paint)
 const ch=inv?x-.062:x+2.169
 const depth=inv?5.684:8.188
 y.block(ch,wh,0,depth,7.081,floor-wh-.149,paint,.435,.939,col.gun)
 windows(y,p,ch,wh+1.317,0,depth*.993,7.157,1.088)
 y.block(ch,floor-.376,0,depth+.86,7.953,.392,col.bolt,.516,1,col.deck)
 // Chart house and open compass platform.
 const w=p.mod.includes('flagship')?width+.386:width
 const roof=[[nav+2.331,w*.642],[nav+1.46,w],[x-.671,w],[x-2.424,w*.667]]
 y.block(nav-.773,floor,0,4.641,w*1.312,crown-floor-.108,blue,.495,.927)
 windows(y,p,nav-.773,crown-1.32,0,4.64,w*1.324,.933)
 const border=flat(y,roof,crown-.237,.237,light(p),cedar)
 if(y.level>1)return
 y.rail([...border,border[0]],1.31,1.487,.047,true)
 // Hooded rangefinder behind standard compass. Smaller director stations
 // are carried on the spotting top and the after control platform.
 const fx=inv?x-.979:nav-2.743
 if(inv&&p.mod.includes('spotter'))finder(y,p,fx,crown,0,.734,3.748)
 if(!inv)finder(y,p,x+.749,crown,0,.845,3.982)
 if(!y.level){
   ladder(y,x-2.679,wh,-1.59,crown)
   y.drum(nav+.653,crown,0,.243,.941,0x745e42,9,.183,col.ring)
   y.drum(nav+.653,crown+.909,0,.344,.427,col.brass,10,.284,col.glass)
 }
 for(const s of sides){
    const edge=wings.map(([u,z])=>[u,wh+.014,z*s])
    y.rail(edge,1.102,1.181,.031,true)
    y.rail([[x-2.303,floor+.02,3.28*s],[ch+.648,floor+.025,s*3.91],[ch+2.546,floor+.016,s*3.49]],.908,1.322,.041)
    for(const lead of [x-1.061,x+1.311]){
       const start=[lead,deck+.028,4.636*s]
       y.tube(start,[lead,wh-.134,7.425*s],.134,col.plate,7,.116)
       if(!y.level)y.cable(start,[x+.624,wh-.1,6.339*s],.063,col.plate)
    }
    y.tube([x+.939,wh+.066,s*3.486],[nav+1.01,crown-.127,s*(w-.285)],.086,paint,7)
    shield(y,x+1.66,wh+.026,6.624*s,s,1)
    if(!y.level){
       ringBuoy(y,x-1.655,wh+.67,7.285*s,.832)
       const z=(w-.609)*s
       y.drum(nav+.319,crown,z,.181,1.118,col.plate,9)
       y.drum(nav+.319,crown+1.099,z,.317,.146,col.bolt,10)
       y.tube([nav+.055,crown+1.292,z],[nav+.751,crown+1.301,z],.085,col.ring,7)
       for(let j=0;j<4;j++)y.tube([tower-.521+j*.472,u+5.8,(r*1.078)*s],[tower-.521+j*.465,u+6.239,(r*1.078)*s],.104,slate(p),6)
    }
 }
}
const light=p=>p.id==='newzealand'?0x879295:0x7e898b
const slate=p=>p.id==='inflexible'?0x586368:0x687275

function after(y,p,tools){
 const inv=p.key==='Invincible',m=p.masts[1][0],v=p.side,b=v+2.525
 const deck=v+5.716
 const aft=inv?m-3.629:m-2.818,fore=m+(inv?2.92:3.756),room=inv?3.826:3.644
 y.part('afterBridge')
 const tr=inv?m-1.184:m+.972
 y.block(tr,b,0,room*1.278,6.736,deck-b-.131,paint,.41,.929,col.gun)
 tools.windows(y,p,tr,b+1.489,0,room*1.267,6.748,.771)
 const rise=inv?5.503:4.941
 const sideshell=[[fore,2.396],[m+1.618,rise],[m-1.493,rise],[aft,3.438]]
 const rim=flat(y,sideshell,deck-.226,.227,slate(p))
 if(y.level>1)return
 y.rail([...rim,rim[0]],.89,1.122,.038)
 tools.finder(y,p,m-1.424,deck,0,.839,3.687)
 tools.ladder(y,tr-room*.651,b,-1.293,deck)
 const skids=inv?[-30.712,11.986]:[-37.036,11.821]
 const [bx,L]=skids,h=deck-.211
 y.part('boatDeck')
 const beams=inv?[bx-3.928,bx+3.231]:[bx-3.706,bx+3.914]
 for(const x of beams)y.block(x,h-.213,0,.294,12.679,.234,paint,.21)
 for(const s of sides){
   for(const x of beams){
     y.tube([x,b-.166,3.264*s],[x,h-.076,5.624*s],.156,col.plate,7)
     y.tube([x,b-.177,1.69*s],[x,h-.076,1.69*s],.132,col.bolt,6)
   }
   for(const w of [1.517,4.7])y.block(bx,h-.342,s*w,L*.771,.266,.139,paint)
   boatSkids(y,bx,s*1.614,h+.411,L,tools,s===1?0:1)
   boatSkids(y,bx+.34,s*4.484,h+.467,L*.789,tools,2)
   if(!y.level){
     vent(y,inv?-20.917:-31.627,b,3.681*s,.772,s)
     chests(y,bx-1.693,b,s*3.716,s)
     louvres(y,tr,b+.315,3.396*s,2.17,.577,s)
   }
 }
 // Hoisting boom on the tripod. Stay and topping lifts run to the mast.
 const tip=[m+(inv?-13.977:12.462),h+4.184,1.754]
 const pad=deck+1.617
 y.tube([m,pad,.378],tip,.167,col.gun,8,.123)
 for(const s of sides)y.cable([m,pad+9.129,.57*s],tip,.038,col.cable,.124)
 y.cable(tip,plus(tip,[0,-1.826,0]),.037,col.cable)
}
function middle(y,p,tools){
 const inv=p.key==='Invincible',x=p.stacksPlan[1][0],u=p.side,h=u+3.212
 y.part('waist')
 // Keep the narrow working platforms clear of the firing paths between
 // wing turrets, the forward well and the upper deck aft.
 const w=inv?3.616:4.143
 y.block(x,u-.044,0,inv?8.322:8.641,w*2,2.077,paint,.616,.951,col.gun)
 y.block(x,u+1.953,0,8.771,w*2+.34,.274,col.bolt,.47,1,col.deck)
 if(y.level>1)return
 for(const s of sides){
    const z=w*s
    louvres(y,x,u+.441,z,3.65,1.169,s)
    const a=inv?x+1.416:x+s*.898
    const sz=inv?6.984:9.186
    const vv=h+(inv?.15:1.447),pos=inv?5.093:5.569
    for(const j of sides){
       const b=a+sz*j*.282
       y.tube([b,u+.399,s*(w-.221)],[b,vv-.267,s*pos],.104,paint,6)
       y.tube([b,u+2.2,s*1.861],[b,vv-.277,s*(pos+.71)],.093,col.plate,6)
    }
    boatSkids(y,a,s*pos,vv,sz,tools,s===1?2:1)
    if(!y.level){
       for(const j of sides){
          const b=x+3.125*j
          y.drum(b,u+2.164,z*.659,.394,.725,cap,9,.332,col.bolt)
          y.drum(b,u+2.868,z*.659,.461,.151,col.plate,9,.39)
       }
       if(!inv){
         const tx=x+4.321*s
         y.tube([tx,u,s*3.179],[tx,h+4.524,s*3.179],.168,col.plate,7)
         const tip=[tx+2.721*s,h+3.741,s*5.937]
         y.tube([tx,h+1.073,s*3.178],tip,.108,col.bolt,6)
         y.cable([tx,h+4.361,s*3.178],tip,.039,col.cable)
         y.cable(tip,[tip[0],h+1.833,tip[2]],.041)
       }
    }
 }
}
export function earlyWorksDeck(y,p,tools){
 gunDeck(y,p,true)
 gunDeck(y,p,false)
 forward(y,p,tools)
 after(y,p,tools)
 middle(y,p,tools)
 return watch(p)
}