import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {readdirSync} from 'node:fs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const [f,l,w=490,cols=3]=process.argv.slice(2).map(Number),h=Math.floor(w*9/16),files=readdirSync('.').filter(n=>/^\d+-.*jpg$/.test(n)&&parseInt(n)>=f&&parseInt(n)<=l).sort((a,b)=>parseInt(a)-parseInt(b))
const rows=Math.ceil(files.length/cols)
const imgs=[]
for(let i=0;i<files.length;i++){
 let {data,info}=await sharp(files[i]).resize(w,h,{fit:'contain'}).jpeg({quality:88}).toBuffer({resolveWithObject:true})
 let left=(i%cols)*w,top=Math.floor(i/cols)*(h+20)
 imgs.push({input:data,left,top},{input:Buffer.from('<svg width="'+w+'" height="20"><text x="6" y="15" fill="white" font-size="15">'+files[i]+'</text></svg>'),left,top:top+h})
}
await sharp({create:{width:w*cols,height:(h+20)*rows,channels:3,background:'black'}}).composite(imgs).jpeg({quality:92}).toFile('sheet-'+f+'.jpg')
