// Build the edit in presentation time, so inverse seeks do not depend on
// what the preceding frame happened to show. Every boundary below is a
// possible switch in the storyboard, including the short cut-ins before loss.
import {cutaways}from '../../data/storyboard.mjs'
import {mix,lastWhere,clamp,smooth}from './geo.mjs'

export const majorLoss=d=>['split','double','forward','chain','magazine'].includes(d.style)
export const screenLife=d=>d.style==='double'?d.duration+4:majorLoss(d)?Math.min(105,d.duration+15):Math.min(74,.71*d.duration)

export function editList(d){
 const {tour,cues,sim}=d,{start,end}=sim.db
 const breaks=new Set([start,end,97730,97837])
 const wall=t=>tour.fromTime(t)
 for(const c of cues){
    breaks.add(c.start)
    if(c.start>=end)continue
    const a=wall(c.start),b=wall(c.end)
    c.takes=Math.min(c.seq.length,Math.max(1,Math.ceil((b-a)/8.15)))
    for(let i=1;i<c.takes;i++)breaks.add(tour.time(mix(a,b,i/c.takes)))
    if(c.loss)breaks.add(c.loss.time+c.loss.duration-1)
 }
 for(const l of d.cutaways)for(const offset of [-13,15,19,29,44,screenLife(l)])breaks.add(l.time+offset)
 for(const cut of cutaways){breaks.add(cut.start);breaks.add(cut.end)}
 const marks=[...breaks].filter(x=>x>=start&&x<=end).sort((a,b)=>a-b),takes=[]
 for(let i=1;i<marks.length;i++){
    const a=marks[i-1],b=marks[i],cue=d.story((a+b)*.5)
    const prev=takes.at(-1)
    if(prev?.key===cue.key&&prev.name===cue.name)prev.out=b
    else takes.push({...cue,in:a,out:b})
 }
 // When a loss or a rescue overrides most of a normal shot, continue
 // the adjacent view of that ship instead of flashing the unused tail.
 const length=r=>wall(r.out)-wall(r.in)
 for(let i=1;i<takes.length-1;i++){
    const prev=takes[i-1],r=takes[i],next=takes[i+1]
    if(length(r)>=2.6)continue
    if(prev.id===r.id&&!(r.loss&&!prev.loss)){
       prev.out=r.out
    }else if(next.id===r.id&&!next.loss){
       next.in=r.in
    }else if(r.name==='escape'&&length(prev)>5.5){
       // A survivor comes into view before the last exposed section vanishes.
       r.in=prev.out=tour.time(wall(r.out)-3.05)
       continue
    }else continue
    takes.splice(i,1);i--
 }
 for(const r of takes){
    r.start=wall(r.in);r.duration=wall(r.out)-r.start
 }
 return takes
}
export function takeAt(d,t){
 if(t>=d.sim.db.end)return d.story(t)
 const r=d.takes[Math.max(0,lastWhere(d.takes,'in',t))]
 let k=clamp((d.tour.fromTime(t)-r.start)/r.duration)
 if(r.loss||r.key==='shift'||r.key.startsWith('pre'))k=smooth(r.in,r.out,t)
 return {id:r.id,key:r.key,name:r.name,k,in:r.in,out:r.out,loss:r.loss}
}
