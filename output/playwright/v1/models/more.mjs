export async function run({p,init,save,shot,state,click,settle,drag}){
 const perf=[];
 await click('archive');
 for(const id of ['lion','warspite','lutzow','derfflinger','seydlitz','defence','friedrichdergrosse','prinzregentluitpold']){
  await p.locator('[data-filter=q]').fill(id);await click('inspect',id);await settle();
  const n=await p.locator('#modelView canvas').boundingBox();
  let x=n.x+n.width*.5,y=n.y+n.height*.5;
  await drag(x+34,y+110,x-33,y-113);
  await p.mouse.move(x+290,y+10);await p.mouse.wheel(0,-633);await p.waitForTimeout(85);await drag(x+171,y,x-175,y+3,'right');await shot(id+'-screws','#modelView');await click('backSheet');
 }
 await click('close');await click('home');
 await p.mouse.click(864,655);await settle();perf.push({hitAt:[864,655],archive:await p.evaluate(()=>[jutland.archive.type,jutland.archive.id])});await p.keyboard.press('Escape');
 await click('speed');await click('rate','1');
 for(let [width,height,time] of [[2560,1440,56884],[3840,2160,56884],[1920,1080,66595]]){
   await p.setViewportSize({width,height});await settle();
   await p.evaluate(t=>jutland.seek(t),time);await settle();
   await click('play');await p.waitForTimeout(350);const samples=await p.evaluate(ms=>new Promise(resolve=>{
    let t=performance.now(),prev=t,a=[];let frame=now=>{if(now>prev)a.push(now-prev);prev=now;if(now-t<ms)return requestAnimationFrame(frame);
    a.sort((x,y)=>x-y);let s=jutland.sea;resolve({width:innerWidth,height:innerHeight,canvas:[document.querySelector('#sea').width,document.querySelector('#sea').height],start:jutland.t-ms/1000,end:jutland.t,n:a.length,fps:1000*a.length/(now-t),p95:a[Math.floor(a.length*.95)],longest:a.at(-1),level:jutland.level,ratio:jutland.ratio,reported:jutland.fps,stat:s.stat})};requestAnimationFrame(frame)}),width===1920?6850:3400);
   perf.push(samples);
   await click('play');await shot('display'+width);
 }
 await click('home');await click('view');await click('mode','follow','#popup ');
 await p.evaluate(()=>jutland.seek(57599.47));await settle();await click('play');
 const jumps=await p.evaluate(()=>new Promise(resolve=>{const rows=[];let f=()=>{let a=jutland.sea.fleet.ships.get('lion');let m=a?.turrets.find(v=>v.t.name==='Q');if(m)rows.push([jutland.t,-m.m.rotation.y*180/Math.PI,m.gun.rotation.z*180/Math.PI]);if(jutland.t<57600.48)return requestAnimationFrame(f);resolve(rows)};requestAnimationFrame(f)}));
 await click('play');save('performance',{perf,jumps});
}
