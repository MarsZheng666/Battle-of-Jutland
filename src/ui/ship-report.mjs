import {expenditureAt,sideCalibre}from '../sim/expenditure.mjs'
import {gunPose}from '../sim/fire-control.mjs'
import {nativeName,titleOf}from '../sim/campaign.mjs'
import {DEG,arc,range,bearing,days,gmt,compass}from '../sim/geo.mjs'
import {sternGear}from '../../data/stern-gear.mjs'
import {people}from '../../data/people.mjs'
import {esc,flag,dir,ic,idButton,outLink}from './shared.mjs'

const number=n=>n.toLocaleString('en-US')
const heading=a=>Math.abs(a)<.5?'正前':Math.abs(a)>179.5?'正后':(a<0?'左':'右')+Math.abs(a).toFixed(0)+'°'
const shortInfo=(items)=>'<dl class="facts">'+items.filter(Boolean).map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')+'</dl>'
const ident=(s,subject=true)=>subject?idButton('inspect',flag(s.fleet)+esc(titleOf(s))+ic('ChevronRight',13),s.id,'otherShip'):esc(titleOf(s))

export function sections(locked){
 const rows=locked?[['current','战位'],['career','舰历'],['design','舰型'],['bibliography','出处']]:
     [['current','战位'],['career','舰历'],['design','舰型'],['battery','火控'],['service','战斗'],['bibliography','出处']]
 return `<div role="navigation" class="folio" aria-label="舰艇档案分节">${rows.map(([n,t],j)=>`<button data-act="folio" data-key="${n}" aria-current="${j===0}">${t}</button>`).join('')}</div>`
}
export function shipyard(s,db){
 const b=s.build
 if(!b)return ''
 const power=b.hp.map(number).join('–')
 const hp=b.unit==='ihp'?'指示马力':b.unit==='shp'?'轴马力':'马力'
 const system=b.transcription?'舰表功率':s.fleet==='DE'?'表列输出':'表列功率'
 const gear=sternGear(s.plan)
 const rudderName=gear.layout==='tandem'?'中线前后双舵':'左右并列双舵'
 const facts=shortInfo([
    ['承造厂',esc(b.yardCN)+`<small lang="en">${esc(b.yard)}</small>`],
    ['下水',b.launched],
    b.finished&&['完工',b.finished],
    ['主机',esc(b.machinery)],
    ['推进轴系',s.plan.shafts+' 轴'+(gear.diameter?' · '+gear.blades+' 叶桨，直径 '+gear.diameter.toFixed(2)+' 米':'')],
    gear.ref&&['操舵复原',rudderName+(gear.ref==='RBR'?'（按同期通例）':'')+'<small>舵轴站位与叶形为推演</small>'],
    power&&[system,power+' '+(b.transcription?'hp':hp)],
    b.reach&&['续航资料',b.reach[1]+' 节时 '+number(b.reach[0])+' 海里']
 ])
 const extra=s.id==='engadine'?'列民船时期动力，改装后的实际输出待核。':s.fleet==='GB'?'功率沿用分类表口径，单舰实载和试航数据可有差别。':
    b.transcription?'原表对往复式主机也使用轴马力缩写，暂保留数值，不判定测量方式。':
    b.hp.length===2?'功率区间涵盖同一设计系列，未确认本艇的精确试航值。':'德国资料所列输出可能是试航成绩，与额定功率口径不同。'
 return `<section><h3>建造与动力<small>${b.compare?'有异文':b.parallel?'两表日期一致':'据舰表'}</small></h3>${facts}
    <small>${power?extra:'尚未核实功率。'}${b.reach?'续航受载重、燃料、航速和海况影响。':''}</small>
    ${b.compare?`<p class="shipVariant">${b.alternate?'原表 '+b.alternate+'。':''}${esc(b.decision)}</p>`:''}
    <div class="yardRefs">${gear.ref&&db.sources[gear.ref]?outLink(db.sources[gear.ref][2],'桨舵考证'):''}${outLink(db.sources[b.source][2],'建造资料')}${b.powerSource?outLink(db.sources[b.powerSource][2],'动力资料'):''}
       ${b.compare?outLink(db.sources[b.compare][2],'日期校勘'):''}${b.parallel?outLink(b.parallel,'纪念项目资料卡'):''}</div></section>`
}
export function liveSummary(sim,s,t){
 const q=s.state,m=q.target
 if(q.lost||q.adrift||q.sinking)return ''
 const current=m?[['交战目标',ident(m)],['相对方位',heading(arc(bearing(q,m.state)-q.bearing)/DEG)+'　'+(range(q,m.state)/1000).toFixed(2)+' km']]:[]
 if(m?.air)current.push(['目标高度与斜距',Math.round(m.state.altitude)+' m · '+(Math.hypot(range(q,m.state),m.state.altitude)/1000).toFixed(2)+' km'])
 const arriving=sim.active.filter(v=>v.to===s&&v.stars.some(p=>p.start<=t&&p.time>t))
 const inbounds=[...new Set(arriving.map(v=>v.from))]
 const running=sim.torpedoes.filter(v=>v.from===s.id)
 const emitted=s.salvos.flatMap(v=>v.stars.filter(p=>p.start<=t&&p.time>t))
 if(!current.length&&!inbounds.length&&!running.length&&!emitted.length)return ''
 return `<div class="contactBox">
   ${shortInfo([...current,
     inbounds.length&&['飞来炮弹',inbounds.map(i=>ident(i)).join(' ')],
     emitted.length&&['本舰在空炮弹',emitted.length+' 发'],
     running.length&&['已发在航鱼雷',running.length+' 枚']])}
   <small>依当前演示的射线与弹道推算。</small>
 </div>`
}
export function commander(s,locked=false){
 const list=Object.entries(people).filter(([k,r])=>s.formation.command.includes(r[1])||(k==='罗珀'&&s.unit==='D1'))
 const names=list.map(([k])=>locked?k:idButton('officer',k+ic('ChevronRight',12),k,'nameLink')).join(' ')
 return names+(names?'<small>'+esc(s.formation.command)+'</small>':esc(s.formation.command))
}
export function sisterShips(s,sim,locked){
 const sisters=sim.ships.filter(other=>other!==s&&other.class===s.class)
 if(!sisters.length)return ''
 return `<details class="sisters"><summary>同级参战舰　${sisters.length} 艘</summary><div>${sisters.map(t=>ident(t)).join('')}</div></details>`
}

