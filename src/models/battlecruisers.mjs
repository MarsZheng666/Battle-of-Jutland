import {col,oval,plus,tint,chamfer,IRON,GLASS}from './yard.mjs'
import {deck}from './hull.mjs'
import {flat,walkway,ringBuoy,gangway,louvres,vent,chests,skylight}from './deckwork.mjs'
// Reconstruction of the three 13.5-inch battlecruiser designs. Not common
// with contemporary battleships. Drawing keys are in data/outfit.mjs.
// The 4-inch embrasures, boat complement and temporary canvas are inferred.
const sides=[-1,1]
const paint=0x68777d
const brown=0x766152
export const cats=p=>['Lion','QueenMary','Tiger'].includes(p.key)
export function casemate(y,p,x,v,z,s,heading,upper=false){
 const n=y.level?7:12,k=.102,az=s*heading,c=Math.cos(az),d=Math.sin(az)
 const q=(a,b=0,t=0)=>[x+c*a-d*t,v+1.24+b,z+d*a+c*t]
 y.part('secondary',{x,z,inside:!upper,calibre:k})
 if(y.level<2){
    if(!upper){
       // Dark reveal and splinter hood cut into the superstructure.
       const slit=(a,b,r)=>q(a,b,r)
       for(const i of sides){
         y.face(slit(-1.02,-.64,i*1.51),slit(-1.02,.65,i*1.51),slit(.98,.65,i*1.39),slit(.98,-.64,i*1.39),col.ring,0,i<0)
         y.face(slit(-1.02,i*.644,-1.51),slit(-1.02,i*.644,1.51),slit(.98,i*.644,1.39),slit(.98,i*.644,-1.39),i===1?paint:col.gun,0,i<0)
       }
       y.face(q(1.015,-.64,-1.36),q(1.015,.64,-1.36),q(1.015,.64,1.36),q(1.015,-.64,1.36),col.shadow)
       y.face(q(1.026,-.559,-1.25),q(1.026,.577,-1.25),q(1.026,.577,1.25),q(1.026,-.559,1.25),col.black)
       if(!y.level)for(const h of sides){
         y.tube(q(1.029,h*.611,-1.417),q(1.029,h*.611,1.417),.068,col.bolt,5)
         for(let i=0;i<4;i++)y.tube(q(1.044,h*.61,-1.19+i*.777),q(1.106,h*.61,-1.19+i*.777),.041,col.gun,5)
       }
    }else{
       y.drum(x,v,z,.733,.286,col.ring,10,.62)
       y.drum(x,v+.27,z,.412,.91,col.plate,9,.295)
       y.block(x,v+.957,z,.722,.82,.56,col.dark,.176)
       const f=z+.59*s
       y.block(x,v+.341,f,2.33,.228,1.62,paint,.35,.87,col.bolt)
       y.block(x,v+1.94,z+.222*s,2.02,.953,.107,col.plate)
       if(!y.level)for(const e of sides)y.tube([x+.82*e,v+.47,f],[x+.89*e,v+1.96,z-.17*s],.047,col.bolt,5)
    }
 }
 y.tube(q(.573),q(1.68,.049),k*1.63,col.plate,n,k*1.33)
 y.tube(q(1.63,.049),q(3.622,.124),k*1.35,col.gun,n,k*.911)
 if(!y.level){
    y.tube(q(3.54,.12),q(3.671,.127),.109,col.plate,9)
    y.tube(q(3.669,.127),q(3.677,.127),.069,col.black,9)
 }
}
function shelters(y,p){
 const v=p.top,q=p.key==='QueenMary',l=y.level
 const forward=[[40.57,3.23],[35.86,7.263],[30.3,q?10.21:10.77],[26.36,q?11.25:11.59],[25.54,q?11.08:11.52]]
 const aft=[[-25.83,3.31],[-28.68,6.47],[-36.42,10.92],[-43.62,10.72],[-51,7.04],[-58.64,2.13]]
 y.part('shelter')
 for(const path of [forward,aft]){
   flat(y,path,v-.09,2.67,paint,col.plate)
   if(l<2){
      flat(y,path.map(([x,z])=>[x,z+.05]),v+.06,.167,col.ring)
      flat(y,path.map(([x,z])=>[x,z+.176]),v+2.45,.192,col.plate,brown)
   }
 }
 if(l>2)return
 for(const s of sides){
   const w=q?[5.88,8.17,10.47,9.07,7.97,10.54,10.43,7.62]:[5.97,8.661,10.88,9.23,8.27,10.56,10.45,7.72]
   const dir=[.639,.953,1.281,1.312,1.049,1.464,1.732,2.18]
   for(const [i,x]of p.second.entries())casemate(y,p,x,v+(i===3?2.65:0),s*w[i],s,dir[i],i===3)
   if(l===2)continue
   y.part('shelter')
   for(const x of [-33.8,-40.75,-45.4,-51.41]){
     const z=s*(x< -49?5.62:x< -44?7.71:8.62)
     if(x===-40.75)chests(y,x,v+2.658,z,s)
     else if(x===-33.8)skylight(y,x,v+2.647,z,.767)
     else y.drum(x,v+2.65,z,.481,.646,col.plate,9,.529,col.gun)
   }
   for(const a of [aft.slice(2),forward.slice(0,3)]){
      const path=a.map(([x,z])=>[x,v+2.674,s*z])
      y.rail(path,.914,1.74,.033)
   }
   const stern=[[-52,6.117],[-58.68,2.11]]
   if(s>0)flat(y,stern,v+2.61,.173,paint)
   gangway(y,-58.1,v,4.3*s,2.63,3.1)
   gangway(y,22.84,v,10.3*s,2.66,2.71)
   if(!l){
     ringBuoy(y,-54.76,v+1.37,s*4.821,.878)
     ringBuoy(y,34.87,v+1.5,s*8.51,.928)
     y.block(-41.29,v+.16,s*10.94,.943,.112,1.94,0x546064,.437,.974)
     y.cable([-41.13,v+.951,s*11.019],[-41.54,v+.951,s*11.019],.036,col.bolt)
   }
 }
}


