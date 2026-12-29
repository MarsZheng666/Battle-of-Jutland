import {readTracks,sample}from './tracks.mjs'
import {weather,seakeeping}from './weather.mjs'
import {Combat,battery,elevate}from './combat.mjs'
import {arc,bearing,clamp,lastWhere,mix,range,smooth,DEG} from './geo.mjs'
import {planFor}from '../../data/plans.mjs'

export function damageState(s,t,q={}){
 const i=lastWhere(s.damage,'time',t),d=s.damage[i],loss=s.loss
 q.disabled=[];q.damage=d;q.fires=[];q.sinking=false;q.lost=false;q.visible=true;q.charred=0
 q.trim=0;q.list=0;q.sink=0;q.split=0;q.fracture=0;q.gap=0;q.severity=0;q.cap=0
 for(let j=0;j<=i;j++){
    const a=s.damage[j],age=t-a.time,k=smooth(0,a.duration,age)
    q.disabled.push(...a.disabled);q.severity=Math.max(q.severity,a.power)
    if(age<a.duration*1.25)q.fires.push(a)
    if(a.kind==='flood'||a.kind==='disable'||a.kind==='abandon'){
       const factor=a.kind==='abandon'?.056:a.kind==='disable'?.008:.016
       const u=smooth(0,Math.min(2400,a.duration*3.5),age)
       q.trim-=a.at*factor*u
       q.list+=u*(a.ship==='marlborough'?.106:.036)
       q.sink+=s.spec.draught*u*(a.kind==='abandon'?.34:.102)
    }
    if(a.ship==='lutzow'&&a.kind==='flood'){
       const seq=smooth(0,7.4*3600,age)
       q.trim-=seq*.039;q.sink+=seq*1.27
    }
    if(a.ship==='seydlitz'&&a.kind==='flood'){
       const seq=smooth(0,13*3600,age)
       q.trim-=seq*.026;q.sink+=seq*1.38
    }
    if(a.kind==='steer')q.list+=Math.sin(age*.0228)*.064*(1-smooth(0,590,age))
    if(['fire','turret','lost'].includes(a.kind))q.charred=Math.max(q.charred,a.power*smooth(0,4,age))
 }
 if(loss&&t>=loss.time){
    const age=t-loss.time,u=clamp(age/loss.duration),v=smooth(.06,.94,u),H=s.spec.length
    q.sinking=true;q.progress=u
    switch(loss.style){
    case 'split':{
       q.fracture=0
       const a=smooth(.032,.73,u),decay=smooth(1900,3400,age)
       // Invincible's two ends remained visible. Keep the halves standing clear of shallow water.
       q.split=a*(.81+.57*a)
       q.sink=a*49+decay*80
       q.gap=a*(7+u*6);q.list=-.052-v*.14
       q.lost=age>loss.duration;q.visible=age<3400
       break
    }
    case 'double':
       q.fracture=-.63;q.split=.44*smooth(.117,.76,u);q.gap=12*smooth(.17,.8,u)
       q.trim=.161*smooth(0,.331,u)-.29*smooth(.33,.88,u)
       q.list=.38*smooth(.09,.77,u)
       q.sink+=11*smooth(0,.5,u)+smooth(.435,1,u)*89
       break
    case 'forward':
       q.fracture=.345;q.split=.611*smooth(.084,.61,u);q.gap=9*smooth(.071,.83,u)
       q.trim-=.487*smooth(.035,.92,u);q.list-=.64*smooth(.05,.9,u)
       q.sink+=v*22+smooth(.521,.97,u)*H*.51
       break
    case 'magazine':case 'chain':
       q.fracture=loss.at*.64;q.gap=smooth(.03,.75,u)*15
       q.split=smooth(.141,.9,u)*.71;q.list=-.54*v
       q.sink+=H*(.1*v+.55*smooth(.3,.99,u))
       break
    case 'capsize':
       q.list+=smooth(.03,.8,u)*2.81;q.trim+=.09*v
       q.sink+=v*5+smooth(.51,.995,u)*37
       break
    case 'bow':
       q.fracture=.67;q.split=-.53*v;q.trim-=.31*v
       q.list=-.36*v;q.sink+=smooth(.24,.99,u)*.66*H
       break
    case 'scuttle':
       q.trim-=.21*v;q.list+=.56*v
       q.sink+=.106*H*v+.26*H*smooth(.51,.97,u)
       break
    default:
       q.trim-=loss.at*.53*v;q.list+=v*(loss.style==='gunfire'?1.28:1.8);q.sink+=.071*H*v+.27*H*smooth(.62,.98,u)
    }
    if(loss.style!=='split'){q.lost=age>=loss.duration;q.visible=!q.lost}
 }else q.progress=0
 return q
}
export class Campaign{
 constructor(data,positions,photos={}){
   this.db=data;this.tracks=readTracks(positions,data.ships)
   this.byId=Object.create(null)
   this.ships=data.ships.map((rec,serial)=>{
      const spec=data.classes[rec.class],plan=planFor(spec,rec),unit=data.units[rec.unit]
      const damage=data.damage.filter(d=>d.ship===rec.id)
      const loss=damage.find(d=>d.kind==='lost')
      const ship={...rec,serial,spec,plan,formation:unit,photo:photos[rec.id],track:this.tracks[rec.id],damage,loss,lossAt:loss?.time??Infinity,
        windows:data.gunfire.filter(w=>w.from===rec.id),salvos:[],gun:battery(spec),state:{serial}}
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
      if(!ship.loss||t<ship.lossAt+3600)seakeeping(ship,q,t,this.weather)
      else q.heave=q.roll=q.pitch=0
      damageState(ship,t,q)
      q.salvo=q.visible&&!q.sinking?this.combat.target(ship,t):null
      q.window=ship.windows.find(w=>w.start<=t&&w.end>=t)
      q.target=q.window?this.byId[q.window.to]:null
    }
    this.active=this.combat.active(this.time)
    this.torpedoes=this.combat.torpedoes.filter(a=>this.time>=a.start&&this.time<=a.finish)
    return this
 }
 status(s){
    const q=s.state
    if(q.lost)return '已沉没'
    if(q.sinking)return s.id==='warrior'?'已弃舰':'正在沉没'
    if(q.damage)return q.damage.desc
    return q.target?'正在交战':q.speed<.35?'停泊':'航行中'
 }
}
export const roles={BB:'战列舰',BC:'战列巡洋舰',CA:'装甲巡洋舰',CL:'轻巡洋舰',PD:'前无畏舰',DD:'驱逐舰',TB:'鱼雷艇',DL:'驱逐领舰',ML:'布雷舰',AV:'水上飞机母舰'}
export const nations={GB:'英国皇家海军',DE:'德国公海舰队'}
export const titleOf=s=>s.cn+(/\d$/.test(s.cn)?'':'号')
export const nativeName=s=>(s.fleet==='GB'?'HMS ':'SMS ')+s.name