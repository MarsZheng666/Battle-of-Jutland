import sharp from 'sharp'
import {dir,save} from './helpers.mjs'
const stats=[]
for(const [first,last] of [['inv-time-a','inv-time-c'],['inv-time-a','inv-time-d'],['first','opening-restored'],['shell-on','shell-off'],['fish-on','fish-off']]){
 const data=async name=>sharp(dir+name+'.jpg').raw().toBuffer()
 const [a,b]=await Promise.all([data(first),data(last)])
 let d=[],max=0,abs=0,touched=0
 for(let y=120;y<=815;y++)for(let x=0;x<1920;x++)for(let c=0;c<3;c++){
   const i=(x+1920*y)*3+c,v=Math.abs(a[i]-b[i]);d.push(v);if(v>max)max=v;abs+=v;if(v>3)touched++
 }
 stats.push({first,last,region:'x0..1919 y120..815',samples:d.length,mae:abs/d.length,max,touched})
}
console.log(stats);save('restore',stats)
