const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:1536,height:864}});
p.on('pageerror',e=>console.log('error',e.message));
p.on('console',e=>{if(e.type()==='error')console.log('error',e.text())});
const goto=async(q='')=>{await p.goto('http://127.0.0.1:1923/'+q);await p.waitForTimeout(1650)};
const shot=async(name)=>{await p.screenshot({path:__dirname+'/'+name+'.jpg',quality:90});console.log(name,(await p.locator('body').innerText()).slice(0,780))};
await goto();await shot('start');console.log((await p.locator('body').ariaSnapshot()).slice(0,3200));
await goto('?t=59100');await shot('day');
await p.mouse.move(860,425);await p.mouse.down();await p.mouse.move(1010,415,{steps:8});await p.mouse.up();await shot('rotate');
await goto('?t=71900');await shot('dusk');
await goto('?t=84900');await shot('night');
}finally{await b.close()}
})()
