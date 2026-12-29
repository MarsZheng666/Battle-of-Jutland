import {run} from './run.mjs'
await run('layout',async({page,add,go,snap,click,esc,act,size,mode})=>{
 await go()
 const scan=async name=>{await snap(name);add(name+'-layout',await page.evaluate(()=>{
 const bits=['.wordmark','nav','.topTools','#narrative','#copy','#subject','.actions','#rail','#chapters','#hour','#transport','.playback','#chartTools','#instrument','#orders','#commandBar','#popup','.filters','.tableHead','.roster','#sheetTitle','#speed','#view','#layers','#scale','#mapModes','.standInfo','#modelView']
 const boxes=bits.map(sel=>{const n=document.querySelector(sel);if(!n||!n.offsetWidth)return null; const r=n.getBoundingClientRect();return [sel,Math.round(r.x),Math.round(r.y),Math.round(r.right),Math.round(r.bottom),getComputedStyle(n).fontSize,n.scrollWidth-n.clientWidth]}).filter(Boolean)
 const collisions=[]
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j]; if(document.querySelector(a[0]).contains(document.querySelector(b[0]))||document.querySelector(b[0]).contains(document.querySelector(a[0])))continue;const w=Math.min(a[3],b[3])-Math.max(a[1],b[1]),h=Math.min(a[4],b[4])-Math.max(a[2],b[2]);if(w>0&&h>0)collisions.push([a[0],b[0],w,h])}
 const small=[...document.querySelectorAll('header button,#statusRow button,#transport button')].filter(n=>n.offsetWidth&&Math.min(n.offsetWidth,n.offsetHeight)<28).map(x=>[x.id||x.dataset.act,x.offsetWidth,x.offsetHeight])
 return {boxes,collisions,small,screen:[innerWidth,innerHeight],nav:document.querySelector('nav').innerText,chapter:document.querySelector('#chapters').innerText}
 }))}
 for(const [w,h] of [[1920,1080],[2560,1440],[3840,2160],[3440,1440],[1366,768],[1280,720],[1024,768],[768,1024],[390,844],[360,640],[844,390],[667,375],[320,568]]){await size(w,h);await scan('home-'+w)}
 await size(390,844)
 add('a11y',await page.locator('body').ariaSnapshot())
 await click('#chapters');await scan('mobile-chapters');await esc()
 await click('#nav-map');await scan('mobile-map')
 await act('mode','command','#mapModes');await scan('mobile-command')
 await click('#nav-archive');await scan('mobile-archive')
 await act('inspect','lion','#sheet');await scan('mobile-detail')
 await click('#dismiss');await click('#nav-film')
 await size(667,375);await click('#settings');await scan('landscape-settings');await esc()
 await mode('command');await scan('landscape-command')
 await size(1366,768);await scan('laptop-command')
 await size(3840,2160);await scan('ultra-command');await click('#nav-archive');await scan('ultra-archive');await esc()
})
