export default async ({page,record,snap,click,act,key,show,drag,out,fs,path})=>{
 const samples=[['intro',1920,1080,56883,'director',2,1,5],['heavy',1920,1080,66599,'director',2,1,6],['highviz',1920,1080,66599,'aerial',3,1,5],['night',1920,1080,86939,'director',2,1,5],['turn',1920,1080,65940,'aerial',2,60,6],['full2k',2560,1440,59159,'director',2,1,5],['full4k',3840,2160,66599,'director',2,1,5],['auto4k',3840,2160,66599,'director',-1,1,11],['low',1920,1080,66599,'director',0,1,5],['middle',1920,1080,66599,'director',1,1,5]];
 for(const [n,width,height,t,mode,q,speed,duration] of samples){
 await page.setViewportSize({width,height});
 await show(t,mode,null,false,q===-1?2:q);
 await page.evaluate(([q,speed])=>{let a=jutland;a.stats=true;a.quality=q;a.speed=speed;a.timeline.sync();a.refresh()},[q,speed]);
 await page.waitForTimeout(420);await click('#play');
 let sample=await page.evaluate(async duration=>{let a=jutland,F=[],meta=[],prev=0,start=0;
 await new Promise(resolve=>{let collect=now=>{
 if(!prev)start=now;else F.push(now-prev);
 if(!meta.length||now-start>meta.at(-1).ms+500)meta.push({ms:now-start,t:a.t,id:a.focus.id,shot:a.lastShot,level:a.level,ratio:a.sea.ratio,calls:a.sea.stat.calls,tris:a.sea.stat.triangles,visible:a.sea.stat.onscreen,particles:a.sea.effects.p.count,audio:a.audio.shotCount});
 prev=now;
 if(now-start<duration*1000)requestAnimationFrame(collect);else resolve()};
 requestAnimationFrame(collect)});
 const total=F.reduce((x,y)=>x+y,0),sorted=[...F].sort((a,b)=>a-b),get=p=>sorted[Math.floor((sorted.length-1)*p)];
 return {frames:F.length,ms:total,fps:1000*F.length/total,p50:get(.5),p95:get(.95),p99:get(.99),worst:get(1),over50:F.filter(n=>n>50).length,meta};
 },duration);
 record(n,sample);await click('#play');await snap('perf_'+n);
 }
}
