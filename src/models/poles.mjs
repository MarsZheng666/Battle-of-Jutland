import {aerialHeight}from '../../data/high-seas.mjs'
import {clothStation}from '../../data/colours.mjs'
import {col,tint,oval}from './yard.mjs'
import {deck}from './hull.mjs'
// Single tubular masts, with an overlap and separate topmast. The end
// posts are stepped clear of the yard and the radio aerials attach to it.
// The diameter of the lower section of Kaiser is documented in GN p.9.
export function pole(y,p,mp,i){
 const [x,h,,head]=mp,l=y.level,base=deck(p,x)
 const k=p.large?1:p.type==='torpedo'?.48:.716
 const r=p.high?p.high.diameter*.5:(p.type==='torpedo'?.126:.211)
 const fore=!i,rad=r*(fore?1:.926),shaft=rad*.815
 const grey=p.type==='torpedo'?0x455259:0x78868a
 const cap=p.stacksPlan.at(-1)[3]
 const at=(v,z=0)=>[x,v,z]
 const yard=aerialHeight(p,i)
 const short=p.type==='torpedo'&&!fore
 const top=Math.min(head,h-.571*k)
 const black=fore?col.plate:col.dark
 const n=l===0?10:l===1?7:5
 if(!fore&&cap>base&&cap<top){
    y.tube(at(base-.067),at(cap),rad,grey,n,rad*.925)
    y.tube(at(cap),at(top),rad*.925,black,n,shaft)
 }else y.tube(at(base-.135),at(top),rad,grey,n,shaft)
 y.tube(at(top-.9*k),at(h),shaft*(l>=2?.818:.546),col.plate,n,rad*(l>=2?.377:.18))
 if(l>2)return
 const reach=(p.large?(fore?.635:.598):fore?.842:.718)*p.w
 const stretch=(h-top)*.661+top
 if(!short){
    const size=(p.large?(p.key==='VonDerTann'?.677:.861):.621)*k
    const z=top-2.085*k
    y.drum(x,z,0,shaft*1.14,1.25*k,col.gun,n,size)
    y.drum(x,z+1.23*k,0,size*1.036,.14*k,col.ring,n,size*1.047)
    y.drum(x,z+1.371*k,0,size,.744*k,grey,n,size*1.068,col.dark)
    if(!l){
      const rail=oval(x,z+2.095*k,0,size*1.055,size*1.055,10)
      y.rail([...rail,rail[0]],.42*k,1.1,.018)
      for(const side of [-1,1]){
        y.tube(at(z+.952*k,side*.52*size),at(z+k,side*2.55*size),.083*k,col.gun,6)
        y.cable(at(z+k,side*2.43*size),at(top+1.07*k),.029)
      }
    }
 }
 y.tube(at(yard,-reach),at(yard,reach),(l===2?.177:.091)*k,col.dark,n)
 if(l>=2)return
 const foot=base+(fore?4.91:3.815)*k
 const blocks=Math.min(p.w*.327,2.66*k)
 const flank=p.tors.some(g=>g.z&&Math.abs(g.x-x)<16*k)
 for(const s of [-1,1]){
    const corner=at(yard,s*reach)
    y.cable(corner,at(Math.min(yard+5.261*k,h)),.037,col.cable)
    y.cable(corner,at(top-.142*k),.029,col.cable)
    if(!short){
      const tip=at(stretch+1.86*k,s*2.39*k)
      y.tube(at(stretch),tip,(l?.111:.063)*k,col.plate,6,.046*k)
      y.cable(tip,at(h-.13*k),.016)
      y.cable(tip,at(yard,s*reach*.596),.021)
    }
    y.tube(at(foot-.89*k),at(foot,blocks*s),.063*k,col.plate,6)
    y.tube(at(foot),at(foot,blocks*s),.061*k,col.bolt,5)
    const f=flank?.081:p.key==='Derfflinger'||p.key==='Lutzow'?.337:p.large?.469:.387
    for(const d of [-1,1]){
      const u=x+.023*p.h*d
      const a=[u,deck(p,u)+.047,p.w*f*s]
      y.cable(at(top-.492*k,shaft*s),a,.035,col.cable)
      if(!l)y.block(u,a[1]-.068,a[2],.38,.225,.156,col.bolt)
    }
    if(!l){
      for(let m=1;m<=(fore?4:3);m++){
        const z=reach*s*(.249+.174*m)
        y.tube(at(yard,z),at(yard-.256*k,z),.087*k,col.ring,6)
        y.cable(at(yard-.19*k,z),at(foot,s*blocks*(.41+m*.141)),.017,col.cable,.148*k)
      }
      for(let u=foot;u<top-2.067*k;u+=.421*k)
        y.tube(at(u,s*rad*.798),at(u,s*(rad+.249*k)),.027*k,tint(col.bolt,.84),4)
    }
 }
 if(i){
   const g=clothStation(p),end=[g.x,g.y,0]
   y.tube(at(g.y-5.36*k),end,.115*k,col.plate,6,.081*k)
   y.cable(at(Math.min(g.y+4.38*k,h-.211*k)),end,.029,col.cable)
 }
}