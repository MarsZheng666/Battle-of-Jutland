import {deck}from './hull.mjs'
// Local viewing station. X runs towards the bow, Y is metres above the
// undamaged design waterline, Z is starboard. Estimates for standing eye
// height, constrained to the modelled face of the navigation gallery.
export function watch(p){
 const v=deck(p,p.bridge)
 const x=p.bridge,k=p.large?1:p.med?.855:p.type==='torpedo'?.509:.712
 if(p.boatGun)return [x+1.046,v+4.995,.578]
 if(p.med)return [x+1.47,p.top+6.782,.842]
 if(p.early){
    const [x,h]=p.early.nav
    return [x+1.586,h+1.877,1.244]
 }
 if(['Lion','QueenMary','Tiger'].includes(p.key)){
   const tiger=p.key==='Tiger'
   return [x+(tiger?3.38:3.59)-.476,v+(tiger?11.51:11.44)+.231+1.926,1.631]
 }
 if(p.battery){
   const qe=p.key==='QE',r=p.key==='Revenge'
   return [x+(r?4.98:qe?5.57:4.42)*.429-.628,v+(qe?12.32:r?11.49:12.68)+1.987,1.469]
 }
 if(p.high){
   const {x,v,d}=highBridge(p)
   return [x+d-.529,v+1.749,1.648]
 }
 const near=p.tors.findLast(t=>!t.z&&t.x>x)
 const tight=near&&near.x-x<13.3&&p.large
 const depth=(p.german?tight?5.49:7.28:8.38)*k
 const nav=(p.large||p.med?7.33:p.type==='torpedo'?4.15:6.29)*k
 return [x+depth*.471,v-.086+nav+.14*k+1.748,.72*k]
}


// x = platform centre, v = navigation deck, w = half span.
// 'lower' is the level at the foot of the armoured conning tower.
export function highBridge(p){
 const [axis,peak,width,dx,room,arc,height,base]=({
  // A low protected command position with the unarmoured signal platform
  // set back towards the mast. Neither is a post-Jutland armoured top.
  Lutzow:[28.31,14.41,6.595,3.026,1.64,3.59,11.886,5.952],
  Derfflinger:[28.68,14.21,6.35,3.026,1.626,3.46,11.874,5.95],
  Seydlitz:[36.276,16.66,6.657,2.298,1.796,3.39,13.962,7.712],
  Moltke:[34.105,15.541,6.214,2.866,1.513,3.342,12.316,5.93],
  VonDerTann:[31.682,16.547,6.401,2.671,1.812,3.309,13.887,7.86],
  Konig:[20.14,15.165,6.25,1.788,1.417,3.161,13.394,5.95],
  Kaiser:[31.11,15.018,6.993,3.718,1.893,3.811,12.972,5.95],
  Helgoland:[30.917,14.917,6.167,2.736,1.741,3.535,12.321,6.614],
  Nassau:[26.739,14.289,5.72,3.646,1.664,3.42,12.315,6.409],
  Deutschland:[18.581,15.678,6.31,3.436,1.982,3.354,12.81,5.687],
  Braunschweig:[18.536,15.428,6.18,3.453,1.916,3.28,12.46,5.67]
 })[p.key]
 return {x:axis,v:peak,w:width,ct:axis+dx,d:room,r:arc,h:height,base}
}
