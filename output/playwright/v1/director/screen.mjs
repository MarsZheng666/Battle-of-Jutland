import {theatre} from './base.mjs'
import fs from 'node:fs'
const {browser,p,log,snap,seek,click}=await theatre('screen')
try{
 await snap('first')
 const info=await p.evaluate(()=>{
 const a=window.jutland,d=a.director,t=d.tour
 return {start:a.db.start,end:a.db.end,duration:t.duration,chron:a.db.chron,losses:d.losses,parts:t.parts,buttons:Array.from(document.querySelectorAll('button')).map(b=>[b.id,b.dataset.act,b.innerText,b.title]),speakers:a.audio.hasSpeech(),sim:Object.keys(a.sim),sea:Object.keys(a.sea)}
 })
 fs.writeFileSync('info.json',JSON.stringify(info,null,2))
 console.log(info.duration,info.buttons,info.sea)
 await click('#play')
 await p.evaluate(()=>{
  let a=window.jutland;window.film=[];
  const sample=()=>{if(a.running){window.film.push(dstate());requestAnimationFrame(sample)}}
  requestAnimationFrame(sample)
 })
 await p.waitForTimeout(13750)
 await click('#play')
 fs.writeFileSync('first_sequence.json',JSON.stringify(await p.evaluate(()=>film)))
 await snap('first-played')
 const all=await p.evaluate(()=>{
  const a=window.jutland,d=a.director,t=d.tour,segments=[]
  let last=''
  for(let s=0;s<=t.duration;s+=.025){
    const v=t.time(s),ev=a.sim.event(v),cue=d.cue(v)
    if(cue.key!==last||ev.id!==segments.at(-1)?.e){
     segments.push({from:+s.toFixed(3),t0:+v.toFixed(2),e:ev.id,title:ev.title,subject:ev.ship,focus:cue.id,shot:cue.name,cut:cue.key})
     last=cue.key
    }
    const x=segments.at(-1)
    x.to=+(s+.025).toFixed(3);x.t1=+v.toFixed(2);x.sec=+(x.to-x.from).toFixed(3)
  }
  return segments
 })
 fs.writeFileSync('cuts.json',JSON.stringify(all,null,2))
 console.log('cuts',all.length,'frames',await p.evaluate(()=>film.length))
 for(const [id,t] of [[19,1],[20,1.6],[20,24],[24,0],[24,2.4],[24,8],[24,23],[24,66],[24,104],[27,15],[30,10],[36,0],[38,25],[39,10],[40,1],[43,1.5],[43,31],[43,99],[44,30],[52,7],[53,4],[57,8],[58,20],[63,12],[64,1],[68,2],[70,30],[72,3],[74,0],[75,60],[78,30],[80,0]]){
   const real=info.chron[id].time+t
   await seek(real)
   await snap('e'+id+'_'+t)
 }
} finally {await browser.close()}
