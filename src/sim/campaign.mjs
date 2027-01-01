import {witnessesFor,witnessState,witnessStatus,flak}from './witnesses.mjs'
import {computeBarrier}from './barrier.mjs'
import {damageState}from './damage.mjs'
export {damageState}
import {readTracks,sample}from './tracks.mjs'
import {weather,seakeeping}from './weather.mjs'
import {Combat,battery}from './combat.mjs'
import {clamp,lastWhere,smooth,mix} from './geo.mjs'
import {planFor}from '../../data/plans.mjs'

export class Campaign{
 constructor(data,positions,photos={}){
   this.db=data;this.tracks=readTracks(positions,data.ships)
   this.byId=Object.create(null)
   this.ships=data.ships.map((rec,serial)=>{
      const spec=data.classes[rec.class],plan=planFor(spec,rec),unit=data.units[rec.unit]
      const damage=data.damage.filter(d=>d.ship===rec.id)
      const loss=damage.find(d=>d.kind==='lost')
      const ship={...rec,serial,spec,plan,formation:unit,photo:photos[rec.id],track:this.tracks[rec.id],damage,loss,lossAt:loss?.time??Infinity,
        windows:data.gunfire.filter(w=>w.from===rec.id),salvos:[],gun:battery(spec,rec),state:{serial}}
      this.byId[rec.id]=ship
      return ship
   })
   this.barrier=computeBarrier(this.byId[data.operationM.ship],data.operationM)
   const time=this.byId.ostfriesland.damage.find(d=>d.kind==='flood').time
   this.oldMine=this.at('ostfriesland',time,{time})
   this.visitors=witnessesFor(this)
   this.flak=flak(this)
   this.combat=new Combat(data,this.byId)
   this.actors=this.ships.concat(this.visitors)
 }
 event(t){return this.db.chron[Math.max(0,lastWhere(this.db.chron,'time',t))]}
 at(id,t,out={}){return sample(this.tracks[id],t,out)}
 seek(t,focus){
    this.time=clamp(t,this.db.start,this.db.end)
    const event=this.event(this.time)
    this.now=event;this.chapter=this.db.chapters[event.chapter]
    const s=this.byId[focus||event.ship]
    const {x,z}=sample(s.track,this.time,{})
    this.weather=weather(this.time,x,z)
    for(const ship of this.ships){
      const q=ship.state
      sample(ship.track,this.time,q)
      if(!ship.loss||ship.loss.style==='adrift'||t<ship.lossAt+3600)seakeeping(ship,q,t,this.weather)
      else q.heave=q.roll=q.pitch=q.heel=0
      damageState(ship,t,q)
      q.salvo=q.visible&&!q.sinking&&!q.adrift?this.combat.target(ship,t):null
      q.window=q.sinking||q.adrift||q.lost?null:ship.windows.find(w=>w.start<=t&&w.end>=t)
      // Two batteries can engage different targets. Show the target of
      // the actual volley, including the moments after a discharge.
      const gun=q.salvo?.window
      if(q.window&&gun&&gun.start<=t&&gun.end>=t)q.window=gun
      q.target=q.window?this.byId[q.window.to]:null
    }
    for(const a of this.visitors)witnessState(a,this.time,this.weather)
    if(s.airship&&s.state.visible){
      this.weather.visibility=5600+884*Math.sin(t/91)-2900*smooth(101760,102850,t)
      this.weather.scud=.22+.71*smooth(101780,102940,t)
    }else if(s.air&&s.state.visible){
      // D266. The observer describes 1–4 miles, briefly 7–10 at the sighting.
      const high=smooth(90,245,s.state.altitude)
      const breakInMist=smooth(54962,55101,t)*(1-smooth(55208,55398,t))
      const rangeKm=5.3+Math.sin(t/67)*1.52+Math.sin(t/37)*.42
      this.weather.visibility=mix(this.weather.visibility,mix(rangeKm,16,breakInMist)*1000,high)
      this.weather.scud=high*(1-breakInMist*.66)
    }
    this.laid=1+lastWhere(this.barrier.drops,'time',this.time)
    this.active=this.combat.active(this.time)
    this.torpedoes=this.combat.torpedoes.filter(a=>this.time>=a.start&&this.time<=a.finish)
    return this
 }
 status(s){
    if(s.visitor)return witnessStatus(s,this.time)
    const q=s.state
    if(q.lost)return '已沉没'
    if(q.adrift)return '已弃舰'
    if(q.sinking)return '正在沉没'
    if(s.id===this.db.operationM.ship){
       const {start,end,count}=this.db.operationM
       if(this.time>=start&&this.time<=end)return '布雷中 · '+this.laid+' / '+count+' 枚'
       if(this.time>end)return '已布雷 '+count+' 枚 · 返航'
    }
    if(q.damage){
       const stop=s.damage.filter(d=>d.recover&&d.time<=this.time)
       if(stop.length){
          if(q.disabled.length)return q.disabled.map(n=>n.endsWith('炮')?n:n+' 炮塔').join('、')+' 暂停射击'
          return q.damage===stop.at(-1)?'曾暂停射击，复射时点为推演':q.damage.desc
       }
       return q.damage.desc
    }
    return q.target?'正在交战':q.speed<.35?'停泊':'航行中'
 }
}
export const roles={ZR:'硬式飞艇',MS:'中立商船',FP:'水上飞机',BB:'战列舰',BC:'战列巡洋舰',CA:'装甲巡洋舰',CL:'轻巡洋舰',PD:'前无畏舰',DD:'驱逐舰',TB:'鱼雷艇',DL:'驱逐领舰',ML:'布雷舰',AV:'水上飞机母舰'}
export const nations={DK:'丹麦',GB:'英国皇家海军',DE:'德国公海舰队'}
export const titleOf=s=>s.visitor?s.cn:s.cn+(/\d$/.test(s.cn)?'':'号')
export const nativeName=s=>s.visitor?s.name:(s.fleet==='GB'?'HMS ':'SMS ')+s.name
