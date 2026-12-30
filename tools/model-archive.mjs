/**
 * Transport format for a static, undamaged museum pose.
 *
 * Use the scene rig itself for the draw hierarchy and transforms. Turret,
 * ordnance, casemate, launcher, shield and propeller pivots stay editable.
 * The original modelling routines and the full dynamic paint and damage
 * shaders remain in src/. Geometry is in metres in both formats.
 */
import fs from 'node:fs'
import sharp from 'sharp'
import {Document,Logger,NodeIO,VertexLayout}from '@gltf-transform/core'
import {EXTMeshoptCompression,KHRMeshQuantization}from '@gltf-transform/extensions'
import {meshopt,dedup,prune}from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder}from 'meshoptimizer'
import {Vector3}from 'three'
import {hullMaterial}from '../src/scene/steel.mjs'
import {rig}from '../src/scene/fleet.mjs'
import {common}from '../src/scene/atmosphere.mjs'
import {geometryKey,shipGeometry,disposePlan}from '../src/models/build.mjs'

export async function libraries(){
 await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
 const io=new NodeIO().setVertexLayout(VertexLayout.SEPARATE)
   .registerExtensions([EXTMeshoptCompression,KHRMeshQuantization])
   .registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
 const load=key=>fs.readFileSync('public/textures/'+key)
 // Translate shader modulation into a portable, neutral PBR base colour.
 // Three flips the tiled bitmaps for upload; the ensign atlas uses flipY=false.
 async function variation(key,isWood){
    const {data,info}=await sharp(load(key)).removeAlpha().resize(384,384).flip().raw().toBuffer({resolveWithObject:true})
    const bound=x=>Math.round(Math.min(1,Math.max(0,x))**(1/2.2)*255)
    for(let i=0;i<data.length;i+=3){
       if(isWood){
          for(let k=0;k<3;k++)data[i+k]=bound(([.62,.59,.55][k]+[.77,.813,.847][k]*data[i+k]/255)/1.45)
       }else{
          const value=.938+((.38*data[i]+.42*data[i+1]+.20*data[i+2])/255-.432)*.6357
          data[i]=data[i+1]=data[i+2]=bound(value/1.37)
       }
    }
    return sharp(data,{raw:info}).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toBuffer()
 }
 // The civilian flag is procedural in the fragment shader.
 const dk=new Uint8Array(360*240*3)
 for(let y=0;y<240;y++)for(let x=0;x<360;x++){
    dk.set(Math.abs(x/360-.378)<.05||Math.abs(y/240-.5)<.072?[235,228,217]:[184,29,55],(y*360+x)*3)
 }
 const images={
    colours:load('colours.png'),pennant:await sharp(dk,{raw:{width:360,height:240,channels:3}}).png().toBuffer(),
    timber:await variation('deck.webp',true),iron:await variation('hull.webp',false)
 }
 return {io,images}
}

const materialTypes=[
 ['Painted steel',.724,.217,'iron',1.37],
 ['Timber deck',.849,.014,'timber',1.45],
 ['Bridge glazing',.213,.24,null,1.1],
 ['1916 ensign',.951,.0,'colours',1],
 ['Armour belt and plating',.776,.278,'iron',1.37],
 ['Mesh and davit metalwork',.742,.259,null,1],
 ['Waterline fitting',.773,.172,null,1],
 ['Canvas gaiter',.921,.015,null,1],
 ['Danish colours',.951,0,'pennant',1],
 ['Linoleum deck covering',.943,.016,null,1]
]
const surface=key=>key>=10?0:key
const unit=(x,y,z)=>{
 const d=Math.hypot(x,y,z)
 return d>1e-10?[x/d,y/d,z/d]:[0,1,0]
}
function mats(doc,images){
 const list=new Map(),textures=new Map()
 return k=>{
   if(list.has(k))return list.get(k)
   const [label,rough,metal,texture]=materialTypes[k]
   const mat=doc.createMaterial(label).setRoughnessFactor(rough).setMetallicFactor(metal).setDoubleSided(true)
   if(texture){
      if(!textures.has(texture))textures.set(texture,doc.createTexture(texture)
          .setMimeType(['colours','pennant'].includes(texture)?'image/png':'image/jpeg').setImage(images[texture]))
      mat.setBaseColorTexture(textures.get(texture))
      if(k===3||k===8)mat.getBaseColorTextureInfo().setWrapS(33071).setWrapT(33071)
   }
   list.set(k,mat)
   return mat
 }
}

