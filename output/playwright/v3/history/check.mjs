import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1536,height:864}})
const errors=[],results={errors,shots:[]}
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
const save=()=>writeFileSync(new URL('test.json',import.meta.url),JSON.stringify(results,null,2))
async function shot(name){
 await page.waitForTimeout(400)
 const b=await page.screenshot({path:new URL(name+'.jpg',import.meta.url).pathname.slice(1).split('/').pop(),type:'jpeg',quality:90,timeout:15000})
 await sharp(b).resize(970).toFile(name+'-sm.jpg')
 const state=await page.evaluate(()=>{const j=window.jutland;return {time:j.t,mode:j.director.mode,ship:j.focus?.id,screen:document.body.innerText.slice(0,550)}})
 results.shots.push({name,...state});save();console.log(name,state.time,state.mode,state.ship)
}
try{
 await page.goto('http://127.0.0.1:1923/?inspect=1&speed=1&t=59159',{waitUntil:'domcontentloaded'})
 await page.waitForSelector('body[data-ready=true]',{timeout:60000})
 results.data=await page.evaluate(()=>{const {sim,db}=window.jutland;return {sea:!!window.jutland.sea,count:sim.ships.length,chron:db.chron.length,units:Object.fromEntries(['lion','queenmary','lutzow','friedrichdergrosse','westfalen'].map(id=>[id,sim.byId[id].formation])),bySide:['GB','DE'].map(side=>[side,sim.ships.filter(s=>s.fleet===side).length,sim.ships.filter(s=>s.fleet===side&&s.loss).map(s=>[s.id,s.lossAt])]),track:[56880,59160,66780,67140,69420,92700].map(t=>[t,Object.fromEntries(['lion','queenmary','lutzow','friedrichdergrosse','westfalen','konig'].map(id=>[id,sim.at(id,t,{})]))])}})
 await shot('day')
 await page.locator('[data-act="play"]').first().click({timeout:3500})
 await page.waitForTimeout(2700); await shot('blast')
 await page.locator('[data-act="play"]').first().click({timeout:3500})
 await page.locator('[data-act="forward"]').first().click({timeout:3500})
 await shot('wreck')
 const jump=async(t,id,mode)=>page.evaluate(([t,id,mode])=>{const j=window.jutland;j.seek(t);j.mode(mode,id);j.draw()},[t,id,mode])
 await jump(66780,'friedrichdergrosse','tactical');await shot('turn1')
 await jump(67140,'westfalen','tactical');await shot('turn2')
 await jump(72420,'lion','follow');await shot('sunset')
 await jump(92702,'lutzow','director');await shot('night')
 const box=await page.locator('#rail').boundingBox();await page.mouse.move(box.x+box.width*.65,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.35,box.y+box.height*.5,{steps:6});await page.mouse.up();await shot('drag')
 await jump(59159,'queenmary','director');await shot('again')
}finally{save();await browser.close()}
