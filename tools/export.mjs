/**
 * Emit standalone raw and meshopt GLBs, then read all of them back.
 * node tools/export.mjs [ship-id ...]
 * Subsets go to output/tmp/export for inspection without altering the
 * complete catalogue. npm run models exports all 253 scene entities.
 */
import {libraries,modelDocument,optimise}from './model-archive.mjs'
import {Campaign,nativeName}from '../src/sim/campaign.mjs'
import {geometryKey}from '../src/models/build.mjs'
import {getBounds}from '@gltf-transform/core'
import validator from 'gltf-validator'
import fs from 'node:fs'
import path from 'node:path'
import {strict as assert}from 'node:assert'
import {createHash}from 'node:crypto'

const hash=b=>createHash('sha256').update(b).digest('hex')
const ids=process.argv.slice(2)
const dir=ids.length?'output/tmp/export':'output/models'
const load=name=>fs.readFileSync('public/data/'+name)
const db=JSON.parse(load('battle.json')),sim=new Campaign(db,Uint8Array.from(load('tracks.bin')).buffer)
const all=sim.actors
const {io,images}=await libraries()
const summary={format:'glTF 2.0 binary',axis:'Y up, X bow, Z starboard. Metres.',
 editions:{original:'LOD 0 / 32-bit positions, UVs and vertex colours',optimised:'LOD 0 / Meshopt and position quantisation',medium:'LOD 1 / Meshopt and position quantisation'},
 count:0,ships:{},models:{},bytes:{original:0,optimised:0,medium:0}}
const report={cases:[],errors:[],warnings:[],validator:validator.version(),info:'All raw models checked. Compressed models decoded before validation. Bounds and node transforms compared after reading the binary files.'}
const named=v=>v.id
const groups=new Map()
for(const s of all){
 const key=geometryKey(s.spec,s,0)
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(s)
}
for(const id of ids)assert(sim.byId[id],'Unknown ship '+id)
for(const edition in summary.editions)fs.mkdirSync(path.join(dir,edition),{recursive:true})
const write=async (name,b)=>{
  const file=path.join(dir,name)
  const old=fs.existsSync(file)&&await fs.promises.readFile(file)
  if(!old||!old.equals(b))await fs.promises.writeFile(file,b)
}
const save=()=>write('index.json',Buffer.from(JSON.stringify(summary,null,2)+'\n'))
const reportFile=ids.length?dir+'/validation.json':'output/verification/model-export.json'
const store=()=>fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n')
function pose(doc){
 const scene=doc.getRoot().getDefaultScene()
 assert(scene)
 const {min,max}=getBounds(scene)
 let triangles=0
 const controls=[]
 scene.traverse(n=>{
    if(n.getMesh()){
       for(const p of n.getMesh().listPrimitives())triangles+=p.getIndices().getCount()/3
    }else controls.push([n.getName(),...n.getWorldMatrix()])
 })
 return {bound:min.concat(max),triangles,controls}
}
function compare(p,q){
 assert.equal(q.triangles,p.triangles)
 assert.equal(p.controls.length,q.controls.length)
 let delta=0
 for(const [j,a]of p.controls.entries()){
    const b=q.controls[j]
    assert.equal(b[0],a[0])
    for(let k=1;k<17;k++)delta=Math.max(delta,Math.abs(a[k]-b[k]))
 }
 const bounds=Math.max(...q.bound.map((x,i)=>Math.abs(p.bound[i]-x)))
 assert.ok(Number.isFinite(bounds)&&bounds<=.014,'Bounds changed '+bounds+' m')
 assert.ok(delta<.00001,'Wheel, barrel or shaft pivot changed '+delta+' m')
 return {boundsMm:+(bounds*1000).toFixed(5),matrixDelta:+delta.toExponential(4),pivots:q.controls.length}
}
async function validate(data,file){
 const res=await validator.validateBytes(data,{uri:file,maxIssues:256,ignoredIssues:['IMAGE_NPOT_DIMENSIONS']})
 const r=res.issues
 if(r.numWarnings)report.warnings.push({file,count:r.numWarnings,first:r.messages.find(m=>m.severity===1)})
 if(r.numErrors)report.errors.push({file,count:r.numErrors,first:r.messages.find(m=>m.severity===0)})
 return {errors:r.numErrors,warnings:r.numWarnings,infos:r.numInfos}
}
async function one(s,edition,doc,initial){
 const file=edition+'/'+s.id+'.glb'
 const data=await io.writeBinary(doc)
 await write(file,Buffer.from(data))
 const read=await fs.promises.readFile(path.join(dir,file))
 assert.deepEqual(read,Buffer.from(data))
 const parsed=await io.readBinary(read)
 const diff=compare(initial,pose(parsed))
 // The validator cannot check raw EXT_meshopt_compression streams. Check
 // the decoded buffer instead, retaining KHR_mesh_quantization on positions.
 const compressed=parsed.getRoot().listExtensionsUsed().find(e=>e.extensionName==='EXT_meshopt_compression')
 assert.equal(Boolean(compressed),edition!=='original')
 compressed?.dispose()
 const checks=await validate(compressed?await io.writeBinary(parsed):read,file)
 report.cases.push({file,...diff,...checks})
 summary.bytes[edition]+=data.byteLength
 return {file,bytes:data.byteLength,sha256:hash(data)}
}
try{
 for(const [key,ships]of groups){
    if(ids.length&&!ships.some(s=>ids.includes(s.id)))continue
    const s=ships[0]
    const target={key,represents:ships.map(named)}
    for(const sh of ships){
       summary.ships[sh.id]={name:sh.cn,native:nativeName(sh),class:sh.spec.key,country:sh.fleet,model:s.id}
    }
    for(const level of [0,1]){
       const {doc,model}=modelDocument(s,level,images)
       const p=pose(doc)
       assert.equal(p.triangles,model.triangles)
       if(!level){
          target.model=model
          target.boundsMetres=p.bound.map(x=>+x.toFixed(5))
          target.original=await one(s,'original',doc,p)
       }else target.mediumModel=model
       const edition=level?'medium':'optimised'
       target[edition]=await one(s,edition,await optimise(doc),p)
    }
    summary.models[s.id]=target;summary.count++
    console.log(summary.count,s.id,target.model.triangles,target.original.bytes,target.optimised.bytes,target.medium.bytes,'e',report.errors.length,'w',report.warnings.length)
    if(summary.count%10===0)store()
 }
 if(!ids.length)assert.equal(Object.keys(summary.ships).length,all.length)
 await save()
 console.log(summary.count,'models for',Object.keys(summary.ships).length,'entries',summary.bytes,'warnings',report.warnings.length)
 assert.equal(report.errors.length,0,JSON.stringify(report.errors.slice(0,3)))
}finally{store()}
