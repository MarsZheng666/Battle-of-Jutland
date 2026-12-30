/** Shared emission points in historical seconds. Exact intervals, locations
 * within the ship and gains are staging, not additional historical claims.
 * A and the account of Lovett-Cameron support a substantial
 * interval at Indefatigable. See the corresponding evidence in chronology. */
import {sample}from './tracks.mjs'
export const secondBlast=46
export const ruptures=new Set(['double','forward','split','chain','magazine'])
const quiet=new Set(['rescue','adrift','flood','foregone','contact','cut','helm','shoal','steam','fan','jam'])
const flame=new Set(['fire','flash','gunfire','forward','chain','split','double','magazine'])
export function leavesFlame(d){
 return d.kind!=='repair'&&flame.has(d.style)
}
export function emitsHeat(d){
 return leavesFlame(d)||d.style==='machinery'&&d.kind==='disable'
}
export function bursts(d){
 if(d.kind==='abandon'||d.kind==='repair'||quiet.has(d.style))return []
 if(d.kind==='collision'&&d.style!=='blast')return []
 const burst=(delay,at,gain,kind='blast')=>({delay,at,gain,kind})
 switch(d.style){
   case 'break':return [burst(0,d.at,.78,'impact')]
   case 'dud':return [burst(0,d.at,.38,'strike')]
   case 'double':return [burst(0,d.at,.56),burst(secondBlast,.57,1.03)]
   case 'forward':return [burst(0,d.at,1),burst(1.85,.1,.69)]
   case 'chain':return [burst(0,d.at,.85),burst(1.83,.37,.91)]
   case 'magazine':return d.ship==='pommern'?
      [burst(0,d.at,.68,'underwater'),burst(.84,d.at,.732),burst(2.37,-.32,.846),burst(3.46,.57,.524)]:
      [burst(0,d.at,1)]
   case 'split':return [burst(0,d.at,1)]
   case 'scuttle':
     if(d.ship==='elbing')return [burst(0,d.at,.47,'impact')]
     if(d.ship==='rostock')return [burst(0,-.34,.71,'impact'),burst(5,.33,.76,'impact')]
     if(d.ship==='lutzow')return [burst(0,d.at,.95,'impact'),burst(3.5,.49,.89,'impact')]
     return [burst(0,d.at,.63,'impact')]
   case 'blast':return [burst(.38,.52,.75,'impact')]
   default:return [burst(0,d.at,1,'impact')]
 }
}
export function emission(ship,hit,stage,out={}){
 const t=hit.time+stage.delay
 sample(ship.track,t,out)
 const torpedo=ship.strikes?.get(t)
 if(torpedo){
    out.x=torpedo.end.x
    out.z=torpedo.end.z
    return out
 }
 const dx=stage.at*ship.plan.h
 out.x+=Math.sin(out.bearing)*dx
 out.z-=Math.cos(out.bearing)*dx
 if(hit.kind==='turret'&&hit.disabled?.length===1){
   const mount=ship.mountByName[hit.disabled[0]]?.part
   if(mount?.z){
     out.x+=Math.cos(out.bearing)*mount.z
     out.z+=Math.sin(out.bearing)*mount.z
   }
 }
 if(hit.style==='barbette'){
   const port=ship.mountByName.X.part.w*.491
   out.x-=Math.cos(out.bearing)*port
   out.z-=Math.sin(out.bearing)*port
 }
 return out
}
// Slow only actual destructive moments. Each interval is half-open and
// sorted once, so manual scrubbing never needs to retrigger an animation.
export function slowCues(db){
 return db.damage.filter(d=>d.kind==='lost'&&d.style!=='adrift').flatMap(d=>
   d.style==='double'?[d,{...d,time:d.time+secondBlast}]:[d]).sort((a,b)=>a.time-b.time)
}
