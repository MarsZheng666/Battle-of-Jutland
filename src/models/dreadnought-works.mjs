import {col,oval,chamfer,tint,IRON}from './yard.mjs'
import {deck}from './hull.mjs'
import {flat,ringBuoy,skylight,chests,louvres,vent,gangway,walkway}from './deckwork.mjs'
const steel=0x6d7a7f,wood=0x716256
const sides=[-1,1]
// Derive the shelter and the chart-room wings from each armoured box.
function bridge(y,p,{windows,ladder,finder}){
 const qe=p.key==='QE',r=p.key==='Revenge',id=p.key==='IronDuke',v=p.top,l=y.level
 const m=p.masts[0][0],x=p.bridge,d=r?4.98:qe?5.57:4.42,h=qe?12.32:id?12.68:11.49
 const admiral=p.id==='ironduke'||p.id==='barham',b=admiral?6.58:qe?5.76:5.24
 const roof=v+2.738,mid=v+7.15,a=qe?27.461:id?25.37:25.08
 const stations=qe?[[30.98,3.35],[28.27,5.74],[23,8.18],[16.42,8.28],[12.84,5.84]]
      :id?[[29.19,3.06],[25.38,6.44],[20.49,8.35],[14.1,8.35],[10.76,4.7]]
      :[[28.55,3.819],[23.86,7.49],[9.438,7.29],[7.03,5.28]]
 y.part('bridge')
 flat(y,stations,v-.13,2.67,tint(steel,.88),col.plate)
 const aDeck=flat(y,stations.map(([x,z])=>[x,z+.211]),v+2.468,.27,steel,wood)
 if(!l){
    y.rail([...aDeck,aDeck[0]],.894,1.927,.035)
    for(const s of sides){
       const px=qe?19.37:id?21.37:18.39
       louvres(y,px,v+.594,s*(qe?8.255:id?8.18:7.421),2.84,1.433,s)
       gangway(y,px-5.067,v,s*8.52,2.749,2.77,.867)
       for(const j of [-1,1]){
          const f=qe?24+j*1.39:id?24+j*.93:16+j*2.38,w=qe?7.864:id?7.52:7.51
          y.tube([f,v+1.84,s*(w-2)],[f,v+1.84,s*w],.239,col.gun,11,.235)
          y.tube([f,v+1.84,s*w],[f,v+1.84,s*(w+.024)],.157,col.glass,10)
       }
    }
 }
 // Conning tower with slotted viewing armature and forward range hood.
 y.part('conning')
 const radius=qe?3.336:id?3.078:3.307
 const hood=p.id==='valiant'||p.id==='marlborough'?1.05:.936
 y.drum(a,roof-.118,0,radius,2.36,steel,21,radius*.964)
 y.drum(a,roof+2.214,0,radius*.966,.38,col.black,21)
 y.drum(a,roof+2.576,0,radius,.61,col.plate,21,radius*.91,col.bolt)
 if(l<2){
    for(let j=-5;j<=5;j++){
       const xx=a+Math.cos(j*.397)*radius*.957,z=Math.sin(j*.397)*radius*.957
       y.tube([xx,roof+2.132,z],[xx,roof+2.68,z],.117,steel,6)
    }
    finder(y,p,a,roof+3.169,0,hood,qe?5.05:4.78)
    if(!l)for(const s of sides){
       ringBuoy(y,a-.353,roof+1.22,s*(radius+.094),1.055)
       y.cable([a+2.77,roof+.19,s*1.759],[a+3.071,roof+2.056,s*1.72],.051,col.bolt)
    }
 }
 // Ribbed legs, two offset open galleries, compass stand, lightly
 // screened platform at the centre of the mast rather than tiered boxes.
 y.part('bridge')
 const f=m+.239,u=v+h,bridge=m+1.544
 y.block(f,roof-.07,0,4.426,6.93,4.226,steel,.434,.966,col.gun)
 const gallery=flat(y,[[m+3.72,3.359],[m+1.21,8.207],[m-2.794,8.207],[m-3.397,3.975]],mid-.316,.314,col.plate,wood)
 y.block(f,mid,0,3.981,4.249,5.5,steel,.363,.74)
 y.block(f,mid+.288,0,4.3,7.131,1.068,col.plate,.293)
 const middle=v+9.29
 if(l<2){
    windows(y,p,f,roof+3.096,0,4.45,6.95,.78)
    windows(y,p,f,mid+1.311,0,4.336,7.23,.778)
    y.block(f,mid+2.066,0,4.588,7.76,.191,col.gun,.33,.98,steel)
    for(let s of sides){
       const z=7.984*s
       for(const j of [1,-1]){
          y.tube([m+j*1.78,roof+.32,s*3.42],[m-.62+j*1.891,mid-.12,z],.13,col.gun,7)
          y.tube([m+j*1.57,mid+.148,s*3.07],[bridge+j*1.97,u-.081,b*.889*s],.147,col.plate,6)
       }
       y.rail([[m+1.916,mid,s*6.871],[m+1.192,mid,z],[m-2.62,mid,z],[m-3.187,mid,s*4.099]],.961,1.68,.047,true)
       if(admiral){
         y.block(m+1.63,middle,0,4.428,b*1.658,.275,col.gun,.466,1,wood)
         y.rail([[m+3.45,middle+.281,s*4.33],[m+.074,middle+.281,s*5.411],[m-.513,middle+.281,s*3.097]],.96,1.94,.034)
       }
       ladder(y,m-2.117,roof,2.843*s,mid)
       ladder(y,m-1.842,mid,s*2.551,u)
       if(!l){
          chests(y,m-1.12,mid,s*5.963,s)
          y.drum(m+.98,mid,s*5.77,.228,1.16,col.ring,8,.312,col.brass)
          for(let j=0;j<5;j++){
             y.cable([bridge+j*.478,mid-.25,5.947*s],[m-2.264+j*.926,mid-.201,1.613*s],.054,col.plate)
          }
       }
    }
 }
 const nose=x+d*.429
 const shape=[[nose,b*.533],[nose-1.04,b*.866],[m+1.819,b],[m-1.556,b],[m-2.311,b*.63]]
 const floor=flat(y,shape,u-.264,.322,col.gun,wood)
 if(l<2){
    const skirt=floor.map(([x,y,z])=>[x,y+1.45,z])
    y.band(floor,skirt,id?0x96918a:r?0x747d7f:0x888c89)
    y.band(floor,skirt,0x787671,false,0,true)
    y.rail([...floor,floor[0]],1.49,1.084,.035)
    for(const s of sides){
      y.drum(bridge,u+.056,s*2.942,.297,1.32,col.plate,9,.182,col.brass)
      y.block(bridge+.339,u+1.373,s*2.942,.81,.527,.33,col.gun)
      y.tube([bridge+.672,u+1.597,s*2.942],[bridge+.97,u+1.597,s*2.942],.137,col.black,7)
      y.tube([m-.336,u+.123,s*(b-.221)],[m-.336,u+1.961,s*(b-.221)],.074,col.plate,7)
      y.drum(m-.336,u+1.95,s*(b-.221),.169,.336,s>0?0x496756:0x883e39,8,.162,col.plate)
      if(!l){
         y.tube([f+1.424,middle+.27,s*2.06],[nose-.24,u-.15,s*3.33],.146,steel,7)
         y.tube([bridge,u+1.604,s*2.747],[bridge,u+1.604,s*3.11],.099,col.bolt,6)
         ringBuoy(y,m+.89,u+.752,s*(b+.126))
      }
    }
    y.drum(bridge+.31,u+.037,0,.379,1.284,0x5c4940,9,.328,col.brass)
 }
 return [nose-.628,u+1.987,1.469]
}


