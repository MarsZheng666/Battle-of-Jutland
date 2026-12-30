import {damageState}from './damage.mjs'
export {damageState}
import {readTracks,sample}from './tracks.mjs'
import {weather,seakeeping}from './weather.mjs'
import {Combat,battery}from './combat.mjs'
import {clamp,lastWhere} from './geo.mjs'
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
   this.combat=new Combat(data,this.byId)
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
      else q.heave=q.roll=q.pitch=0
      damageState(ship,t,q)
      q.salvo=q.visible&&!q.sinking&&!q.adrift?this.combat.target(ship,t):null
      q.window=q.sinking||q.adrift||q.lost?null:ship.windows.find(w=>w.start<=t&&w.end>=t)
      q.target=q.window?this.byId[q.window.to]:null
    }
    this.active=this.combat.active(this.time)
    this.torpedoes=this.combat.torpedoes.filter(a=>this.time>=a.start&&this.time<=a.finish)
    return this
 }
 status(s){
    const q=s.state
    if(q.lost)return '已沉没'
    if(q.adrift)return '已弃舰'
    if(q.sinking)return '正在沉没'
    if(q.damage){
       const stop=s.damage.filter(d=>d.recover&&d.time<=this.time)
       if(stop.length){
          if(q.disabled.length)return q.disabled.join('、')+' 炮塔暂停射击'
          return '曾遭炮击，复射时间为推演'
       }
       return q.damage.desc
    }
    return q.target?'正在交战':q.speed<.35?'停泊':'航行中'
 }
}
export const roles={BB:'战列舰',BC:'战列巡洋舰',CA:'装甲巡洋舰',CL:'轻巡洋舰',PD:'前无畏舰',DD:'驱逐舰',TB:'鱼雷艇',DL:'驱逐领舰',ML:'布雷舰',AV:'水上飞机母舰'}
export const nations={GB:'英国皇家海军',DE:'德国公海舰队'}
export const titleOf=s=>s.cn+(/\d$/.test(s.cn)?'':'号')
export const nativeName=s=>(s.fleet==='GB'?'HMS ':'SMS ')+s.name