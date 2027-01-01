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
await go();await p.waitForTimeout(900);await snap('opening');await state();
await p.mouse.move(670,462);await p.mouse.down();await p.mouse.move(865,501,{steps:7});await p.mouse.up();await snap('rotate');await state();
await click('战术图层（L）');await snap('layers');await show();await p.keyboard.press('Escape');
await click('查看狮号档案');await snap('details');await show();await p.keyboard.press('Escape');
await click('声音控制（M）');await snap('audio'); await show();await p.keyboard.press('Escape');
await click('播放（空格）');await p.waitForTimeout(1700);await snap('action');await state();await p.keyboard.press('Space');
await click('战术海图');await snap('map');await show();
await go('t=73400');await snap('dusk');
await go('t=83100');await snap('night');
await p.setViewportSize({width:390,height:844});await snap('mobile');await show();
}finally{await b.close()}
})()
