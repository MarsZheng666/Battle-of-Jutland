import {page,browser,record,shot,press,click,frame,wait,state,seek,drag} from './session.mjs'
try{
 await click('#sound');await click('[data-act=mute]');await press('Escape');await page.waitForFunction(()=>window.jutland.audio.listening)
 await page.evaluate(()=>{
   const a=window.jutland,s=a.audio
   const analysers=[s.out,s.live.action,s.live.ambient,s.live.music].map(g=>{const n=s.ctx.createAnalyser();n.fftSize=512;g.connect(n);return n})
   const b=new Float32Array(512)
   const rms=n=>{n.getFloatTimeDomainData(b);let e=0;for(const x of b)e+=x*x;return +Math.sqrt(e/512).toFixed(5)}
   let prev=0
   window.framesSeen=[];window.speechList=[]
   const loop=t=>{
    if(a.running){
     const q=a.director.shot,p=q.position,l=q.look
     window.framesSeen.push([t,a.t,a.lastShot,Math.atan2(l.x-p.x,p.z-l.z)*180/Math.PI,a.focus.id,a.fps,a.level,s.shotCount,...(t-prev>50?analysers.map(rms):[])])
     if(t-prev>50)prev=t
    }
    requestAnimationFrame(loop)
   }
   requestAnimationFrame(loop)
   const old=s.speech.speak.bind(s.speech)
   s.speech.speak=u=>{let rec={text:u.text,at:a.t,e:a.sim.now.id,name:u.voice?.name,wall:performance.now()};window.speechList.push(rec)
      u.addEventListener('start',()=>rec.start=performance.now());u.addEventListener('end',e=>{rec.end=performance.now();rec.elapsed=e.elapsedTime});u.addEventListener('error',e=>{rec.error=e.error;rec.errorTime=performance.now()})
      return old(u)}
 })
 const run=async(name,t,moments)=>{
   await seek(t);await page.evaluate(()=>window.framesSeen=[]);await click('#play')
   for(const [at,id] of moments){
     await page.waitForFunction(at=>window.jutland.t>=at,at,{timeout:38000})
     if(id)await shot(id)
   }
   await click('#play')
   const f=await page.evaluate(()=>window.framesSeen),cuts=[]
   for(const [u,t,key,b,id] of f){
     let c=cuts.at(-1);if(c?.key!==key){c={key,id,wall:u,t,end:t,az:b,len:null};cuts.push(c)}
     c.end=t;c.len=(u-c.wall)*.001
   }
   const r={cuts,span:(f.at(-1)[0]-f[0][0])/1e3,frames:f.length,peakRMS:[8,9,10,11].map(i=>Math.max(...f.map(row=>row[i]||0))),action:f.at(-1)[7]-f[0][7]}
   console.log(name,r);record(name,r);record(name+'-frames',f)
 }
 await run('s35',70198.8,[[70201.5,'46-s35live']])
 await run('fire',56883.5,[[56884.165,'47-salvo'],[56885.3,'48-smoke'],[56890]])
 await run('invincible',66596.5,[[66597,'49-before'],[66600.6,'50-flash'],[66604.6,'51-fire'],[66618,'52-capsize'],[66631,'53-split'],[66668,'54-sink'],[66696,'55-after'],[66702,'56-next']])
 await run('turn',66843,[[66852,'57-firstturn'],[66868,'58-chart'],[66925,'59-col']])
 await run('dusk',72422,[[72435,'60-setting'],[72760,'61-evening']])
 await run('night',80400,[[80402.48,'62-nightshot'],[80406,'63-nightlight'],[80448,'64-near']])
 await click('#sound');await page.locator('input[data-fader=voice]').fill('58');await press('Escape')
 await run('narration',69780,[[69784,'65-dodge'],[69852,'66-firing'],[69907,'67-torpedo']])
 record('speech',await page.evaluate(()=>window.speechList))
}finally{await browser.close()}
