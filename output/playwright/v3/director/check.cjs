const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:1440,height:900}});
p.setDefaultTimeout(14000);
const data={errors:[],samples:[]};
const log=()=>fs.writeFileSync(__dirname+'/trace.json',JSON.stringify(data,null,2));
p.on('pageerror',e=>data.errors.push(String(e))); p.on('console',m=>{if(m.type()==='error') data.errors.push(m.text())});
await p.goto('http://127.0.0.1:1923/?inspect=1');
await p.waitForFunction(()=>window.jutland?.focus,null,{timeout:45000});
const seek=async t=>{await p.evaluate(t=>{jutland.play(false);jutland.seek(t);jutland.draw()},t);await p.waitForTimeout(220)};
const snap=async name=>{const d=await p.evaluate(()=>{const a=jutland,s=a.director.shot,v=s.position,o=s.look,t=a.sim.byId[s.aim]?.state;
return {t:a.t,mode:a.director.mode,subject:a.focus.id,drag:a.director.handle?.id,aim:s.aim,deg:t?Math.acos(((t.x-v.x)*(o.x-v.x)+(t.z-v.z)*(o.z-v.z))/Math.hypot(t.x-v.x,t.z-v.z)/Math.hypot(o.x-v.x,o.z-v.z))*180/Math.PI:null,pos:v.toArray(),head:document.getElementById('headline').innerText,copy:document.getElementById('copy').innerText, fps:a.fps,running:a.running,speed:a.speed,rate:a.rate,shell:a.layers.shell,fish:a.layers.fish}});
data.samples.push({name,...d});log();console.log(name,d.t,d.mode,d.subject,d.aim,d.deg);
await p.screenshot({path:__dirname+'/'+name+'.jpg',quality:84,timeout:12000});};
await p.waitForTimeout(750);await snap('01-start');
await seek(56880);await snap('02-salvo');
await p.mouse.move(811,485);await p.mouse.down();await p.mouse.move(1020,402,{steps:6});await p.mouse.up();await p.waitForTimeout(150);await snap('03-orbit');
await p.keyboard.press('d');await p.waitForTimeout(200);await snap('04-return');
await p.locator('#enhance').click();await p.locator('#layers').click();
for(let layer of ['shell','fish']) {const input=p.locator('[data-layer='+layer+']'); if(!await input.isChecked())await input.locator('..').click();}
await snap('05-on');
for(let layer of ['shell','fish']) await p.locator('[data-layer='+layer+']').locator('..').click();
await snap('06-off');
await p.keyboard.press('Escape');await p.locator('#real').click();
await seek(59158);await snap('07-pre');
await p.locator('#play').click();await p.waitForTimeout(1150);await snap('08-play');await p.waitForTimeout(3200);await snap('09-play');
for(const [name,t] of [['10-loss',59163],['11-smoke',59178],['12-after',59210],['13-line',66240],['14-dusk',72420],['15-night',81120],['15b-map',52200],['16-return',56880]]){await seek(t);await snap(name)}
await p.locator('#subject').click();await p.waitForTimeout(500);await snap('17-profile');
log()
}finally{await b.close()}
})().catch(e=>console.error(e))