// Armoured conning position and narrow flying bridge. The high screen
// carried by these ships was supported on a light open framework.
function navigation(y,p,tools){
 const {finder,windows,ladder}=tools
 const tiger=p.key==='Tiger',queen=p.key==='QueenMary',pr=p.id==='princessroyal'
 const v=p.top,base=v+(tiger?.019:2.673),x=p.bridge,m=p.masts[0][0],l=y.level
 const con=tiger?34.18:queen?36.06:36.32,ctr=tiger?28.9:30.43
 const k=tiger?.91:1
 const top=v+(tiger?11.51:11.44),roof=top+.231
 y.part('conning')
 y.drum(con,base-.036,0,3.32*k,v+5.16-base,tint(paint,.87),18,3.16*k,col.plate)
 y.drum(con,v+5.119,0,3.17*k,.345,col.shadow,20)
 y.drum(con,v+5.447,0,3.318*k,.454,col.bolt,20,3.11*k,col.plate)
 if(l<2){
    for(let j=-6;j<=6;j++){
      const a=j*.352
      y.tube([con+Math.cos(a)*3.144*k,v+5.105,Math.sin(a)*3.144*k],[con+Math.cos(a)*3.144*k,v+5.474,Math.sin(a)*3.144*k],.117,col.plate,5)
    }
    finder(y,p,con-.66,v+5.865,0,.713,4.45)
 }
 y.part('bridge')
 if(tiger){
    flat(y,[[37.73,5.51],[35.6,7.46],[26.28,7.71],[22.6,5.3]],v,2.46,paint,col.plate)
    if(l<2)for(const s of sides){
       louvres(y,26.68,v+.54,s*7.72,2.27,1.67,s)
       gangway(y,22.41,v,s*7.82,2.473,3.09)
       chests(y,27.49,v+2.48,s*5.11,s)
    }
 }
 const run=tiger?8.39:7.2,first=v+5.93
 const firstLevel=tiger?2.36:2.671
 y.block(ctr,v+firstLevel,0,run,7.16,first-v-firstLevel,tint(paint,.929),.461,.993,col.plate)
 y.block(ctr,v+5.923,0,4.19,3.81,top-v-5.913,paint,.387,.939,col.gun)
 const shelter=queen?8.03:pr?7.84:7.47
 flat(y,[[ctr+3.67,3.43],[ctr+1.22,shelter],[ctr-3.54,shelter],[m-1.3,3.14]],first-.28,.302,col.plate,brown)
 const navigation=first+2.42
 y.block(ctr,navigation-.286,0,6.37,11.9,.258,col.plate,.476,1,brown)
 y.block(ctr,navigation-.02,0,4.315,6.62,1.09,paint,.36)
 if(l<2){
    windows(y,p,ctr,first-.948,0,run+.052,7.23,.641)
    windows(y,p,ctr,navigation+1.021,0,4.36,6.66,.913)
    y.block(ctr,navigation+1.91,0,4.82,7.28,.173,col.gun,.344,.98,col.bolt)
    if(pr||tiger)walkway(y,ctr,navigation+2.07,0,4.54,6.91,.68)
    for(const s of sides){
       const w=s*shelter
       y.rail([[ctr+3.65,first+.01,3.54*s],[ctr+1.15,first+.01,w],[ctr-3.6,first+.01,w],[m-1.32,first+.01,s*3.14]],.861,1.35,.032)
       y.rail([[ctr+3.124,navigation,s*3.95],[ctr+2.112,navigation,s*5.847],[ctr-1.974,navigation,s*5.85],[ctr-3.1,navigation,3.978*s]],1.069,1.29,.044,true)
       for(const d of [-1,1]){
          y.tube([ctr+d*2.14,v+firstLevel+.133,s*3.06],[ctr+d*1.809,first-.12,w*.94],.141,col.plate,6)
          y.tube([ctr+d*1.79,first,w*.729],[ctr+d*1.829,navigation-.12,w*.69],.128,col.bolt,6)
       }
       ladder(y,ctr-2.22,first,4.08*s,navigation)
       ladder(y,ctr-2.34,navigation,3.16*s,top)
       if(!l){
          ringBuoy(y,ctr+1.17,navigation+.532,6.046*s,.943)
          for(let i=0;i<3;i++){
             y.block(ctr+1.42-i*1.423,v+firstLevel+.123,s*3.61,.956,.141,1.97,col.plate,.465,1,col.gun)
             y.tube([ctr+1.42-i*1.423,v+firstLevel+1.58,s*3.63],[ctr+1.42-i*1.423,v+firstLevel+1.58,s*3.78],.19,col.glass,9)
          }
          for(const w of [3.54,4.19])y.tube([ctr+.536,navigation-1.48,s*w],[ctr-1.58,navigation-.114,s*w],.056,col.plate,5)
       }
    }
 }
 const bow=x+(tiger?3.38:3.59),stern=m-.36
 const platform=[[bow,4.13],[bow-1.51,5.137],[m+.54,5.137],[stern,4.1]]
 const edge=flat(y,platform,top-.186,.379,col.plate,brown)
 if(l<=1){
    const skirt=edge.map(([x,v,z])=>[x,v+1.491,z])
    y.band(edge,skirt,pr?0x999991:tiger?0x868a88:0x8d8f87)
    y.band(edge,skirt,0x817f71,false,0,true)
    y.rail([...edge,edge[0]],1.531,1.243,.033)
    for(const s of sides){
      y.tube([ctr+1.33,navigation-.16,2.388*s],[bow-.292,top-.16,4.102*s],.11,col.plate,6)
      y.tube([ctr-1.63,navigation-.16,2.388*s],[m+.527,top-.16,4.821*s],.11,col.plate,6)
      const lmp=s*4.871
      y.drum(ctr,roof,lmp,.139,1.732,col.plate,7)
      y.drum(ctr,roof+1.7,lmp,.19,.323,s>0?0x48695a:0x80372f,8,.185,col.plate)
      const j=3.42*s
      y.drum(x+.931,roof,j,.225,1.186,col.ring,7,.136)
      for(const f of [-.12,.12])y.tube([x+.68,roof+1.3,j+f],[x+1.32,roof+1.15,j+f],.112,col.bolt,7,.133)
      if(!l)for(let j=0;j<6;j++){
         const i=stern+1.03+1.084*j
         y.cable([i,top+.19,s*5.15],[i,top+1.65,s*5.15],.024,col.plate)
      }
    }
    y.drum(x-.477,roof,0,.79,1.03,0x5a5140,12,.613,col.brass)
    y.drum(x-.477,roof+1.04,0,.461,.174,col.brass,9,.37,col.black)
 }
 return [bow-.476,roof+1.926,1.631]
}


