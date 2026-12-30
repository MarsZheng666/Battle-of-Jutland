// GN = ONI no. 15, June 1917. Heights over design waterline.
// The first three columns are printed page, height of the foremost funnel,
// height of LOWER masthead (feet). Next, freeboard and bore axes, also
// in feet, given in turret station order. Null denotes a missing reading.
// This is Admiralty recognition intelligence, not yard offsets. In particular
// some of the German design displacements and lengths were misidentified.
const inch=(ft,n)=>ft+n/12
const derff=[40,72,110,[24,null,15],[inch(26,11),inch(35,7),inch(30,4),inch(20,9)]]
export const recognition={
  Konig:[5,73,98,[22,19.5,13],[26,35,27,27,19]],
  Kaiser:[9,65,100,[22,19.5,13],[27,27,27,27,19]],
  Helgoland:[13,65,98,[22,17.75,19.5],[27,null,null,null,null,25]],
  Nassau:[17,62,102,[22,17.75,19.5],[26,null,null,null,null,26]],
  Deutschland:[21,72,94,null,null],
  Braunschweig:[25,74,94,null,null],
  Derfflinger:derff,Lutzow:derff,
  Seydlitz:[45,68,104,[26,17.5,10.5],[34,inch(26,9),inch(26,9),inch(27,8),inch(19,8)]],
  Moltke:[49,68,104,[24,19.5,12],[28,26,26,null,19]],
  VonDerTann:[53,60,90,[26.5,19,19],null]
}
const ft=.3048
// The profile extends the published estimates with photo interpretation.
// Upper spars, secondary funnels, battery cutbacks, pole thicknesses except
// Kaiser (26 3/4 in), and all bridge positions in metres are reconstructed.
// fields: second and subsequent funnels, estimated mast heights, diameter,
// main deck, change of level at the break, forward and after sheer, axes.
// A small allowance is made for physical clearance over the lower gunhouse.
const flush=[[20.29],[46.83,45.69],.743,4.63,0,2.69,-.07,[8.28,11.24,9.39,6.41]]
const profile={
 Derfflinger:flush,Lutzow:flush,
 Seydlitz:[[20.29],[45.37,43.64],.69,5.33,2.39,.221,-2.03,[10.36,8.154,8.154,8.92,5.995]],
 Moltke:[[19.61],[44.89,45.57],.674,3.696,2.237,1.393,-.04,[8.54,7.925,7.925,8.96,5.81]],
 VonDerTann:[[18.29],[42.96,42.39],.652,5.79,2.065,.218,0,[9.97,7.94,7.94,7.94]],
 Konig:[[21.98],[43.78,42.89],.701,3.963,1.987,.756,0,[7.98,11,8.23,8.99,5.88]],
 Kaiser:[[19.81],[43.89,42.64],26.75*.0254,3.963,1.987,.756,0,[8.23,8.23,8.23,8.96,5.84]],
 Helgoland:[[19.81,19.81],[43.47,41.86],.651,5.54,1.078,.092,.407,[8.23,7.81,7.81,7.81,7.81,7.62]],
 Nassau:[[18.89],[44.93,42.31],.651,5.548,.86,.304,.396,[7.926,7.82,7.82,7.82,7.82,7.926]],
 Deutschland:[[21.95,21.56],[41.29,40.64],1.021,5.14,2.046,.399,.23,[9.42,7.38]],
 Braunschweig:[[22.56,22.36],[41.58,41],1.034,5.09,2.048,.462,.257,[9.41,7.29]]
}
export const highSeas=Object.fromEntries(Object.entries(profile).map(([key,rec])=>{
 const [page,fore,head]=recognition[key]
 const [other,heights,diameter,side,raise,foreRise,afterRise,axes]=rec
 return [key,{page,funnels:[fore*ft,...other],lower:head*ft,heights,diameter,side,raise,foreRise,afterRise,axes}]
}))
// No post-action tripods or heavy spotting tops. The two old pre-dreadnought
// classes retained military masts and tops. German cruisers and boats use
// light spars of their own.
export function poleGear(p){
 return p.german&&p.key!=='Deutschland'&&p.key!=='Braunschweig'
}
export function aerialHeight(p,i){
 const [,h,,yard]=p.masts[i]
 return poleGear(p)?yard+(h-yard)*(p.large?.137:.211):h*(i===0?.935:.893)
}