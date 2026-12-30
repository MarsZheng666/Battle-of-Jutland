import {deck}from './hull.mjs'
// Local viewing station. X runs towards the bow, Y is metres above the
// undamaged design waterline, Z is starboard. Estimates for standing eye
// height, constrained to the modelled face of the navigation gallery.
export function watch(p){
 const v=deck(p,p.bridge)
 const x=p.bridge,k=p.large?1:p.med?.855:p.type==='torpedo'?.509:.712
 if(['Lion','QueenMary','Tiger'].includes(p.key)){
   const tiger=p.key==='Tiger'
   return [x+(tiger?3.38:3.59)-.476,v+(tiger?11.51:11.44)+.231+1.926,.52]
 }
 if(p.battery){
   const qe=p.key==='QE',r=p.key==='Revenge'
   return [x+(r?4.98:qe?5.57:4.42)*.429-.628,v+(qe?12.32:r?11.49:12.68)+1.987,.57]
 }
 const near=p.tors.findLast(t=>!t.z&&t.x>x)
 const tight=near&&near.x-x<13.3&&p.large
 const depth=(p.german?tight?5.49:7.28:8.38)*k
 const nav=(p.large||p.med?7.33:p.type==='torpedo'?4.15:6.29)*k
 return [x+depth*.471,v-.086+nav+.14*k+1.748,.72*k]
}
