import {theatre} from './base.mjs'
const {browser,p,log,snap,seek,click}=await theatre('slow',1366,768,'&t=86935')
try{
 const wait=ms=>p.waitForTimeout(ms)
 await click('#settings');await click('[data-act=switch][data-key=slow]');await click('[data-act=switch][data-key=stats]');await p.keyboard.press('Escape')
 for(const [start,speed,seconds] of [[86935,15,5],[59156,1,3],[57716,60,2],[66596,300,2],[86937.5,15,2]]){
  await seek(start)
  await click('#speed');await click('[data-act=rate][data-key="'+speed+'"]')
  await click('#play')
  for(let i=0;i<seconds;i++){
    await wait(1000);log('frozen-test',{start,speed,i,state:await p.evaluate(()=>({...dstate(),slow:jutland.slow,clock:document.getElementById('hour').textContent}))})
    if(start===86935&&(i===0||i===4))await snap('frozen-'+i)
  }
  await click('#play')
 }
}finally{await browser.close()}
