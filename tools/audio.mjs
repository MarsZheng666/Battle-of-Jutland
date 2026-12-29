import {spawnSync}from 'node:child_process'
import {createRequire}from 'node:module'
import {mkdirSync,readdirSync,readFileSync}from 'node:fs'
const ffmpeg=createRequire(import.meta.url)('@ffmpeg-installer/ffmpeg').path
const src='assets/audio/',hz=48000
mkdirSync('public/audio',{recursive:true})
function cut(s,out,start,end,w,db,channels=2){
 const file=readdirSync(src).find(k=>k.startsWith('music-'+s+'s-')&&k.endsWith('.wav'))
 const b=readFileSync(src+file)
 if(b.subarray(0,4).toString()!=='RIFF'||b.readInt16LE(22)!==2||b.readInt32LE(24)!==hz||b.readInt16LE(34)!==16)throw Error('Expecting stereo PCM 48 kHz')
 const raw=new Int16Array(b.buffer,b.byteOffset+b.indexOf('data')+8)
 const skip=Math.round(start*hz),len=Math.round((end-start-w)*hz),fade=Math.round(w*hz)
 const dest=new Int16Array(len*2),gain=10**(db/20)
 if((len+fade+skip)*2>raw.length)throw Error('Unexpected duration')
 for(let i=0;i<len;i++){
    const a=(i-len+fade)/fade*Math.PI/2
    for(let k=0;k<2;k++){
      let x=raw[2*(skip+i+fade)+k]
      if(w&&i>=len-fade)x=x*Math.cos(a)+raw[2*(skip+i-len+fade)+k]*Math.sin(a)
      if(!w)x*=Math.min(1,i/(hz*.012),(len-1-i)/(hz*.29))
      dest[2*i+k]=Math.round(Math.min(32767,Math.max(-32767,x*gain)))
    }
 }
 const res=spawnSync(ffmpeg,['-v','error','-hide_banner','-y','-f','s16le','-ar','48000','-ac','2','-i','pipe:0','-ac',String(channels),'-codec:a','libmp3lame','-q:a','2','-map_metadata','-1','public/audio/'+out+'.mp3'],{input:Buffer.from(dest.buffer),windowsHide:true})
 if(res.status!==0)throw Error(res.status+' '+res.error+' '+res.stderr)
 console.log(file,'→',out)
}
cut(96,'north-sea',0,96,3.5,6)
cut(24,'spray',0,24,1.6,3)
cut(18,'turbine',0,18,1.2,6)
for(const [out,start,end,db]of [['heavy',.06,5.13,2],['column',5.22,9.71,2],['impact',9.69,12.48,8]])cut(28,out,start,end,0,db,1)