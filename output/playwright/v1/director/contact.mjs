import sharp from 'sharp'
import fs from 'node:fs'
const [rule='^e[0-9]',name='review',size=420,columns=4]=process.argv.slice(2)
const w=Number(size),h=Math.round(w*9/16),gap=34,C=Number(columns)
const names=fs.readdirSync('.').filter(n=>n.endsWith('.jpg')&&new RegExp(rule).test(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
const parts=[]
for(const [i,n] of names.entries()){
 const x=(i%C)*w,y=Math.floor(i/C)*(h+gap)
 parts.push({input:await sharp(n).resize(w,h,{fit:'contain'}).toBuffer(),left:x,top:y})
 parts.push({input:Buffer.from('<svg width="'+w+'" height="'+gap+'"><text x="8" y="23" font-family="Arial" font-size="19" fill="white">'+n+'</text></svg>'),left:x,top:y+h})
}
await sharp({create:{width:C*w,height:Math.ceil(names.length/C)*(h+gap),channels:3,background:'#111111'}}).composite(parts).jpeg({quality:93}).toFile(name+'.jpg')
