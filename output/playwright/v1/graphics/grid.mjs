import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
import sharp from "sharp";
const dir=dirname(fileURLToPath(import.meta.url));
const [grid,...names]=process.argv.slice(2);
const width=700,height=394;
const cols=2,rows=Math.ceil(names.length/cols);
const images=await Promise.all(names.map(async(name,i)=>({input:await sharp(join(dir,name+'.jpg')).resize(width,height).toBuffer(),left:i%cols*width,top:Math.floor(i/cols)*height})));
await sharp({create:{width:width*cols,height:height*rows,channels:3,background:'#141c22'}}).composite(images).jpeg({quality:92}).toFile(join(dir,grid+'.jpg'));
