import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const folder=path.dirname(fileURLToPath(import.meta.url)), out=name=>path.join(folder,name)
for(const f of ['ui','extra']){
if(!fs.existsSync(out(f+'.json')))continue
const files=JSON.parse(fs.readFileSync(out(f+'.json'))).shots.map(a=>a.name)
for(let idx=0;idx<files.length;idx+=12){
const group=files.slice(idx,idx+12), list=[];
for(const [i,x] of group.entries()){
const left=i%3*480,top=Math.floor(i/3)*294
const pic=sharp(out(x+'.jpg'))
if(x.endsWith('-three')||x.endsWith('-top')||x.endsWith('-side'))pic.extract({left:230,top:112,width:840,height:580})
const input=await pic.resize(480,270,{fit:'contain',background:'#10171c'}).jpeg({quality:92}).toBuffer()
list.push({input,left,top},{input:Buffer.from('<svg width="480" height="24"><text x="6" y="18" font-size="17" fill="#e9c987">'+x+'</text></svg>'),left,top:top+270})
}await sharp({create:{width:1440,height:1176,channels:3,background:'#10171c'}}).composite(list).jpeg({quality:91}).toFile(out('proof-'+f+'-'+idx+'.jpg'))
}
}
