import sharp from 'sharp'
import {dir} from './helpers.mjs'
import {readFileSync} from 'node:fs'
const [prefix,offset='0',count='999']=process.argv.slice(2)
const {frames}=JSON.parse(readFileSync(dir+prefix+'.json'))
const w=480,h=270
for(let i=+offset;i<Math.min(frames.length,+offset+Number(count));i+=12){
 const sequence=frames.slice(i,i+12),files=[]
 for(const [j,s] of sequence.entries()){
  const left=j%3*w,top=Math.floor(j/3)*h
  files.push({left,top,input:await sharp(dir+'thumb-'+s.name+'.jpg').resize(w,h).toBuffer()})
  files.push({left,top,input:Buffer.from('<svg width="220" height="23"><rect width="220" height="23" fill="#0009"/><text x="4" y="16" font-family="Arial" font-size="15" fill="white">'+s.name+' / '+s.t.toFixed(2)+'</text></svg>')})
 }
 await sharp({create:{width:w*3,height:h*Math.ceil(sequence.length/3),channels:3,background:'#000'}}).composite(files).jpeg({quality:90}).toFile(dir+prefix+'-sheet-'+i+'.jpg')
}
