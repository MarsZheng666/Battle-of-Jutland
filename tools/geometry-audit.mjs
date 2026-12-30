import fs from 'node:fs'
import {pathToFileURL}from 'node:url'
import {Ray,Vector3}from 'three'
import {shipGeometry,disposePlan,geometryKey}from '../src/models/build.mjs'
import {DEG}from '../src/sim/geo.mjs'
// Cast both (or the single) centre lines in local space against the actual
// indexed triangle soup, with a conservative x/z/y rejection before testing
// each triangle. Do not count hits on a turret's own gun port.
export function checker(g){
  const p=g.attributes.position.array,I=g.index.array,parts=g.userData.parts
  const ray=new Ray(),a=new Vector3(),b=new Vector3(),c=new Vector3(),out=new Vector3()
  return function gun(t,yaw=t.home,pitch=3*DEG,extra=0){
     const sn=Math.sin(yaw),cs=Math.cos(yaw),co=Math.cos(pitch)
     ray.direction.set(cs*co,Math.sin(pitch),sn*co)
     const hits=[]
     for(const side of (t.barrels===2?[t.separation,-t.separation]:[0])){
       ray.origin.set(t.x+t.pivot*cs-side*sn,t.rim+t.pitchY+extra,t.z+t.pivot*sn+side*cs)
       const end=ray.at(t.length,out),start=ray.origin
       const xl=Math.min(start.x,end.x),xh=Math.max(start.x,end.x),yl=Math.min(start.y,end.y),yh=Math.max(start.y,end.y),zl=Math.min(start.z,end.z),zh=Math.max(start.z,end.z)
       for(const part of parts){
         let near=Infinity,point
         for(let j=part.start,m=part.start+part.count;j<m;j+=3){
           const i=I[j]*3,k=I[j+1]*3,h=I[j+2]*3
           if(Math.max(p[i+1],p[k+1],p[h+1])<yl||Math.min(p[i+1],p[k+1],p[h+1])>yh||
             Math.max(p[i],p[k],p[h])<xl||Math.min(p[i],p[k],p[h])>xh||
             Math.max(p[i+2],p[k+2],p[h+2])<zl||Math.min(p[i+2],p[k+2],p[h+2])>zh)continue
           if(!ray.intersectTriangle(a.fromArray(p,i),b.fromArray(p,k),c.fromArray(p,h),false,out))continue
           const u=out.distanceTo(ray.origin)
           if(u<t.d*.23||u>t.length||u>=near)continue
           near=u
           point=out.toArray().map(x=>+x.toFixed(2))
         }
         if(point)hits.push({gun:t.name,offset:side,angle:+(yaw/DEG).toFixed(1),kind:part.kind+(part.name??part.i??''),point,left:+(t.length-near).toFixed(2)})
       }
     }
     return hits
  }
}
export function auditModel(g){
 const check=checker(g.body)
 const q=g.p,count=kind=>g.body.userData.parts.filter(p=>p.kind===kind)
 const issues=[]
 const verify=(kind,actual,written)=>{if(written!=null&&written!==actual)issues.push([kind,actual,written])}
 const barrelCount=g.guns.reduce((a,b)=>a+b.barrels,0)
 const secondary=count('secondary').length+g.casemates.length+g.guns.reduce((n,v)=>n+v.shell.userData.parts.filter(a=>a.kind==='secondary').length,0),tubes=count('tubeBank').reduce((a,b)=>a+b.mult,0)
 const sec=q.secondary.match(/^(\d+) × (?:1\d\d|76) mm/)
 const tor=q.secondary.match(/(\d+) × [456]\d\d mm 鱼雷管/)
 verify('主炮',barrelCount,q.count);verify('烟囱',count('funnel').length,q.stacks)
 if(q.early)verify('四英寸炮',secondary,q.early.guns)
 if(sec)verify('副炮',secondary,+sec[1]);if(tor&&q.type==='torpedo')verify('鱼雷管',tubes,+tor[1])
 if(q.shafts)verify('轴',count('shaft').length,q.shafts)
 return {id:q.id,key:q.key,issues,barrelCount,secondary,tubes,shafts:count('shaft').length,
   triangles:(g.body.index.count+g.casemates.reduce((n,v)=>n+v.shell.index.count+(v.shield?.index.count??0),0)+g.banks.reduce((n,v)=>n+(v.shell?.index.count??0),0)+g.guns.reduce((n,v)=>n+v.shell.index.count+v.barrelsGeometry.index.count,0))/3,
   stand:g.guns.concat(g.casemates).flatMap(t=>check(t)),rest:g.guns.concat(g.casemates).flatMap(t=>check(t,t.home,1.6*DEG))}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const db=JSON.parse(fs.readFileSync('public/data/battle.json','utf8'))
 const args=process.argv.slice(2),all=args.includes('--all'),done=new Map(),rows=[]
 for(const s of db.ships){
   const c=db.classes[s.class],key=geometryKey(c,s,0)
   if(args.length&&!all&&!args.includes(s.id)&&!args.includes(s.class))continue
   if(done.has(key)&&!all){rows.push({...done.get(key),id:s.id});continue}
   const g=shipGeometry(c,s),row=auditModel(g)
   if(![...done.values()].some(r=>r.key===row.key)&&(row.issues.length||row.stand.length||row.rest.length)){
      const summarize=v=>[...new Set(v.map(h=>h.gun+':'+h.kind))].join(',')
      console.log(row.key,...row.issues.map(r=>r.join('')),summarize(row.stand),summarize(row.rest)===summarize(row.stand)?'':'+ '+summarize(row.rest))
   }
   done.set(key,row);rows.push(row)
   disposePlan(g)
 }
 if(rows.length===250)fs.writeFileSync('output/verification/models.json',JSON.stringify(rows,null,2))
 console.log('船数',rows.length,'形态',done.size,'档案武备不符',rows.filter(r=>r.issues.length).length,'档案相交',rows.filter(r=>r.stand.length).length,'海上静止相交',rows.filter(r=>r.rest.length).length)
}