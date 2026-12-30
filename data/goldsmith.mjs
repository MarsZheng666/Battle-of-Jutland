// From the evening screen to the accidental column led by Lydiard.
// Corbett, GE182–183, G35 and the separate British reports do not
// agree on the hour. Use a window around the British midnight reports.
// The order within groups and the plotted refuelling routes are estimates.
const file=['lydiard','liberty','landrail','morris','laurel','unity',
 'nerissa','termagant','nicator','narborough','pelican','petard','turbulent']
export function fitNinth({curve,add,patch,minute,smoothAt,beatty}){
 const early=curve([
   [2020,-10,-23.15],[2045,-9.16,-26.77],[2107,-5.86,-31.82],[2130,-2.69,-37.56],
   [2200,-1.176,-45.037],[2230,.56,-53.74],[2300,2.081,-61.925],
   [2335,3.913,-69.846],[2345,4.836,-71.49],[2400,6.78,-71.706],
   [2415,8.773,-70.941],[2422,10.03,-71.379],[2426,10.515,-72.428],
   [2428,10.135,-73.131],[2431,9.063,-74.172],[2437,6.977,-76.217],
   [2448,3.03,-79.978],[2458,-.052,-83.104],[2512,-5.477,-85.93],
   [2520,-8.358,-86.595],[2530,-11.372,-85.526],[2630,-25.493,-80.422],
   [2730,-39.528,-75.607],[2830,-53.272,-70.731],[2935,-66.27,-66.25],
   [2950,-65.847,-65.142],[3000,-62.711,-64.439],[3030,-52.972,-62.697],
   [3120,-36.69,-59.243],[3128,-34.593,-58.826],[3130,-34.303,-58.451],[3132,-34.74,-58.003],
   [3140,-37.742,-57.851],[3300,-69.693,-58.226],[3500,-119.98,-55.63],[3730,-182.86,-50.535],[3900,-217.29,-49.906]
 ])
 const destroyed=curve([
    [2428,10.197,-71.438],[2433,10.598,-72.654],[2435,10.008,-73.322],
    [2436,9.612,-73.618],[2437,9.369,-73.876],[2438,9.515,-74.049],[2439,9.75,-74.241],[2440,10,-74.43]
 ])
 const outside=curve([
    [2150,-.453,-40.191],[2215,-1.473,-47.819],[2230,-6.238,-47.839],[2300,-16.822,-46.341],
    [2400,-38.379,-44.02],[2600,-81.237,-41.92],[2800,-123.61,-43.09],[3000,-165.173,-43.35],
    [3200,-207.44,-43.788],[3400,-247.63,-46.554],[3600,-278.99,-52.833],[3715,-289.9,-56.7]
 ])
 const south=curve([
   [2910,-61.057,-68.4],[2935,-66.86,-66.812],[2950,-62.16,-69.25],[3040,-44.965,-78.878],
   [3130,-26.85,-85.471],[3220,-9.305,-86.162],[3325,10.372,-70.874],
   [3350,15.79,-62.82],[3410,13.846,-55.551],[3455,8.734,-38.681]
 ])
 return (s,t,p)=>{
   const {id}=s
   if(t<minute(2010))return p
   if(id==='moorsom'){
     const first=patch(t,p,add(early(t-1.9),.115,.1),2010,2113)
     return patch(t,first,outside(t),2152,2215)
   }
   const i=file.indexOf(id)
   if(i<0)return p
   const k=t-i*.522
   const a=early(k)
   if(t<minute(2428)){
      if(i<=4)return patch(t,p,a,2010,2128)
      if(i===5)return patch(t,p,a,2339,2413)
      return patch(t,p,a,2304,2354)
   }
   // Petard clears the bow. Turbulent, last in line, is caught to port.
   if(i===12)return patch(t,a,destroyed(t),2428,2435)
   if(i===11&&t<minute(2510)){
      const clear=smoothAt(2431,2436,t)*(1-smoothAt(2441,2502,t))
      return add(a,-.089*clear,.052*clear)
   }
   if(i===5)return patch(t,a,p,2455,2625)
   if(id==='laurel'){
     const b=smoothAt(2815,2821,t),u=(t-minute(2815))/60
     return add(a,(-22.86*u-49.43-a[0])*b,(2.08*u-72.21-a[1])*b)
   }
   if(i===8||i===11){
     const b=smoothAt(3012,3036,t),u=(t-minute(3015))/60
     return add(a,(-20.8*u-56.109-a[0])*b,(1.875*u-63.201-a[1]+(i-8)*.132)*b)
   }
   if([6,9,10].includes(i)){
     const j=id==='narborough'?0:id==='pelican'?1:2
     const escort=add(beatty(t-1.02-j*.531),1.25+j*.275,-1.126)
     const q=patch(t,a,south(t-j*.662),2931,2950)
     return patch(t,q,escort,3348,3411)
   }
   return a
 }
}
