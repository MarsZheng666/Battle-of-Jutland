export default async ({page,record,snap,click,act,key,show,drag,out,fs,path})=>{
 const db=await page.evaluate(()=>{
 const a=jutland,sim=a.sim;
 const analyse=(s)=>{let q=sim.byId[s];return {id:s,loss:q.loss,damage:q.damage,turrets:q.plan.tors,
 salvos:q.salvos.filter(v=>s==='lion'?v.time>57600||v.time<56890:s==='derfflinger'?v.time>69180:v.time>80000).map(v=>[v.time,v.hdg,v.a.bearing,v.to.id,v.dt,v.stars.length])}}
 return {guns:['lion','derfflinger','southampton','thuringen'].map(analyse),torpedoes:sim.combat.torpedoes.map(v=>[v.from,v.to,v.start,v.finish,v.speed,v.length,v.result]),hits:sim.combat.salvos.filter(v=>v.hit).map(v=>[v.from.id,v.to.id,v.time,v.hit.time,v.dt,v.stars.find(v=>v.hit)]),loss:sim.db.damage.filter(d=>['indefatigable','invincible','queenmary','blackprince'].includes(d.ship)).map(d=>[d.ship,d.time,d.duration,d.style,sim.at(d.ship,d.time),sim.at(d.ship,d.time+d.duration),a.audio.events.filter(e=>e.kind==='blast'&&e.time>=d.time&&e.time<d.time+10).map(e=>e.time)])}
 });
 record('table',db);
 for(let [name,t,id] of [['lion1',db.guns[0].salvos.find(v=>v[0]>57965)[0],'lion'],['lion2',db.guns[0].salvos.find(v=>v[0]>63000)[0],'lion'],['derfl',db.guns[1].salvos.find(v=>v[0]>69300)[0],'derfflinger'],['op',56884,'lion']]){
  await show(t+.395,'follow',id);await page.evaluate(()=>{let a=jutland;Object.assign(a.director.manual,{angle:-1.44,dist:1.13,alt:.69});a.refresh()});await snap('fire_'+name);
  record(name,await page.evaluate(()=>{
    let a=jutland,fx=a.sea.effects,f=a.focus,actor=a.sea.fleet.ships.get(f.id),salvo=f.state.salvo;
    let shots=fx.shocks.map(p=>{let x=p.x+a.sea.base.x-salvo.a.x,z=p.z+a.sea.base.z-salvo.a.z;return [x*Math.sin(salvo.a.bearing)-z*Math.cos(salvo.a.bearing),x*Math.cos(salvo.a.bearing)+z*Math.sin(salvo.a.bearing),p.y,p.w]});
    return {salvo:[salvo.time,salvo.hdg,salvo.a.bearing],guns:actor.turrets.map(({m,t,gun})=>({name:t.name,disabled:f.state.disabled.includes(t.name),x:t.x,z:t.z,yaw:-m.rotation.y,elevation:gun.rotation.z,recoil:t.pivot-gun.position.x,length:t.length+t.pivot})),shocks:shots}
  }));
 }
 for(let [id,t] of [['invincible',66663],['queenmary',59195],['indefatigable',57758]]){await show(t,'follow',id);await snap('fracture_'+id);await drag(792,560,287,68);await snap('fracture_alt_'+id)}
 const events=[['torpedo_hit',61020.75,'follow','seydlitz'],['torpedo_pre',61012,'follow','seydlitz'],['torpedo_a',61018,'sea','seydlitz'],['nightfire',db.guns[2].salvos[0][0]+.28,'follow','southampton'],['nightbeam',db.guns[3].salvos[0][0]+.28,'follow','thuringen'],['nightkill',86940.9,'director'],['nightkill2',86947,'director'],['warspite1',65940,'aerial','warspite'],['warspite2',66060,'aerial','warspite'],['warspite3',66180,'aerial','warspite'],['lutzow',92695,'sea','lutzow']];
 for(let [n,t,m,id] of events){await show(t,m,id);await snap(n)}
 for(let t of [57343.999,57344.001,57344.003]){await show(t,'follow','lion');await snap('wrap_'+t)}
 for(let t of [66600-2,66600+1,66600+13]){await show(t,'director',null,true,3);await snap('ultra_'+t)}
}
