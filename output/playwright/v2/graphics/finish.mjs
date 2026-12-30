import {open,save} from './helpers.mjs'
const {p,act,seek,shot,drag,wait,report,close}=await open('finish')
try{
 for(const q of [0,2,3]){
   await act('settings');await act('quality',q);await p.keyboard.press('Escape');await wait()
   await seek(59169.8,'director');await shot('sea-q'+q)
 }
 await act('settings');await act('quality',2);await p.keyboard.press('Escape')
 await seek(99119,'director');await p.keyboard.press('h');await wait(2700)
 for(const time of [99116,99119,99119.95,99120,99120.05,99120.5,99122,99125,99132,99164]){
  await seek(time);await shot('g40-'+time)
 }
 await seek(66815,'aerial','friedrichdergrosse');await p.mouse.move(900,440);await p.mouse.wheel(0,210);await wait(2700)
 for(const time of [66815,66855,66895,66935]){
  await seek(time);await shot('line-'+time)
 }
 await seek(59158,'director');await p.keyboard.press('Escape');await act('speed');await act('rate',5)
 await act('play');await wait(1300);await shot('continuous-flash');await wait(1800);await shot('continuous-dark')
 await wait(3000);await shot('continuous-break');await wait(4300);await shot('continuous-heel');await wait(1000);await act('play')
 await act('home');await drag(980,515,1120,560,14);await shot('resume-before')
 await act('speed');await act('rate',1);await act('play');await wait(1700);await shot('resume-held');await wait(3200);await shot('resume-after');await act('play')
 await act('map');await shot('map-control');await act('film');await act('home')
 await p.evaluate(()=>{const a=window.jutland;window.ext=a.sea.renderer.getContext().getExtension('WEBGL_lose_context');window.ext?.loseContext()})
 await wait(280);await shot('context-lost');await p.evaluate(()=>window.ext?.restoreContext());await wait(1200)
 await act('film');await shot('context-recovered',800)
}finally{await close()}
