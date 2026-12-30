import {bearing,arc,lastWhere,smooth}from './geo.mjs'

// Mount-specific emission times drive the viewing direction. Framing the
// entire take on the firing bearing prevents a pan through 180 degrees each
// time a gun fires. Two batteries may be engaging separate targets.
export function bearingOfFire(ship,t,cue){
   const list=ship.salvos
   if(!list.length||!Number.isFinite(cue.in))return null
   const i=lastWhere(list,'time',t)
   const a=list[i],b=list[i+1]
   const prior=a&&a.stars.at(-1).start+2.2>=cue.in
   const next=b&&b.time<cue.out+.25
   if(!prior&&!next)return null
   const direct=q=>bearing(ship.state,q.to.state)
   const pair=q=>q&&(q===a?list[i-1]:list[i+2])
   const d=q=>{
      const v=direct(q),adjacent=pair(q)
      const close=other=>other&&other.to!==q.to&&Math.abs(other.time-q.time)<.74
      const other=[adjacent,q===a?b:a].find(close)
      return other?{heading:v+arc(direct(other)-v)*.5,shot:q,pair:other}:{heading:v,shot:q}
   }
   if(!next)return d(a)
   if(!prior)return d(b)
   const x=a.stars.at(-1).start,y=b.time
   const start=d(a),end=d(b)
   const spread=y-x
   const k=spread<=.45?0:smooth(x+Math.min(.58,spread*.18),y-Math.min(.87,spread*.23),t)
   const guide=k<.5?start:end
   guide.heading=start.heading+arc(end.heading-start.heading)*k
   return guide
}