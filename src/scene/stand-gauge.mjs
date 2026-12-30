import {Vector3}from 'three'
// Project the same local fittings as the rendered model. Orthographic
// zoom and pan therefore preserve both the ruler and all witness lines.
export class StandGauge{
 constructor(){
   this.dom=document.createElementNS('http://www.w3.org/2000/svg','svg')
   this.dom.setAttribute('aria-hidden','true')
   this.dom.setAttribute('class','gauge')
 }
 draw(stand,cam){
    const {width:w,height:h,s,actor,mode}=stand
    const g=this.dom,p=s.plan
    if(!stand.annotated||!stand.flatMode){
       g.style.display='none'
       return
    }
    g.style.display='block'
    g.setAttribute('viewBox',`0 0 ${w} ${h}`)
    const screen=(x,y=0,z=0)=>{
       const v=new Vector3(x,y,z).project(cam)
       return [(v.x+1)*.5*w,(1-v.y)*.5*h]
    }
    const cssPerMetre=cam.zoom*h/(cam.top-cam.bottom)
    const len=[.5,1,2,5,10,20,25,50,100].filter(k=>k*cssPerMetre<Math.min(w*.273,141)).at(-1)??.5
    const bar=len*cssPerMetre
    const top=mode==='top'
    const parts=[]
    const line=(x,y,u,v,c='')=>parts.push(`<path class="${c}" d="M${x} ${y}L${u} ${v}"/>`)
    const tag=(x,y,t,c='')=>parts.push(`<text x="${x}" y="${y}" class="${c}">${t}</text>`)
    const [a,b]=screen(p.h),[d]=screen(-p.h)
    if(!top&&b>18&&b<h-39)line(a-19,b,d+19,b,'baseline')
    if(top&&b>6&&b<h-18)line(a-11,b,d+11,b,'baseline')
    const inset=w>465?19:12
    // Use the unoccluded side of each plan view. Stacked and wing turrets
    // are paired only when their projected centre lines coincide.
    const guns=actor.geometry.guns.map((m,j)=>{
      const [x,y]=screen(m.x,m.rim+m.h,m.z)
      return {x,y,i:j+1,label:p.german||!p.large?String(j+1):m.name,z:m.z}
    })
    const placed=[]
    const pad=h<208?19:34
    for(const o of guns){
       if(o.x<14||o.x>w-14||o.y<7||o.y>h-13)continue
       const dir=(top?o.z<0:o.z>0)?1:-1
       const offset=top?pad*.654+cssPerMetre*(p.w-Math.abs(o.z)):dir>0?21+cssPerMetre*(p.draught+10):pad
       const bound=y=>Math.max(16,Math.min(h-41,y))
       const standoff=[0,21,42,63,84].map(d=>bound(o.y+dir*(offset+d)))
       const y=standoff.find(a=>placed.every(q=>Math.abs(q.x-o.x)>14||Math.abs(q.y-a)>17))
       if(!y)continue
       placed.push({x:o.x,y})
       line(o.x,o.y,o.x,y+7*-dir,'leader')
       parts.push(`<circle cx="${o.x}" cy="${o.y}" r="2.15"/>`)
       tag(o.x,y+4,o.label)
    }
    if(w>470)tag(w-inset,h-14,s.airship?(top?'艇首向左 · 梯形尾舵':'虚线为艇体纵轴'):s.air?(top?'机首向左 · 右翼在上':'虚线为浮筒水线示意'):top?'左舷在下 · 舰艏向左':s.visitor?'虚线为推演水线':'虚线为设计水线','caption')
    line(inset,h-15,inset+bar,h-15,'unit')
    for(let i=0;i<=4;i++){
       const x=inset+bar*i/4
       line(x,h-15,x,h-(i%2?18:22),'unit')
    }
    tag(inset+bar+8,h-12,`${len} m`,'legend')
    g.innerHTML=parts.join('')
 }
}
