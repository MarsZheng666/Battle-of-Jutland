import sharp from "sharp";
export default async ({page,record,snap,click,act,key,show,drag,out,fs,path})=>{
 const metric=async (s,t,region)=>{const img=async n=>sharp(path.join(out,n+'.jpg')).extract(region).greyscale().raw().toBuffer();const a=await img(s),b=await img(t);let sum=0,sum2=0,peaks=0;for(let i=0;i<a.length;i++){let u=Math.abs(a[i]-b[i]);sum+=u;sum2+=u*u;peaks+=u>18?1:0};return {s,t,region,meanAbs:sum/a.length,rms:Math.sqrt(sum2/a.length),above18:peaks/a.length}};
 const lower={left:0,top:830,width:1920,height:228};
 record('4096_jump',await metric('wrap_57343.999','wrap_57344.001',lower));record('control',await metric('wrap_57344.001','wrap_57344.003',lower));record('seek_restore',await metric('ui_jump','ui_dragRestore',{left:0,top:120,width:1620,height:704}));
 for(let t of [57599.99,57600.01,56884.02,56884.12,56884.28]){await show(t,'follow','lion');await page.evaluate(()=>{let a=jutland;Object.assign(a.director.manual,{angle:-1.44,dist:.81,alt:.84});a.refresh()});await snap('turret_'+t);record('gunPose',await page.evaluate(()=>{
 const a=jutland,actor=a.sea.fleet.ships.get('lion'),f=a.focus,v=f.state.salvo;
 let offsets=[];if(a.t>56884&&a.t<56884.5){for(let z of v.stars.filter(z=>z.start<a.t)){let u=(a.t-z.start)/(z.time-z.start),x=(z.x-v.a.x)*u,w=(z.z-v.a.z)*u;offsets.push([z.id,z.start,x*Math.sin(v.a.bearing)-w*Math.cos(v.a.bearing),x*Math.cos(v.a.bearing)+w*Math.sin(v.a.bearing)])}}
 return [a.t,v.time,actor.turrets.map(g=>[g.t.name,g.t.x,-g.m.rotation.y*180/Math.PI,g.gun.rotation.z*180/Math.PI,g.t.pivot-g.gun.position.x]),offsets]
 }))}
 const scan=await page.evaluate(()=>{
  const a=jutland,s=a.sim;
  const pairs=new Map(),maxima=new Map(),kin=[],step=2;
  const shortest=(a,b,t)=>{const x=a.x-b.x,z=a.z-b.z;
   const d=Math.hypot(x,z);
   if(d>(a.length+b.length)*.52)return;
   const ca=Math.cos(a.bearing),sa=Math.sin(a.bearing),cb=Math.cos(b.bearing),sb=Math.sin(b.bearing),project=(ca,sa,cb,sb,l,w)=>Math.hypot((ca*cb+sa*sb)*w*.5,(ca*sb-sa*cb)*l*.5);
   let margin=-1e8;
   for(let j=0;j<72;j++){const angle=j*Math.PI/72,c=Math.cos(angle),u=Math.sin(angle),q=Math.abs(c*x+u*z)-project(c,u,ca,sa,a.length,a.beam)-project(c,u,cb,sb,b.length,b.beam);if(q>margin)margin=q;if(q>5)return}
   const key=[a.id,b.id].sort().join('/');if(!pairs.has(key)||pairs.get(key).margin>margin)pairs.set(key,{key,t,d,margin,bearing:[a.bearing,b.bearing]})};
  const last={};
  for(let t=51600;t<=96000;t+=step){
   const grid=new Map();
   for(const ship of s.ships){
    if(t>ship.lossAt)continue;
    let p=s.at(ship.id,t);p.id=ship.id;p.length=ship.spec.length;p.beam=ship.spec.beam;
    const x=Math.floor(p.x/256),z=Math.floor(p.z/256);
    for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++){let g=grid.get((x+m)*100000+z+n);if(g)for(let o of g)shortest(p,o,t)}
    const k=x*100000+z;let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(p);
    const prev=last[p.id];if(prev&&p.speed>2&&prev.speed>2){const delta=p.bearing-prev.bearing,deg=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))*180/Math.PI/step;
    if((!maxima.has(p.id)||maxima.get(p.id).deg<deg))maxima.set(p.id,{id:p.id,t,deg,speed:p.speed,prevSpeed:prev.speed,distance:Math.hypot(p.x-prev.x,p.z-prev.z)})}
    last[p.id]=p;
    if((p.id==='warspite'&&t>=65940&&t<=66540||p.id==='friedrichdergrosse'&&t>=66780&&t<=67080||p.id==='lion'&&t>=60000&&t<=60300)&&!(t%30))kin.push([p.id,t,p.x,p.z,p.speed,p.bearing*180/Math.PI])
   }
  }
  return {pairs:[...pairs.values()].sort((a,b)=>a.margin-b.margin).slice(0,32),maxima:[...maxima.values()].sort((a,b)=>b.deg-a.deg).slice(0,16),kin}
 });
 record('movement',scan);
 for(let p of scan.pairs.filter(p=>p.margin<-1).slice(0,6)){let id=p.key.split('/')[0];await show(p.t,'follow',id);await page.evaluate(()=>{let a=jutland;Object.assign(a.director.manual,{angle:.02,dist:.7,alt:2.1});a.refresh()});await snap('check_'+p.key.replace('/','_'))}
}
