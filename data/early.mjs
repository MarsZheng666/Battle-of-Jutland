// NPB4633/36/38, NPB4642, NPB4384 and period photographs.
// The distribution of four-inch guns is explicitly interpretative. In
// particular the order of removals is not established for every ship.
// [station, half width of battery at parapet, train in degrees from bow]
const inv={
 f:[[36.3,6.16,46],[32.07,6.964,74],[27.89,7.083,93],[23.633,6.347,119]],
 a:[[-23.11,5.71,79],[-28.27,5.72,118]],
 front:[[38.01,3.78],[36.5,6.46],[32.5,7.028],[27.15,7.17],[23.042,6.33],[20.53,3.562],[19.216,.868]],
 aft:[[-16.11,1.41],[-19.672,4.613],[-22.97,5.73],[-29.68,5.79],[-32.956,3.94],[-35.69,1.931]],
 nav:[35.091,19.427,4.337],
 collector:1,
 boat: [-30.796,18.633],fore:[33.85,34.91]
}
const indef={
 f:[[45.13,5.29,48],[40.68,6.648,73],[35.69,7.1,91],[30.466,6.967,122]],
 a:[[-34.539,5.827,63],[-39.966,6.36,98],[-45.456,5.054,134]],
 front:[[48.043,2.48],[45.342,5.48],[41.26,6.68],[35.22,7.19],[29.211,6.981],[25.918,5.12],[22.324,3.58],[19.357,1.931]],
 aft:[[-25.741,1.264],[-29.618,3.947],[-34.633,5.911],[-39.913,6.441],[-45.419,5.165],[-47.771,3.68],[-48.84,1.63]],
 nav:[37.78,19.644,4.646],
 collector:2,
 boat:[-37.483,-3.48],fore:[32.3,41.41]
}
export function earlyWorks(key,id){
 if(key==='Invincible')return {...inv,roof:id==='indomitable',guns:id==='indomitable'?16:12}
 if(key==='Indefatigable')return {...indef,a:id==='newzealand'?indef.a:[indef.a[0],indef.a[2]],roof:false,guns:id==='newzealand'?14:12}
}