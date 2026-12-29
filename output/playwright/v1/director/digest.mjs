import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>JSON.parse(fs.readFileSync(f+'.json'))
const log=f=>fs.readFileSync(f+'.ndjson','utf8').trim().split('\n').map(JSON.parse.bind(JSON)).map(x=>x)
const samples=read('samples'),cuts=read('cuts'),info=read('info')
const merged=[]
for(const x of cuts){
 if(merged.at(-1)?.cut===x.cut){
   const last=merged.at(-1)
   last.sec+=x.sec;last.to=x.to
 }else merged.push({...x})
}
const s3=samples.filter(s=>s.subject),live=s3.filter(s=>s.target),opp=samples.flatMap((s,i)=>{
 const v=samples[i-1]
 if(!s.subject||!v?.subject||s.e!==v.e||s.focus!==v.focus||s.cut===v.cut)return[]
 return [{event:s.e,from:v.shot,to:s.shot,reverse:s.subject.dir!==v.subject.dir,angle:Math.abs(Math.atan2(Math.sin(s.state.bearing-v.state.bearing),Math.cos(s.state.bearing-v.state.bearing)))*180/Math.PI}]
})
const lines=fs.readdirSync('.').filter(x=>x.endsWith('.ndjson')).flatMap(x=>fs.readFileSync(x,'utf8').trim().split('\n').map(r=>JSON.parse(r)))
const frozen=lines.filter(([k])=>k==='frozen-test').map(([_k,{start,speed,i,state:s}])=>[start,speed,i,s.t,s.clock,s.running,s.rate])
const shots=lines.filter(([k])=>k==='snap').map(([_k,[name,v]])=>({name,...v}))
const performance=lines.filter(([k])=>k.startsWith('perf-'))
const audio=lines.filter(([k])=>k==='levels').map(x=>x[1])
const point=(n)=>shots.find(x=>x.name===n)
const session=lines.filter(([k])=>k==='browser')
const hm=['drag-a','drag-repeat'].map(point)
const raw=await Promise.all(hm.map(x=>sharp(x.name+'.jpg').raw().toBuffer()))
let dif=0
for(let i=0;i<raw[0].length;i++)dif+=Math.abs(raw[0][i]-raw[1][i])
const digest={
 session:session[0][1],sessions:session.length,events:info.chron.length,eventsWithRefs:info.chron.filter(x=>x.refs.length).length,approxEvents:info.chron.filter(x=>x.approx).length,
 lossCount:info.losses.length,minutes:info.duration/60,
 guide:{windows:cuts.length,consecutiveShots:merged.length,underTwo:merged.filter(s=>s.sec<2).length,underOne:merged.filter(s=>s.sec<1).length,underTransition:merged.filter(s=>s.sec<.35).length,
 mapDuration:merged.filter(s=>s.shot==='chart').reduce((n,s)=>n+s.sec,0),
 samples3d:s3.length,samplesChart:samples.length-s3.length,targetPairs:live.length,targetProjected:live.filter(x=>x.target.c.visible).map(x=>[x.e,x.focus,x.target.id,x.target.width,x.target.occupied]),
 adjacentSame:opp.length,axisFlip:opp.filter(x=>x.reverse).length,flipsWithHeadingUnder15:opp.filter(x=>x.reverse&&x.angle<15).length,
 focalCenterOff:s3.filter(s=>!s.subject.c.visible).length,focusUnderNarrative:s3.filter(s=>s.subject.occupied>0).length,
 },
 controls:lines.filter(([k])=>k==='clicked').length,controlsLayers:lines.filter(([k,v])=>k==='clicked'&&v.includes('data-layer')).length,exceptions:lines.filter(([k])=>['caseError','pageerror','error','warning','reqfault','http_error'].includes(k)),
 frozen,performance,dragReplay:{t:hm.map(x=>x.t),position:hm.map(x=>x.position),cam:hm.map(x=>x.cam),jpegAbsDiffMean:dif/raw[0].length},
 audio:{count:audio.length,on:audio.filter(x=>x.speech).length,peaks:Object.fromEntries(Object.keys(audio[0].vol).map(k=>[k,Math.max(...audio.map(x=>x.vol[k]))]))}
}
fs.writeFileSync('digest.json',JSON.stringify(digest,null,2));console.log(digest)
