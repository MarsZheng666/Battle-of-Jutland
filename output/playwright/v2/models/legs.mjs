import{launch,save}from'./common.mjs'
const {page,shot,click,stable,errors,close}=await launch(1920,1080,1.5)
const data=[]
try{
 await click('subject')
 const views=['defence','blackprince','warrior','hampshire'].map(id=>[id,'leg',.151,.047,Math.PI+.22,.06,6.16])
 for(const [id,name,x,y,az,el,mag]of views){
 const result=await page.evaluate(({id,x,y,az,el,mag})=>{
   const a=jutland.archive;a.show('subject',id)
   const st=a.stand;st.az=az;st.el=el;st.mag=mag;st.draw()
   const L=st.s.spec.length
   const v=st.camera.position.clone().set(x*L,y*L,0).project(st.camera)
   st.px=-v.x*.5;st.py=v.y*.5;st.draw()
   const body=st.actor.geometry.body
   const p=body.userData.parts.find(p=>p.kind==='rudder')
   let zs=[],xs=[],ys=[]
   const pos=body.attributes.position,ind=body.index
   for(let i=p.start;i<p.start+p.count;i++){const j=ind.getX(i);xs.push(pos.getX(j));ys.push(pos.getY(j));zs.push(pos.getZ(j))}
   const box=q=>[Math.min(...q),Math.max(...q)].map(v=>+v.toFixed(3))
   const funnels=body.userData.parts.filter(p=>p.kind==='funnel').map(p=>{let max=-1;for(let i=p.start;i<p.start+p.count;i++)max=Math.max(max,pos.getY(ind.getX(i)));return +max.toFixed(3)})
   return {id,az,el,mag,px:st.px,py:st.py,x:box(xs),y:box(ys),z:box(zs),funnels}
 },{id,x,y,az,el,mag})
 data.push({name,...result});await stable();await shot(id+'-'+name,'#modelView')
 }
}finally{save('legs',{data,errors});await close()}

