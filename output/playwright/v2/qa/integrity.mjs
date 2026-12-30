import {file,save,url} from './base.mjs'
import {readFileSync}from 'node:fs'
import sharp from 'sharp'
const data=await(await fetch(url+'data/battle.json')).json()
const photos=await(await fetch(url+'data/photos.json')).json()
const sweep=JSON.parse(readFileSync(file('sweep.json'),'utf8'))
const previews=await Promise.all(Object.entries(photos).map(async([id,p])=>{
 const r=await fetch(url+'history/'+p.path)
 let w,h
 try{const m=await sharp(Buffer.from(await r.arrayBuffer())).metadata();w=m.width;h=m.height}catch{}
 return {id,status:r.status,width:w,height:h,caption:p.type,licence:p.licence}
}))
const officers=['杰利科','贝蒂','希佩尔','舍尔'].map((k,i)=>{
 const lines=sweep.sweep.events.filter(q=>q.text.includes(k))
 return {name:k,n:lines.length,fail:lines.filter(q=>!q.text.includes((i<2?'英':'德')+k)).map(q=>q.id)}
})
const refs={}
for(const type of ['chron','damage','gunfire','torpedoes','searchlights']){
 let items=data[type];if(!Array.isArray(items))continue
 refs[type]={n:items.length,empty:items.filter(q=>!q.refs?.length).length,missing:[...new Set(items.flatMap(q=>q.refs??[]).filter(k=>!data.sources[k]))]}
}
const f=k=>sharp(file(k+'-rewind.jpg')).extract({left:0,top:0,width:1536,height:736}).raw().toBuffer()
const a=await f('pre'),b=await f('post')
let peak=0,sum=0,over=0
for(let i=0;i<a.length;i++){let delta=Math.abs(a[i]-b[i]);peak=Math.max(peak,delta);sum+=delta;over+=delta>15}
const photoErrors=previews.filter(q=>!q.width||!q.height||q.status!==200),result={refs,officers,rewind:{peak,mean:sum/a.length,over},photos:previews.length,photoErrors}
console.log(JSON.stringify(result));save('asset-check',{...result,previews})
