const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']});
try{
const p=await b.newPage({viewport:{width:1440,height:900}});
p.setDefaultTimeout(14000);
const data={errors:[],samples:[]};
const log=()=>fs.writeFileSync(__dirname+'/timing.json',JSON.stringify(data,null,2));
p.on('pageerror',e=>data.errors.push(String(e))); p.on('console',m=>{if(m.type()==='error') data.errors.push(m.text())});
await p.goto('http://127.0.0.1:1923/?inspect=1');
await p.waitForFunction(()=>window.jutland?.focus,null,{timeout:45000});
const seek=async t=>{await p.evaluate(t=>{jutland.play(false);jutland.seek(t);jutland.draw()},t);await p.waitForTimeout(220)};
const snap=async name=>{const d=await p.evaluate(()=>{const a=jutland,s=a.director.shot,v=s.position,o=s.look,t=a.sim.byId[s.aim]?.state;
return {t:a.t,mode:a.director.mode,subject:a.focus.id,drag:a.director.handle?.id,aim:s.aim,deg:t?Math.acos(((t.x-v.x)*(o.x-v.x)+(t.z-v.z)*(o.z-v.z))/Math.hypot(t.x-v.x,t.z-v.z)/Math.hypot(o.x-v.x,o.z-v.z))*180/Math.PI:null,pos:v.toArray(),head:document.getElementById('headline').innerText,copy:document.getElementById('copy').innerText, fps:a.fps,running:a.running,speed:a.speed,rate:a.rate,shell:a.layers.shell,fish:a.layers.fish}});
data.samples.push({name,...d});log();console.log(name,d.t,d.mode,d.subject,d.aim,d.deg);
await p.screenshot({path:__dirname+'/'+name+'.jpg',quality:84,timeout:12000});};
await p.waitForTimeout(600);await seek(56883.4);await p.locator('#play').click()
await p.waitForTimeout(220);
data.measure=await p.evaluate(async()=>{
 const a=jutland.audio;const analyzers=Object.entries(a.live).map(([k,node])=>{const x=a.ctx.createAnalyser();node.connect(x);return {k,x,max:0}});const start=performance.now();const frames=[];
 while(performance.now()-start<3300){await new Promise(requestAnimationFrame);frames.push(performance.now());for(const v of analyzers){const signal=new Float32Array(1024);v.x.getFloatTimeDomainData(signal);v.max=Math.max(v.max,...signal)}}
 return {channels:analyzers.map(({k,max})=>({k,max})),fps:(frames.length-1)*1000/(frames.at(-1)-frames[0]),status:a.ctx.state}
});log();console.log(data.measure);
await p.locator('#play').click();await p.keyboard.press('h');await p.waitForTimeout(450);await snap('18-clean');await p.keyboard.press('h');await p.waitForTimeout(300);
const rect=await p.locator('#rail').boundingBox();await p.mouse.move(rect.x+rect.width*.25,rect.y+rect.height/2);await p.mouse.down();await p.mouse.move(rect.x+rect.width*.52,rect.y+rect.height/2,{steps:8});await p.mouse.up();await p.waitForTimeout(350);await snap('19-slider');
await p.locator('#nav-map').click();await p.waitForTimeout(350);await snap('20-tactical');
await p.locator('#nav-film').click();await seek(73800);await p.locator('#enhance').click();await p.waitForTimeout(300);await snap('21-torpedo');
await p.locator('#sound').click();await p.waitForTimeout(400);await snap('22-sound');log()
}finally{await b.close()}
})().catch(e=>console.error(e))
