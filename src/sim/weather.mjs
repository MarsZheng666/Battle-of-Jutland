import {mix,smooth,clamp,DEG,TAU,unproject} from './geo.mjs'
import {turnHeel}from './heel.mjs'
/**
 * Direction indicates where the wind comes FROM. Speeds, time interpolation and
 * visibility radii are illustrative, not anemometer or per-ship readings.
 * Grounded in J, C, H.I/V, G.5/9/23/30/35.
 */
const forecast=[
 [-7,140,4,15,.62,.68],[1,122,5,12,.79,.75],[5,133,4,16,.72,.67],[11,118,4,14,.74,.62],
 [14,133,3.5,17,.65,.74],[15,162,2.8,16,.6,.74],[15.7,286,2.6,16,.67,.83],
 [16.5,320,3.3,14,.68,.79],[17.4,301,3.3,12,.71,.78],[17.95,275,3.2,11,.8,.72],
 [18.47,260,2.7,11.2,.74,.65],[18.6,254,2.7,8.8,.87,.65],[19.22,240,2.85,12.5,.76,.7],
 [20.12,229,3.8,11.4,.7,.8],[21.4,214,4.1,8.4,.78,.86],[22.4,207,4.8,5.6,.81,.93],
 [23.5,202,5.34,5.3,.84,.97],[25.8,194,5.58,5.65,.86,1.03],[26.91,199,6.42,6.8,.81,1.11],
 [28.43,205,6.73,8,.79,1.19],[33,223,7.1,9.8,.73,1.21],[37,231,7.28,12,.72,1.28]]
export function sunlight(t,lon=6,lat=57){
 // Approximate solar declination and equation of time, leap year 1916.
 const f=TAU/366*(151+(t/3600-12)/24)
 const dec=.006918-.399912*Math.cos(f)+.070257*Math.sin(f)-.006758*Math.cos(2*f)+.000907*Math.sin(2*f)-.002697*Math.cos(3*f)+.00148*Math.sin(3*f)
 const eq=229.18*(.000075+.001868*Math.cos(f)-.032077*Math.sin(f)-.014615*Math.cos(f*2)-.040849*Math.sin(f*2))
 const H=((t/3600-12)*15+lon+eq*.25)*DEG,phi=lat*DEG
 const north=Math.cos(phi)*Math.sin(dec)-Math.sin(phi)*Math.cos(dec)*Math.cos(H)
 const east=-Math.sin(H)*Math.cos(dec)
 const y=Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H)
 return {x:east,y,z:-north,altitude:Math.asin(y)/DEG,azimuth:Math.atan2(east,north)}
}
export function weather(t,x=0,z=0){
 const h=t/3600
 let i=1
 while(i<forecast.length-1&&h>forecast[i][0])i++
 const a=forecast[i-1],b=forecast[i],k=smooth(a[0],b[0],h)
 const interp=j=>mix(a[j],b[j],k)
 const sun=sunlight(t,...unproject(x,z))
 const light=smooth(-9,9,sun.altitude),blueHour=smooth(-10,-2,sun.altitude)
 const warm=smooth(-7,1,sun.altitude)*(1-smooth(2,17,sun.altitude))
 const wind=interp(1)*DEG
 const period=sun.altitude<=-6?'夜间':sun.altitude<0?(sun.x>0?'拂晓':'暮光'):sun.altitude<8?(sun.x>0?'日出':'黄昏'):sun.x>0?'上午':'午后'
 return {time:t,sun,light,blueHour,warm,period,wind,windSpeed:interp(2),flowX:-Math.sin(wind),flowZ:Math.cos(wind),visibility:interp(3)*1000,cloud:interp(4),swell:interp(5)}
}
export const waves=[
 // length, amplitude, direction of travel clockwise from N, initial phase
 [98,.415,125,0],[46,.283,157,.61],[25,.153,99,1.722],[17.4,.094,61,1.012],[10.2,.068,132,2.52],[6.2,.039,162,.96],[3.7,.021,67,4.5]
].map(([L,a,h,f])=>{const k=TAU/L;return {kx:k*Math.sin(h*DEG),kz:-k*Math.cos(h*DEG),a,f,w:Math.sqrt(9.81*k)}})
export function seaLevel(x,z,t,swell=1,cut=7){
 let h=0
 for(let j=0;j<cut;j++){
   const q=waves[j]
   h+=q.a*Math.sin(x*q.kx+z*q.kz-t*q.w+q.f)
 }
 return h*swell
}
export function seakeeping(s,q,t,w){
 const co=Math.sin(q.bearing),sn=-Math.cos(q.bearing),wave=w.swell
 const l=s.spec.length*.368,a=s.spec.beam*.479
 const at=(d,h)=>seaLevel(q.x+co*d-sn*h,q.z+sn*d+co*h,t,wave,4)
 const bow=at(l,0),aft=at(-l,0),mid=at(0,0),right=at(0,a),left=at(0,-a)
 const small=clamp((150-s.spec.length)*.013)
 q.heave=(bow+aft+mid*1.28)*.226+Math.cos(.67*t+q.serial)*.057*wave
 q.pitch=(bow-aft)*(.44+.2*small)/(2*l)+Math.sin(t*.355+q.serial*3.2)*.0021*wave
 q.heel=turnHeel(s,t)
 q.roll=q.heel-(right-left)*(.142+.163*small)/(a*2)+Math.sin(.593*t+q.serial)*(.009+.012*small)*wave
 return q
}
