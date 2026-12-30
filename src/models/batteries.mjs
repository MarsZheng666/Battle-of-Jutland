import {oldStations,oldBattery}from './predreadnought.mjs'
import {deckGuns}from './wing-works.mjs'
import {sixBattery,sixStations}from './six-inch.mjs'
import {Yard,col,tint,IRON,oval}from './yard.mjs'
import {deck,hullPoint}from './hull.mjs'
// Casemates have a sill, a continuous armoured side return, cheeks,
// shadowed aperture, rotating shield, lintel and a common deck above.
// In particular the German flush-deck cruisers carried a battery deck
// BELOW their weather deck, independent of any forecastle break.
const recessed=new Set(['QE','IronDuke','Erin','Canada','Revenge','Tiger','Agincourt','Edinburgh','Devonshire'])
const enclosedBL=p=>['Canada','Agincourt'].includes(p.key)
const fourInch=p=>['Caroline','Calliope','Cambrian','Arethusa'].includes(p.key)
export function caseStations(p){
 if(p.preDread)return oldStations(p)
 if(p.shelter)return p.shelter.stations
 if(p.battery)return sixStations(p)
 if(fourInch(p)){
   const stations=[]
   for(const side of [-1,1])for(const [j,x]of p.second.entries()){
      const base=deck(p,x)+.028
      const z=side*Math.min(hullPoint(p,x,base+1.33,1)[2]-1.11,p.w*.714)
      const bow=x>.28*p.length,front=x>.1*p.length
      const home=side*(bow?.142:front?1.164:x>0?1.475:1.796)
      stations.push({name:(side<0?'P':'S')+(j+1)+'-4',x,z,rim:base+1.136,home,pitchY:0,pivot:0,
        k:.293,d:3.41,h:1.39,length:3.58,barrels:1,separation:0,bore:.102,secondary:true,light:true,bow,front})
   }
   return stations
 }
 if(!enclosedBL(p)&&(!p.large||!p.german||!p.secondary.includes('× 150 mm')))return []
 const stations=[]
 for(const side of [-1,1])for(const [j,x]of p.second.entries()){
   const base=deck(p,x)-2.69,z=side*(hullPoint(p,x,base+1.33,1)[2]-.29)
   const spread=Math.abs(x)>p.h*.261?.486:.19
   const home=side*Math.acos(Math.sign(x||1)*spread)
   // The pivot is near the outer face of the revolving gun shield.
   // A shot is confined to its own side of the battery.
   const name=(side<0?'P':'S')+(j+1)+'-15'
   const bore=enclosedBL(p)?.152:.15,scale=bore*35
   stations.push({name,x:x+Math.sign(x||1)*spread*.97,z:z+side*1.05,rim:base+1.373,
     home,pitchY:0,pivot:0,k:.47,d:2.4,h:1.11,length:scale*1.016-1.042,
     barrels:1,separation:0,bore,secondary:true,bl:enclosedBL(p)})
 }
 return stations
}
function gunShield(t,l){
 const y=new Yard(l)
 y.part('shield',{name:t.name})
 const wall=[[.761,.222],[.766,.79],[.471,.98],[-.276,.98]]
 for(const s of [-1,1]){
   for(let j=1;j<wall.length;j++){
      const a=wall[j-1],b=wall[j]
      const skirt=(p,up)=>[p[0]-up*.143,up*1.57-.837,p[1]*s]
      y.face(skirt(a,0),skirt(b,0),skirt(b,1),skirt(a,1),col.plate,IRON,s===1)
      if(!l)y.tube(skirt(a,0),skirt(a,1),.036,col.bolt,5)
   }
   y.block(.03,-.34,.286*s,.92,.119,.54,col.ring,.14,.92,col.bolt)
   y.tube([-.422,-.19,s*.411],[.374,-.19,s*.411],.052,col.dark,6)
 }
 y.block(.119,.723,0,1.071,1.921,.066,col.gun)
 y.block(.05,-.631,0,.78,.689,.31,col.ring)
 y.drum(0,-.717,0,.483,.133,col.dark,l?8:14)
 y.tube([0,0,-.49],[0,0,.49],.127,col.dark,8)
 return y.geo()
}
// This dark lip is attached to the revolving shield. A static black
// rectangle painted on the embrasure crossed the bore at fine bearings.
function portLip(t,l){
  const y=new Yard(l)
  y.part('shield',{name:t.name})
  for(const s of [-1,1]){
     y.block(.24,-.574,s*.331,.321,.19,1.126,col.ring,.132,.93,col.plate)
     y.block(.394,-.445,s*.274,.026,.063,.925,col.dark)
     y.block(.27,s*.491-.061,0,.282,.639,.122,col.ring,.076,.942,col.plate)
     if(!l)for(const v of [-.39,0,.39])y.tube([.39,v,.352*s],[.43,v,.352*s],.027,col.bolt,6)
  }
  return y.geo()
}
function trainable(t,l){
 const y=new Yard(l),end=t.length+.066*t.k
 y.part('ordnance',{name:t.name,secondary:true})
 if(t.light){
    y.tube([-.19,0,0],[.92,0,0],.165,col.dark,l?7:10,.149)
    y.tube([.89,0,0],[1.69,0,0],.154,col.plate,8,.122)
    y.tube([1.67,0,0],[end,0,0],.128,col.gun,l?7:9,.087)
    y.block(-.47,-.153,0,.572,.341,.301,col.dark,.2,1,col.ring)
    y.tube([end-.079,0,0],[end,0,0],.095,col.plate,9)
    if(!l)y.tube([end,0,0],[end+.003,0,0],.055,col.black,8)
    return {...t,shell:y.geo(),shield:gunShield(t,l)}
 }
 y.tube([-.22,0,0],[.46,0,0],.332,col.dark,12,.302)
 y.tube([.43,0,0],[1.29,0,0],.268,col.gun,10,.227)
 y.tube([1.21,0,0],[end,0,0],.209,col.plate,10,.137)
 if(!l){
   y.tube([end-.21,0,0],[end,0,0],.159,col.gun,9)
   y.tube([end,0,0],[end+.014,0,0],.083,col.black,9)
 }
 return {...t,shell:y.geo(),shield:portLip(t,l)}
}
function breech(y,x,z,base,p,s,inside,mobile){
 const l=y.level,dh=inside?1.34:p.med?1.41:p.large?1.15:1.11,h=base+dh
 const calibre=+(p.secondary.match(/(\d+) mm/)?.[1]||102)*.001
 const r=calibre>=.14?1.43:.952,dir=Math.sign(x||1)
 const arm=calibre>=.14?calibre*35:calibre*36
 const spread=inside?(Math.abs(x)>p.h*.261?.486:.19):.23
 const axis=f=>[x+dir*f*arm*spread,h+.152*f,z+s*f*arm*Math.sqrt(1-spread*spread)]
 const name=mobile?(s<0?'P':'S')+(p.second.indexOf(x)+1)+(inside?'-15':'-4'):null
 // The barrel trunnions fit into their own gun port or pedestal.
 y.part(mobile?'mount':'secondary',{x,z,inside,calibre,name})
 if(l<2){
   if(inside){
      const roof=base+2.61
      const wing=2.68,h0=base+.103
      const wall=(u,v,w)=>[x+u,v,z+s*w]
      const plate=p.german?0x707d80:0x66747a
      // Staggered gunport recess. Alternate surfaces keep the lip readable
      // from an acute view down the hull even without a shadow map.
      for(const d of [-1,1]){
        const c=wall(d*wing,h0,.373),f=wall(d*1.36,h0,1.013)
        y.face(c,f,wall(d*1.36,roof,1.013),wall(d*wing,roof,.373),plate,IRON,d*s<0)
        y.face(f,wall(d*1.28,h0,.231),wall(d*1.28,roof,.231),wall(d*1.36,roof,1.013),tint(plate,.6),IRON,d*s<0)
      }
      y.block(x,h0,z+s*.485,3.14,.25,2.46,col.shadow,.08)
      y.drum(x,base+.13,z,1.42,2.21,col.plate,16,1.38,col.ring)
      y.block(x,base,z+.45*s,4.89,1.82,.37,plate,.39,1,plate)
      y.block(x,roof-.53,z+.45*s,4.93,1.85,.46,plate,.3,1,col.bolt)
      y.block(x,roof-.1,z+.25*s,5.69,2.51,.14,col.plate,.46,1,0x77766c)
      if(!mobile){
        y.block(x+dir*spread,h-.55,z+s*1.336,.83,.157,1.16,col.dark,.18)
        y.block(x+dir*spread,h-.42,z+s*1.415,.66,.114,.912,col.black,.32)
      }
      if(!l)for(let j=-2;j<=2;j++){
         y.tube(wall(j*.383,roof-.24,1.358),wall(j*.383,roof-.24,1.401),.037,col.bolt,5)
      }
   }else if(p.med){
      y.drum(x,base,z,r*1.19,.48,col.ring,10,r)
      y.drum(x,base+.4,z,r,2.24,col.plate,12,r*.93,col.bolt)
      y.drum(x,base+2.63,z,r,.161,col.bolt,12,r*.96,col.gun)
      y.block(x+dir*.28,h-.433,z+s*1.33,.66,.21,.991,col.shadow)
   }else{
      y.drum(x,base,z,.626,.294,col.plate,9,.591)
      y.drum(x,base+.27,z,.294,.81,col.ring,8,.391)
      if(mobile)return
      y.block(x,base+.253,z+s*.58,1.96,.32,1.54,col.plate,.286,.89,col.bolt)
      y.block(x,base+1.75,z+s*.21,1.74,1.08,.123,col.gun)
      y.block(x,h-.23,z-.47*s,.516,.878,.447,col.ring)
      if(!l)for(let d of [-1,1])y.tube([x+.78*d,h-.84,z+.41*s],[x+.764*d,h+.52,z-.26*s],.067,col.bolt,6)
   }
 }
 if(mobile)return
 const dia=calibre
 y.tube(axis(.041),axis(.426),dia*1.817,col.gun,l?6:9,dia*1.385)
 y.tube(axis(.404),axis(1),dia*1.4,col.plate,l?6:9,dia*.915)
 if(!l){
   y.tube(axis(.966),axis(1.009),dia*1.073,col.gun,8)
   y.tube(axis(1.009),axis(1.016),dia*.643,col.black,8)
 }
}
export function secondary(y,p,mobile=false){
 if(p.preDread)return oldBattery(y,p,mobile)
 if(y.level>2||p.early||p.key==='Lion'||p.key==='QueenMary')return
 if(p.shelter){
    deckGuns(y,p,mobile)
    return mobile?p.shelter.stations.map(t=>trainable(t,y.level)):[]
 }
 if(p.battery)return sixBattery(y,p,mobile)
 const casemates=mobile?caseStations(p).map(t=>trainable(t,y.level)):[]
 const below=p.large&&p.german||recessed.has(p.key)
 for(const s of [-1,1]){
   let prev
   for(const x of p.second){
      const inside=below
      const base=deck(p,x)+(inside?-2.69:.028)
      const beam=hullPoint(p,x,base+1.33,1)[2]
      const z=inside?s*(beam-.29):p.med?s*p.w*.357:s*Math.min(beam-1.11,p.w*(p.large?.719:.714))
      if(prev&&inside&&y.level<2&&Math.abs(prev.base-base)<.77){
         const strip=(point,h,d)=>[point.x,point.base+h,point.z+s*d]
         const end={x,z,base}
         y.part('batteryArmour')
         for(const [a,b,c]of [[.07,.23,col.ring],[.23,2.35,p.german?0x6f7b80:0x606e76],[2.35,2.61,col.plate]]){
            y.face(strip(prev,a,.342),strip(end,a,.342),strip(end,b,.342),strip(prev,b,.342),c,IRON,s>0)
         }
         y.face(strip(prev,2.61,.352),strip(end,2.61,.352),strip(end,2.61,-.42),strip(prev,2.61,-.42),col.bolt,IRON,s<0)
      }
      breech(y,x,z,base,p,s,inside,casemates.length>0)
      prev={x,z,base}
   }
 }
 return casemates
}
