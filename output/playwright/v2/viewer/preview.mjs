import sharp from 'sharp'
const [w,...names]=process.argv.slice(2)
const wi=+w,hi=Math.round(wi*9/16),cols=names.length===1?1:2,rows=Math.ceil(names.length/cols)
await sharp({create:{width:wi*cols,height:hi*rows,channels:3,background:'black'}}).composite(await Promise.all(names.map(async (f,i)=>({input:await sharp(f+'.jpg').resize(wi,hi,{fit:"contain"}).toBuffer(),left:i%cols*wi,top:Math.floor(i/cols)*hi})))).jpeg({quality:85}).toFile('preview.jpg')

