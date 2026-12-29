import sharp from "sharp";
export default async ({page,record,snap,click,act,key,show,drag,out,fs,path})=>{
 const fixed=async(id,t,n,scale=2.9)=>{
 await show(t,'follow',id);
 await page.evaluate(([scale])=>{const a=jutland,d=a.director,s=a.focus; a.mode('free',s.id);d.freeTarget.set(s.state.x,2,s.state.z);d.freeDistance=scale*s.spec.length;d.freeHeight=1.45;d.freeAzimuth=0;d.manual.zoom=1;a.refresh()},[scale]);
 await snap(n)
 };
 for(let t of [60612,60614,60616,60618])await fixed('s52',t,'s52_'+t);
 for(let t of [85258,85260,85262,85264])await fixed('elbing',t,'elbing_'+t);
 const checks=await page.evaluate(()=>{
 const s=jutland.sim;
 const turn=(p,q)=>{const h=p.bearing-q.bearing;return Math.atan2(Math.sin(h),Math.cos(h))*180/Math.PI};
 const loc=(id,t)=>s.at(id,t);
 const ext=[];
 for(const [id,time]of [['s52',60616],['elbing',85262],['s36',60592],['schleswigholstein',70742],['v30',60614]]){
 let val=[];
 for(let t=time-9;t<=time+9;t+=.25){let p=loc(id,t),q=loc(id,t+.25);val.push([t,p.x,p.z,p.bearing*180/Math.PI,p.speed,turn(q,p)*4])}
 ext.push({id,length:s.byId[id].spec.length,peak:Math.max(...val.map(x=>Math.abs(x[5]))),vals:val.filter((a,i)=>i%4===0)});
 }
 let nearest={d:1e6};
 for(let t=84600;t<=86400;t+=.5){let p=loc('elbing',t),q=loc('posen',t),d=Math.hypot(p.x-q.x,p.z-q.z);if(d<nearest.d)nearest={t,d,p,q}}
 let windows=[];
 for(let t=51500;t<91000;t+=.5){let a=loc('lion',t),b=loc('lion',t+.5);if(Math.floor(a.x/4096)!==Math.floor(b.x/4096)||Math.floor(a.z/4096)!==Math.floor(b.z/4096))windows.push(t)}
 return {ext,nearest,windows,torp:s.combat.torpedoes.filter(t=>t.result==='hit').map(t=>[t.from,t.to,t.speed,t.length,t.start,t.finish,t.speedMS*(t.finish-t.start)-t.length])}
 });
 record('targets',checks);
 await fixed('elbing',checks.nearest.t,'closest_elbing',6.7);
 for(let t of [57343.99,57344.01,57344.03,57346,57346.02]){await show(t,'follow','lion');await snap('jump_'+t)}
 const metric=async (s,t,region)=>{const img=async n=>sharp(path.join(out,n+'.jpg')).extract(region).greyscale().raw().toBuffer();const a=await img(s),b=await img(t);let sum=0,sum2=0,peaks=0;for(let i=0;i<a.length;i++){let u=Math.abs(a[i]-b[i]);sum+=u;sum2+=u*u;peaks+=u>18?1:0};return {s,t,region,meanAbs:sum/a.length,rms:Math.sqrt(sum2/a.length),above18:peaks/a.length}};
 const lower={left:0,top:830,width:1920,height:228};
 record('4096_jump',await metric('jump_57343.99','jump_57344.01',lower));record('control',await metric('jump_57344.01','jump_57344.03',lower));record('control_b',await metric('jump_57346','jump_57346.02',lower));
 const max=await page.evaluate(()=>{
 const s=jutland.sim;let peaks=[];
 for(let f of s.ships){let r={id:f.id,rate:0};let q=s.at(f.id,s.db.start),p={};
 for(let t=s.db.start+2;t<=Math.min(f.lossAt,s.db.end);t+=2){s.at(f.id,t,p);let delta=p.bearing-q.bearing;let rate=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))*90/Math.PI;if(rate>r.rate)r={id:f.id,t,rate,d:Math.hypot(p.x-q.x,p.z-q.z),speed:p.speed,prevSpeed:q.speed,bearing:p.bearing*180/Math.PI,last:q.bearing*180/Math.PI};let tmp=q;q=p;p=tmp}peaks.push(r)}
 peaks.sort((a,b)=>b.rate-a.rate);return {worst:peaks.slice(0,20),ge10:peaks.filter(e=>e.rate>=10).length,ge5:peaks.filter(e=>e.rate>=5).length}
 });
 record('angleScan',max);
 for(let m of max.worst.slice(0,1)){for(let i of [-2,0,2])await fixed(m.id,m.t+i,'worst_'+m.id+'_'+(m.t+i))}
}