function boats(y,p,tools,place){
 const [x,z,size,rise,kind]=place
 const b=p.top,l=y.level
 for(const s of sides){
    const v=b+rise
    for(let k of sides){
       const a=x+.318*size*k,sts=z*s
       y.block(a,v-.374,sts,.579,3.499,.235,steel,.199)
       for(let j of sides){
          const bot=[a,b-.04,sts+j*1.136],top=[a,v-.257,sts+j*1.247]
          y.tube(bot,top,.09,col.gun,6)
          if(!l)y.tube([a+.694,b,bot[2]],top,.048,col.plate,5)
       }
       if(!l){
          const aa=[a,v+1.97,sts-s*1.739],bb=[a,v+2.416,sts]
          y.tube([a,v-.24,aa[2]],aa,.13,steel,6,.082)
          y.tube(aa,bb,.084,col.bolt,6)
          y.cable(bb,[a,v+.139,sts],.029,col.cable)
       }
    }
    tools.boat(y,x,v-.063,s*z,size,kind===2?0x7f8b8c:0xc5c0ae,kind===1)
    if(kind===2&&!l){
       y.block(x+.784,v+1.055,s*z,2.253,1.682,.867,0x695f54,.36,1,col.boat)
       y.block(x+.784,v+1.507,s*z,2.29,1.717,.261,col.glass,.36)
       y.drum(x-1.213,v+1.153,s*z,.23,1.38,col.gun,8,.214,col.black)
    }
 }
}
function stokeholds(y,p,tools){
 const l=y.level,id=p.key==='IronDuke',r=p.key==='Revenge'
 const b=p.top
 for(const [i,[x,d,w,h]]of p.stacksPlan.entries()){
    y.part('uptake',{i})
    const depth=d+(i&&id?2.63:r?3.67:4.18),beam=w+(id&&i?3.42:5.47)
    y.block(x,b-.03,0,depth,beam,2.474,steel,.61,.981,col.gun)
    y.block(x,b+2.33,0,depth+.461,beam+.23,.345,col.gun,.618,1,wood)
    if(l>1)continue
    for(const s of sides){
       louvres(y,x,b+.572,s*(beam*.49),depth*.62,1.53,s)
       if(r)continue
       for(const j of sides){
          if(j<0&&i&&id)continue
          const a=x+j*(.5*d+.599)
          chests(y,a,b+2.678,s*(beam*.31),s)
          if(!l)vent(y,x+j*1.397,b+2.678,(beam*.5-.802)*s,.807,s)
       }
    }
 }
 if(r){
    y.part('afterDeck')
    flat(y,[[7.791,7.412],[3.136,8.197],[-15.357,8.342],[-19.391,5.506]],b-.067,2.537,steel,wood)
    if(l<2)for(const s of sides){
       louvres(y,-2.05,b+.81,s*8.335,6.144,1.228,s)
       louvres(y,-11.68,b+.81,s*8.347,4.91,1.228,s)
       if(!l)vent(y,-14.623,b+2.478,s*1.454,1.071,s)
    }
 }
 if(l>1)return
 y.part('skids')
 const arms=id?[[-.077,7.178,11.31,1.625,2],[2.23,10.42,8.88,1.447,1]]
     :r?[[-5.483,6.54,11.67,3.01,2],[-6.378,3.627,10.5,3.016,1],[-10.693,9.7,8.92,1.27,1]]
     :[[-7.993,6.627,10.676,2.681,2],[4.49,7.173,10.785,2.642,1],[3.092,10.267,8.7,1.417,1]]
 for(const a of arms)boats(y,p,tools,a)
 const x=id?3.426:r?-.77:-17.513
 if(id){
    y.drum(x,b,0,.464,14.35,col.plate,10,.24)
    y.drum(x,b+14.31,0,.31,.087,col.black,9)
    for(const s of sides)y.cable([x,b+14.38,0],[p.masts[0][0],p.masts[0][3]-2.66,6.81*s],.033,col.cable,.216)
 }else{
    const m=p.masts[1][0]
    const root=[m,b+4.72,0],tip=[x+1.43,b+7.881,.112]
    y.tube(root,tip,.283,steel,9,.155)
    y.cable(tip,[m,p.masts[1][3]-.382,0],.069,col.plate,.216)
    y.cable(tip,[tip[0],b+4.93,tip[2]],.057,col.gun)
 }
}


