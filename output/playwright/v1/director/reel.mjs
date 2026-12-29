import fs from 'node:fs'
import {theatre} from './base.mjs'
const {browser,p,log,snap,seek,click}=await theatre('continuous')
try {
  const cases=[
  ['recovery',116265,2.35],['twilight',73708,3.5],['blackprince',86815,4.8],['retreat',99600-200,11.5],['helm',66780,9.5],
  ['handoff',59144,34],['crossing',66300,17],['turn',66780,23],['dreadnought',56880,15],
  ['end',128800,4]]
  for(const [id,t,dur] of cases){
   await seek(t)
   await p.evaluate(()=>{
    const a=window.jutland;window.stream=[];window.roll=()=>{
      if(!a.running){if(stream.length){stream.push(dstate());return}}
      else stream.push({...dstate(),caption:document.querySelector('#copy').innerText});
      requestAnimationFrame(roll)
    };requestAnimationFrame(roll)
   })
   await click('#play')
   await p.waitForTimeout(1000*dur)
   if(await p.evaluate(()=>window.jutland.running))await click('#play')
   const frames=await p.evaluate(()=>stream)
   fs.writeFileSync('reel-'+id+'.json',JSON.stringify(frames.map(({caption,...rest},i)=>({...rest,...((!i||frames[i-1].caption!==caption)?{caption}:null)}))))
   const summary=frames.reduce((a,f,i)=>{
    if(f.cut!==a.at(-1)?.cut)a.push({cut:f.cut,ship:f.focus,start:f.ts,t:f.t,event:f.e,frames:0,opacity:0})
    const q=a.at(-1);q.frames++;q.dur=+((f.ts-q.start)/1000).toFixed(3);q.opacity=Math.max(q.opacity,Number(f.fg));q.endT=f.t
    return a
   },[])
   console.log(id,summary.map(v=>v.cut+'/'+v.dur+'/'+v.frames).join(' -> '))
   log(id,summary)
  }
}finally{await browser.close()}
