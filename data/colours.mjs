import {commanders}from './commands.mjs'
export const atlasRows=9
// Admiralty 1916, RMG flags and Scheer's order of battle. The precise tack and
// hoist times are not recorded for every flag. Show the rank on the platforms
// in commands.mjs. No assumed admiral flag aboard the transfer boat.
export const ranks={
 ironduke:3,
 lion:4,kinggeorgev:4,benbow:4,marlborough:4,revenge:4,
 barham:5,invincible:5,newzealand:5,princessroyal:5,defence:5,minotaur:5,
 orion:5,superb:5,colossus:5,
 friedrichdergrosse:6,lutzow:6,moltke:6,ostfriesland:6,
 konig:7,kaiser:7,posen:7,frankfurt:7,
 deutschland:8,hannover:8
}
export function commandFlag(id,t){
 if(id==='marlborough')return t<96480
 if(id==='revenge')return t>=97800
 if(id==='lutzow'||id==='moltke'){
   const selected=commanders.hipper.platforms.findLast(a=>t>=a[0])
   return selected?.[1]===id
 }
 return !!ranks[id]
}
export function atlasUV(row,u,v){
 return [.003+.994*u,(row+.006+.988*v)/atlasRows]
}
export function clothStation(p){
 const [x,h,,spot]=p.masts[1],k=p.large?1:p.med?.855:p.type==='torpedo'?.509:.712
 const y=Math.min(spot,h*.852)
 const staff=p.masts[1][2]===0
 const w=5.72*k
 return {k,staff,w,x:staff?-p.h*.951-.58*k:x-p.h*.163,
    y:staff?p.side+7.51*k:y+2.49*k}
}