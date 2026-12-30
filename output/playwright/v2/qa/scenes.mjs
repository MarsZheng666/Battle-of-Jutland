import {open,save} from './base.mjs'
const {page:p,browser,failures,messages,env,frame,watch,snap,click,press,drag,seek}=await open({w:1536,h:864,extra:'&quality=2&speed=1'})
const checks=[]
const log=async name=>{const extra=await p.evaluate(()=>{const a=jutland,q=a.focus.state,c=a.chart;return {damage:q.damage?.desc,loss:q.progress,visible:q.visible,section:q.sections,split:q.split,heel:q.list,plotted:{...c.plotted},shells:a.sim.active.length,fish:a.sim.torpedoes.length,labels:c.labels.map(u=>[u.id,u.size]),audio:a.audio.shotCount,detail:document.getElementById('copy').innerText}});const s=await snap();checks.push({name,...s,...extra});save('scenes',{checks,env,failures,messages});console.log(name,s.t.toFixed(2),s.ship,s.mode,extra.shells,extra.fish,s.mapping)}
const photo=async name=>{await log(name);await watch(name)}
const jump=async (t,mode='director',id)=>{await p.evaluate(([t,mode,id])=>{const a=jutland;a.seek(t);a.mode(mode,id||a.sim.event(t).ship)},[t,mode,id]);await frame()}
try{
 for(const [name,t,mode,id,step]of [
  ['collision',84779,'director',null,1],['turret',57599.4,'director',null,1],['indefatigable',57719.5,'director',null,1],
  ['indefatigable-2',57765.3,'director',null,1],['queen',59159.5,'director',null,1],['invincible',66599.4,'director',null,1],
  ['turn',66780,'aerial','friedrichdergrosse',60],['dusk',72420,'director',null,1],['night',86680,'director',null,1],['dawn',95943,'director',null,15]
 ]){
  await jump(t,mode,id);await photo('before-'+name)
  await p.evaluate(step=>jutland.action('rate',String(step)),step)
  await click('#play');await p.waitForTimeout(1800);await click('#play');await photo('after-'+name)
 }
 for(const [name,t]of [['indefatigable-sink',57825],['queen-sink',59180],['queen-last',59225],['invincible-wreck',66661],['end',129600]]){await jump(t);await photo(name)}
 await jump(69850.8);await click('#enhance');await photo('target-dual')
 await jump(69850.8,'tactical','ironduke')
 let best=await p.evaluate(()=>{let a=jutland,best=0,t=0;for(let n=69630;n<70360;n+=5){a.sim.seek(n,'ironduke');let score=a.sim.torpedoes.length*4+a.sim.active.length;if(score>best&&a.sim.torpedoes.length){t=n;best=score}}return t||69940})
 await seek(best)
 await photo('both-on')
 for(const [k,name]of [['shell','fish-only'],['fish','both-off'],['shell','shell-only'],['fish','restored']]){await click('#layers');await click('#popup label:has([data-layer='+k+'])');await press('Escape');await photo(name)}
 const target=await p.evaluate(()=>jutland.chart.labels.find(u=>u.x>430&&u.x<1290&&u.y>130&&u.y<630));if(target){await p.mouse.click(target.x+target.w/2,target.y+target.h/2);await frame();await log('pick-map-'+target.id);if(await p.locator('#dismiss').isVisible())await click('#dismiss')}
 await jump(56884.245);await click('#real')
 await p.mouse.click(895,551);await frame();await log('pick-3d');if(await p.locator('#dismiss').isVisible())await click('#dismiss')
 await p.evaluate(()=>jutland.action('rate','1'))
 await drag(761,411,973,459);await log('manual');await click('#play');await p.waitForTimeout(5700);await log('auto release');await click('#play')
 await p.evaluate(()=>jutland.action('rate','600'));await jump(59154);await click('#settings');await click('[data-act=switch][data-key=slow]');await press('Escape')
 await click('#play');await p.waitForTimeout(2300);await log('slow');await click('#play')
 await jump(59221.99);await photo('pre-rewind');await press('End');await press('Home');await jump(59221.99);await photo('post-rewind')
}catch(e){console.log(e.stack);save('scene-error',{error:e.message})}finally{await browser.close()}
