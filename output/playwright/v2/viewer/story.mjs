import { launch,save } from './common.mjs'
import { leap,state } from './jump.mjs'
const {browser,page,go,snap,click,btn,drag}=await launch({log:'story'})
const story=[]
try{
 await go('?inspect=1')
 const shots=[-9000,9000,51600,52082,54485,55804,56884,56898,56904,57601,57717,57722,57739,57792,57872,59154,59162,59169,59192,59220,59230,59580,60011,61023,64802,65712,65942,66301,66597,66601,66620,66658,66685,66785,66864,68103,69428,69624,69788,72425,73144,75600,79523,80401,84721,86404,87363,88635,92703,94204,98224,99004,102303,119402,129600]
 for(const t of shots){
    await leap(page,t)
    await page.mouse.move(1900,520)
    const seen=await page.evaluate(state)
    story.push({...seen,requested:t})
    await snap('t'+t,70)
    console.log(t,seen.time,seen.ship,seen.map,seen.aimError)
    if(t===129600){await click('战役总结');await snap('end-detail');console.log((await page.locator('body').innerText()).slice(0,1100))}
 }
}finally{await save('story',story);await browser.close()}

