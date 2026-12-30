import {page,browser,record,shot,press,click,frame,wait,state,seek,drag} from './session.mjs'
const expanded=async(name)=>{await wait(520);await shot(name);await click('#dismiss')}
try{
 await click('#notes');await expanded('105-evidence')
 await click('#nav-history');await expanded('106-history')
 await seek(60000);await click('#copy [data-act=officer]');await expanded('107-beatty')
 await click('#settings');await click('[data-act=guide]');await expanded('108-help')
 await click('#chapters');await click('[data-act=chapter][data-key="6"]');await click('[data-act=event][data-key="40"]')
 for(const [k,t] of [['109-sighting',59590],['110-revelation',59865],['111-lionTurn',60045],['112-overhead',60168],['113-chase',60334]]){await seek(t);await shot(k)}
 await seek(60168);await click('#nav-map');await shot('114-compareMap');await click('#nav-film')
 await seek(69850.78);await click('#enhance');await shot('115-dualFire')
 await click('#real');await seek(80402.8);await shot('116-nightFire')
 await seek(56884.245)
 for(const [width,height,key] of [[2560,1080,'117-wide'],[1280,800,'118-small'],[1366,768,'119-compact']]){
    await page.setViewportSize({width,height});await frame();await shot(key)
 }
 await page.setViewportSize({width:1920,height:1080});await frame()
 await seek(57600.3);await click('#subject');await expanded('120-hitStatus')
 await seek(59162.34);await state('burstA');await seek(96000);await seek(59162.34);await state('burstB')
 await seek(66720.5);await click('#subject');await expanded('121-following')
}finally{await browser.close()}
