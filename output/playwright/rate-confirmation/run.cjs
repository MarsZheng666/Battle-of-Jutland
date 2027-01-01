const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}}); p.setDefaultTimeout(15000);
 await p.goto('http://127.0.0.1:1918/?inspect=1&t=57720');
 await p.waitForFunction(()=>!!window.jutland);
 const check=async(name,shot=true)=>{await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));let st=await p.evaluate(()=>{const a=window.jutland,d=document.getElementById('speed'),m=document.getElementById('message');return {t:a.t,mode:a.director.mode,speed:a.speed,running:a.running,slow:a.slow,rate:a.rate,label:d.innerText,hint:d.title,msg:m.classList.contains('show')?m.textContent:''}});console.log(name,st);if(shot)await p.screenshot({path:'output/playwright/rate-confirmation/'+name+'.jpg',quality:88})}
 await check('init',false);console.log((await p.locator('body').innerText()).slice(0,450));
 for(let i=0;i<3;i++)await p.keyboard.press('0');
 await p.locator('#speed').click();await p.locator('[data-act=rate][data-key="2"]').click();await check('01-menu');
 await p.locator('[data-act=settings]').click();await p.locator('[data-act=switch][data-key=slow]').click();await p.keyboard.press('Escape');await check('02-slow');
 await p.keyboard.press('Shift+Equal');await p.waitForTimeout(210);await check('03-plus');
 await p.keyboard.press('ArrowRight');await check('04-skip');
 if(!await p.evaluate(()=>jutland.running))await p.keyboard.press('Space');await p.waitForTimeout(420);await check('05-play');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