// Split on the same surface tag used by steel.mjs. Keep the original
// smooth or hard edge normals; omit only exactly collapsed faces.
function buildMesh(doc,buf,shape,name,material,model){
 const mesh=doc.createMesh(name)
 const index=shape.index.array,{position:P,normal:N,color:C,surface:S,uv:UV}=shape.attributes
 const bins=new Map()
 const v1=new Vector3(),v2=new Vector3(),v3=new Vector3()
 for(let j=0;j<index.length;j+=3){
    const a=index[j],b=index[j+1],c=index[j+2]
    const kind=surface(S.getX(a))
    v1.fromBufferAttribute(P,a);v2.fromBufferAttribute(P,b).sub(v1);v3.fromBufferAttribute(P,c).sub(v1)
    if(v2.cross(v3).lengthSq()<1e-24){model.omitted++;continue}
    if(!bins.has(kind))bins.set(kind,{keys:new Map(),pos:[],norm:[],col:[],uv:[],ix:[]})
    const m=bins.get(kind)
    const gain=materialTypes[kind][4]
    for(let k=0;k<3;k++){
       const id=index[j+k]
       let slot=m.keys.get(id)
       if(slot===undefined){
          slot=m.keys.size;m.keys.set(id,slot)
          const x=P.getX(id),y=P.getY(id),z=P.getZ(id)
          const [nx,ny,nz]=unit(N.getX(id),N.getY(id),N.getZ(id))
          m.pos.push(x,y,z);m.norm.push(nx,ny,nz)
          if(kind===3||kind===8){
             m.uv.push(UV.getX(id),UV.getY(id))
          }else{
             const col=n=>Math.min(1,Math.max(0,n*gain))
             m.col.push(col(C.getX(id)),col(C.getY(id)),col(C.getZ(id)))
             if(kind===1)m.uv.push(z*.125,x*.068)
             if(kind===0||kind===4){
                if(Math.abs(ny)>.62)m.uv.push(x*.098,z*.136)
                else if(Math.abs(nz)>.47)m.uv.push(x*.098,y*.136)
                else m.uv.push(z*.098,y*.136)
             }
          }
       }
       m.ix.push(slot)
    }
 }
 const acc=(type,values,ArrayType=Float32Array)=>doc.createAccessor().setType(type).setArray(new ArrayType(values)).setBuffer(buf)
 for(const [k,b]of bins){
    const prim=doc.createPrimitive().setMaterial(material(k))
      .setAttribute('POSITION',acc('VEC3',b.pos)).setAttribute('NORMAL',acc('VEC3',b.norm))
      .setIndices(acc('SCALAR',b.ix,b.keys.size>65534?Uint32Array:Uint16Array))
    if(b.col.length)prim.setAttribute('COLOR_0',acc('VEC3',b.col))
    if(b.uv.length)prim.setAttribute('TEXCOORD_0',acc('VEC2',b.uv))
    mesh.addPrimitive(prim)
 }
 return mesh
}

export function modelDocument(s,level,images){
 const doc=new Document()
 doc.setLogger(new Logger(Logger.Verbosity.ERROR))
 const buf=doc.createBuffer(),scene=doc.createScene(s.cn)
 doc.getRoot().setDefaultScene(scene)
 const makeMaterial=mats(doc,images)
 const geometry=shipGeometry(s.spec,s,level)
 const mat=hullMaterial(common({}),{})
 const {root,place}=rig(geometry,mat,s)
 const info={id:s.id,geometry:geometryKey(s.spec,s,level),class:s.spec.key,detail:level,metres:true,
     fleet:s.fleet,bow:'+X',up:'+Y',starboard:'+Z',station:'waterline',pose:'Museum, no damage',
     name:s.cn,source:'https://github.com/MarsZheng666/Battle-of-Jutland',textureCredit:'Poly Haven CC0, Jutland reconstruction',
     inference:'Reconstruction from published particulars and photographs. See the catalogue for differences and uncertainty.'}
 const model={vertices:0,triangles:0,nodes:0,omitted:0,materialCount:0}
 const byGeometry=new Map()
 function emit(obj,parent){
    const node=doc.createNode(obj.name).setTranslation(obj.position.toArray()).setRotation(obj.quaternion.toArray())
    parent.addChild(node)
    model.nodes++
    if(obj===root)node.setExtras(info)
    if(obj.isMesh){
       const g=obj.geometry
       if(!byGeometry.has(g))byGeometry.set(g,buildMesh(doc,buf,g,obj.name,makeMaterial,model))
       const mesh=byGeometry.get(g)
       // KHR_mesh_quantization applies its inverse scale and offset to
       // the mesh node. Keep that offset off the editable trunnion/shaft.
       if(mesh.listPrimitives().length)node.addChild(doc.createNode(obj.name+'_Surface').setMesh(mesh))
       for(const p of mesh.listPrimitives()){
          model.vertices+=p.getAttribute('POSITION').getCount()
          model.triangles+=p.getIndices().getCount()/3
       }
    }
    for(const child of obj.children)emit(child,node)
 }
 try{
    place(null,56880,true)
    emit(root,scene)
    model.materialCount=doc.getRoot().listMaterials().length
    return {doc,info,model}
 }finally{mat.dispose();disposePlan(geometry)}
}

export async function optimise(doc){
 await doc.transform(dedup(),meshopt({encoder:MeshoptEncoder,level:'high',
    quantizePosition:16,quantizeTexcoord:16,quantizeNormal:12,quantizeColor:12}),
    prune({keepLeaves:true,keepAttributes:true,keepSolidTextures:true}))
 return doc
}
