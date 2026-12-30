import sharp from 'sharp'
import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const out=path.dirname(fileURLToPath(import.meta.url))
const [name,tags,views,w,h]=process.argv.slice(2)
const keys=tags.split(','),cols=views.split(','),tw=Number(w),th=Number(h)
const layers=[]
for(const [j,k] of keys.entries())for(const [i,v]of cols.entries()){
 let file=path.join(out,k+(v==='-'?'':'-'+v)+'.jpg')
 if(v==='source')file='public/history/'+k+'.jpg'
 if(v==='plan')file='output/research/plan-'+k
 if(v==='rmg')file='output/research/'+k+'.jpg'
 if(!fs.existsSync(file))continue
 const im=await sharp(file).resize(tw,th-21,{fit:'contain',background:'#091725'}).png().toBuffer()
 layers.push({left:i*tw,top:j*th+21,input:im})
 layers.push({left:i*tw,top:j*th,input:Buffer.from('<svg width="'+tw+'" height="21" xmlns="http://www.w3.org/2000/svg"><text x="12" y="16" fill="#fff" font-size="15" font-family="Arial">'+k+' '+v+'</text></svg>')})
}
const result=await sharp({create:{width:tw*cols.length,height:th*keys.length,channels:3,background:'#0e2839'}}).composite(layers).jpeg({quality:94}).toBuffer()
if(cols.some(v=>['rmg','plan','source'].includes(v)))console.log(result.toString('base64'));else fs.writeFileSync(path.join(out,name+'.jpg'),result)
