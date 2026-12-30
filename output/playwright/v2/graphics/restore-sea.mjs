import {open,save,dir} from './helpers.mjs'
import sharp from 'sharp'
const {p,wait,act,seek,shot,report,close}=await open('regenerate',{query:'&quality=2&clean=1&t=56913'})
try{
 await shot('sea-before')
 await p.evaluate(()=>{const a=window.jutland;window.ext=a.sea.renderer.getContext().getExtension('WEBGL_lose_context');window.ext.loseContext()})
 await wait(300)
 await p.evaluate(()=>window.ext.restoreContext());await wait(950)
 await p.keyboard.press('d');await wait(3550)
 await shot('sea-after')
 await p.keyboard.press('ArrowLeft');await wait(350);await p.keyboard.press('ArrowRight');await wait(900)
 await shot('sea-redrawn')
 const data=async name=>sharp(dir+'sea-'+name+'.jpg').raw().toBuffer()
 const a=await data('before'),b=await data('after'),c=await data('redrawn')
 const diff=(m,n,lo,hi)=>{let sum=0,max=0,pix=0
  for(let i=lo*1920*3;i<hi*1920*3;i++){const v=Math.abs(m[i]-n[i]);sum+=v;max=Math.max(v,max);if(v>5)pix++}
  return {mae:sum/((hi-lo)*1920*3),max,pix}
 }
 report.seaTest={waterAfter:diff(a,b,810,1080),waterRedrawn:diff(a,c,810,1080),skyAfter:diff(a,b,0,200),skyRedrawn:diff(a,c,0,200)}
 console.log(report.seaTest)
}finally{await close()}
