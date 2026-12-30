import {$,ic,esc,idButton,flag,outLink}from './shared.mjs'
import {gmt}from '../sim/geo.mjs'
import {titleOf}from '../sim/campaign.mjs'
import {compareObservation}from '../sim/observations.mjs'
import './range-book.css'
const phases=[
 [0,'向南奔驶'],[16*3600+44*60,'向北奔驶'],[18*3600+12*60,'战列线展开'],
 [19*3600,'再度交火'],[20*3600,'暮色中的追击']
]
const phase=t=>phases.findLastIndex(([start])=>t>=start)
const km=x=>x===null?'—':(x/1000).toFixed(2)
const side=x=>x===null?'—':(x>=0?'右':'左')+Math.round(Math.abs(x))+'°'
const cleanTime=t=>gmt(t).replace(/:00$/,'')
const tint=(r)=>r.difference===null?'':Math.abs(r.difference)>2000?'noticeGap':''
const steps=(lo,hi,n)=>Array.from({length:n},(_,i)=>lo+i*(hi-lo)/(n-1))
// Isolated estimates thirty minutes apart have no continuous series.
// Three comparable bars put the two alternative ship identifications
// on the same kilometre axis as the converted reading, for each time.
function comparisons(obs){
 const scale=Math.ceil(Math.max(...obs.flatMap(o=>[o.model,o.metres,o.alternateModel]))/5000)*5
 const x=d=>88+547*d/1000/scale
 const keys=[['metres','original'],['model','estimate'],['alternateModel','alternate']]
 return `<div class="rangePlot rangeAlternatives"><div><span>原表折算</span><span>战列舰</span><span class="alternate">战列巡洋舰</span><em>千米</em></div>
 <svg viewBox="0 0 705 210" role="img" aria-label="两次观测下，原表与两类目标距离的对比。数值详见下表。">
 ${Array.from({length:1+scale/5},(_,i)=>`<path d="M${x(i*5000)} 8v170"/><text x="${x(i*5000)}" y="201" text-anchor="middle">${i*5}</text>`).join('')}
 ${obs.map((r,i)=>`<text x="72" y="${53+91*i}" text-anchor="end">${gmt(r.time).slice(0,5)}</text>
 ${keys.map(([k,c],j)=>`<g class="${c}" data-row="${i}" transform="translate(0 ${23+91*i+23*j})">
  <rect x="88" y="-5" height="10" width="${x(r[k])-88}"/><circle data-row="${i}" cx="${x(r[k])}" cy="0" r="4"/><text x="${x(r[k])+11}" y="5">${km(r[k])}</text>
 </g>`).join('')}`).join('')}
 </svg><output id="rangeHint">选择任一条形，定位原表对应读数</output></div>`
}


