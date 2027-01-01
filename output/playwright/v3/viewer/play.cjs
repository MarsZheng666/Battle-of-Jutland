const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:1536,height:864}});
p.on('pageerror',e=>console.log('error',e.message));
p.on('console',e=>{if(e.type()==='error')console.log('error',e.text())});
const goto=async(q='')=>{await p.goto('http://127.0.0.1:1923/'+q);await p.waitForTimeout(2350)};
const shot=async(name)=>{await p.waitForTimeout(300);await p.screenshot({path:__dirname+'/'+name+'.jpg',quality:90});console.log(name,(await p.locator('body').innerText()).slice(0,530))};
const click=async name=>p.getByRole('button',{name,exact:true}).click({timeout:3500});
await goto();await p.waitForTimeout(2350);await shot('opening');await click('从序章观看');await shot('prologue');await click('战役章节');await shot('chapters');
await goto('?t=59156');await click('播放（空格）');await shot('first');
const res=await p.evaluate(()=>new Promise(resolve=>{let start=performance.now(),n=0;function tick(t){n++;if(t-start>2500)resolve({n,ms:t-start});else requestAnimationFrame(tick)}requestAnimationFrame(tick)}));console.log(res);
await shot('blast');await p.keyboard.press('Space');await shot('after');await click('事件详解');await shot('event');await p.keyboard.press('Escape');
await click('战术海图');await shot('map');await click('史料考证');await shot('source');await p.keyboard.press('Escape');await click('舰艇档案');await shot('archive');await p.keyboard.press('Escape');await click('声音控制（M）');await shot('audio');
}finally{await b.close()}
})()
