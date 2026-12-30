/**
 * SG31 16–42, 159–263, C diagrams 16–19. Ten-minute legs around the
 * course of advance. The log has lacunae (notably 11:40–12:00); the
 * alternating order is continued as an inference. Use a one-minute
 * tangent on both sides of the turn so the compiler rounds each corner.
 */
const hhmm=t=>Math.floor(t/60)*100+t%60
const knots=[...Array.from({length:27},(_,i)=>580+10*i),846]
const vec=(a,b,w)=>a.map((x,i)=>x+(b[i]-x)*w)
const put=(t,p)=>[hhmm(t),...p.map(x=>Number(x.toFixed(4)))]
// A compass order is not a zero-radius change of heading. Round the turn
// with a three- to four-minute circular arc. Radii are estimates in NM.
function circle(t,dt,x,y,initial,final,radius){
  const a=initial*Math.PI/180
  return Array.from({length:dt+1},(_,i)=>{
     const b=a+(final-initial)*Math.PI/180*i/dt
     return put(t+i,[x+radius*(Math.cos(a)-Math.cos(b)),y+radius*(Math.sin(b)-Math.sin(a))])
  })
}
const minutes=t=>Math.trunc(t/100)*60+t%100
// Long straight legs either side of a wheel should retain the logged
// advance. Avoid a spline knot-density artefact at the start of the arc.
function evenLegs(rows,lo,hi){
 const out=[]
 rows.forEach(([t,...p],i)=>{
    out.push([t,...p])
    if(!rows[i+1]||t<lo||t>=hi)return
    const [end,...q]=rows[i+1]
    const n=minutes(end)-minutes(t)
    if(n<=2)return
    for(let j=1;j<n;j++)out.push(put(minutes(t)+j,vec(p,q,j/n)))
 })
 return out
}
export function approach(name,marks){
 if(name==='hipper'){
    // C 22. British and German accounts do not give the same minute.
    const arc=circle(15*60+31,4,-10.05,3.14,317,490,.352)
    return [...marks.filter(a=>a[0]<1531),...arc,...marks.filter(a=>a[0]>1535)]
 }
 if(name!=='beatty'&&name!=='evan')return marks
 const start=marks.find(a=>a[0]===1330).slice(1)
 const end=marks.find(a=>a[0]===1406).slice(1)
 const steps=knots.slice(1).map((t,i)=>{
    const a=(88+(i%2?-22.5:22.5))*Math.PI/180
    const len=(t-knots[i])*19.5/60
    return [len*Math.sin(a),len*Math.cos(a)]
 })
 const pos=[[0,0]]
 for(const d of steps)pos.push(pos.at(-1).map((x,i)=>x+d[i]))
 const t0=knots.indexOf(810)
 const corrected=pos.map((p,i)=>{
    const q=p.map((x,k)=>x-pos[t0][k]+start[k])
    return q.map((x,k)=>x+Math.max(0,(knots[i]-810)/36)*(end[k]-start[k]-pos.at(-1)[k]+pos[t0][k]))
 })
 const out=marks.filter(a=>a[0]<940)
 const pre=corrected[0]
 out.push(put(570,[pre[0]-3.08,pre[1]-1.23]),put(579,[pre[0]-.31,pre[1]-.13]))
 // The fifth squadron is five miles NW on a compass bearing in
 // R38, then NNW (R236). Minor station errors are retained.
 for(let i=0;i<knots.length;i++){
   const t=knots[i],p=corrected[i]
   if(i!==0)out.push(put(t-1,vec(p,corrected[i-1],1/(t-knots[i-1]))))
   if(i===0||i===knots.length-1)out.push(put(t,p))
   if(i!==knots.length-1)out.push(put(t+1,vec(p,corrected[i+1],1/(knots[i+1]-t))))
 }
 const turn=name==='beatty'?circle(872,3,-35.10,-5.40,358,504,.315):circle(880,3,-36.45,-.04,358,504,.305)
 const body=[...out,...marks.filter(a=>a[0]>1406&&a[0]<turn[0][0]),...turn,...marks.filter(a=>a[0]>turn.at(-1)[0])]
 return evenLegs(body,1406,name==='beatty'?1452:1505)
}
// Head of II BCS left the independent station on the port bow to
// take station behind Tiger. G4, D160. Ordered and executed times differ.
export const joinBC2=[[1501,-25.5,-10.05],[1513,-21.4,-9.3],
 [1529,-17.93,-4.0],[1532,-17,-3.44],
 ...circle(15*60+35,4,-16.198,-3.09,77,260,.343),
 ...circle(15*60+40,4,-16.36,-3.83,259,78,-.342),
 [1546,-15.54,-4.25],[1548,-14.76,-4.05]]
// Seydlitz turns under the helm in the rear of Derfflinger (G8).
// The precise attack track and even the identity of the firing ship
// remain uncertain; the starboard hit is an independent constraint.
export const evasiveHelm=[[1651,2.36,-19.09],[1653,1.77,-18.86],
 [1655,1.12,-18.51],[1656,.80,-18.40],[1657,.47,-18.55],[1658,.18,-18.56],
 [1659,-.07,-18.30],[1701,-.45,-17.60],[1703,-.76,-16.88],[1706,-1.27,-15.78]]