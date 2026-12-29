import sharp from 'sharp'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const [pattern,name='audit',w='448',n='3']=process.argv.slice(2)
const W=Number(w), H=Math.round(W*9/16), N=Number(n)
const files=fs.readdirSync('.').filter(x=>new RegExp(pattern).test(x)&&x.endsWith('-s.jpg')).sort()
const charts=await Promise.all(files.map(async(f,i)=>({input:await sharp(f).resize(W,H,{fit:'contain'}).toBuffer(),left:i%N*W,top:Math.floor(i/N)*H})))
console.log(files)
await sharp({create:{width:W*N,height:H*Math.ceil(files.length/N),channels:3,background:'#142336'}}).composite(charts).jpeg({quality:90}).toFile(name+'.jpg')
