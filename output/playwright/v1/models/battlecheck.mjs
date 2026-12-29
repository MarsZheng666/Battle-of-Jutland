export async function run({p,init,save,shot,state,click,settle,drag}){
 const events=await p.evaluate(()=>{
   let s=jutland.sim.byId.lion;
   return s.salvos.filter(v=>v.time>57640&&v.time<59000).map(v=>{let a=Math.atan2(Math.sin(v.hdg-v.a.bearing),Math.cos(v.hdg-v.a.bearing))*180/Math.PI;return {t:v.time,to:v.to.id,arc:a,qInArc:Math.abs(a)>=36&&Math.abs(a)<=144,stars:v.stars.length}}).filter(z=>z.qInArc);
 });
 console.log(events.slice(0,3));
 if(events.length){
  let n=events[0];await click('view');await click('mode','follow','#popup ');await drag(940,290,1030,670);await p.mouse.move(895,540);await p.mouse.wheel(0,-220);await p.waitForTimeout(90);
  for(let dt of [-.05,.231,.385,.518]){
   await p.evaluate(v=>jutland.seek(v),n.t+dt);await settle();await shot('lion-disabled-'+String(Math.round(1e3*dt)));
  }
 }
 const live=await p.evaluate(()=>{const f=jutland.sea.fleet.ships.get('lion');let a=jutland;return {t:a.t,disabled:a.sim.byId.lion.state.disabled,angle:f?.turrets.map(x=>[x.t.name,-x.m.rotation.y*180/Math.PI]),shock:a.sea.fleet.U.uShock.value.map(e=>[e.x,e.y,e.z,e.w]),base:[a.sea.base.x,a.sea.base.z]}});
 await click('home');await click('speed');await click('rate','1');await click('play');
 await p.waitForFunction(()=>jutland.audio.listening);
 await p.evaluate(()=>{let a=jutland.audio;window.probes=Object.entries({...a.live,out:a.out}).map(([k,v])=>{let n=a.ctx.createAnalyser();n.fftSize=2048;v.connect(n);return [k,n]})});
 const read=async()=>p.evaluate(()=>{let v={};for(let [k,n] of probes){let f=new Float32Array(n.fftSize);n.getFloatTimeDomainData(f);v[k]=Math.sqrt(f.reduce((a,b)=>a+b*b,0)/f.length)}return {t:jutland.t,enabled:jutland.audio.enabled,voices:!!jutland.audio.hasSpeech(),v}});
 let levels=[];await p.evaluate(()=>jutland.seek(56883.7));for(let k=0;k<8;k++){await p.waitForTimeout(300);levels.push(await read())}
 await p.keyboard.press('m');await p.waitForTimeout(560);levels.push(await read());await click('play');save('disabled',{events,live,levels});
}