// Separate derricks, breast hooks and falls support the ship's boats. In
// wartime many boats were landed, so the remaining loads are illustrative.
export function boatSkids(y,x,z,v,w,tools,kind=0){
 if(y.level>1)return
 y.part('skids')
 const s=Math.sign(z),d=.32*w
 for(const i of sides){
    const a=x+i*d,b=z-s*w*.186
    y.block(a,v-.349,z,.28,w*.29,.28,paint)
    y.tube([a,v-.91,b],[a,v+1.65,b],.109,col.bolt,6,.094)
    y.tube([a,v+1.65,b],[a,v+2.53,z],.087,paint,6)
    y.cable([a,v+2.51,z],[a,v+.49,z],.037)
    if(!y.level){
       y.tube([a,v+2.09,z],[a,v+2.34,z],.141,col.ring,6)
       y.cable([a,v+.843,b],[a,v+2.49,z],.03)
    }
 }
 tools.boat(y,x,v,z,w,kind===1?0x848987:0x969791,kind>0)
 if(!kind&&!y.level){
   y.block(x+.49,v+1,z,w*.252,w*.185,.764,0x625a50,.34,.962,col.canvas)
   y.drum(x-1.24,v+1.062,z,.224,1.377,col.ring,8,.22,col.black)
   y.cable([x+3.18,v+1,z],[x+3.29,v+2.15,z],.042,col.boat)
 }
}
function intakes(y,p,X,a,b){
 const [x,d,w]=p.stacksPlan[X],deck=p.top-.03
 y.part('boiler')
 y.block(x,deck,0,a,b,1.737,paint,.37,1,col.plate)
 if(y.level===0)for(const s of sides){
   louvres(y,x,deck+.274,b*.494*s,a*.647,1.24,s)
   y.block(x,deck+1.68,b*.481*s,a*.739,.424,.167,col.edge,.166)
   for(const e of sides){
      const h=x+e*(d*.5+.83)
      if(a-d>2.4&&b-w>2.4)vent(y,h,deck+1.744,s*(b*.5-.827),.762,s)
   }
 }
}
function afterDeck(y,p,tools){
 const {finder}=tools
 const q=p.key==='QueenMary',m=p.masts[1][0],v=p.top,l=y.level,b=v+2.678,h=p.stacksPlan[2][0]
 y.part('afterHouse')
 y.block(-55.63,b-.211,0,3.62,4.643,2.56,paint,.387,.847,col.gun)
 y.block(-55.63,b+2.28,0,3.984,4.739,.294,col.plate,.49,1,brown)
 y.block(h+.122,b-.12,0,6.77,8.939,1.23,col.plate,.161,.95,paint)
 if(l>1)return
 if(!q)finder(y,p,-55.64,b+2.524,0,.701,4.68)
 else {
    y.drum(-55.64,b+2.53,0,1.021,1.066,col.plate,12)
    y.drum(-55.64,b+3.55,0,.697,.53,col.bolt,9,.61)
 }
 y.drum(m,b,0,1.86,1.17,col.gun,14,1.474)
 y.tube([m,b+.99,0],[m-16.73,b+9.36,0],.206,col.gun,9,.139)
 for(const s of sides){
    const heel=[m,b+11.48,s*.32],head=[m-16.77,b+9.41,s*.087]
    y.cable(heel,head,.043,col.cable,.122)
    y.cable(plus(heel,[0,-1.053,0]),head,.04)
    y.cable(head,plus(head,[0,-2.71,s*.27]),.036)
    boatSkids(y,-46.55,2.219*s,b+.506,11.09,tools,0)
    boatSkids(y,-42.99,5.456*s,b+.431,8.4,tools,1)
    if(!l){
       y.block(m-16.77,b+6.543,.263*s,.209,.16,.343,col.gun,.462)
       y.tube([m,b+1.15,s*.48],[m-2.389,b+1.16,s*5.349],.103,col.plate,5)
       y.tube([m,b+6.12,s*.339],[m-2.389,b+.966,s*5.349],.091,col.gun,6)
       louvres(y,-55.41,b+.352,2.15*s,1.37,1.052,s)
       ringBuoy(y,-56.22,b+1.572,2.162*s,.873)
       chests(y,-26.886,b+1.11,3.27*s,s)
       chests(y,-35.33,b+.016,3.35*s,s)
       vent(y,-32.87,b,4.939*s,.944,s)
       gangway(y,-53.038,b,s*2.21,2.58,-2.16,.784)
    }
 }
}
function tigerBoats(y,p,tools){
 const v=p.top,l=y.level
 y.part('torpedoControl')
 // Armoured after control tower immediately abaft the third funnel.
 y.block(-14.04,v,0,3.184,6.24,4.987,paint,.53,.934,col.plate)
 y.block(-14.146,v+4.872,0,3.371,7.83,.341,col.plate,.56)
 if(l<2)tools.finder(y,p,-13.971,v+5.17,0,.972,6.183)
 y.part('boatDeck')
 flat(y,[[22.7,7.67],[18.74,10.115],[-9.37,10.115],[-14.476,5.72]],v+1.827,.318,paint,0x6a6053)
 for(const [i,e]of p.stacksPlan.entries())intakes(y,p,i,e[1]+3.22,10.4)
 if(l>1)return
 const derrick=p.masts[1][0]
 y.drum(derrick,v,0,1.541,4.46,col.plate,12,1.056)
 y.drum(derrick,v+4.41,0,.426,8.9,col.gun,8,.265)
 if(!l)tools.ladder(y,derrick+.467,v+3.94,0,v+13.52)
 for(const s of sides){
    for(let i=0;i<7;i++){
       const x=19.17-4.834*i
       y.tube([x,v,8.316*s],[x,v+1.996,8.316*s],.146,paint,6)
       y.tube([x,v+.46,8.316*s],[x,v+1.91,6.3*s],.092,paint,6)
    }
    boatSkids(y,14.27,7.674*s,v+2.52,10.77,tools,0)
    boatSkids(y,.77,7.83*s,v+2.52,10.59,tools,2)
    boatSkids(y,-8.46,7.62*s,v+2.52,6.764,tools,1)
    const foot=[derrick,v+6.53,s*.26],tip=[-3.866,v+5.116,s*5.73]
    y.tube(foot,tip,.147,paint,8,.119)
    y.cable([derrick,v+13.31,0],tip,.076)
    y.cable(tip,plus(tip,[0,-1.297,0]),.046)
    y.rail([[19.12,v+2.175,s*10.073],[-9.11,v+2.175,s*10.08]],.84,1.71,.033)
    louvres(y,-14.07,v+1.423,s*3.078,1.922,1.93,s)
    for(const x of [-26.133,-31.979,-43.95])skylight(y,x,deck(p,x),8.36*s,.914)
    gangway(y,-40.69,deck(p,-40.69),s*7.72,p.raise,2.459)
    if(!l){
       y.cable([p.masts[0][0],.933*p.masts[0][1],s*5.826],[p.h*.96,p.top+4.16,.14*s],.037,col.cable,.911)
       y.cable([p.masts[0][0],.933*p.masts[0][1],s*5.826],[derrick,v+13.32,0],.033,col.cable,.057)
    }
 }
}


