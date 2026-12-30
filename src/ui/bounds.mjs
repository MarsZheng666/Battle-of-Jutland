// The CSS dock, captions and navigation change shape in landscape, on touch
// devices and after web fonts load. Keep chart text clear of the real boxes.
const nodes=['header','#briefing','#instrument','#coordinates','#commandBar',
  '#subject','.actions','#subtitle','#transport','#fps','#chartTools .cart','#chartTools .strip']
export class DisplayBounds{
 constructor(refresh){
    this.nodes=nodes.map(s=>document.querySelector(s))
    this.dirty=true
    this.invalidate=new ResizeObserver(()=>{
       this.dirty=true
       refresh()
    })
    for(const element of this.nodes)this.invalidate.observe(element)
 }
 measure(changed,hidden){
   if(hidden)return null
   if(!this.dirty&&!changed)return this.reading
   this.dirty=false
   const [header,brief,,,,subject,actions,sub]=this.nodes
   const lowerBound=Math.min(...[subject,actions,sub].map(el=>el.getBoundingClientRect().top||innerHeight))
   const remain=Math.floor(lowerBound-brief.getBoundingClientRect().top-12)
   const maxHeight=Math.max(34,remain)+'px'
   if(brief.style.maxHeight!==maxHeight)brief.style.maxHeight=maxHeight
   const scrollable=brief.scrollHeight>brief.clientHeight+1
   brief.classList.toggle('scrollable',scrollable)
   if(scrollable&&changed)brief.scrollTop=0
   const blocks=[]
   for(const node of this.nodes){
     const {left:l,top:t,right:r,bottom:b,width,height}=node.getBoundingClientRect()
     if(!width||!height)continue
     // Include the small space in front of the narrative. The notes may
     // occupy only the left portion but the empty margin matters as well.
     blocks.push({l:node===brief?0:l-7,r:r+7,t:t-7,b:b+7,id:node.id||node.tagName})
   }
   return this.reading={blocks,lowerBound,header:header.offsetHeight}
 }
}
