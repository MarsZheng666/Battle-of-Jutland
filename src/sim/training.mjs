import table from '../../data/training.json' with {type:'json'}
import {DEG,arc,mix} from './geo.mjs'
// A wing mounting passes through the open waist, not over the
// neighbouring funnel. On the forward pair this can be the LONGER turn.
export function trainReference(t,c){
 if(t.secondary)return t.home
 if(c.key==='VonDerTann'&&t.name==='Q')return -Math.PI
 if(c.large&&t.z)return t.x>0?Math.sign(t.z)*Math.PI:0
 if(c.type==='torpedo'&&Math.abs(t.x)<.25*c.length)return 0
 return t.home
}
function envelope(plan,g){
 const a=table.classes[plan.pattern??plan.key]?.[g.name]
 const out=new Uint16Array(360)
 if(a)for(let j=0;j<a.length;j+=2)out.fill(a[j+1],a[j],a[j+2]??360)
 return out
}
export function setupMount(p,part,failure,index){
 const around=trainReference(part,p)
 const home=around+arc(part.home-around)
 return {part,index,overWing:!part.secondary&&['Invincible','Colossus','Neptune'].includes(p.key)&&part.z!==0?p.key:null,shots:[],halt:failure,axis:[],home,around,mask:envelope(p,part)}
}
export function obstructed(mask,angle,tilt){
 const v=angle/DEG+720,i=Math.floor(v)
 const m=mask[i%360]|mask[(i+1)%360]
 if(!m)return false
 if(m===2047)return true
 let j=0
 while(table.bands[j+1]<tilt/DEG&&j<table.bands.length-2)j++
 return (m&(3<<j))!==0
}
function blocked(g,a,b){
 const count=Math.ceil(Math.max(Math.abs(b.angle-a.angle)/DEG,Math.abs(b.tilt-a.tilt)/DEG*2))
 for(let j=1;j<count;j++){
    if(obstructed(g.mask,mix(a.angle,b.angle,j/count),mix(a.tilt,b.tilt,j/count)))return true
 }
 return false
}
export function clearToTrain(g,key){
 if(obstructed(g.mask,key.angle,key.tilt))return false
 const prev=g.shots.at(-1),rest={angle:g.home,tilt:1.6*DEG}
 if(key.lower){
    const high={...key,tilt:rest.tilt}
    return !blocked(g,rest,high)&&!blocked(g,high,key)&&(!prev||key.time-prev.time>90)
 }
 if(blocked(g,rest,key)){
    // A centred turret between two stacks can be laid out to the engaged
    // beam in advance. After the first shot, its neutral must stay fixed.
    if(prev||g.part.z||Math.abs(Math.sin(g.home))<.66)return false
    const mirror=-g.home
    rest.angle=key.angle+arc(mirror-key.angle)
    if(obstructed(g.mask,rest.angle,rest.tilt)||blocked(g,rest,key))return false
    g.home=rest.angle
 }
 return !prev||key.time-prev.time>300||!blocked(g,prev,key)
}