function rear(y,p,{finder,windows,ladder}){
 const id=p.key==='IronDuke',r=p.key==='Revenge',v=p.side,l=y.level
 const b=id?-32.54:r?-23.45:-27.94
 y.part('afterControl')
 const bow=id?-26.07:r?-17.325:-22.873
 const w=id?6.148:6.808,top=p.top+2.54
 const mid=[[bow,w*.575],[b+1.93,w],[b-2.21,w],[b-5.671,w*.677]]
 flat(y,mid,v-.128,top-v,steel,col.gun)
 flat(y,mid.map(([x,z])=>[x,z+.118]),top-.173,.258,col.plate,wood)
 y.block(b+.38,top,0,4.622,5.76,2.293,tint(steel,.92),.477,.932,col.plate)
 if(l>1)return
 windows(y,p,b+.38,top+.973,0,4.684,5.796,.797)
 y.block(b+.396,top+2.147,0,5.01,6.22,.294,col.gun,.426,1,col.bolt)
 if(id)finder(y,p,b+.574,top+2.426,0,.84,4.775)
 else finder(y,p,b-1.662,top+2.426,0,.743,5.116)
 for(const s of sides){
    chests(y,b-.387,top+.089,s*5.021,s)
    y.rail(mid.map(([x,z])=>[x,top+.108,z*s]),1.09,2.15,.03)
    ladder(y,b-2.145,top+.055,1.46*s,top+2.416)
    louvres(y,b,p.top+.486,s*w,2.697,1.535,s)
    if(!l){
       ringBuoy(y,b-1.376,p.top+1.455,s*(w+.198),.941)
       gangway(y,p.step-2.91,v,s*(w+1.917),p.raise,3.114)
       const x=(p.step-3.83)
       y.drum(x,v,s*8.793,.492,.632,col.gun,8)
       if(!r)for(const j of [1,-1])skylight(y,-13.87+(id?4.07:r?1:1.4)*j,p.top,s*(id?7.975:4.98),.777)
    }
 }
}
export function dreadnought(y,p,tools){
 const eye=bridge(y,p,tools)
 stokeholds(y,p,tools)
 rear(y,p,tools)
 return eye
}