import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const read=n=>JSON.parse(fs.readFileSync(path.join(root,n+'.json'),'utf8'));
const ships=read('snapshot').ships,geometry=read('geometry');
let byClass={};
for(const s of ships){
 let p=s.plan,c=s.spec,k=c.key,geom=geometry.find(g=>g.id===s.id);
 if(!byClass[k])byClass[k]={key:k,n:0,hasIntersection:0,geomSignatures:[],members:[],mainBarrels:c.count,stacks:c.stacks,secondaryText:c.secondary,secondaryActual:0,torpedoActual:null,torpedoDeclared:null};
 const v=byClass[k];v.n++;v.hasIntersection+=Number(!!geom.collisions.length);v.members.push(s.id);
 if(!v.geomSignatures.includes(geom.hash))v.geomSignatures.push(geom.hash);
 if(p.type==='torpedo'){
  v.torpedoActual=4;v.torpedoDeclared=Number(/([0-9]+) × [0-9]+ mm 鱼雷管/.exec(c.secondary)?.[1])||null;
 }
 v.secondaryActual=0;
 for(const x of p.second)for(const r of [-1,1]){
  const ported=p.large&&(!p.german&&['QE','IronDuke','Erin','Canada','Revenge','Tiger','Agincourt'].includes(k)||p.german||k==='Edinburgh');
  const low=ported&&x>p.step&&p.raise>0;
  if(!low&&ported){v.secondaryActual=null;break}
  const w=p.w*.69*r;
  if(!low&&Math.min(...p.tors.map(t=>Math.hypot(t.x-x,t.z-w)))<((p.large||p.med)?5.9:2.4))continue;
  v.secondaryActual++;
 }
}
const vs=Object.values(byClass);
let mismatches=vs.filter(v=>v.torpedoDeclared&&v.torpedoActual!==v.torpedoDeclared);
console.log('mismatch',mismatches.reduce((n,item)=>n+item.n,0),mismatches.map(s=>s.key+' x '+s.n).join(', '));
console.log(vs.filter(v=>v.secondaryActual!==null&&v.secondaryText.includes('×')&&/^[0-9]+ × [0-9]+ mm ·/.test(v.secondaryText)&&parseInt(v.secondaryText)!==v.secondaryActual).map(v=>[v.key,v.secondaryActual,parseInt(v.secondaryText)]));
console.log('intersections',vs.filter(v=>v.hasIntersection).map(v=>v.key+' ('+v.hasIntersection+')').join(', '));
console.log('count',vs.map(v=>v.key+' '+v.n).length,vs.reduce((n,v)=>n+v.hasIntersection,0));
fs.writeFileSync(path.join(root,'by-class.json'),JSON.stringify(byClass,null,2));
