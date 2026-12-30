import {col,tint,IRON}from './yard.mjs'
// The single 7.5 / 9.2 and twin 9.2 inch hoods had rounded backs and
// distinct sighting positions. Local +X is the face, base is the ring.
// Small fittings are interpretative. Working axes lie inside the hood.
export function cpHood(y,t,base=0){
 const {d,w,h,bore,barrels,separation}=t,l=y.level
 const paint=0x68747a,top=0x50595e
 const footprint=barrels===2?[
    [.469,.368],[.318,.487],[-.142,.504],[-.423,.455],[-.581,.272],[-.594,.094]
 ]:[[.471,.283],[.384,.412],[.167,.482],[-.121,.497],[-.346,.448],[-.495,.297],[-.552,.151]]
 const loop=footprint.concat([...footprint].reverse().map(([x,z])=>[x,-z]))
 const ring=(height,scale,back=0)=>loop.map(([x,z])=>[(x*scale-back)*d,base+h*(height-Math.max(0,x-.167)*height*.112),z*w*scale])
 const lower=ring(.022,.976),belt=ring(.161,1),shoulder=ring(.912,.99,.01),roof=ring(.997,.923,.028)
 y.close(lower,col.shadow,false);y.band(lower,belt,col.ring)
 y.band(belt,shoulder,paint);y.band(shoulder,roof,0x778387);y.close(roof,top)
 if(l>=2)return
 for(const s of (barrels===1?[0]:[-1,1])){
    const z=separation*s
    const aperture=(k,v,r)=>[d*(.475-k*.016),base+h*v,z+r*bore]
    y.face(aperture(0,.179,-2.57),aperture(0,.179,2.57),aperture(1,.82,2.57),aperture(1,.82,-2.57),col.shadow,IRON,true)
    for(const side of [-1,1])y.tube(aperture(0,.177,side*2.654),aperture(1,.821,side*2.654),.055,col.bolt,5)
    y.tube(aperture(1,.809,2.58),aperture(1,.809,-2.58),.069,col.ring,5)
 }
 for(const s of [-1,1]){
   const x=d*(barrels===2?.017:.104),z=w*.308*s,v=base+h*.966
   y.block(x,v,z,1.013,.698,.387,paint,.411,.807,col.ring)
   y.block(x+.454,v+.12,z,.067,.54,.087,col.black,.243,.994)
   y.block(x,v+.364,z,.952,.654,.055,col.gun)
   if(!l){
      const at=(a,b)=>[d*a,base+b*h,s*w*.502]
      for(const i of [-1,0,1]){
        y.tube(at(i*.125,.541),at(i*.125,.66),.031,col.edge,5)
        y.tube(at(i*.125,.66),at(i*.125+.07,.66),.034,col.bolt,5)
      }
      y.tube(at(-.14,.664),at(.093,.664),.021,col.bolt,5)
      for(const b of [.224,.775])for(let i=0;i<7;i++){
         const z=s*w*(i*.039+.112)
         if(barrels===2&&Math.abs(z-s*separation)<bore*2.78)continue
         y.tube([.447*d,base+b*h,z],[.474*d,base+b*h,z],.032,col.ring,5)
      }
   }
 }
 y.drum(-.23*d,base+h-.038,0,w*.105,.15,tint(paint,.76),l?8:16,w*.101,col.gun)
 if(!l){
   y.drum(-.23*d,base+h+.112,0,w*.094,.043,col.ring,16,w*.09,col.plate)
   for(const i of [-1,1])y.block(-.23*d+i*.212,base+h+.153,0,.154,.279,.072,col.bolt)
   for(const v of [.264,.426,.588,.75])y.tube([d*(barrels===1?-.553:-.596),base+h*v,-.221],[d*(barrels===1?-.553:-.596),base+h*v,.221],.038,col.plate,5)
 }
}
export function cpTube(y,t,pivot=0){
 const bore=t.bore,l=y.level,n=[14,9,7,5][l],r=bore*1.59
 for(const i of (t.barrels===1?[0]:[-1,1])){
   const z=i*t.separation
   const pt=a=>[a,0,z]
   const tube=(a,b,d,e,c)=>y.tube(pt(a),pt(b),d*r,c,n,e*r)
   const a=.443*t.d-pivot,b=t.length
   tube(Math.max(.024,a-.12),a+.313,1.342,1.23,col.ring)
   tube(a+.296,b*.458,1.163,.942,col.gun)
   tube(b*.452,b*.63,.964,.794,col.plate)
   tube(b*.626,b,.778,.563,0x60696d)
   if(l<2){
      tube(b*.444,b*.476,1.061,1.042,col.ring)
      tube(b*.621,b*.643,.823,.799,col.gun)
      tube(b-.25,b+.029,.629,.632,col.ring)
      tube(b+.026,b+.066*t.k,.353,.352,col.black)
   }
 }
}
