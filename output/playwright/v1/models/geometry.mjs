import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
export async function run({p,init,save,shot,state,click,settle,drag}){
 const checks=[];
 const tagged='lion princessroyal queenmary ironduke benbow warspite malaya valiant barham invincible inflexible indomitable indefatigable newzealand tiger friedrichdergrosse kaiser prinzregentluitpold lutzow derfflinger seydlitz warrior defence engadine caroline v27 shark nestor'.split(' ');
 const group=new Set(tagged.concat(...[...new Set(init.ships.map(x=>x.spec.key))].map(k=>init.ships.find(x=>x.spec.key===k).id)));
 await click('archive');
 for(let id of init.ships.map(s=>s.id)){
  const visual=['ironduke','warspite','lutzow','friedrichdergrosse','derfflinger','lion','engadine','queenmary','indefatigable','seydlitz','kinggeorgev','tiger','agincourt','orion','defence','v27','shark'].includes(id);
  await p.evaluate(id=>jutland.archive.show('subject',id),id);
  await settle();
  const result=await p.evaluate(async id=>{
   const a=jutland.archive.stand.actor,q=a.geometry.p,g=a.body.geometry,raw=g.attributes.position.array,I=g.index.array;
   const fp=async buff=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',buff))].map(v=>v.toString(16).padStart(2,'0')).join('');
   const hashes=await Promise.all([fp(raw),fp(I),fp(g.attributes.color.array),...a.turrets.flatMap(t=>[fp(t.m.geometry.attributes.position.array),fp(t.gun.geometry.attributes.position.array)])]);
   const centreline=(origin,end,start)=>{
    let [X,Y,Z]=origin,[dx,dy,dz]=end.map((v,i)=>v-origin[i]);
    let length=Math.hypot(dx,dy,dz);
    let out=[];
    for(let j=0;j<I.length;j+=3){
      let i=I[j]*3,k=I[j+1]*3,l=I[j+2]*3;
      let x=raw[i],y=raw[i+1],z=raw[i+2];
      let ax=raw[k]-x,ay=raw[k+1]-y,az=raw[k+2]-z,bx=raw[l]-x,by=raw[l+1]-y,bz=raw[l+2]-z;
      let px=dy*bz-dz*by,py=dz*bx-dx*bz,pz=dx*by-dy*bx;
      let det=ax*px+ay*py+az*pz;if(Math.abs(det)<1e-9)continue;
      let sx=X-x,sy=Y-y,sz=Z-z,u=(sx*px+sy*py+sz*pz)/det;if(u<0||u>1)continue;
      let cx=sy*az-sz*ay,cy=sz*ax-sx*az,cz=sx*ay-sy*ax,v=(dx*cx+dy*cy+dz*cz)/det;if(v<0||v+u>1)continue;
      let t=(bx*cx+by*cy+bz*cz)/det;
      if(t>0&&t<1&&length*t>start)out.push({xyz:[X+dx*t,Y+dy*t,Z+dz*t].map(n=>+n.toFixed(3)),beforeTip:+((1-t)*length).toFixed(3)});
    }
    return out;
   };
   const collisions=[];
   for(const {t,gun,m} of a.turrets){
    for(const z of t.barrels===2?[-t.separation,t.separation]:[0]){
      const at=x=>gun.position.clone().set(x,0,z).applyMatrix4(gun.matrixWorld).toArray();
      const start=at(0),end=at(t.length);
      const crosses=centreline(start,end,t.d*.32);
      if(crosses.length)collisions.push({gun:t.name,z,start,end,crosses});
    }
   }
   return {id,key:q.key,barrels:a.turrets.reduce((n,v)=>n+v.t.barrels,0),nTriangles:I.length/3,hashes,collisions,shocks:a.mat.uniforms.uShock.value.map(n=>n.w)};
  },id);
  result.hash=crypto.createHash('sha256').update(result.hashes.join('')).digest('hex').slice(0,16);delete result.hashes;checks.push(result);
  if(visual){
   const c=await p.locator('#modelView canvas').boundingBox();
   let [x,y]=[c.x+c.width*.5,c.y+c.height*.5];
   await drag(x+34,y+110,x-33,y-111);
   await p.mouse.move(x+284,y+11);await p.mouse.wheel(0,-633);await p.waitForTimeout(90);
   await shot(id+'-aft','#modelView');
   await click('stand','top');
   const f=id==='ironduke'?.645:id==='engadine'?.77:id==='lion'?.607:id==='indefatigable'||id==='seydlitz'?.437:['v27','shark'].includes(id)?.71:.61;
   await p.mouse.move(c.x+c.width*f,y);await p.mouse.wheel(0,-730);await p.waitForTimeout(75);
   await shot(id+'-deck','#modelView');await click('stand','side'); await p.mouse.move(c.x+c.width*f,y+24); await p.mouse.wheel(0,-798);await p.waitForTimeout(65);await shot(id+'-section','#modelView');
  }
 }
 save('geometry',checks);
 await click('close');
 const points=[];
 for(let [id,time] of [['lion',57600],['indefatigable',57720],['invincible',66600],['queenmary',59160],['derfflinger',69180]]){
  await p.evaluate(({id,time})=>{jutland.seek(time-1);jutland.mode('follow',id)}, {id,time});await settle();
  for(let u of [-.1,-.01,.01,.1,.55,3.0,18.0,40.0,60.0]){
   await p.evaluate(t=>jutland.seek(t),time+u);await settle();
   let rec=await p.evaluate(id=>{let f=jutland.sea.fleet.ships.get(id),s=jutland.sim.byId[id];return {t:jutland.t,id,bearing:s.state.bearing,disabled:s.state.disabled,sink:s.state.sink,split:s.state.split,angles:f?.turrets.map(x=>[x.t.name,+(-x.m.rotation.y*180/Math.PI).toFixed(2),+(x.gun.rotation.z*180/Math.PI).toFixed(2)])}},id);points.push(rec);
   if(['lion','derfflinger'].includes(id)&&[-.01,.01,.55].includes(u)||['invincible','queenmary','indefatigable'].includes(id)&&[18,40,60].includes(u))await shot(id+'-action-'+String(u).replace('.','d'));
  }
 }
 save('angles',points)
}

