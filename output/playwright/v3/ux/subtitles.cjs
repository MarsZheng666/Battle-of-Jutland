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
await p.setViewportSize({width:1920,height:1080});await go('t=59167');
await p.getByRole('button',{name:'电影导演'}).click({trial:true,timeout:12000});
await click('观看设置（,）');await click('底部字幕');await p.keyboard.press('Escape');await snap('subtitles');
await click('播放（空格）');await p.waitForTimeout(1500);await snap('flash');await state();console.log(await p.evaluate(()=>{let a=window.jutland.audio;return [Object.keys(a),a.ctx?.state]}));await p.keyboard.press('Space');await p.keyboard.press('h');await snap('clean');await p.keyboard.press('h');
await p.setViewportSize({width:1440,height:900});await go('t=59205');await snap('loss');await go('t=59285');await snap('afterloss');
}finally{await b.close()}
})()
