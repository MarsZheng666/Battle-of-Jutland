import {launch,save} from './common.mjs'
const {page,env,errors,shot,click,snap,stable,close}=await launch(1920,1080,1.5)
const ids='lion princessroyal queenmary invincible indomitable indefatigable newzealand warspite barham ironduke benbow lutzow derfflinger seydlitz friedrichdergrosse kaiser konig tiger vondertann moltke agincourt hessen pommern defence caroline onslow nestor shark g41 b98 v27 engadine abdiel'.split(' ')
const entries=[]
try{
 await click('archive')
 save('archive-controls',(await snap()).slice(24,49))
 await page.locator('#sheet [data-act=inspect][data-key=lion]').click()
 save('subject-controls',(await snap()).slice(24,58))
 for(const [index,id] of ids.entries()){
   if(index!==0)await page.evaluate(id=>jutland.archive.show('subject',id),id)
   await stable()
   await shot(id+'-three','#modelView')
   await click('stand','side')
   await click('gauge')
   await shot(id+'-side','#modelView')
   await click('stand','top')
   await shot(id+'-top','#modelView')
   const entry=await page.evaluate(()=>{const st=jutland.archive.stand,g=st.actor.geometry,p=g.p,s=st.s;let tri=0
      st.actor.root.traverse(x=>{if(x.geometry)tri+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3})
      return {id:s.id,name:s.name,class:s.class,spec:s.spec,stacks:p.stacksPlan,masts:p.masts,second:p.second,mod:p.mod,propellerCount:p.shafts,deck:[p.side,p.raise,p.step],tri,guns:g.guns.map(x=>[x.name,x.x,x.z,x.rim,x.barrels,x.home]),casemates:g.casemates.map(x=>[x.name,x.x,x.z]),banks:g.banks.map(x=>[x.x,x.z]),gauge:st.gauge.dom.textContent,photo:s.photo?.title}
   })
   console.log(id,entry.tri,entry.guns.length,entry.casemates.length,entry.gauge)
   entries.push(entry)
   if(['lion','warspite','ironduke','derfflinger','friedrichdergrosse','shark','queenmary','invincible'].includes(id)){
      await click('stand','three')
      const rect=await page.locator('#modelView canvas').boundingBox()
      const x=rect.x+rect.width*.43,y=rect.y+rect.height*.48
      await page.mouse.move(x,y);await page.mouse.wheel(0,-708);await stable()
      await shot(id+'-details','#modelView')
      await page.mouse.down();await page.mouse.move(x+coeff(id),y+30,{steps:8});await page.mouse.up()
      await stable();await shot(id+'-rotate','#modelView')
      await page.mouse.dblclick(x,y)
   }
   save('ships',{env,errors,entries})
 }
}finally{await close();save('ships',{env,errors,entries})}
function coeff(id){return ['lion','shark'].includes(id)?-164:278}

