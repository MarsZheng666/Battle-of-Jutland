// Compose an nine-row diffuse atlas. Cloth geometry restores each flag's aspect ratio.
// No external resources are resolved by the browser. See docs/舰型与图像.md.
import fs from 'node:fs/promises'
import sharp from 'sharp'
const width=768,height=384
const sources=['gb','de','ms']
const layers=[]
for(const id of sources){
 const input=await fs.readFile('assets/ensigns/'+id+'.svg')
 layers.push(await sharp(input,{density:133}).flatten({background:'#ffffff'}).resize(width,height,{fit:'fill'}).png().toBuffer())
}
function rank(side,balls,red=false){
 const ink=side==='GB'?'#b4102b':'#131820'
 const marks=Array.from({length:balls},(_,i)=>`<ellipse fill="${red?'#ae222b':ink}" cx="${side==='DE'?23:19}" cy="${i?79:21}" rx="${side==='DE'?8.92:4.8}" ry="${side==='DE'?8.92:7.15}"/>`).join('')
 const cross=side==='GB'?'<path d="M43 0h14v40h43v20H57v40H43V60H0V40h43z"/>':
   '<path d="M34 0Q40 16 43.5 43.5Q16 40 0 34V66Q16 60 43.5 56.5Q40 84 34 100H66Q60 84 56.5 56.5Q84 60 100 66V34Q84 40 56.5 43.5Q60 16 66 0Z"/>'
 return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" preserveAspectRatio="none" viewBox="0 0 100 100"><rect width="100" height="100" fill="white"/><g fill="${ink}">${cross}${marks}</g></svg>`)
}
for(const i of [0,1,2])layers.push(rank('GB',i))
for(const i of [1,2])layers.push(rank('DE',i))
layers.push(rank('DE',2,true))
await sharp({create:{width,height:height*9,channels:3,background:'#efefef'}})
 .composite(layers.map((input,i)=>({input,top:i*height,left:0}))).removeAlpha()
 .png({compressionLevel:9,palette:true,colours:128}).toFile('public/textures/colours.png')