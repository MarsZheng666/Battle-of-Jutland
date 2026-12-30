import sharp from 'sharp'
import {fileURLToPath}from 'node:url'
import {readdirSync}from'node:fs'
const root=fileURLToPath(new URL('.',import.meta.url))
const names=readdirSync(root).filter(x=>/^\d.*\.jpg$/.test(x))
for(let i=0;i<names.length;i+=6){
 let group=names.slice(i,i+6)
 let overlays=await Promise.all(group.map(async(filename,j)=>({input:await sharp(root+filename).resize(730).png().toBuffer(),left:j%2*730,top:Math.floor(j/2)*411})))
 await sharp({create:{width:1460,height:1233,channels:3,background:'#14222a'}}).composite(overlays).jpeg({quality:90}).toFile(root+'contact'+String(i/6)+'.jpg')
 console.log('contact'+i/6,group.join(' '))
}
