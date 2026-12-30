import {clamp,smooth}from '../sim/geo.mjs'
import {shellAt}from '../sim/ballistics.mjs'
import {torpedoAt}from '../sim/torpedo.mjs'

const out={}
const dot=(g,p,col,r)=>{
   g.beginPath();g.arc(p.x,p.y,r,0,2*Math.PI)
   g.fillStyle=col;g.fill()
   g.lineWidth=.95;g.strokeStyle='#13222bc4';g.stroke()
}
function points(chart,g,star,t,close){
   const n=chart.sea?(close?52:24):2
   let drawing=false,to
   g.beginPath()
   // Gather more samples near the muzzle and fall of shot. Projection under
   // perspective changes fastest near the observer. Do not extend into the future.
   for(let i=0;i<=n;i++){
      const u=i/n,v=u*u*(3-2*u)
      const q=shellAt(star,star.start+(t-star.start)*v,out)
      const p=chart.screen(q.x,q.z,q.y)
      if(!chart.sea||p.visible){
         if(drawing)g.lineTo(p.x,p.y)
         else g.moveTo(p.x,p.y)
         drawing=true
      }else drawing=false
      to=p
   }
   return to
}
function artillery(chart,g,focus){
   const {time:t,active}=chart.sim
   const enabled=chart.layers.shell
   if(!enabled)return
   for(let pass=0;pass<2;pass++)for(const shot of active){
      const close=shot.from===focus||shot.to===focus
      if(Number(close)!==pass)continue
      const col=shot.from===focus?'#ffdc90':shot.to===focus?'#ffb394':shot.from.fleet==='GB'?'#d0dfea':'#ffbaa2'
      const limit=close?2.4:1.26
      for(const star of shot.stars){
         const dt=t-star.start
         if(dt<0||t>star.time+limit)continue
         const p=points(chart,g,star,Math.min(t,star.time),close)
         const fade=(1-smooth(0,limit,t-star.time))*clamp(dt*16)
         if(close){
            g.strokeStyle='#14202a';g.lineWidth=2.83;g.globalAlpha=fade*.26;g.stroke()
         }
         g.globalAlpha=fade*(close?.782:chart.sea?.242:.31)
         g.lineWidth=close?1.27:.94;g.strokeStyle=col;g.stroke()
         if(p.visible){
            g.globalAlpha=fade*(close?.97:.69)
            dot(g,p,col,close?2.63:1.52)
         }
         chart.plotted.shell++
         if(p.visible)chart.plotted.shellTips++
      }
   }
}
function torpedoes(chart,g,focus){
   if(!chart.layers.fish)return
   const sim=chart.sim,t=sim.time
   g.globalAlpha=1
   for(const a of sim.torpedoes){
      const nearby=focus.id===a.from||focus.id===a.to
      const segment=i=>{
         const p=torpedoAt(a,a.start+(t-a.start)*i/48)
         return chart.screen(p.x,p.z,.76)
      }
      const col=nearby?'#aff6dc':'#9cd9ca'
      g.lineWidth=nearby?3.2:2.7;g.strokeStyle='#081e23ae'
      g.setLineDash([6,4]);chart.curve(g,48,segment)
      g.strokeStyle=col;g.lineWidth=nearby?1.92:1.4
      g.stroke()
      const p=segment(48)
      g.setLineDash([])
      if(p.visible){dot(g,p,col,nearby?3.26:2.65);chart.plotted.fishTips++}
      chart.plotted.fish++
   }
}
export function drawPaths(chart,g,focus){
   // These are projected chart marks only. An unchecked layer must not
   // remove a shell or erase the physical slipstream of a running torpedo.
   g.save();g.lineCap='round';g.setLineDash([])
   artillery(chart,g,focus)
   torpedoes(chart,g,focus)
   g.restore()
}
