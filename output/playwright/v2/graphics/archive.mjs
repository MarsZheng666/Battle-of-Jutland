import {open,save} from './helpers.mjs'
const {p,report,write,click,act,drag,wait,state,seek,shot,close}=await open('profiles')
const panel=async()=>p.locator('#sheet').innerText()
const select=id=>click('#sheet .roster [data-act=inspect][data-key="'+id+'"]')
const lookup=async id=>{await act('archive');await select(id);await wait(330)}
try{
 await act('archive');await p.locator('#sheet [data-filter=q]').fill('吕措夫');await wait();await shot('query-lutzow');await act('resetFilter')
 await select('lutzow');await shot('lutzow-profile',350)
 await act('stand','side');await act('gauge');await shot('lutzow-side');await act('stand','top');await shot('lutzow-top')
 await act('stand','three');await drag(540,390,760,540);await shot('lutzow-rotate')
 await act('photo');await shot('lutzow-photo');await act('backSheet')
 const folios=await p.locator('#sheet [data-act=folio]').evaluateAll(bs=>bs.map(b=>b.dataset.key));report.folios=folios
 for(const tab of folios){await act('folio',tab);await shot('lutzow-tab-'+tab)}
 report.profile=await panel();await act('follow','lutzow');await shot('lutzow-live');await act('subject');await act('findShip','lutzow');await shot('lutzow-map');await act('film')
 await act('notes');await click('#sheet [data-act=ranges]');await shot('ranges');report.rangePreview=(await panel()).slice(0,1250);await act('close')
 for(const id of ['ironduke','lion','queenmary','invincible','indefatigable','warspite','derfflinger','seydlitz','friedrichdergrosse','nestor']){
   await lookup(id)
   await act('stand','side');await act('gauge');await shot(id+'-side')
   await act('stand','top');await shot(id+'-top');await act('close')
 }
 await click('#copy [data-act=inspect][data-key=lutzow]');await shot('copy-to-lutzow');await act('close')
}catch(e){report.error=e.stack;await shot('profile-interrupted');throw e}finally{await close()}
