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
await go();await p.getByRole('button',{name:'电影导演'}).click({trial:true,timeout:12000});await p.waitForTimeout(250);await snap('day');
await click('战术图层（L）');
for(const name of ['炮弹轨迹','鱼雷轨迹','展开远舰名'])await p.getByRole('checkbox',{name}).click();
await snap('off');await state();await p.keyboard.press('Escape');await snap('enhanced');
await click('查看狮号档案');await click('侧视');await click('标尺');await click('舰型');await p.waitForTimeout(600);await snap('side');await click('俯视');await click('出处');await p.waitForTimeout(600);await snap('plan');await p.keyboard.press('Escape');
await click('观看设置（,）');await snap('options');console.log((await p.locator('body').ariaSnapshot()).slice(-1150));await p.keyboard.press('Escape');
await click('战役章节');await snap('chapters');await p.keyboard.press('Escape');
const box=await p.getByRole('slider',{name:/战役时间轴/}).boundingBox();
for(const frac of [.75,.23,.75]) {const x=box.x+box.width*frac,y=box.y+box.height*.45;await p.mouse.move(x-45,y);await p.mouse.down();await p.mouse.move(x,y,{steps:3});await p.mouse.up();await p.waitForTimeout(350);await state();}
await snap('seek');
await go('t=59104');await snap('queen');await click('事件详解');await snap('event');
}finally{await b.close()}
})()
