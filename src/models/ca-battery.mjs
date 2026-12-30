import {Yard,col}from './yard.mjs'
import {DEG}from '../sim/geo.mjs'
import {deck,hullPoint}from './hull.mjs'
import {sixInchMount,movingSix}from './six-inch.mjs'
import {cpHood,cpTube}from './cruiser-mount.mjs'
import {addAt}from './gunnery.mjs'
const sides=[-1,1]
export function cruiserStations(p){
 const list=[]
 for(const side of sides)for(const [i,[x,z,mode]]of p.armour.battery.entries()){
    const v=deck(p,x),home=(mode==='upper'?116:Math.abs(x)>22?x>0?59:121:90)*DEG*side
    const dia=mode?152:190
    const t={x,z:z*side,v,name:(side<0?'P':'S')+(i+1)+(mode?'-6':'-7.5'),home,barrels:1,separation:0,bore:dia*.001,pitchY:0,pivot:0,secondary:true}
    if(mode){
       const inCase=mode==='upper',r=inCase?2.118:0
       list.push({...t,x:x+r*Math.cos(home),z:t.z+r*Math.sin(home),rim:v+1.365+r*.033,length:5.343-r,
          inCase,six:true,k:.47,d:2.4,h:1.11})
    }else{
       const h=2.341,base=v+.376
       list.push({...t,k:.508,rim:base+h*.462,d:4.78,w:4.66,h,length:8.312,base,cruiserHood:true})
    }
 }
 return list
}
function formerPort(y,p,s,x){
 const v=p.side-.012,b=hullPoint(p,x,v-1,s)[2],ham=p.key==='Devonshire'
 const w=ham?3.7:2.63
 // Blanking plate and flanges, with a trapezoidal shoulder on Hampshire.
 y.part('platedPort',{x,side:s})
 if(ham){
   y.block(x,v-2.643,s*(b-.32),4.835,2.18,2.62,col.plate,.651,.952,col.gun)
   y.block(x,v-.224,s*(b-.25),4.922,2.254,.262,col.ring,.661,1,col.plate)
 }
 const z=b+(ham?.69:.031)
 y.block(x,v-2.241,s*z,w,.137,1.912,col.ring,.02)
 y.block(x,v-2.156,s*(z+.041),w-.16,.136,1.756,0x5b686f,.018)
 if(!y.level)for(const a of [.514,2.139])for(let i=-4;i<=4;i++){
    const u=x+i*(w-.29)/8
    y.tube([u,v-a,s*z],[u,v-a,s*(z+.145)],.039,col.bolt,5)
 }
}
export function cruiserBattery(y,p,mobile){
 const l=y.level,list=[]
 if(l<2)for(const x of p.armour.former||[])for(const s of sides)formerPort(y,p,s,x)
 for(const t of cruiserStations(p)){
    const {x,z,v,name,home}=t,s=Math.sign(z)
    if(t.six){
       const r=t.inCase?2.118:0
       const u=x-r*Math.cos(home),w=z-r*Math.sin(home)
       sixInchMount(y,t.inCase,u,w,s,v+.039,Math.abs(home)/DEG,mobile?'base':'fixed')
       if(mobile)list.push(movingSix(t,l))
       continue
    }
    y.part(mobile?'mount':'secondary',{x,z,name,calibre:t.bore})
    y.drum(x,v-.151,z,2.294,.43,col.plate,l?12:24,2.154,col.bolt)
    y.drum(x,v+.254,z,2.162,.136,col.shadow,l?12:24)
    const hood=new Yard(l),tube=new Yard(l)
    hood.part('shield',{name});tube.part('ordnance',{name,secondary:true})
    cpHood(hood,t,t.base-t.rim)
    cpTube(tube,t)
    if(mobile)list.push({...t,shell:tube.geo(),shield:hood.geo()})
    else{
       addAt(y,hood,x,t.rim,z,home)
       addAt(y,tube,x,t.rim,z,home,.028)
    }
 }
 return list
}
