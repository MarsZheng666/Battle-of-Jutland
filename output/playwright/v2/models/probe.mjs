import {launch,save} from './common.mjs'
const {page,env,errors,shot,click,snap,close}=await launch()
try{
 console.log(env)
 const first=await snap()
 console.log(first)
 await shot('start')
 const data=await page.evaluate(()=>({
 keys:Object.keys(jutland),db:Object.keys(jutland.db),ship:Object.keys(jutland.sim.byId.lion),
 chron:jutland.db.chron.map((x,i)=>[i,x.time,x.ship,x.title]),fleet:Object.values(jutland.sim.byId).map(s=>[s.id,s.cn,s.type,s.classKey,s.spec?.name])
 }))
 save('catalog',data)
 await click('subject')
 console.log((await snap()).slice(-28))
 await shot('start-inspect')
 console.log(await page.evaluate(()=>{const {s,actor}=jutland.archive.stand;return {spec:s.spec,guns:actor.geometry.guns.map(m=>[m.x,m.rim,m.h,m.z,m.name]),obj:Object.keys(actor.geometry),p:Object.keys(s.plan)}}))
}finally{console.log(errors);await close()}
