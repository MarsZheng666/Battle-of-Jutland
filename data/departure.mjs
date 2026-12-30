// D5 and Corbett, ch. 17. The four sailing times are GMT. These are
// estimated lanes in open fairways, not 1916 soundings or berthing plans.
// Measure from a local observation centre at 57°N 6°E. Time in the
// channel arrays is elapsed hours/minutes after the first vessel sailed.
import {smooth,mix}from '../src/sim/geo.mjs'
const Rosyth=[
 [0,-304.81,-59.501],[7,-304.282,-59.52],[18,-302.558,-59.167],
 [31,-299.58,-58.51],[52,-294.689,-56.62],[110,-289.894,-54.623],
 [130,-284.37,-53.366],[200,-275.398,-51.978],[245,-262.29,-48.711],
 [350,-243.67,-40.51],[500,-222.569,-31.58],[600,-204.02,-25.77],
 [730,-176.5,-19],[840,-154.91,-19.76]]
const Hoxa=[
 [0,-290.201,111.944],[7,-290.107,111.519],[17,-290.024,110.249],
 [32,-290.394,108.117],[44,-290.891,105.809],[55,-290.704,103.86],
 [105,-289.548,102.314],[114,-287.609,101.628],[126,-284.906,101.326],
 [153,-277.715,100.45],[230,-267.96,99.132],[345,-248.206,95.124],
 [500,-229.51,90.397],[620,-209.08,84.498],[814,-180.891,77.307],
 [940,-161.04,74.231]]
const Sutors=[
 [0,-315.331,41.573],[7,-314.82,41.822],[19,-312.96,42.61],
 [31,-310.407,43.539],[49,-306.548,44.864],[105,-302.392,45.698],
 [127,-296.393,46.79],[200,-287.22,48.391],[345,-257.057,54.98],
 [520,-229.849,60.59],[650,-203.648,66.177],[745,-187.129,69.09],
 [914,-162.882,71.668]]
const forth=new Set(['BC0','BC1','BC2','BS5','L1','L2','L3','D1','D9','D13','AV'])
const cromarty=new Set(['B1','B2','A1'])
// The squadron to which each escort was allocated does not imply
// that every one of its destroyers sailed from the same anchorage.
const attached=new Set(['boadicea'])
export const XIscapa=['manners','marne','michael','mons']
export function port({unit,id}){
 if(forth.has(unit))return 'forth'
 if(cromarty.has(unit)||attached.has(id)||unit==='D11'&&id!=='castor'&&!XIscapa.includes(id))return 'cromarty'
 return 'scapa'
}
const lanes={
 forth:{start:-120,ship:Rosyth,n:6,d:.201,merge:14,resume:280},
 scapa:{start:-150,ship:Hoxa,n:6,d:.227,merge:17,resume:269},
 cromarty:{start:-120,ship:Sutors,n:4,d:.276,merge:6,resume:195}
}
export function channels(curve){
 const route=Object.fromEntries(Object.entries(lanes).map(([k,v])=>[k,curve(v.ship)]))
 return (s,key,i)=>{
    const {start,n,d,merge,resume}=lanes[key],pass=route[key]
    const ord=s.unit==='BS5'?i+54:i
    const side=(ord%n-(n-1)*.5)*d,row=Math.floor(ord/n)
    const delay=s.unit==='BS5'?40+s.order*1.44:row*1.086+(ord%n)*.127
    const t0=start+delay
    const lead=key==='scapa'?[0,-1]:key==='forth'?[1,0]:[.913,.407]
    const roll=-(key==='scapa'?.21:.254)*row
    const [a,b]=pass(0)
    const home=[a+roll*lead[0]-side*lead[1],b+roll*lead[1]+side*lead[0]]
    function fairway(t){
       // In a bend the lane is perpendicular to the tangent. The
       // initial interval represents getting under way by divisions.
       const elapsed=t-t0
       const phase=smooth(4,34,elapsed),u=elapsed-3.12*phase*row*.093
       const [x,y]=pass(u),[p,q]=pass(u+1),[h,k]=pass(u-1)
       const l=Math.hypot(p-h,q-k)||1
       const sn=mix(lead[0],(p-h)/l,smooth(0,17,elapsed))
       const cs=mix(lead[1],(q-k)/l,smooth(0,17,elapsed))
       return [x+roll*(1-phase)*sn-side*cs,y+roll*(1-phase)*cs+side*sn]
    }
    return {castOff:t0,home,merge,resume,fairway}
 }
}
// Outer Jade, avoiding the islet off Helgoland. A single continuous
// diversion is used for both the outward and the homeward passage.
export function jadeLane(p,t){
 const [e,n]=p
 if(n< -180||n> -158||e>72||e<54)return p
 const k=smooth(-180,-170,n)*(1-smooth(-167,-158,n))
 const east=Math.max(e,67.341+(e-62)*.309)
 return [mix(e,east,k),n]
}