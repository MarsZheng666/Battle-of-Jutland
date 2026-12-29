// Review contact sheets and maps. Does not overwrite any image or ship asset.
import sharp from 'sharp'
import fs from 'node:fs'
const p='output/research/', args=process.argv.slice(2)
if(args.length) {
 for (let name of args) await sharp(p+name+'.jpg').resize({width:1150,height:1050,fit:'inside'}).jpeg({quality:86}).toFile(p+'preview-'+name+'.jpg')
} else {
const names=fs.readdirSync(p).filter(k=>k.startsWith('photo-')).sort()
for (let i=0;i<names.length;i+=24){
 const tiles=[]
 for(let [j,key] of names.slice(i,i+24).entries()){
   const left=(j%4)*320,top=(j>>2)*176
   try{
   const input=await sharp(p+key).resize(316,147,{fit:'contain',background:'#0d1a20'}).png().toBuffer()
   tiles.push({left,top,input},{left,top:top+148,input:Buffer.from(`<svg width="320" height="26"><text x="6" y="18" font-family="Arial" fill="white" font-size="15px">${key.substring(6)}</text></svg>`)})
   } catch(e){console.log(key,e.message)}
 }
 await sharp({create:{width:1280,height:1056,channels:3,background:'#132834'}}).composite(tiles).jpeg().toFile(p+'contact'+(i/24)+'.jpg')
}
}