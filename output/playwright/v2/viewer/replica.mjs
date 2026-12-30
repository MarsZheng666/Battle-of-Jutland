import { launch,save } from './common.mjs'
import { leap,state } from './jump.mjs'
const {browser,page,go,snap,click}=await launch({log:'replica'})
const res=[]
try{
 await go('?inspect=1')
 await page.locator('#speed').click();await click('1×')
 const device=await page.evaluate(()=>{const gl=jutland.sea.renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');return {ua:navigator.userAgent,device:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),devicePixelRatio:window.devicePixelRatio}})
 console.log(device);res.push(device)
 for(const [t,w,h] of [59157,59157,66597,57717,87357,59157].map(t=>[t,1920,1080])){
   await page.setViewportSize({width:w,height:h})
   await leap(page,t)
   await page.locator('#play').click()
   await page.waitForTimeout(900)
   const val=await page.evaluate(()=>new Promise(resolve=>{
      let delta=[],begin,prev,begint,levels=new Set,ratio=new Set,subjects=new Set,slowFrames=[],events=new Set,stats=[]
      function tick(ts){
        let j=jutland
        if(!begin){begin=ts;begint=j.t}
        if(prev)delta.push(ts-prev)
        if(delta.at(-1)>45)slowFrames.push([delta.at(-1),j.t,j.sim.now.id,j.sea.stat.calls]);prev=ts;levels.add(j.level);ratio.add(j.sea.ratio);subjects.add(j.focus.id);events.add(j.sim.now.id)
        if(delta.length%12===0){stats.push([+(ts-begin).toFixed(2),+j.t.toFixed(2),j.sea.stat.calls,Math.round(j.sea.stat.triangles/1000),j.mapping])}
        if(ts-begin<5100){requestAnimationFrame(tick);return}
        const sorted=[...delta].sort((a,b)=>a-b)
        resolve({slowFrames,begint,endt:j.t,elapsed:ts-begin,frames:delta.length,fps:1000*delta.length/(ts-begin),p95:sorted[Math.floor(sorted.length*.95)],over50:delta.filter(x=>x>50).length,max_ms:sorted.at(-1),levels:[...levels],ratios:[...ratio],subjects:[...subjects],events:[...events],stats})
      }
      requestAnimationFrame(tick)
   }))
   await page.locator('#play').click()
   console.log(t,w,val.fps.toFixed(2),val.p95,val.max_ms,val.levels)
   res.push({t,w,h,...val})
   await snap('repeat-'+res.length+'-'+t+'-'+w,70)
 }
}finally{await save('replica',res);await browser.close()}

