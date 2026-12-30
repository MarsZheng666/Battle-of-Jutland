// The ends of Invincible stayed above the surface beyond its loss.
export const stillVisible=(ship,t)=>!ship.loss||ship.loss.style==='adrift'||t<ship.lossAt+(ship.loss.style==='split'?3400:ship.loss.duration)
import {clamp,lastWhere,smooth}from './geo.mjs'
import {contacts}from '../../data/contacts.mjs'
const heel=new Map(contacts.filter(c=>c.heel).map(c=>[c.a,c]))
import {emitsHeat,secondBlast}from './destruction.mjs'
export function damageState(s,t,q={}){
 const i=lastWhere(s.damage,'time',t),d=s.damage[i],loss=s.loss
 q.adrift=false;q.blast=0;q.foregone=0;q.stern=0;q.water=0;q.deadMachinery=false
 q.disabled=[];q.damage=d;q.fires=[];q.sinking=false;q.lost=false;q.visible=true;q.charred=0
 q.trim=0;q.list=0;q.sink=0;q.sections=null;q.split=0;q.fracture=0;q.gap=0;q.severity=0;q.cap=0
 // GE172 reports a brief 5–10 degree starboard list during contact.
 const ram=heel.get(s.id)
 if(ram)q.list+=ram.heel*smooth(-9,-1,t-ram.time)*(1-smooth(1,11,t-ram.time))
 for(let j=0;j<=i;j++){
    const a=s.damage[j],age=t-a.time,k=smooth(0,a.duration,age)
    if(!a.recover||t<a.recover)q.disabled.push(...a.disabled)
    q.severity=Math.max(q.severity,a.power)
    if(age<a.duration&&emitsHeat(a))q.fires.push(a)
    if(a.kind==='disable'||a.kind==='lost'||a.kind==='abandon')q.deadMachinery=true
    if(a.kind==='repair'&&a.style==='steam')q.deadMachinery=false
    if(a.style==='cut')q.stern=smooth(0,3,age)
    if(a.style==='foregone'){
       q.foregone=smooth(0,a.duration,age)
       q.trim+=.034*smooth(0,56,age)
       q.list-=.074*q.foregone
    }
    if(a.style==='blast')q.blast=smooth(.08,1.79,age)
    if(a.kind==='collision'){
       if(a.ship==='elbing'){
          const seep=smooth(0,1170,age)
          q.deadMachinery=true
          q.trim+=.013*seep;q.list+=.095*seep;q.sink+=1.61*seep
       }else if(a.ship==='sparrowhawk'&&a.style==='contact'){
          q.deadMachinery=true
          const seep=smooth(0,1220,age)
          q.trim-=.018*seep;q.list+=.13*seep;q.sink+=.68*seep
       }else if(a.ship==='spitfire'||a.ship==='broke'){
          q.trim-=.011*smooth(0,452,age)
          q.sink+=.18*smooth(0,452,age)
       }
    }
    if(a.kind==='flood'||a.kind==='disable'||a.kind==='abandon'){
       const factor=a.kind==='abandon'?.056:a.kind==='disable'?.008:.016
       const u=smooth(0,Math.min(a.style==='rescue'?1800:2400,a.duration*3.5),age)
       q.trim-=a.at*factor*u
       q.list+=u*(a.ship==='marlborough'?.122:.036)
       if(a.ship==='malaya')q.list+=.034*smooth(0,1500,age)
       q.sink+=s.spec.draught*u*(a.kind==='abandon'?.34:.102)
    }
    if(a.ship==='vondertann'&&a.style==='waterline'){
       const progress=smooth(0,490,age)
       q.trim+=progress*.0042;q.sink+=progress*.204
    }
    if(a.ship==='lutzow'&&a.kind==='flood'){
       const seq=smooth(0,7.4*3600,age)
       q.trim-=seq*.039;q.sink+=seq*1.27
    }
    if(a.ship==='seydlitz'&&a.kind==='flood'){
       const seq=smooth(0,13*3600,age)
       // GE209, approx. 13 m forward vs 9.3 m nominal draught.
       // This models trim relative to a level waterline, not displaced tonnes.
       q.trim-=seq*.009;q.sink+=seq*.661
       q.list-=seq*.067
    }
    if(a.style==='ballast'){
       q.trim+=.0084*k;q.sink+=.304*k
    }
    if(a.kind==='steer')q.list+=Math.sin(age*.0228)*.064*(1-smooth(0,590,age))
    if(['fire','turret','lost'].includes(a.kind))q.charred=Math.max(q.charred,a.power*smooth(0,4,age))
 }
 if(loss&&t>=loss.time){
    const age=t-loss.time,u=clamp(age/loss.duration),v=smooth(.06,.94,u),H=s.spec.length
    if(loss.style==='adrift'){
       // The wreck confirms the loss, but there is no observed sinking time.
       q.adrift=true;q.progress=0
       q.list+=.104*v;q.trim+=.006*v;q.sink+=v*1.16
       return q
    }
    q.sinking=true;q.progress=u
    switch(loss.style){
    case 'break':
       // S35. Hull fracture at impact, no attributed magazine event.
       q.fracture=loss.at;q.gap=3.1*smooth(.018,.64,u)
       q.split=.614*smooth(.012,.789,u)
       q.list=-.424*v;q.trim=.048*smooth(.226,.854,u)
       // Heave below the undisturbed waterplane as both halves lose
       // buoyancy near the opening. Keep the outboard ends supported.
       q.sink+=H*(.407*Math.sin(q.split)+.024*smooth(.0,.41,u)+.34*smooth(.44,1,u))
       break
    case 'split':{
       q.fracture=0
       const a=smooth(.032,.73,u),decay=smooth(1900,3400,age)
       // Invincible's two ends remained visible. Keep the halves standing clear of shallow water.
       q.split=a*(.81+.57*a)
       q.sink=a*49+decay*80
       q.gap=a*(7+u*6);q.list=-.052-v*.14
       q.lost=age>loss.duration;q.visible=stillVisible(s,t)
       break
    }
    case 'double':
       q.fracture=-.63;q.split=.94*smooth(1,37,age);q.gap=4*smooth(.24,19,age)
       q.trim=.043*smooth(0,secondBlast,age)-.22*smooth(secondBlast,136,age)
       q.list=.064*smooth(0,secondBlast,age)+.31*smooth(secondBlast,120,age)
       q.sink+=3.9*smooth(0,secondBlast,age)+7.4*smooth(secondBlast,87,age)+smooth(.435,1,u)*89
       break
    case 'forward':
       // GE64, D150, D155, C diagram 25. From New Zealand's side of
       // the smoke the stern is still visible and the screws are turning.
       // The moments and attitude of each motion are a reconstruction.
       q.fracture=.106
       q.split=-.581*smooth(.93,22,age)
       q.gap=4.93*smooth(1.31,19,age)
       {
          const rise=smooth(2.13,34,age)
          const pitch=-.196*rise-.10*smooth(.76,.99,u)
          q.sections={
             bow:-H*.172*Math.sin(-q.split)-54*smooth(1.5,32,age),
             pitch,roll:.251*rise+.24*smooth(.4,.91,u),
             stern:-H*.252*Math.sin(-pitch)-2.5*rise-3.27*smooth(.38,.886,u)-64*smooth(.844,1,u)
          }
       }
       break
    case 'magazine':
       if(s.id==='pommern'){
          // GE191: the forward part founders first. Hannover's observers
          // see a separate stern capsize, rudder and screws uppermost.
          // Exact inclinations, fracture station and timing are illustrative.
          const overturn=smooth(11,34,age),lift=smooth(6,28,age)
          q.fracture=.042;q.gap=5.2*smooth(2.13,15,age)+4.2*lift
          q.split=.389*smooth(2.06,21,age)
          const pitch=-.198*lift-.178*smooth(26,50,age)
          q.sections={
             roll:-3.08*overturn,pitch,
             stern:-.49*H*.521*Math.sin(-pitch)-1.29*lift-50*smooth(32,58,age),
             bow:-.49*H*.479*Math.sin(q.split)-67*smooth(4,30,age)
          }
          break
       }
       // Other overlapping main-magazine shocks, with neither half
       // known to have remained afloat inverted.
    case 'chain':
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
