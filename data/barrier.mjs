/** D298 and signal 1026. Units hours after midnight GMT 31 May, angles
 * in degrees clockwise from north, distances in sea miles. The variation
 * and lightship reference come with uncertainty. No mine position surveyed. */
import {DEG,NM,project}from '../src/sim/geo.mjs'
export const operationM={
 ship:'abdiel',ordered:21*3600+32*60,received:22*3600+5*60,depart:22*3600+15*60,
 start:25*3600+24*60,end:26*3600+4*60,count:80,perMile:10,feetBelowLowWater:15,
 vyl:[7+40.5/60,55+21.5/60],offset:15,bearing:215,variation:-13.25,
 legs:[[40,171],[40,214]],refs:['D298','SG31','GE207','GE208','LN77']
}
export function minelayerRoute({call,lineB,curve,patch,smoothAt,add,minute}){
 const m=operationM
 const [x,z]=project(...m.vyl)
 const run=([x,y],degrees,r)=>[x+r*Math.sin(degrees*DEG),y+r*Math.cos(degrees*DEG)]
 const start=run([x/NM,-z/NM],m.bearing,m.offset),a=m.legs[0][1]+m.variation,b=m.legs[1][1]+m.variation
 const pt=(base,d,u,w)=>run(run(base,d,u),d+90,w)
 const turn=run(start,a,3.97),end=run(turn,b,3.97)
 // Ten measured miles are not implied. The short offsets depict the
 // unspecified zigzags while preserving approximately 8 miles of track.
 const lay=[]
 for(let i=0;i<=16;i++){
   const p=i<=8?start:turn
   const d=i<=8?a:b
   const t=24+i*2.5
   const w=i%8===0?0:(i%2?1:-1)*.035
   lay.push([t<60?2500+t:2600+t-60,...pt(p,d,(i<=8?i:i-8)*.49625,w)])
 }
 // Lightship bearing E by S at 00.30 constrains one bearing, not range.
 // Keep reported speed on making off and preserve the times of both fixes.
 // The distance in our frame is less than 31 kt times the full passage.
 const waypoints=[
   [2207,-1.3,-45.13],[2215,-.76,-47.24],[2218,.07,-48.42],
   [2242,7.55,-58.34],[2250,10.02,-61.43],[2314,16.85,-67.54],
   [2354,27.94,-76.91],[2413,32.57,-81.12],[2430,36.51,-85.69],
   [2442,39.38,-91.18],[2508,44.72,-103.68],[2520,46.95,-109.52],
   [2522,47.19,-110.38],...lay,
   [2605,...add(end,-.166,-.117)],[2606,...add(end,-.411,-.022)],
   [2607,...add(end,-.54,.29)],[2611,...add(end,-.61,2.2)],
   [2619,...add(end,-.73,6.16)],[2620,...add(end,-.99,6.5)],
   [2621,...add(end,-1.43,6.64)],[2653,29.58,-111.54],
   [2655,28.62,-111.73],[2701,25.89,-112.95],[2828,-13.79,-130.82],
   [2833,-15.86,-131.76],[3138,-86.09,-163.41],[3140,-86.88,-163.58],
   [3142,-87.66,-163.29],[3245,-110.23,-149.87],[3600,-180,-108.4],[3615,-185.4,-105.18]
 ]
 const even=[]
 for(const [i,point] of waypoints.entries()){
    if(i){
       const [h,x,y]=waypoints[i-1]
       const t=minute(h),span=minute(point[0])-t,steps=Math.ceil(span/2.5)
       // Preserve sustained speed on long legs, smoothing only the turns.
       for(let j=1;j<steps;j++){
          const r=j/steps,at=t+span*r
          even.push([Math.floor(at/60)*100+at%60,x+(point[1]-x)*r,y+(point[2]-y)*r])
       }
    }
    even.push(point)
 }
 const out=curve(even)
 return (t,normal)=>{
    if(t<minute(1210))return normal
    if(t>=minute(2215))return out(t)
    const beam=.75-.49*smoothAt(1745,1756,t)
    let p=patch(t,normal,add(call(t),.69*beam,.722*beam),1210,1615)
    // On the unengaged flank after deployment. Keep clear of the van.
    const north=1-smoothAt(1835,1905,t)
    const south=smoothAt(1950,2030,t)*(1-smoothAt(2055,2138,t))
    const flank=add(lineB(t,11),1.46-1.15*north-.19*south,.15+1.32*north-1.67*south)
    p=patch(t,p,flank,1815,1850)
    return patch(t,p,out(t),2207,2215)
 }
}