function graph(observations){
 if(observations.length===2&&observations.every(o=>o.alternate))return comparisons(observations)
 const times=observations.map(v=>v.time),start=Math.min(...times),stop=Math.max(...times)
 const alternate=observations.some(v=>v.alternate)
 const values=observations.flatMap(v=>[v.metres,v.model,v.alternateModel]).filter(v=>v!==null)
 if(stop===start||!values.length)return ''
 const lo=Math.floor(Math.min(...values)/2000)*2,hi=Math.ceil(Math.max(...values)/2000)*2
 const xx=t=>47+(t-start)/(stop-start)*620,yy=d=>18+(hi-d/1000)/Math.max(1,hi-lo)*130
 const paths=['metres','model',...(alternate?['alternateModel']:[])].map(k=>{
    const kind=k==='metres'?'original':k==='alternateModel'?'alternate':'estimate'
    let points='',line='',prev=null
    for(const [i,row]of observations.entries()){
      const t=row.time,v=row[k]
      if(v!==null){
        const x=xx(t).toFixed(2),y=yy(v).toFixed(2)
        if(prev&&prev[k]!==null&&row.object===prev.object&&row.target===prev.target&&t>=prev.time&&t-prev.time<=360)
           line+='M'+xx(prev.time).toFixed(2)+' '+yy(prev[k]).toFixed(2)+'L'+x+' '+y
        points+=`<circle data-row="${i}" cx="${x}" cy="${y}" r="${k==='metres'?3:2.2}"><title>${gmt(t)} GMT　${km(v)} km</title></circle>`
      }
      prev=row
    }
    return `<g class="${kind}"><path d="${line}"/>${points}</g>`
 }).reverse().join('')
 return `<div class="rangePlot"><div><span>原表折算</span><span>${alternate?'战列舰':'比对舰心距'}</span>${alternate?'<span class="alternate">战列巡洋舰</span>':''}<em>千米</em></div>
 <svg viewBox="0 0 705 177" role="img" aria-label="距离随时间变化，横轴为校时后 GMT，纵轴为千米。逐项读数见对照表。">
 ${steps(lo,Math.max(lo+1,hi),5).map(d=>`<path d="M47 ${yy(d*1000)}h620"/><text x="34" y="${yy(d*1000)+5}" text-anchor="end">${d}</text>`).join('')}
 ${steps(start,stop,5).map(t=>`<path d="M${xx(t)} 18v130"/><text x="${xx(t)}" y="171" text-anchor="middle">${gmt(t,stop-start<300)}</text>`).join('')}
 ${paths}</svg>
 <output id="rangeHint">点选图上的读数可在原表中定位</output></div>`
}
export function rangeLink(book,ship){
 if(book.app.command)return ''
 const list=book.db.ranges
 const chosen=list[ship]?ship:Object.keys(list).reduce((best,k)=>Math.min(...list[k].map(r=>Math.abs(r.time-book.sim.time)))<Math.min(...list[best].map(r=>Math.abs(r.time-book.sim.time)))?k:best,'tiger')
 if(ship&&!list[ship]&&Math.min(...list[chosen].map(r=>Math.abs(r.time-book.sim.time)))>300)return ''
 return idButton('ranges',ic('ChartNoAxesCombined',18)+' 原始炮表与复原距离　→',chosen,'linkButton')
}
export function rangeBook(book,ship,index=null){
 const {db,sim}=book
 if(book.app.command)return book.show('command')
 const pages=[...new Set(db.ranges[ship].map(r=>r.page))]
 const records=db.ranges[ship].map(v=>compareObservation(sim,v))
 const select=phases.map(([t,title],i)=>({title,i,rows:records.filter(r=>phase(r.time)===i)})).filter(p=>p.rows.length)
 const distance=p=>Math.min(...p.rows.map(r=>Math.abs(r.time-sim.time)))
 const now=select.find(p=>p.i===index)||select.reduce((p,q)=>distance(p)<=distance(q)?p:q)
 const rows=now.rows,s=sim.byId[ship]
 const detail=r=>`${gmt(r.time)}　${r.yards===null?'无读数':km(r.metres)+' km'} ／ ${r.target?titleOf(sim.byId[r.target])+' '+km(r.model)+' km':'未比对'}${r.alternate?' ／ '+titleOf(sim.byId[r.alternate])+' '+km(r.alternateModel)+' km':''}`
 const links=['D381',...pages,...({monarch:['D112','LHD','GE112'],revenge:['D85','GE129'],newzealand:['D160','D161'],princessroyal:['D151','D152','D389']}[ship]||[])].map(k=>outLink(db.sources[k][2],k)).join('')
 const row=(r,i)=>{
   const shift=r.offset?`<small>${r.offset>0?'+':'−'}${Math.abs(r.offset)/60} 分</small>`:''
   return `<tr data-row="${i}"><td>${idButton('locate','<time>'+gmt(r.time)+'</time> '+ic('Crosshair',13),ship+'|'+r.time)}${shift}</td>
   <td>${esc(r.clock)}<small>${outLink(db.sources[r.page][2],r.page)}</small></td>
   <td>${r.estimate?'约 ':''}${r.yards??'—'}<small>${r.train!=null?side(r.train):''}</small></td>
   <td class="measured">${km(r.metres)}</td><td class="restored">${km(r.model)}${r.alternate?'<small class="alternate">'+km(r.alternateModel)+'</small>':''}${r.train!=null?'<small>'+side(r.azimuth)+'</small>':''}</td>
   <td class="${tint(r)}">${r.difference>0?'+':''}${km(r.difference)}${r.alternate?'<small class="alternate">'+(r.alternateDifference>0?'+':'')+km(r.alternateDifference)+'</small>':''}</td>
   <td>${esc(r.object)}<small>${r.target?'比对 '+titleOf(sim.byId[r.target]):'未选比对舰'}</small>${r.alternate?'<small class="alternate">另比 '+titleOf(sim.byId[r.alternate])+'</small>':''}</td><td>${esc(r.note||'')}</td></tr>`
 }
 book.frame('炮术记录对读','31 May 1916　 /　Gunnery records',`<div class="rangeControls">
  <label>报告舰<select id="observer">${Object.keys(db.ranges).map(k=>`<option value="${k}" ${k===ship?'selected':''}>${titleOf(sim.byId[k])}</option>`).join('')}</select></label>
  <label>时段<select id="rangePeriod">${select.map(p=>`<option value="${p.i}" ${p.i===now.i?'selected':''}>${p.title} · ${cleanTime(Math.min(...p.rows.map(r=>r.time)))}–${cleanTime(Math.max(...p.rows.map(r=>r.time)))}</option>`).join('')}</select></label>
  ${idButton('inspect',flag(s.fleet)+titleOf(s)+'档案 '+ic('ChevronRight',15),ship,'toVessel')}
  <a download href="./data/range-observations.csv">${ic('ArrowDownToLine',15)} 全表 CSV</a></div>
  <div class="inside">
  <div class="rangeProfile">${graph(rows)}
   <div><h3>${now.title}<small>${rows.length} 条记录</small></h3>
    <p>英方记录含测距、火炮表尺与估计值。识别目标有分歧，右栏比对舰按战史和队形推定。差值为复原距离减原表折算值，超过 2 千米的偏差标为赭色。</p>
    <p>${ship==='monarch'?'转录的炮表未给距离。19 时 14 分的舰报记右舷 76 度，17,350 至 18,450 码，推测为国王级。对照同一方向与距离的吕措夫号，采用后者演示。':ship==='revenge'?'11 月补报 D382 由战后笔记整理，无方位，疑为皇帝级。这里用回转前队列的首舰和第四舰对照。早期战报 D85 判断为战巡，故另列一组。原表时刻未作修正。':ship==='newzealand'?'以初次交火和两次殉爆为锚点，早段钟时试减六分钟，向北奔驶后沿用原刊。':ship==='princessroyal'?'前传令站的钟点按上下行补全时、分。战斗报告另有时刻订正，见第 389 页。':'原时按午后钟点录入。依报告次序保留同时和倒序读数。'} 记录中的命中判断出自本舰，需与损伤报告互证。</p>
    <div class="logRefs">原卷 ${links}</div>
   </div>
  </div>
  <div class="logCaption">点选 GMT 时刻返回战场<span>距离以千米计　·　方位相对舰艏</span></div>
  <div class="rangeScroll"><table><thead><tr><th>GMT ↗</th><th>原时</th><th>原表 / 码</th><th>折算</th><th>复原</th><th>差值</th><th>原目标与比对舰</th><th>记录摘要</th></tr></thead>
  <tbody>${rows.map(row).join('')}</tbody></table></div>
  </div>`,'full','gunnery')
 const redraw=(id,p,field)=>{
   book.id=id;rangeBook(book,id,p);$(field).focus({preventScroll:true})
 }
 $('observer').onchange=e=>redraw(e.target.value,now.i,'observer')
 $('rangePeriod').onchange=e=>redraw(ship,+e.target.value,'rangePeriod')
 const plot=book.panel.querySelector('.rangePlot')
 if(!plot)return
 const table=book.panel.querySelector('tbody')
 let lit=[]
 function light(node){
   const i=node.closest('[data-row]')?.dataset.row
   if(i==null)return
   for(const e of lit)e.classList.remove('lit')
   lit=book.panel.querySelectorAll('[data-row="'+i+'"]')
   for(const e of lit)e.classList.add('lit')
   $('rangeHint').textContent=detail(rows[+i])
 }
 for(const part of [plot,table]){
    part.onpointerover=e=>light(e.target)
    part.onfocusin=e=>light(e.target)
 }
 plot.onclick=e=>{
    const i=e.target.closest('[data-row]')?.dataset.row
    if(i!=null){
       const tr=table.rows[+i]
       tr.scrollIntoView({block:'center',behavior:'smooth'})
       tr.querySelector('button').focus({preventScroll:true})
    }
 }
}
