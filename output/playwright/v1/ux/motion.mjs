import {run} from './run.mjs'
await run('motion',async({page,add,go,snap,click,esc,act,size,drag,jump,event,mode,state})=>{
 await go()
 const rate=async v=>{await click('#speed');await act('rate',v,'#popup')}
 const pause=async()=>{if(await page.evaluate(()=>jutland.running))await click('#play')}
 const frames=async(name,count=280)=>{const r=await page.evaluate(async count=>{
  const fps=[],lvls=[],stamp=performance.now(),a=jutland
  let prev=stamp
  const first=a.t
  const p=[]
  for(let i=0;i<count;i++){
   const t=await new Promise(resolve=>requestAnimationFrame(resolve));if(i>0)fps.push(t-prev);prev=t
   if(i%25===0)p.push([Math.round(a.t*100)/100,a.lastShot,a.focus.id,a.sim.now.id,a.level,Math.round(a.ratio*100),a.sea?.stat?.calls,a.focus.state.sinking,a.focus.state.lost])
   if(t-stamp>11000)break
  }
  const dt=fps.sort((a,b)=>a-b)
  return {view:[innerWidth,innerHeight],first,last:a.t,samples:p,n:fps.length,fps:Math.round(10000*dt.length/dt.reduce((s,b)=>s+b,0))/10,p95ms:dt[Math.floor(dt.length*.95)],worstms:dt.at(-1),fpsHUD:a.fps}
 },count);add(name,r);console.log(name,r.fps,r.p95ms)}
 await rate(1); await click('#play');await frames('opening-1080');await pause();await snap('shot-01-after-salvo')
 await click('#back'); await snap('shot-02-rewind');await click('#forward')
 await event(19);await click('#play');await snap('shot-03-impact',520);await snap('shot-04-impact',940);await pause()
 await event(20);await click('#play');await snap('shot-05-indefatigable',780);await snap('shot-06-indefatigable',1890);await pause()
 await event(24);await click('#play');await snap('shot-07-qm',850);await snap('shot-08-qm',1050);await pause()
 await rate(15);await click('#play');await snap('shot-09-qm',760);await snap('shot-10-qm',1560);await snap('shot-11-qm',1920);await pause()
 await event(43);await click('#play');await snap('shot-12-invincible',250);await snap('shot-13-invincible',1280);await pause()
 await event(44);await rate(60);await click('#play');await snap('shot-14-turn',180);await snap('shot-15-turn',1860);await snap('shot-16-turn',1830);await pause()
 await event(53);await click('#enhance');await click('#play');await snap('shot-17-torpedo',520);await pause();await click('#real')
 await event(57);await rate(1);await click('#play');await snap('shot-18-sunset',460);await frames('sunset-1080',160);await pause()
 await event(63);await click('#play');await snap('shot-19-night',340);await snap('shot-20-night',1450);await pause()
 await event(68);await click('#play');await snap('shot-21-night',720);await pause()
 await event(72);await click('#play');await snap('shot-22-night',1280);await pause()
 await event(74);await click('#play');await snap('shot-23-dawn',620);await pause()
 await event(80);await snap('shot-24-closure');await click('#notes');await snap('shot-25-losses');await esc()
 await click('#play');await snap('shot-26-replay',340);await pause()
 await act('home');await size(2560,1440);await click('#play');await frames('opening-1440',270);await pause()
 await act('home');await size(3840,2160);await click('#play');await frames('opening-2160',330);await pause()
 await size(1920,1080);await act('home');await click('#play');await frames('opening-1080-late',310);await pause()
})
