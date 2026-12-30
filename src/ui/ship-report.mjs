import {gunPose}from '../sim/fire-control.mjs'
import {nativeName,titleOf}from '../sim/campaign.mjs'
import {DEG,arc,range,bearing,days,gmt,compass}from '../sim/geo.mjs'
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
 const facts=shortInfo([
    ['承造厂',esc(b.yardCN)+`<small lang="en">${esc(b.yard)}</small>`],
    ['下水',b.launched],
    b.finished&&['完工',b.finished],
    ['主机',esc(b.machinery)],
    power&&[system,power+' '+(b.transcription?'hp':hp)],
    b.reach&&['续航资料',b.reach[1]+' 节时 '+number(b.reach[0])+' 海里']
 ])
 const extra=s.id==='engadine'?'列民船时期动力，改装后的实际输出待核。':s.fleet==='GB'?'功率沿用分类表口径，单舰实载和试航数据可有差别。':
    b.transcription?'原表对往复式主机也使用轴马力缩写，暂保留数值，不判定测量方式。':
    b.hp.length===2?'功率区间涵盖同一设计系列，未确认本艇的精确试航值。':'德国资料所列输出可能是试航成绩，与额定功率口径不同。'
 return `<section><h3>建造与动力<small>${b.compare?'有异文':b.parallel?'两表日期一致':'据舰表'}</small></h3>${facts}
    <small>${power?extra:'尚未核实功率。'}${b.reach?'续航受载重、燃料、航速和海况影响。':''}</small>
    ${b.compare?`<p class="shipVariant">${b.alternate?'原表 '+b.alternate+'。':''}${esc(b.decision)}</p>`:''}
    <div class="yardRefs">${outLink(db.sources[b.source][2],'建造资料')}${b.powerSource?outLink(db.sources[b.powerSource][2],'动力资料'):''}
       ${b.compare?outLink(db.sources[b.compare][2],'日期校勘'):''}${b.parallel?outLink(b.parallel,'纪念项目资料卡'):''}</div></section>`
}
export function liveSummary(sim,s,t){
 const q=s.state,m=q.target
 if(q.lost||q.adrift||q.sinking)return ''
 const current=m?[['交战目标',ident(m)],['相对方位',heading(arc(bearing(q,m.state)-q.bearing)/DEG)+'　'+(range(q,m.state)/1000).toFixed(2)+' km']]:[]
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
export function gunnery(sim,s,t){
 const gun=s.gun,q=s.state
 const data=[['演示初速',number(gun.velocity)+' m/s'],['仰角上限',gun.max+'°'],['演示射程',(gun.range/1000).toFixed(2)+' km']]
 const rows=s.plan.tors.map(g=>{
    const a=gunPose(s,g,t),d=q.disabled
    const set=s.mountByName[g.name]?.shots||[]
    const latest=set.findLast(o=>o.time<=t)
    const status=q.lost?'已沉没':q.adrift?'弃舰':q.sinking?'停止射击':d.includes(g.name)?'停用':d.includes(g.name+'右炮')?'右炮停用':d.includes(g.name+'左炮')?'左炮停用':
      latest&&latest.time>t-2.53?'刚开火':'—'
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
    ${near||after?`<h4>最近的射击演示</h4>${near?pivot(near):''}${after?pivot(after):''}`:''}
  </section>`
}
