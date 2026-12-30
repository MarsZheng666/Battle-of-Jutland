import {rearguard}from './rearguard.mjs'
import {turnNorth}from './daybreak.mjs'
// Distances in sea miles, time in minutes. The reference charts C 31–33,
// 35–39 and 43 are RELATIVE diagrams. British orders from SG31 use magnetic
// courses, corrected here by ~13°15′ W. Source, phase and offset are editable.
import {clamp,smooth,mix,DEG,NM}from '../src/sim/geo.mjs'
const at=n=>Math.floor(n/100)*60+n%100
const add=([x,y],u,v)=>[x+u,y+v]
const blend=([x,y],[u,v],w)=>[mix(x,u,w),mix(y,v,w)]
const phase=(a,b,t)=>smooth(at(a),at(b),t)
const fwd=(r,m)=>[m*Math.sin(r*DEG),m*Math.cos(r*DEG)]
// Ease only over the two ends of a course change, not the entire transit.
function progress(x,length,k){
 if(x<0)return 0
 if(x>length)return 1
 if(x<k)return x*x/(2*k*(length-k))
 if(x>length-k)return 1-(length-x)**2/(2*k*(length-k))
 return (x-k*.5)/(length-k)
}
export function britishDeployment(grand,cromarty,t,i){
 const d=i>>2,slot=i%4
 const depart=t-slot*.928,ld=t-i*.913
 const side=2.5-d
 let six=add(grand(depart),side*.548,side*.86)
 if(d<2&&t<at(1200)){
   const coast=add(cromarty(depart),(.5-d)*.42,(.5-d)*.75)
   six=blend(coast,six,phase(700,1200,t))
 }
 if(t<at(1815))return six
 // Division leaders converge on the wake of the deployed port column.
 // During the approach the van continues ESE. The starboard wing wheels
 // towards the port flank as shown in C 32, then falls in by succession.
 const nightLead=at(2101)
 const lead=u=>{const shrink=1-phase(1940,2050,u);return add(grand(u),1.37*shrink,2.15*shrink)}
 const p=lead(ld)
 const start=at(1815)+1.17+.35*d
 const join=progress(depart-start,3.17*d+2,1.31)
 let day=d?blend(six,p,join):p
 // 18.55: division leaders turn together (736), their followers in
 // succession. The rear closes more slowly than in a single long wake.
 const swing=phase(1855,1908,depart)*(1-phase(1918,1939,depart))*d
 day=add(day,-.2*swing,-.123*swing)
 if(t<nightLead)return day
 // Signal 978 turns each division, 1003 calls for 3 columns, west to east
 // King George V, Iron Duke and Colossus. Their centre lines are a mile apart.
 const lag=depart-nightLead,now=grand(depart),ahead=166.75
 const pivot=grand(nightLead),former=lead(nightLead-4*d*.913)
 const bent=add(now,former[0]-pivot[0],former[1]-pivot[1])
 const form=progress(depart-at(2117),d>=4?50:40,5.2)
 const leader=grand(depart-(d%2)*3.7),ab=fwd(ahead-90,d>>1)
 let column=add(leader,...ab)
 if(d===5){
   // Burney struggled to keep 17 kn. His 6th Division fell out of station
   // and stayed with Marlborough until she was detached in the early hours.
   const drop=(3.19+2.75*phase(2150,2600,t))*(1-.53*phase(2655,3045,t))
   column=add(column,...fwd(ahead+180,drop))
 }
 let ship=blend(bent,column,form)
 // Keep the three columns until the search turn next morning.
 if(t>=at(2630)&&d<5)return turnNorth(grand,t,d,slot,ship)
 return blend(day,ship,smooth(-.3,2.1,lag))
}
export function fifthAtNight(grand,t,o,old){
 if(t<=at(2100))return old
 const local=t-(o===3?2:o)*.995
 // Barham turns out of line in search of Burney near 22.00 (C 43).
 const off=fwd(76.75,1.98+.81*phase(2150,2213,local))
 const lag=9.5+3.3*phase(2200,2250,local)
 const head=grand(local-lag)
 const late=add(head,...off)
 const search=phase(2156,2205,local)*(1-phase(2206,2224,local))
 const goal=add(late,search*.76,search*1.43)
 return blend(old,goal,progress(local-at(2100),64,3.5)*(1-phase(2618,2704,local)))
}
// Constant-arclength offsets for the R1 and pre-deployment German battle line.
// The location at the PREVIOUS station's time on the same curve is solved by
// distance, including intervals when speed changes appreciably.
export function lagged(curve,tt,k,m){
 if(!k||!m)return curve(tt)
 const target=m*k/NM
 const p=curve(tt)
 let last=p,t=tt,dist=0,ds=0,q
 while(t>tt-Math.max(12,k*6.4)&&dist<target){
    t-=.45;q=curve(t);ds=Math.hypot(q[0]-last[0],q[1]-last[1]);dist+=ds
    last=q
 }
 return dist<target?curve(tt-k*1.08):curve(t+.45*(dist-target)/(ds||1))
}
const pivot=at(1833),turn=2.82,second=at(1855),third=at(1917)
const a0=[-3.1,-1.21],a1=[-5.84,-4.52]
const a2=[-1.67,-3.34]
function move(v,r,d){return add(v,...fwd(r,d))}
function circle(pos,bearing,age,R=.227,side=1){
 const a=Math.PI*clamp(age/turn)
 return move(move(pos,bearing,Math.sin(a)*R),bearing+side*90,(1-Math.cos(a))*R)
}
function transit(p0,p1,u,span,dir0,dir1,v0,v1){
 const a=clamp(u/span),s=a*a*(3-2*a)
 const x=blend(p0,p1,s)
 return move(move(x,dir0,v0*span*a*(1-a)**2),dir1,-v1*span*a*a*(1-a))
}
// G15–16, G19–20 and G23–25. The old ships still had a more
// northerly course. Westfalen began the countermarch out of sequence.
// Their own six arcs appear on G15. The time offset is interpolated.
function secondSquadron(t,j){
 const first=pivot+.433
 const p0=move([-6.428,-5.933],19,-.268*j)
 if(t<first)return move(p0,19,.241*(t-first))
 if(t<first+turn)return circle(p0,19,t-first,.209)
 const e0=circle(p0,19,turn,.209)
 const p1=move([-9.51,-6.535],79,-.257*j)
 if(t<second)return transit(e0,p1,t-first-turn,second-first-turn,199,274,.225,.255)
 if(t<second+turn)return circle(p1,274,t-second,.223)
 const e1=circle(p1,274,turn,.223)
 const p2=move([-6.22,-5.11],73,-.268*j)
 if(t<third)return transit(e1,p2,t-second-turn,third-second-turn,94,73,.245,.237)
 if(t<third+turn)return circle(p2,73,t-third,.209)
 return move(circle(p2,73,turn,.209),253,(t-third-turn)*.267)
}
export function reversal(t,i){
 if(i>=16)return secondSquadron(t,i-16)
 const gap=i*.27+Math.floor(i/4)*.075
 const start=move(a0,34,-gap)
 if(t<pivot)return move(start,34,.262*(t-pivot))
 if(t<pivot+turn)return circle(start,34,t-pivot)
 const e0=circle(start,34,turn)
 const again=move(a1,74,-gap)
 if(t<second)return transit(e0,again,t-pivot-turn,second-pivot-turn,214,254,.237,.269)
 if(t<second+turn)return circle(again,254,t-second)
 const e1=circle(again,254,turn)
 const final=move(a2,76,-gap)
 const start3=third-(i===2?.37:i===8?.329:0)
 if(t<start3)return transit(e1,final,t-second-turn,start3-second-turn,74,82,.269,.23)
 // GE126–127 and G24–26, 33. Scheer's flagship is the exception
 // to his starboard order. Give her the other side of the water.
 if(i===7&&t<third+turn)return circle(final,82,t-third,.227,-1)
 if(t<start3+turn)return circle(final,82,t-start3)
 const e2=circle(final,82,turn)
 const z=move(e2,262,(t-third-turn)*.267+(third-start3)*.267*(1-phase(1920,1930,t)))
 if(i===7)return move(z,352,.908*(1-phase(1920,1936,t)))
 return z
}
// GE52. On reception of the B109 report Hannover took up the rear
// station. Start of manoeuvre, passing side and clearances inferred.
export function germanDeployment(scheer,elbe,night,t,index,mauve){
 const i=index<19?index:index===19?21:index-1
 if(t<at(1501)&&i!==index){
   const earlier=germanColumn(scheer,elbe,night,t,index,mauve)
   if(t<=at(1429))return earlier
   const later=germanColumn(scheer,elbe,night,t,i,mauve)
   const place=blend(earlier,later,phase(1435,1455,t))
   return i===21?move(place,234,.253*phase(1429,1435,t)*(1-phase(1455,1501,t))):place
 }
 return rearguard(night,t,i,germanColumn(scheer,elbe,night,t,i,mauve))
}
function germanColumn(scheer,elbe,night,t,i,mauve){
 const old=i>=16,lead=t-i*1.09
 const deploy=t>at(1512)&&t<at(1815)
 const spacing=700-200*phase(1611,1623,t)
 let p=scheer(lead)
 if(deploy)p=blend(p,lagged(scheer,t,i,spacing),phase(1512,1531,t)*(1-phase(1750,1815,t)))
 p=add(p,0,2.58*phase(1645,1815,lead))
 if(t>=pivot-31)p=t>pivot?reversal(t,i):blend(p,reversal(t,i),smooth(pivot-31,pivot-3,t))
 if(old&&t<at(1115))p=blend(add(elbe(t-(i-16)*1.2),0,-.3),p,phase(730,1115,t))
 // In daylight Markgraf followed Grosser Kurfürst, Kronprinz was
 // fourth. Compare the files G24 and G33. The relative times during
 // re-forming (including Kaiserin/Prinzregent) are interpolated.
 const slot=[0,1,3,2,4,6,5,7][i]??i
 const k=old?i:15-slot
 if(old&&t>=at(1919)&&t<at(2250)){
   const trail=mauve(t-(21-i)*.963)
   // GE145, 148–149 & G30–31. Hannover leads the approach on a
   // southwesterly course. Eight points ordered to starboard, together.
   // Until the counterturn the division keeps its original station order.
   const angle=2+36*phase(2023,2036,t)-35*phase(2036,2059,t)-14*phase(2058,2118,t)-12*phase(2134,2157,t)
   const late=move(mauve(t),angle,(21-i)*.268)
   p=blend(p,blend(trail,late,phase(2000,2019,t)),phase(1919,1934,t))
   // GE161–162 vs G33. Rejoin in succession. An earlier order
   // does not imply six simultaneous turns on to Koenig's wake.
   const lead=t+(21-i)*1.12
   p=blend(p,mauve(lead),phase(2200,2203,t))
   p=blend(p,night(t-k*1.12),phase(2212,2246,lead))
 }else if(t>=at(1919)){
   let ordered=night(t-k*(1.12-.193*(1-phase(1944,1959,t))))
   // GE148. As the van checked, the ships astern closed up behind it.
   // Keep separation even at the slowest point. A time offset alone
   // would cause each following ship to run into the one ahead.
   if(t>at(1950)&&t<at(2157)){
      const pitch=473-73*phase(1954,2025,t)+147*phase(2034,2115,t)
      const follow=lagged(night,t,k,pitch)
      ordered=blend(ordered,follow,phase(1950,2015,t)*(1-phase(2118,2157,t)))
   }
   if(slot!==i){
      const beyond=phase(1920,1934,t)
      // Only interpolate position in the re-forming file. A separate
      // transverse displacement keeps the ships on independent courses.
      p=move(p,256,(slot-i)*.269*beyond)
   }
   p=blend(p,ordered,phase(1920,1958,t))
 }
 if(i<7&&t>at(1911)&&t<at(1946)){
   const slip=phase(1917,1925,t)*(1-phase(1930,1946,t))
   const straggle=phase(1918,1924,t)*(1-phase(1934,1943,t))
   if(i===0)p=move(p,61,.216*slip)
   if(i===1)p=move(p,166,.163*straggle)
   if(i===2)p=move(p,166,.309*straggle)
   if(i===3)p=move(p,346,.067*straggle)
   if(i===5)p=move(p,346,.177*phase(1920,1926,t)*(1-phase(1930,1946,t)))
   if(i===6)p=move(p,166,.138*slip+.095*phase(1912,1917,t)*(1-phase(1917,1922,t)))
 }
 // H2001, 03:08 GMT. For the common change of course apply the
 // same displacement to all divisions, not the time lag of the file.
 if(t>=at(2708)){
   const h=phase(2708,2716,t)*(1-phase(2731,2848,t))
   p=add(p,-.72*h,-.998*h)
 }
 return p
}
