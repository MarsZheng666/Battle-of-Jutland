import {sixBattery}from './six-inch.mjs'
import {col,tint,IRON,oval}from './yard.mjs'
import {deck,hullPoint}from './hull.mjs'
// Casemates have a sill, a continuous armoured side return, cheeks,
// shadowed aperture, rotating shield, lintel and a common deck above.
// In particular the German flush-deck cruisers carried a battery deck
// BELOW their weather deck, independent of any forecastle break.
const recessed=new Set(['QE','IronDuke','Erin','Canada','Revenge','Tiger','Agincourt','Edinburgh','Devonshire'])
function breech(y,x,z,base,p,s,inside){
 const l=y.level,dh=inside?1.34:p.med?1.41:p.large?1.15:1.11,h=base+dh
 const calibre=+(p.secondary.match(/(\d+) mm/)?.[1]||102)*.001
 const r=calibre>=.14?1.43:.952,dir=Math.sign(x||1)
 const arm=calibre>=.14?calibre*35:calibre*36
 const spread=inside?(Math.abs(x)>p.h*.261?.486:.19):.23
 const axis=f=>[x+dir*f*arm*spread,h+.152*f,z+s*f*arm*Math.sqrt(1-spread*spread)]
 y.part('secondary',{x,z,inside,calibre})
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
      y.block(x+dir*spread,h-.55,z+s*1.336,.83,.157,1.16,col.dark,.18)
      y.block(x+dir*spread,h-.42,z+s*1.415,.66,.114,.912,col.black,.32)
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
      y.block(x,base+.253,z+s*.58,1.96,.32,1.54,col.plate,.286,.89,col.bolt)
      y.block(x,base+1.75,z+s*.21,1.74,1.08,.123,col.gun)
      y.block(x,h-.23,z-.47*s,.516,.878,.447,col.ring)
      if(!l)for(let d of [-1,1])y.tube([x+.78*d,h-.84,z+.41*s],[x+.764*d,h+.52,z-.26*s],.067,col.bolt,6)
   }
 }
 const dia=calibre
 y.tube(axis(.041),axis(.426),dia*1.817,col.gun,l?6:9,dia*1.385)
 y.tube(axis(.404),axis(1),dia*1.4,col.plate,l?6:9,dia*.915)
 if(!l){
   y.tube(axis(.966),axis(1.009),dia*1.073,col.gun,8)
   y.tube(axis(1.009),axis(1.016),dia*.643,col.black,8)
 }
}
export function secondary(y,p){
 if(y.level>2||p.early||p.key==='Lion'||p.key==='QueenMary')return
 if(p.battery)return sixBattery(y,p)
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
      breech(y,x,z,base,p,s,inside)
      prev={x,z,base}
   }
 }
}