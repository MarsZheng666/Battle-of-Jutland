import fs from 'node:fs'
import sharp from 'sharp'
import {HDRLoader}from 'three/addons/loaders/HDRLoader.js'
import {FloatType}from 'three'
const dir='assets/environment/',out='public/textures/'
const scenes=['salt_rock_beach_cloudy_4k','ingwe_beach_dusk_4k','ingwe_beach_morning_2k','ocean_view_lookout_2k']
const names=['cloud','dusk','morning','squall']
const hdr=new HDRLoader().setDataType(FloatType)
for(let k=0;k<scenes.length;k++){
 const file=dir+scenes[k]+'.hdr',v=fs.readFileSync(file)
 const {width:w,height:h,data}=hdr.parse(v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength))
 const n=w*h/2
 let sum=0,max=0,x=0,y=0
 for(let i=0;i<n;i++){
    const lum=data[i*4+1]
    sum+=Math.log(.00001+lum)
    if(lum>max){max=lum;x=i%w;y=Math.floor(i/w)}
 }
 const mean=Math.exp(sum/n),exp=.475/mean
 const b=Buffer.alloc(n*3)
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const v=data[i*4+j]*exp
    b[i*3+j]=Math.round(Math.min(1,v/(.95+v))**(1/2.18)*255)
 }
 const image=sharp(b,{raw:{width:w,height:h/2,channels:3}})
 await image.clone().resize(1024).png().toFile('output/tmp/'+names[k]+'.png')
 await image.webp({quality:92}).toFile(out+names[k]+'.webp')
 console.log(file,mean.toFixed(3),max.toFixed(2),'sun',(x/w).toFixed(3),(1-y*2/h).toFixed(3))
}
for(const [from,to]of [['rusty_metal_sheet_diff_1k','hull'],['wooden_planks_diff_1k','deck'],['rusty_metal_sheet_nor_gl_1k','iron-normal'],['wooden_planks_nor_gl_1k','deck-normal']]){
 await sharp(dir+from+'.jpg').resize(1024).webp({quality:90}).toFile(out+to+'.webp')
}