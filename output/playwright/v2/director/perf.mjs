import {page,browser,record,shot,press,click,frame,wait,state,seek,drag} from './session.mjs'
try{
 for(const [width,height,t,name] of [[1920,1080,56883,'salvoHD'],[1920,1080,69780,'dodgeHD'],[1920,1080,80400,'nightHD'],[2560,1440,56883,'salvoQHD'],[3840,2160,56883,'salvoUHD']]){
   await page.setViewportSize({width,height});await frame()
   await seek(t);await click('#settings');await click('[data-act=quality][data-key="-1"]');await press('Escape');await click('#play')
   const p=await page.evaluate(async()=>{
     const a=window.jutland,arr=[],begin=performance.now()
     await new Promise(resolve=>{
       const step=n=>{arr.push([n-begin,a.t,a.level,a.ratio,a.lastShot,a.mapping,document.querySelector('#sea').width,document.querySelector('#sea').height]);if(n-begin>=6700)resolve();else requestAnimationFrame(step)};requestAnimationFrame(step)
     })
     const s=arr.filter(x=>x[0]>1150),dt=s.slice(1).map((x,i)=>x[0]-s[i][0]).sort((a,b)=>a-b)
     return {fps:1000*(s.length-1)/(s.at(-1)[0]-s[0][0]),p95:dt[Math.floor(dt.length*.95)],max:dt.at(-1),drops:dt.filter(x=>x>50).length,n:dt.length,first:s[0],last:s.at(-1),frames:arr}
   })
   await click('#play');const {frames,...summary}=p;console.log(name,summary);record(name,summary);record(name+'-frames',frames)
   if(height!==1080)await shot(height===1440?'101-qhd':'102-uhd')
 }
}finally{await browser.close()}
