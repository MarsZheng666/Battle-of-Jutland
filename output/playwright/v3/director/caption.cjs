const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:1440,height:900}});
p.setDefaultTimeout(14000);
const data={errors:[],samples:[]};
const log=()=>fs.writeFileSync(__dirname+'/caption.json',JSON.stringify(data,null,2));
p.on('pageerror',e=>data.errors.push(String(e))); p.on('console',m=>{if(m.type()==='error') data.errors.push(m.text())});
await p.goto('http://127.0.0.1:1923/?inspect=1');
await p.waitForFunction(()=>window.jutland?.focus,null,{timeout:45000});
const seek=async t=>{await p.evaluate(t=>{jutland.play(false);jutland.seek(t);jutland.draw()},t);await p.waitForTimeout(220)};
const snap=async name=>{const d=await p.evaluate(()=>{const a=jutland,s=a.director.shot,v=s.position,o=s.look,t=a.sim.byId[s.aim]?.state;
return {t:a.t,mode:a.director.mode,subject:a.focus.id,drag:a.director.handle?.id,aim:s.aim,deg:t?Math.acos(((t.x-v.x)*(o.x-v.x)+(t.z-v.z)*(o.z-v.z))/Math.hypot(t.x-v.x,t.z-v.z)/Math.hypot(o.x-v.x,o.z-v.z))*180/Math.PI:null,pos:v.toArray(),head:document.getElementById('headline').innerText,copy:document.getElementById('copy').innerText, fps:a.fps,running:a.running,speed:a.speed,rate:a.rate,shell:a.layers.shell,fish:a.layers.fish}});
data.samples.push({name,...d});log();console.log(name,d.t,d.mode,d.subject,d.aim,d.deg);
await p.screenshot({path:__dirname+'/'+name+'.jpg',quality:84,timeout:12000});};
await p.waitForTimeout(500);await seek(59163);await p.locator('#settings').click();await p.getByText('底部字幕',{exact:true}).click();await p.keyboard.press('Escape');await p.waitForTimeout(320);await snap('23-caption');await p.locator('#subtitle').click();await p.waitForTimeout(450);await snap('24-notes');log()
}finally{await b.close()}
})().catch(e=>console.error(e))
