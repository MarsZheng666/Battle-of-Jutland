import sharp from 'sharp'
import {file} from './base.mjs'
const sheets={
 damage:['after-turret','after-collision','after-indefatigable','after-indefatigable-2','indefatigable-sink','after-queen','queen-sink','queen-last','after-invincible','invincible-wreck'],
 battle:['before-turn','after-turn','after-dusk','after-night','before-dawn','after-dawn','target-dual','end'],
 models:['queen-side','queen-top','queen-three','queen-rotated','view-bridge','view-sea','view-follow','view-free'],
 map:['view-strategy','view-tactical','view-command','enhance','both-on','both-off','fish-only','shell-only'],
 compatibility:['webgl-disabled-initial','texture-missing-initial','audio-photo-missing-detail','edge-initial','context-lost','context-restored','tracks-503','tracks-corrupt']
}
for(const [name,files]of Object.entries(sheets)){
 const bars=[]
 for(let i=0;i<files.length;i++){
  const left=i%2*752,top=Math.floor(i/2)*424
  const input=await sharp(file(files[i]+'.jpg')).resize(751,423,{fit:'contain'}).toBuffer().catch(()=>null)
  if(input)bars.push({input,left,top})
 }
 if(bars.length)await sharp({create:{width:1504,height:424*Math.ceil(files.length/2),background:'#151515',channels:3}}).composite(bars).jpeg({quality:88}).toFile(file('qa-'+name+'.jpg'))
}
