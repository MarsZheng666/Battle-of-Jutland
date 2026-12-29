import {theatre} from './base.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
const {browser,p,log,snap,seek,click}=await theatre('sample',1920,1080)
const cuts=JSON.parse(fs.readFileSync('cuts.json','utf8'))
try{
 const collect=[]
 for(const [j,v] of cuts.entries()){
  const t=(v.t0+v.t1)/2
  await seek(t)
  const result=await p.evaluate(()=>{
    const a=window.jutland,d=a.director,q=d.shot,s=a.focus,e=a.sim.now
    const state=dstate(),box=document.getElementById('narrative').getBoundingClientRect()
    const proj=ship=>{
      const b=ship.state.bearing,L=ship.spec.length,m=ship.state
      const [f,r,c]=[.5,-.5,0].map(lead=>a.sea.project(m.x+Math.sin(b)*lead*L,5,m.z-Math.cos(b)*lead*L))
      const width=Math.hypot(f.x-r.x,f.y-r.y),dir=f.x-r.x>0?'right':'left'
      const under=x=>x.x>box.left&&x.x<box.right&&x.y>box.top&&x.y<box.bottom
      return {id:ship.id,ship:ship.name,f,r,c,width,dir,occupied:[f,r,c].filter(under).length}
    }
    return {state,subject:a.mapping?null:proj(s),target:(!a.mapping&&s.state.target)?proj(s.state.target):null,visible:a.mapping?null:a.sea.stat.onscreen,
            screen:a.mapping?null:a.sim.ships.filter(s=>!s.state.lost).map(proj).filter(k=>k.c.visible&&k.width>50).map(k=>k.id)}
  })
  collect.push({...v,...result})
  const tag='frame-'+String(j).padStart(3,'0')+'-'+v.e+'-'+v.shot
  const shot=await p.screenshot({type:'jpeg',quality:89})
  await sharp(shot).resize(512).jpeg({quality:90}).toFile(tag+'.jpg')
  if([0,8,13,19,20,24,27,30,36,38,39,40,42,43,44,48,52,57,63,68,70,71,75,78].includes(v.e)&&(!v.cut.startsWith('loss')||v.focus!==v.subject))fs.writeFileSync('full-'+tag+'.jpg',shot)
  if(j%25===0)console.log(j)
 }
 fs.writeFileSync('samples.json',JSON.stringify(collect,null,2))
 for(const [w,h] of [[2560,1440],[3840,2160],[2560,1080],[1024,768],[390,844]]){
  await p.setViewportSize({width:w,height:h})
  for(const ev of [16,24,44,68]){
   const t=await p.evaluate(e=>jutland.db.chron[e].time,ev)
   await seek(t+2.15)
   await snap('viewport-'+w+'x'+h+'-e'+ev)
  }
 }
}finally{await browser.close()}
