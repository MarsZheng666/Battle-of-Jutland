import {open,save} from './helpers.mjs'
const {p,act,click,shot,seek,wait,report,close}=await open('more')
try{
 await act('subject');await click('#sheet [data-act=officer]');await shot('officer');await click('#sheet [data-act=pointOfView]');await shot('officer-command')
 await act('notes');await shot('intelligence');await act('close');await act('film')
 for(const [width,height] of [[1920,1080],[1920,1200],[2520,1080],[1280,960]]){
  await p.setViewportSize({width,height});await wait(140)
  for(const t of [56884.245,69850.80536]){
   await seek(t,'director');await shot('aspect-'+width+'x'+height+'-'+Math.floor(t))
  }
 }
 await p.setViewportSize({width:1920,height:1080});await seek(57838);await shot('indef-late')
 report.cuts=await p.evaluate(()=>{let a=window.jutland,tour=a.director.tour;return[57720,57766,57830,57838,57860,57871,57876,57880,57881,57959,57960].map(t=>({t,sec:tour.fromTime(t)-tour.fromTime(57720),cue:a.director.cue(t).name,focus:a.director.cue(t).id}))})
 await seek(99117,'follow','g40');await p.keyboard.press('h');await wait(2700)
 for(const t of [99117,99119,99120,99121,99123,99131]){await seek(t);await shot('smoke-'+t)}
 await seek(70050,'aerial','v28');await shot('screen-aerial');await seek(70055,'follow','v28');await shot('screen-close')
 await seek(96300,'sea','marlborough');await shot('dawn-low')
}finally{await close()}
