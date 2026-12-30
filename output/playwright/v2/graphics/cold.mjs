import {open,save} from './helpers.mjs'
const runs=[]
for(const i of [0,1,2]){
 const {p,report,wait,act,seek,shot,close}=await open('cold-session-'+i,{query:'&t=59158&speed=1&quality=2'})
 const target=i===2?66600:59160
 try{
  if(i===1){await act('sound');await act('mute');await p.keyboard.press('Escape');await wait(220)}
  for(const j of [0,1]){
   await seek(target-1);await wait(300)
   const summary=await p.evaluate(([target,audio])=>new Promise(done=>{
    const a=window.jutland,s=a.audio,sec=a.sea
    let start=0,last=0,rows=[]
    const measure=audio?Object.fromEntries(['music','ambient','action'].map(name=>{const analyser=s.ctx.createAnalyser();analyser.fftSize=1024;s.live[name].connect(analyser);return [name,analyser]})):{}
    const rms=()=>Object.fromEntries(Object.entries(measure).map(([name,m])=>{const data=new Float32Array(1024);m.getFloatTimeDomainData(data);return [name,+Math.sqrt(data.reduce((q,v)=>q+v*v,0)/data.length).toFixed(5)]}))
    a.play(true)
    const run=now=>{
      if(!start)start=now
      if(last)rows.push({t:+a.t.toFixed(4),ms:+(now-last).toFixed(1),programs:sec.renderer.info.programs?.length,plumes:sec.effects.plumes.n,shots:s.shotCount,sources:s.sources.size,channels:rms()})
      last=now
      if(a.t<target+3.8&&now-start<11500){requestAnimationFrame(run);return}
      a.play(false);Object.entries(measure).forEach(([k,m])=>s.live[k].disconnect(m))
      const peak=rows.reduce((x,y)=>x.ms>y.ms?x:y),first=rows.findIndex(f=>f.plumes>0)
      const atFirst=rows.slice(first-2,first+4)
      const firstTail=atFirst.reduce((x,y)=>x.ms>y.ms?x:y)
      done({rows,peak,firstTail,atFirst})
    }
    requestAnimationFrame(run)
   }),[target,i===1])
   save('cold-'+i+'-'+j,summary);const {rows,peak,firstTail,atFirst}=summary
   const run={i,j,target,frames:rows.length,peak,firstTail,atFirst};runs.push(run);save('cold-digest',runs)
   console.log(i,j,peak,firstTail)
   if(i===1)await shot('qm-sound-'+j)
  }
 }finally{await close()}
}
