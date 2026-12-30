import fs from 'node:fs'
import sharp from 'sharp'
import {textures,backup}from '../data/texture-table.mjs'
const path='public/textures/'
fs.mkdirSync(path+'spares',{recursive:true})
for(const [key,file]of Object.entries(textures)){
 const side=['morning','cloud','sky'].includes(key)?768:key==='noise'?128:256
 const colors=['sky','morning','cloud','hull','deck'].includes(key)
 const {width,height,size}=await sharp(path+file).resize({width:side,withoutEnlargement:true})
    .webp(colors?{quality:78}:{lossless:true}).toFile(path+backup(key))
 console.log(file,width,height,size)
}
