import {sample}from './tracks.mjs'
import {range,NM}from './geo.mjs'

// Approximate centre of the wake at the stern. Relate each laying time to
// distance made good along the reconstructed run, never to rendered frames.
export function computeBarrier(ship,order){
 const {start,end,count}=order
 const at=time=>{
   const p=sample(ship.track,time),r=ship.plan.h+.67
   return {time,x:p.x-Math.sin(p.bearing)*r,z:p.z+Math.cos(p.bearing)*r,bearing:p.bearing}
 }
 const table=[0]
 let previous=at(start),length=0
 for(let i=1;i<=end-start;i++){
   const p=at(start+i)
   table.push(length+=range(previous,p))
   previous=p
 }
 const drops=[]
 let j=1
 for(let i=0;i<count;i++){
   const d=length*(i+.5)/count
   while(d>table[j])j++
   const time=start+j-1+(d-table[j-1])/(table[j]-table[j-1])
   drops.push({...at(time),index:i})
 }
 return {drops,length,step:length/count,feet:order.feetBelowLowWater}
}
// Digitised contour fragments only. G35 approx 10 m, 1916. The light vessel
// symbol anchors the local *illustration*. Not bathymetry for navigation.
const horn=[[48.4,84.9],[48.7,84.1],[49.7,84.8],[50.5,85.25],[51.9,85.5],
 [53,86.2],[54.3,85.96],[55.4,86.05],[55.9,85.53],[56.9,85.93],[57.3,85.78],
 [57.9,86.18],[58.7,86.25],[59.9,87.04],[60.6,87.18],[61.5,87.86],[62.8,88.28],
 [64.05,88.86],[65.9,90.81],[67.15,90.95],[68.7,91.44],[69,90.97],[70.39,91.21],
 [68.75,92.29],[67.4,93.36],[66.91,93.45],[66.28,92.9],[65.75,92.84],
 [65.07,93.34],[64.17,93.53],[62.6,93.92],[61.1,93.57],[60.15,92.75],
 [59.29,92.05],[58.76,91.03],[58.61,89.59],[58.95,89.14],[59.97,89.6],
 [60.42,90.32],[61.11,90.75],[61.65,90.43],[61.49,89.63],[62.13,89.61],
 [60.98,88.76],[60.97,89.03],[60.01,89.15],[59.18,88.62],[58.1,88.97],[58.2,88.37],
 [57.24,87.92],[56.21,87.26],[55.54,87.57],[55.32,86.94],[54.37,87.6],[53.4,87.47],
 [52.67,87.83],[50.38,87.39],[49.98,87.26],[49.4,86.77],[48.4,84.9]]
export const hornBank=horn.map(([e,s])=>[e*NM,s*NM])
export const lightvessel={x:44.1*NM,z:85.45*NM}