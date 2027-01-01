const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:1440,height:900}});
p.setDefaultTimeout(3000);
p.on('pageerror',e=>console.error(e)); p.on('console',m=>{if(m.type()==='error') console.error(m.text())});
const go=async(query='')=>{await p.goto('http://127.0.0.1:1923/?inspect=1&'+query,{waitUntil:'domcontentloaded'});await p.waitForTimeout(1300)};
const snap=async(name)=>{await p.waitForTimeout(230); await p.screenshot({path:__dirname+'/'+name+'.jpg',quality:86});};
const show=async()=>console.log((await p.locator('body').ariaSnapshot()).slice(0,4300));
const click=async(name)=>p.getByRole('button',{name,exact:true}).click();
const state=async()=>console.log(await p.evaluate(()=>{const j=window.jutland;return {t:j.t,fps:j.fps,mode:j.director.mode,subject:j.lastSubject,layers:j.layers,keys:Object.keys(j.director).slice(0,45)}}));
await go();await p.getByRole('button',{name:'电影导演'}).click({trial:true,timeout:12000});
await click('播放（空格）');await p.waitForTimeout(900);console.log(await p.evaluate(async()=>{const a=window.jutland.audio;const o=a.out;const nodes=o.connect?[o]:Object.values(o).filter(n=>n?.connect);const meters=nodes.map(x=>{let m=a.ctx.createAnalyser();x.connect(m);return m}); await new Promise(r=>setTimeout(r,300)); const rms=meters.map(m=>{let data=new Float32Array(m.fftSize);m.getFloatTimeDomainData(data);return Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length)});return {ctx:a.ctx.state,out:Object.keys(o),rms, levels:a.levels}}));await p.keyboard.press('Space');await p.keyboard.press('h');await p.waitForTimeout(1700);await snap('pure');
}finally{await b.close()}
})()
