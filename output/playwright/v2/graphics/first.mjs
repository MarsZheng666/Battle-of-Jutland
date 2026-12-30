import {open,save} from './helpers.mjs'
const {p,report,shot,act,drag,state,wait,close}=await open('first')
try{
 await shot('first')
 await p.locator('#world').waitFor()
 save('nav',await p.evaluate(()=>{const a=window.jutland,d=a.db;return{buttons:[...document.querySelectorAll('button')].map(b=>[b.dataset.act,b.dataset.key,b.innerText]),db:Object.keys(d),events:d.chron.map(q=>[q.id,q.time,q.ship,q.shot,q.title]),loss:d.damage.filter(d=>d.kind==='lost'),stats:Object.keys(a.sea.effects),sim:Object.keys(a.sim),audio:Object.keys(a.audio)}}))
 await act('play')
 await wait(960);await shot('opening-live')
 await wait(2000);await shot('opening-live2')
 await act('play')
 await act('home');await drag(970,500,1350,660)
 await shot('opening-orbit')
 await act('film');await shot('opening-restored')
 await act('subject');await shot('opening-subject',800);await p.keyboard.press('Escape')
 await act('view');await shot('views')
}finally{await close()}
