import {col}from './yard.mjs'
import {flat,louvres,ringBuoy,gangway,walkway,skylight,vent}from './deckwork.mjs'
import {deck}from './hull.mjs'
const paint=0x707d81,wood=0x7f6c58,steel=0x5f6d72,sides=[-1,1]
export function deckGuns(y,p,mobile){
 const l=y.level
 for(const t of p.shelter.stations){
   const {x,z,rim,home,side:s}=t,b=rim-1.185
   y.part(mobile?'mount':'secondary',{x,z,inside:true,calibre:.102,name:t.name})
   if(l<2){
     y.drum(x,b,z,.63,.234,steel,l?6:12,.546,col.bolt)
     y.drum(x,b+.19,z,.37,.482,paint,l?6:12,.271,col.plate)
   }
   if(mobile)continue
   const pin=u=>[x+u*Math.cos(home),rim+u*.028,z+u*Math.sin(home)]
   y.block(x,b+.318,z,1.959,1.54,1.591,paint,.593,.81,col.bolt)
   y.tube(pin(0),pin(1.57),.167,col.dark,l?6:8,.124)
   y.tube(pin(1.56),pin(3.61),.124,col.gun,l?6:8,.092)
 }
}
// Deckhouses on the upper deck carry the detached boat deck. The
// shield is part of each trainable mount, not baked into the wall.
function island(y,p,front){
 const a=p.shelter,l=y.level,outline=front?a.fore:a.aft
 const b=front?p.top:p.side,tiers=front?a.forward:a.after
 const apron=(q,z)=>q.map(([x,w])=>[x,w+z])
 const upper=tiers.filter(t=>t[2]),secondaryEnd=upper.length
 y.part('gallery',{front})
 flat(y,apron(outline,-1.417),b-.11,2.459,steel,col.plate)
 const lip=flat(y,apron(outline,.721),b+2.24,.18,paint,wood)
 if(l<2){
   flat(y,apron(outline,.557),b+.024,.284,paint,col.ring)
   flat(y,apron(outline,.634),b+1.975,.27,steel,paint)
   if(!l)y.rail([...lip,lip[0]],.769,1.79,.033)
   for(const s of sides)for(let i=1;i<outline.length;i++){
     const [x0,z0]=outline[i-1],[x1,z1]=outline[i]
     const next=tiers.filter(t=>!t[2]&&t[0]-1.78<=x0&&t[0]+1.78>=x1)
     const cut=[x0,...next.flatMap(t=>[Math.min(x0,t[0]+1.72),Math.max(x1,t[0]-1.72)]),x1]
     const pt=(x,h,d=.236)=>[x,b+h,(z1+(z0-z1)*(x-x1)/(x0-x1)+d)*s]
     for(let j=0;j<cut.length;j+=2){
        const x=cut[j],u=cut[j+1]
        if(u>=x-.01||Math.min(x,u)>x0||Math.max(x,u)<x1)continue
        const near=tiers.filter(t=>!t[2]&&(t[0]>u-1.6&&t[0]<x+1.6))
        if(near.length&&x-u<2.5)continue
        y.face(pt(x,.25),pt(u,.25),pt(u,2.096),pt(x,2.096),paint,0,s>0)
        if(!l)for(const w of [x,u])y.tube(pt(w,.27),pt(w,2.16),.054,col.bolt,5)
     }
   }
 }
 if(secondaryEnd){
   const [x,z]=upper[0],e=upper.at(-1)[0],mid=.5*(x+e),L=x-e+3.85
   y.part('upperBattery',{front})
   y.block(mid,b+2.42,0,L,z*2-2.8,2.19,paint,.29,.989,steel)
   for(const s of sides){
      y.block(mid,b+2.42,s*(z-.381),L,2.011,.241,paint,.32)
      y.block(mid,b+4.42,s*(z-.381),L,2.116,.311,steel,.32)
      for(const d of [-1,1])y.tube([mid+d*L*.47,b+2.53,s*(z+.307)],[mid+d*L*.47,b+4.44,s*(z+.307)],.131,paint,7)
   }
   y.block(mid,b+4.68,0,L+.241,z*2+1.58,.159,col.plate,.41,1,wood)
 }
 if(!l){
   const [x1]=outline.at(-1)
   for(const s of sides){
     const u=front?outline[0][0]+.156:x1-.031
     y.tube([u,b+.33,s*1.44],[u,b+1.91,s*1.44],.133,col.bolt,8)
     ringBuoy(y,outline[1][0]+.044,b+1.414,s*(outline[1][1]-1.174),.635)
   }
 }
}
// The armoured position is below the open compass platform, with the
// director pedestal placed according to the ship's period, not a later refit.
function conning(y,p,{windows,ladder,finder}){
 const {station:x}=p.shelter,l=y.level,b=p.top,m=p.masts[0][0]
 const pair=p.key==='Colossus',h=p.id==='hercules',nep=p.key==='Neptune'
 const flag=p.id==='superb'||p.id==='colossus',n=l?11:19
 const u=b+2.41,r=pair?2.79:nep?2.432:2.526
 y.part('conning')
 y.drum(x,u-.11,0,r,2.19,paint,n,r-.075)
 y.drum(x,u+2.056,0,r-.062,.313,col.black,n)
 y.drum(x,u+2.36,0,r+.022,.46,steel,n,r-.08,col.bolt)
 if(l<2){
   for(let j=0;j<18;j++){
      const d=Math.PI*j/9
      y.tube([x+(r-.063)*Math.cos(d),u+1.99,(r-.063)*Math.sin(d)],[x+(r-.041)*Math.cos(d),u+2.504,(r-.041)*Math.sin(d)],.102,paint,6)
   }
   ladder(y,x+r+.084,u+.03,0,u+2.78)
 }
 const secondary=p.key!=='Bellerophon'
 const f=b+5.26,d=flag?8.39:nep?7.18:7.57,c=x-.46
 const edge=flat(y,[[x+3.31,2.26],[x+1.4,d],[x-2.11,d],[x-3.92,3.976]],f-.255,.251,steel,wood)
 if(l<2){
    y.rail([...edge,edge[0]],.82,1.54,.034)
    for(const s of sides){
       for(const dx of [-1.617,1.178])y.tube([x+dx,b+2.55,s*2.562],[x+dx,f-.128,s*(secondary?3.644:d-.39)],.151,paint,7)
       y.block(x-.219,f,s*(d-.107),3.504,.127,.79,col.canvas,.184,1,col.bolt)
       y.block(x-.874,f,s*4.368,.831,.742,.941,paint,.44,.86,col.bolt)
       if(!l)gangway(y,x-4.26,u,s*2.323,2.914,2.191,.764)
    }
 }
 y.part('chartRoom')
 y.block(c,f-.083,0,4.69,7,.996,paint,.455,.985)
 if(l<2)windows(y,p,c,f+.905,0,4.681,7,.958)
 else y.block(c,f+.9,0,4.68,7,.948,col.glass,.455)
 y.block(c,f+1.847,0,5.748,8.137,.224,steel,.429,1,wood)
 y.block(x-.886,f+2.069,0,3.123,4.824,.767,paint,.52,1,col.gun)
 if(l<2){
   walkway(y,c,f+2.047,0,5.56,7.96,.817)
   // A low, forward set of optics and a narrow walkway either side.
   finder(y,p,x-.732,f+2.798,0,.703,4.07)
   for(const s of sides){
      const a=x+1.567,z=s*2.572
      y.drum(a,f+2.06,z,.221,.96,steel,8)
      y.block(a,f+2.962,z,.663,.501,.273,col.plate,.361,1,col.bolt)
      for(const v of [-1,1])y.tube([a-.268,f+3.11,z+v*.117],[a+.365,f+3.11,z+v*.117],.078,col.black,6)
   }
 }
 const v=h?f+2.06:p.masts[0][3]-4.157
 const dx=h?x-4.856:pair?m-2.32:m+2.19
 const baseX=pair?m-1.14:m+1.12
 if(h)y.block(x-3.717,v-.247,0,5.193,4.78,.239,steel,.529,1,wood)
 else y.block(baseX,v-.238,0,5.21,4.681,.237,steel,.381,1,wood)
 if(l<2){
   const arm=h?x-2.092:m
   for(const s of sides)y.tube([arm,v-2.71,s*.71],[dx,v-.165,s*1.69],.123,col.plate,6)
   finder(y,p,dx,v,0,.859,4.041)
   walkway(y,h?x-3.717:baseX,v,0,4.911,4.53,.771)
 }
 return [x+1.68,f+3.611,1.236]
}
function crosswork(y,a,b,z,u,v,step=3){
 const n=Math.ceil((b-a)/step)
 for(let i=0;i<n;i++){
    const x=a+i*(b-a)/n,w=x+(b-a)/n
    y.tube([x,u,z],[w,v,z],.073,col.plate,5)
    y.tube([x,v,z],[w,u,z],.073,col.plate,5)
    y.tube([x,u,z],[x,v,z],.112,paint,6)
 }
 y.tube([b,u,z],[b,v,z],.112,paint,6)
}
function trestles(y,p,{boat,ladder}){
 const {walk:v,offset}=p.shelter,l=y.level
 const nep=p.key==='Neptune',vin=p.key==='StVincent'
 const [,fb]=p.stacksPlan,b=p.side
 if(offset){
    // The flying deck is divided by the second funnel on these ships.
    // There is no column through a wing gun's working circle.
    y.part('flyingDeck')
    const far=fb[0],start=nep?-23.92:-24.276
    flat(y,[[18.09,3.191],[14.86,2.583],[far+5,2.583],[far+3.07,4.544],[far-3.25,4.544],[far-5.68,2.881],[start,2.881]],v-.48,.47,steel,wood)
    flat(y,[[far+4.16,2.131],[far+2.91,4.413],[far-2.73,4.413],[far-4.08,2.439]],b-.046,v-b-.431,paint,steel)
    // The hood over the after guns also carries the boat derrick.
    const x=nep?-26.27:-26.98,d=nep?10.82:11.213
    y.block(x,b+2.32,0,d,7.271,v-b-2.52,paint,.597,.887)
    y.block(x,v-.21,0,d+.549,9.49,.209,steel,.617,1,wood)
    if(!nep){
        y.drum(x-.453,v,0,2.581,1.998,paint,16,2.413)
        y.drum(x-.453,v+1.9,0,2.419,.346,col.glass,16)
        y.drum(x-.453,v+2.196,0,2.611,.324,steel,16,2.599,wood)
        if(!l)walkway(y,x-.451,v+2.49,0,4.436,4.136,.75,.653)
    }
    if(l<2){
      for(const s of sides){
        const z=2.512*s
        for(const [a,q] of [[start,far-4.603],[far+4.12,16.918]]){
           if(!l){
             for(let j=a+.37;j<q-.21;j+=.693)y.tube([j,v-.137,z],[j,v-.597,z],.048,col.bolt,5)
             y.rail([[a,v,z],[q,v,z]],.91,1.511,.035)
           }
           // Built-up, haunched web at each end of the span.
           for(const r of sides){
             const c=r===1?a:q
             y.tri([c,v-.16,z],[c,v-2.161,z],[c+r*4.015,v-.16,z],paint,0,r*s>0)
             y.tube([c,v-2.031,z],[c+r*3.835,v-.223,z],.117,paint,6)
           }
        }
        const L=nep?11.71:12.87,z0=s*(nep?3.67:4.02)
        for(const d of [-1,1]){
           const station=far-9.641+d*3.57
           y.block(station,v+.028,z0*.733,.273,5.289,.406,paint,.071)
           y.tube([station,v-1.411,z],[station,v+.218,z0*1.4],.114,steel,5)
        }
        boat(y,far-9.56,v+.67,z0,L,s>0?paint:col.bolt,s<0)
        if(!nep){
           const x0=far+10.1
           for(const dx of [-3.21,3.21])y.block(x0+dx,v+.013,s*2.82,.391,5.221,.379,steel)
           boat(y,x0,v+.586,s*3.89,10.94,col.plate,s>0)
           for(const dx of [-2.366,2.366])y.block(x0+dx,v+1.862,s*3.879,.294,2.282,.26,paint)
           boat(y,x0-.38,v+2.17,s*3.88,8.12,col.canvas)
        }
        louvres(y,x-.231,b+2.929,s*3.522,3.181,1.439,s)
      }
      ladder(y,x-d*.49,b+2.36,1.316,v)
    }
 }else{
    y.part('shelterDeck')
    // Narrow centre run with removable transverse boat skids above P and Q.
    const a=3.112,e=17.361
    flat(y,[[e+2.014,3.407],[e,2.97],[e-1.641,2.131],[a+1.375,2.131],[a,3.038],[-1.478,3.092]],b+2.381,.18,steel,wood)
    flat(y,[[3.16,3.424],[-1.47,5.621],[-10.34,5.621],[-12.18,4.015]],v-.291,.29,steel,wood)
    flat(y,[[2.968,2.63],[-2.061,4.266],[-9.715,4.266],[-11.866,2.849]],b+2.377,v-b-2.64,paint,steel)
    if(l<2){
      for(const s of sides){
         const z=s*2.087
         if(!l)crosswork(y,a,e,z,b+2.5,v-.219,3.291)
         y.block((a+e)*.5,v-.263,z,e-a+.677,.188,.266,steel)
         louvres(y,-6.33,b+3.061,s*4.272,4.85,1.254,s)
         vent(y,-10.493,v,s*2.718,.841,s)
      }
      for(let i=0;i<4;i++){
         const x=4.723+i*3.433
         y.block(x,v-.309,0,.313,vin?13.342:12.71,.317,paint,.133)
         if(!l)for(const s of sides)y.tube([x,v-.817,2.068*s],[x,v-.223,4.878*s],.088,steel,6)
      }
      for(const s of sides){
         boat(y,9.351,v+.241,s*4.84,vin?12.692:11.98,col.plate,s<0)
         boat(y,10.688,v+.239,s*1.491,10.134,paint,s>0)
         if(s<0||vin)boat(y,9.81,v+1.776,s*4.793,8.763,col.bolt)
      }
    }
 }
 if(l>1)return
 y.part('boatCrane')
 const a=p.masts[1][0]+(p.key==='Colossus'?4.64:0)
 const heel=offset?p.key==='Colossus'?14.791:16.04:18.211
 const tower=p.key==='Colossus'
 const head=tower?19.37:p.masts[1][3]-1.392
 const pivot=[a+.556,heel,0],end=[a+(offset?14.427:15.563),heel+(offset?1.126:-3.27),0]
 if(tower){
   y.tube([a,v,0],[a,head,0],.333,paint,8,.212)
   for(const s of sides)y.tube([a-2.325,v,2.429*s],[a,head-.47,0],.211,steel,7)
 }
 y.tube([a,heel,0],pivot,.257,col.ring,8)
 y.tube(pivot,end,.26,steel,9,.152)
 y.cable([a,head-.15,0],end,.064,col.cable,.146)
 y.cable([a,head-.486,0],end,.046,col.ring,.108)
 if(!l)for(const s of sides){
    const at=[end[0]-.236,end[1]-.189,s*.065]
    y.tube(at,[end[0]-.156,end[1]-1.452,s*.031],.036,col.ring,5)
    y.tube([a,head-1.183,1.072*s],[a,head,0],.118,paint,6)
    if(!tower)y.cable([a,head-1.186,s*.843],end,.032,col.ring,.073)
 }
}
function highAngle(y,p,x,v,z,s){
 const l=y.level
 y.part('AA',{x,z,calibre:.076})
 y.drum(x,v,z,.713,.294,col.ring,10,.68)
 y.drum(x,v+.241,z,.396,1.037,steel,10,.291)
 y.tube([x,v+1.186,z-.428],[x,v+1.186,z+.428],.189,paint,8)
 const end=u=>[x-u*1.237,v+1.233+u*2.419,z+s*u*1.191]
 y.tube(end(-.22),end(.24),.168,col.dark,7,.131)
 y.tube(end(.235),end(1),.137,col.plate,7,.065)
 if(!l){
    y.tube(end(1),end(1.005),.05,col.black,7)
    y.tube([x+.33,v+1.075,z],[x-.544,v+1.286,z],.143,col.plate,6)
    y.block(x+.032,v+1.114,z,.476,.533,.489,paint)
 }
}
function aaDeck(y,p,{ladder}){
 const l=y.level,x=p.shelter.davits
 if(x){
    const b=deck(p,x),r=2.51,h=b+5.036
    y.part('aaStand')
    y.block(x,b,0,3.896,4.113,.169,steel)
    y.block(x,h-.231,0,r*1.631,r*2.208,.28,steel,.278,1,wood)
    for(const s of sides){
       for(const q of sides){
         y.tube([x+1.66*q,b,s*1.841],[x+1.66*q,h,s*1.841],.21,paint,l?5:8)
         if(!l)y.tube([x+1.66*q,b+.196,s*1.856],[x-1.66*q,h-.286,s*1.856],.1,col.plate,6)
       }
       y.block(x,h+.036,s*2.674,3.767,.152,.942,col.canvas,.116)
       if(l<2)vent(y,x+.864,b+.178,s*1.337,.769,s)
    }
    if(l<2){
      walkway(y,x,h+.059,0,4.122,5.427,1.058)
      ladder(y,x+1.911,b,.25,h+.309)
      highAngle(y,p,x,h,0,1)
      if(p.key==='StVincent')highAngle(y,p,-p.h*.803,deck(p,-p.h*.803),0,-1)
    }
 }else if(l<2){
   const stern=-.827*p.h
   for(const side of sides){
     if(side<0&&p.key==='Neptune')continue
     highAngle(y,p,stern,deck(p,stern),side*3.539,side)
   }
 }
}
export function wingWorks(y,p,tools){
 island(y,p,true);island(y,p,false)
 const eye=conning(y,p,tools)
 trestles(y,p,tools)
 aaDeck(y,p,tools)
 if(!y.level){
    y.part('afterFittings')
    for(const sign of sides){
       const x=p.shelter.offset?-61.381:-57.377
       skylight(y,x,deck(p,x),sign*4.184,.828)
       vent(y,x-2.796,deck(p,x-2.796),sign*4.045,.66,sign)
    }
 }
 return eye
}
