import sharp from 'sharp'
import fs from 'node:fs'
const prefix=process.argv[2]||'ui-'
const names=fs.readdirSync('.').filter(n=>n.startsWith(prefix)&&n.endsWith('.jpg'))
const cols=3,width=540,height=305
for(let k=0;k<names.length;k+=12){
 const list=names.slice(k,k+12);const inputs=[]
 for(const [n,name] of list.entries()){
   const left=n%cols*width,top=Math.floor(n/cols)*(height+28)
   inputs.push({input:await sharp(name).resize(width,height,{fit:'contain'}).png().toBuffer(),left,top})
   inputs.push({input:Buffer.from('<svg width="'+width+'" height="28"><text x="5" y="19" font-size="15" fill="white">'+name+'</text></svg>'),left,top:top+height})
 }
 await sharp({create:{width:width*cols,height:Math.ceil(list.length/cols)*(height+28),channels:3,background:'#182632'}}).composite(inputs).jpeg({quality:88}).toFile('sheet-'+prefix+k+'.jpg')
}