export function battlecruiser(y,p,tools){
 const v=p.top,l=y.level,tiger=p.key==='Tiger',q=p.key==='QueenMary'
 if(!tiger)shelters(y,p)
 const eye=navigation(y,p,tools)
 if(tiger)tigerBoats(y,p,tools)
 else {
    afterDeck(y,p,tools)
    intakes(y,p,0,8.21,9.14)
    intakes(y,p,1,11.82,9.13)
    // Ventilator trunks between the casings and Q gunhouse.
    y.part('stokehold')
    flat(y,[[21.31,4.211],[15.42,5.264],[9.95,5.244],[-.82,3.061]],v-.026,1.31,paint,col.gun)
    if(l<=1)for(const s of sides){
      chests(y,1.77,v+.021,5.32*s,s)
      skylight(y,-19,v,3.91*s)
      for(let x of [-12.61,-5.368,5.771])skylight(y,x,v,s*(q?10.29:9.207),.79)
      if(q){
         if(s>0)flat(y,[[24.7,9.426],[16.03,8.874],[13.02,6.414]],v+1.72,.243,col.gun,col.boat)
         boatSkids(y,19.12,7.29*s,v+2.302,9.84,tools,1)
         y.tube([16.53,v,7.59*s],[16.53,v+1.82,7.59*s],.162,paint,7)
      }
      const x=14.37
      y.tube([x,v,s*3.06],[x,v+8.93,3.06*s],.144,paint,7)
      y.tube([x,v+2.229,3.06*s],[x+3.984,v+8.699,6.04*s],.119,paint,7)
      y.cable([x,v+8.93,3.06*s],[x+3.99,v+8.74,6.04*s],.036)
      y.cable([x+3.99,v+8.74,6.04*s],[x+3.99,v+4.348,6.04*s],.038)
      louvres(y,14.77,v+.227,5.324*s,4.32,.936,s)
      vent(y,-1.458,v,.906*s,.899,s)
    }
 }
 return eye
}