const tally=(v,k)=>v?.[k]??'—'
function roundBook(sim,s,t){
 const a=s.ammo,f=s.figures,aux=s.mounts.filter(gun=>gun.arm&&gun.part.secondary)
 if(!a&&!f&&!aux.length)return ''
 const now=expenditureAt(s,t),total=expenditureAt(s),side=sideCalibre(s)
 const title=k=>k==='main'?'主炮':k==='secondary'?'副炮':'鱼雷'
 const keys=['main',...(side?['secondary']:[]),...(a?.tubes!=null||total.tubes?['tubes']:[])]
 const head=`<thead><tr><th scope="col">武备</th>${a?'<th scope="col">报告</th>':''}${f?'<th scope="col">藤本表</th>':''}<th scope="col">演示</th><th scope="col">已发</th></tr></thead>`
 const rows=keys.map(k=>`<tr><th scope="row">${title(k)}</th>${a?`<td>${tally(a,k)}</td>`:''}${f?`<td>${tally(f,k)}</td>`:''}<td>${total[k]}</td><td>${now[k]}</td></tr>`).join('')
 const linked=[...new Set([a?.refs[0],a?.refs[1],f?.source].filter(Boolean))]
 const label=k=>k==='FJ51'||k==='FJ52'?'藤本原表':k.startsWith('D')?'海军部第 '+k.slice(1)+' 页':k
 const refs=linked.map(k=>outLink(sim.db.sources[k][2],label(k))).join('')
 const coords=aux.map(g=>{
    const v=g.part,q=gunPose(s,v,t),done=now.byMount[v.name]||0,n=total.byMount[v.name]||0
    const stale=s.state.lost||s.state.adrift||s.state.sinking
    return `<tr><th scope="row">${esc(v.name)}</th><td>${v.z>0?'右舷':'左舷'}</td><td>${stale?'—':heading(arc(q.angle)/DEG)}</td><td>${done} / ${n}</td></tr>`
 }).join('')
 const coverage=f?.source==='FJ52'&&s.spec.calibre===305?'藤本表 30.5 厘米炮分舰合计 2,445，原表小计 2,424，相差 21 发。':''
 const info=[a?.note,f?.note,coverage].filter(Boolean)
 return `<div class="roundBook"><h4>用弹对照<small>${days(t)} ${gmt(t)} GMT</small></h4>
   <div class="mountScroll"><table class="ammoTable" aria-label="逐舰用弹与本展对照">${head}<tbody>${rows}</tbody></table></div>
   <small>炮弹按发、鱼雷按枚。${a?'报告取所列英方资料。':''}${f?'藤本表为战后汇编。':''}横线表示未列数值。演示列为全程复原数，已发列统计至当前时刻。演示中的 0 只表示未编排此项。</small>
   ${info.length?`<p class="shipVariant">${info.map(esc).join(' ')}</p>`:''}
   <div class="yardRefs">${refs}${f?'<a download href="./data/ammunition.csv">对照表 CSV</a>':''}</div>
   ${aux.length?`<details class="secondaryBook"><summary>副炮火控 · ${side} mm　${aux.length} 处</summary>
    <small>${s.sideGun.velocity} m/s　演示射程 ${(s.sideGun.range/1000).toFixed(2)} km　${s.sideGun.source?outLink(sim.db.sources[s.sideGun.source][2],'射表参考'):''}</small>
    <div class="mountScroll"><table class="ammoTable"><thead><tr><th>炮位</th><th>所在舷</th><th>相对方向</th><th>已发 / 全程</th></tr></thead><tbody>${coords}</tbody></table></div>
    <small>按模型中可独立转动的副炮归纳。各炮位的发射次序为推演。</small></details>`:''}
  </div>`
}
export function gunnery(sim,s,t){
 const gun=s.gun,q=s.state
 const data=[['演示初速',number(gun.velocity)+' m/s'],['仰角上限',gun.max+'°'],['演示射程',(gun.range/1000).toFixed(2)+' km']]
 const rows=s.plan.tors.map(g=>{
    const a=gunPose(s,g,t),d=q.disabled
    const set=s.mountByName[g.name]?.shots||[]
    const latest=set.findLast(o=>o.time<=t)
    const status=q.lost?'已沉没':q.adrift?'弃舰':q.sinking?'停止射击':d.includes(g.name)?'停用':d.includes(g.name+'右炮')?'右炮停用':d.includes(g.name+'左炮')?'左炮停用':
      latest&&latest.time>t-2.53?'刚开火':s.damage.some(x=>x.manual===g.name&&x.time<=t)?'曾转手动':'—'
    const pose=q.lost||q.adrift||q.sinking
    return `<tr><th scope="row">${esc(g.name)}<small>×${g.barrels}</small></th><td>${pose?'—':heading(arc(a.angle)/DEG)}</td><td>${pose?'—':(a.tilt/DEG).toFixed(1)+'°'}</td><td>${pose?'—':dir(q.bearing+a.angle)}</td><td>${status}</td></tr>`
 }).join('')
 const timeline=s.salvos.filter(g=>g.stars.length&&g.time<=t)
 const near=timeline.at(-1),after=s.salvos.find(g=>g.time>t)
 const target=n=>`<div>${days(n.time)} ${gmt(n.time)}　${titleOf(n.to)} · ${n.calibre} mm</div>`
 const pivot=n=>idButton('locate',target(n)+ic('ChevronRight',14),s.id+'|'+n.time,'jump')
 return `<section data-chapter="battery"><h3>主炮火控<small>${gmt(t)} GMT　·　推演</small></h3>
    ${shortInfo(data)}<small>${gun.source?outLink(sim.db.sources[gun.source][2],'射表参考 · '+gun.source):'同类火炮代表值。'} 实际射程还受炮架、弹种及火控条件约束。</small>
    <div class="mountScroll"><table class="mountTable"><thead><tr><th>炮位</th><th>相对方向</th><th>仰角</th><th>真方位</th><th>状态</th></tr></thead><tbody>${rows}</tbody></table></div>
    <small>左右以舰艏为准，不计波浪引起的瞬时倾斜。字母与标尺图对应。横线表示当前没有显示故障或射击提示。</small>
    ${roundBook(sim,s,t)}
    ${near||after?`<h4>最近的射击演示</h4>${near?pivot(near):''}${after?pivot(after):''}`:''}
  </section>`
}
