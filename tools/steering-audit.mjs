// Trace each rudder spindle into the actual shell. Sample the swept
// propeller disc at its axis plane as a separate clearance check.
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3}from 'three'
import {Yard}from '../src/models/yard.mjs'
import {buildHull}from '../src/models/hull.mjs'
import {planFor}from '../data/plans.mjs'
import fs from 'node:fs'
const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
const material=new MeshBasicMaterial({side:DoubleSide}),ray=new Raycaster(),seen=new Map(),attempts=[]
const nose=new Vector3(),toward=new Vector3()
for(const s of db.ships){
 const p=planFor(db.classes[s.class],s)
 const key=s.class+'/'+p.shafts
 if(seen.has(key)){seen.get(key).ships.push(s.id);continue}
 const a={key,ships:[s.id],shafts:[],rudders:[]},y=new Yard(1)
 buildHull(y,p)
 const g=y.geo(),mesh=new Mesh(g,material),parts=g.userData.parts
 const shell=parts.find(k=>k.kind==='hull')
 g.setDrawRange(shell.start,shell.count)
 const test=(x,v,z,dx,dy,dz)=>{
    ray.set(nose.set(x,v,z),toward.set(dx,dy,dz).normalize())
    return ray.intersectObject(mesh,false)[0]?.distance??Infinity
 }
 for(const row of parts){
   if(row.kind==='rudder'){
      const back=test(row.x,-1.36*p.draught,row.z,0,1,0)
      const h=back-1.36*p.draught
      a.rudders.push({x:row.x,z:row.z,h,join:-.026*p.draught-h,layout:row.layout})
      if(!(h<=-.026*p.draught))attempts.push({id:s.id,message:'rudder stock',x:row.x,z:row.z,excess:h+.026*p.draught})
   }
   if(row.kind==='shaft'){
      let clearance=Infinity
      for(let j=0;j<72;j++){
        const t=j*Math.PI/36
        clearance=Math.min(clearance,test(row.x,row.depth,row.z,0,Math.cos(t),Math.sin(t))-row.r*1.055)
      }
      const contact=row.braces.map(([x,y,z])=>{
         const h=test(x,-1.5*p.draught,z,0,1,0)-1.5*p.draught
         return y-h
      })
      if(Math.min(...contact)<0)attempts.push({id:s.id,message:'shaft support',x:row.x,z:row.z,excess:-Math.min(...contact)})
      a.shafts.push({x:row.x,z:row.z,r:row.r,blades:row.blades,clearance,contact})
      if(clearance<0)attempts.push({id:s.id,message:'disc overlap',x:row.x,z:row.z,excess:-clearance})
   }
 }
 if(a.shafts.length!==p.shafts||!a.rudders.length)throw Error('Missing gear '+key)
 seen.set(key,a);g.dispose()
}
const list=[...seen.values()]
const failures=attempts.filter(a=>a.z>=0)
const output={ships:db.ships.length,sets:seen.size,failures:attempts,list}
fs.writeFileSync(process.argv[2]||'output/tmp/steering.json',JSON.stringify(output,null,2)+'\n')
console.log('Ships',db.ships.length,'geometry sets',list.length,'failures',attempts.length)
console.log(failures.slice(0,23).map(a=>a.id+' '+a.message+' '+a.z.toFixed(2)+' by '+a.excess.toFixed(3)+' m').join('\n'))
if(attempts.length)process.exitCode=1
