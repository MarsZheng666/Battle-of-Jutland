import {ammunitionKeys}from '../sim/expenditure.mjs'
import {wingNote}from '../../data/wing-decks.mjs'
import {commander,shipyard,sisterShips,liveSummary,gunnery,sections}from './ship-report.mjs'
import {people}from '../../data/people.mjs'
import {annotated,mentions}from './mentions.mjs'
import {rangeBook,rangeLink}from './range-book.mjs'
import {sightSources,sightNote}from '../../data/optics.mjs'
import {silhouette}from '../../data/model-notes.mjs'
import {ranks}from '../../data/colours.mjs'
import {sourceKeys}from '../../data/outfit.mjs'
import {$,ic,esc,idButton,flag,dir,outLink,profile,chapterNo}from './shared.mjs'
import {days,gmt,positionText,range,compass}from '../sim/geo.mjs'
import {nations,roles,nativeName,titleOf}from '../sim/campaign.mjs'
import {Stand}from '../scene/stand.mjs'
import {namesFor}from '../../data/names-index.mjs'
import {historyFor}from '../../data/roles.mjs'

function fold(str){
 return str.normalize('NFD').replace(/[\u0300-\u036f·.,\s“”'’\-－]/g,'').replaceAll('ß','ss').toLowerCase()
}
function duration(u){
 const m=Math.floor(u/60)
 return (m>=60?Math.floor(m/60)+' 小时 ':'')+(m%60?m%60+' 分钟':'')
}
function refList(db,keys){
 return '<div class="cites">'+[...new Set(keys)].map(k=>{
    const row=db.sources[k]
    if(!row)throw Error('Invalid source '+k)
    const [author,title,url,desc]=row
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><small>${k}</small><span><b>${esc(title)}</b><em>${esc(author)}</em><p>${esc(desc)}</p></span>${ic('ArrowUpRight',16)}</a>`
 }).join('')+'</div>'
}
function cells(list){
 return `<dl class="facts">${list.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`
}
const groupClass=s=>s.visitor?roles[s.spec.type]:esc(s.spec.cn)+'级'+roles[s.spec.type]
const chapterTag=t=>`<time>${days(t)}　${gmt(t,false)} GMT</time>`
const eventButton=(e,name=e.title)=>idButton('event','<time>'+gmt(e.time,false)+'</time> '+esc(name)+ic('ChevronRight',15),e.id,'jump')
const jumpAt=(t,name,s,entry,desc)=>idButton('locate','<time>'+gmt(t,false)+'</time><span>'+esc(name)+
 (entry?'<small>'+esc(desc??entry.note??'')+'　'+entry.refs.join(' · ')+'</small>':'')+'</span>'+ic('Crosshair',15),s.id+'|'+t,'jump')
const citeKeys=(s,sim,chosen)=>{
 const keys=new Set(['C',s.fleet==='GB'?'D':'S','B','O'])
 if(['BC','BB','PD'].includes(s.spec.type))keys.add(s.fleet==='GB'?'T':'K')
 if(s.fleet==='DE'){
   for(const k of [s.plan.large?'GN':'GA','FDE','GPA','GPF','D149','D267'])keys.add(k)
 }else{keys.add('FGB');if(s.plan.large||s.plan.med)keys.add('HA11')}
 if(s.spec.type==='PD')for(const k of [s.id==='hessen'?'GN7':'GN6',s.id==='hessen'?'GN26':'GN22','PD46','NDE17','GE148','GE149'])keys.add(k)
   for(const k of sightSources[s.spec.key]||[])keys.add(k)
 if(s.spec.key==='QE')for(const k of ['WMS','WHS'])keys.add(k)
 if(s.id==='malaya'){keys.add('MALF');keys.add('FMA')}
 if(ranks[s.id])keys.add(['FRA','FRV','FRR'][ranks[s.id]-3]||'FRD')
 for(const k of chosen.split(' '))keys.add(k)
 if(s.build){keys.add(s.build.source);if(s.build.powerSource)keys.add(s.build.powerSource);if(s.build.compare)keys.add(s.build.compare)}
 if(s.later)for(const k of s.later.refs)keys.add(k)
 if(s.sideGun?.source)keys.add(s.sideGun.source)
 for(const k of ammunitionKeys(s))keys.add(k)
 if(s.gun.source)keys.add(s.gun.source)
 if(s.sideGun?.source)keys.add(s.sideGun.source)
 if(s.plan.boatGun){keys.add(s.plan.boatGun);keys.add('WWDECK')}
 if(s.id==='spitfire'){keys.add('SPI41');keys.add('SPIB')}
 for(const key of sourceKeys[s.spec.key]||[])keys.add(key)
 for(const a of s.damage.concat(s.windows,sim.combat.torpedoes.filter(v=>v.from===s.id||v.to===s.id)))for(const k of a.refs)keys.add(k)
 return [...keys]
}
export class Archive{
 constructor(app){
   this.app=app;this.sim=app.sim;this.db=app.sim.db
   this.type='';this.stack=[];this.filter={fleet:'all',type:'all',q:'',unit:'all',outcome:'all'}
   this.panel=$('sheet')
   this.searchIndex=new Map(this.sim.actors.map(s=>[s.id,fold([s.visitor?s.sub:namesFor(s),nativeName(s),titleOf(s),s.class,s.spec.cn,s.formation.title,s.formation.command,s.captain,s.build?.yard,s.build?.yardCN,s.build?.launched,roles[s.spec.type],s.unit,s.id].join(' '))]))
   this.panel.addEventListener('input',e=>{
      const n=e.target,field=n.dataset.filter
      if(field){
        this.filter[field]=n.value
        if(field==='fleet'){this.filter.unit='all';$('filterUnit').value='all'}
        this.populate()
      }
   })
 }
 frame(title,subtitle,inner,mode='side',kind=''){
   const box=this.panel
   box.className=mode
   box.hidden=false;box.setAttribute('aria-labelledby','sheetTitle')
   box.innerHTML=`<div class="paper ${kind}" role="document"><div class="sheetTop">
   ${this.stack.length?`<button class="ib" data-act="backSheet" title="返回上一页" aria-label="返回上一页">${ic('ArrowLeft',21)}</button>`:''}
   <div><h2 id="sheetTitle">${title}</h2><small>${subtitle}</small></div>
   <button id="dismiss" class="ib" data-act="close" aria-label="关闭面板" title="关闭（Esc）">${ic('X',21)}</button>
   </div>${inner}</div>`
   $('dismiss').focus({preventScroll:true})
 }
 get scroll(){
    const grid=this.panel.querySelector('.shipGrid')
    return grid&&getComputedStyle(grid).display==='flex'?grid:this.panel.querySelector('.inside,.roster,.rightText')
 }
 folio(key){
    const panel=this.scroll,nav=this.panel.querySelector('.folio')
    if(!nav||!panel)return
    const item=panel.querySelector('[data-chapter="'+key+'"]')
    if(!item)return
    panel.scrollTop+=item.getBoundingClientRect().top-panel.getBoundingClientRect().top-nav.offsetHeight-14
    this.syncFolio()
 }
 syncFolio(){
    const panel=this.scroll,nav=this.panel.querySelector('.folio')
    if(!nav||!panel)return
    const y=panel.getBoundingClientRect().top+nav.offsetHeight+22
    let active='current'
    for(const item of panel.querySelectorAll('[data-chapter]')){
       if(item.getBoundingClientRect().top<=y)active=item.dataset.chapter
    }
    if(panel.scrollHeight<=panel.scrollTop+panel.clientHeight+1)active='bibliography'
    for(const b of nav.children)b.setAttribute('aria-current',String(b.dataset.key===active))
 }
 show(type,id,fromBack=false){
    // A time seek and an inspection can run within the same frame.
    // Materialise the new state before taking the archive snapshot.
    if(this.sim.time!==this.app.t)this.sim.seek(this.app.t,this.app.director.focus||this.sim.event(this.app.t).ship)
    const before=!!this.type
    if(!before){
       this.lastActive=document.activeElement
       this.restore=this.app.running
       this.app.play(false)
       this.app.popup('');this.app.hideHover()
       this.app.director.keys.clear()
    }else if(!fromBack){
       if(type!==this.type||id!==this.id)this.stack.push({type:this.type,id:this.id,y:this.scroll?.scrollTop||0})
    }
    this.stand?.hide()
    this.type=type;this.id=id
    if(this.app.command&&(['history','ranges','officer'].includes(type)||(type==='subject'&&this.sim.byId[id]?.visitor))){
       this.frame('指挥官视角','时点限制',`<div class="inside"><h2>完整战史包含后续事件</h2>
       <p>当前海图与战报只显示指挥官当时可能掌握的情报。完整资料会披露双方舰位和战役结局。</p>
       <div class="actionsSmall">${idButton('fullHistory','退出指挥官视角并查阅',type+'|'+(id||''),'primary')}${idButton('close','留在当前视角','','secondary')}</div></div>`,'side','evidence')
       return
    }
    if(type==='archive')this.list()
    else if(type==='subject')this.inspect(this.sim.byId[id])
    else if(type==='notes')this.notes()
    else if(type==='officer')this.officer(id)
    else if(type==='command')this.intelligence()
    else if(type==='ranges')rangeBook(this,id)
    else if(type==='history')this.history(id||'method')
    else if(type==='photo')this.photo(this.sim.byId[id])
    else if(type==='guide')this.guide()
    else throw Error('Unknown sheet '+type)
 }
 close(play=this.restore){
    if(!this.type)return
    this.stand?.hide()
    this.panel.hidden=true;this.panel.replaceChildren()
    this.type=null;this.id=null;this.stack=[]
    this.lastActive?.focus?.({preventScroll:true})
    this.app.play(play)
 }
 back(){
    const entry=this.stack.pop()
    if(!entry)return this.close()
    this.show(entry.type,entry.id,true)
    if(this.scroll)this.scroll.scrollTop=entry.y
 }
 list(){
   if(this.app.command&&['lost','survive'].includes(this.filter.outcome))this.filter.outcome='all'
   const {q,fleet,type,unit,outcome}=this.filter
   const pick=(id,v,items,label)=>`<select aria-label="${label}" id="filter${id[0].toUpperCase()+id.slice(1)}" data-filter="${id}"><option value="all">${label}</option>${Object.entries(items).map(([k,t])=>`<option value="${k}" ${v===k?'selected':''}>${esc(t)}</option>`).join('')}</select>`
   this.frame('舰艇档案','Fleet register　/　250 vessels',`<div class="filters">
     <label>${ic('Search',17)}<input type="search" placeholder="舰名、舰长、编队或船厂" data-filter="q" autocomplete="off" spellcheck="false" value="${esc(q)}" aria-label="搜索舰艇"></label>
     ${pick('fleet',fleet,nations,'所属国家')}${pick('type',type,roles,'所有舰种')}
     ${pick('unit',unit,Object.fromEntries(Object.values(this.db.units).map(a=>[a.unit,(a.fleet==='GB'?'英 · ':'德 · ')+a.title])),'全部编队')}
     ${pick('outcome',outcome,this.app.command?{photo:'有本舰影像'}:{lost:'本役损失',survive:'本役幸存',photo:'有本舰影像'},'筛选记录')}
     ${idButton('resetFilter','重置')}
   </div>
   <div class="tableHead"><strong id="count"></strong><span>舰名与原文</span><span>舰级与舰种</span><span>编队</span><span>当前状态</span><span></span></div>
   <div class="roster" aria-label="舰艇清单"></div>
   <div class="sheetBottom"><span>${chapterTag(this.sim.time)} · 已暂停</span><span>英方 151 艘　/　德方 99 艘</span><span>现场附录　${idButton('inspect','商船','fjord','linkButton')}　${idButton('inspect','水上飞机','short184','linkButton')}　${idButton('inspect','飞艇','l11','linkButton')}</span></div>`,'full','catalogue')
   this.populate()
 }
 enemy(s){return this.app.command&&this.app.command.fleet!==s.fleet}
 populate(){
    const {fleet,type,unit,q,outcome}=this.filter
    const hits=this.sim.actors.filter(s=>{
       if(s.visitor&&(!q&&fleet!=='DK'&&!['MS','FP','ZR'].includes(type)||outcome!=='all'))return false
       return (fleet==='all'||s.fleet===fleet)&&(type==='all'||s.spec.type===type)&&(unit==='all'||s.unit===unit)&&
          (outcome==='all'||(outcome==='photo'?!!s.photo:outcome==='lost'?!!s.loss:!s.loss))&&
          (!q||q.trim().split(/\s+/).every(k=>this.searchIndex.get(s.id).includes(fold(k))))
    })
    $('count').textContent=hits.length+(hits.some(v=>v.visitor)?' 项':' 艘')
    const list=this.panel.querySelector('.roster')
    list.innerHTML=hits.map(s=>`<button data-act="inspect" data-key="${s.id}" class="vesselRow">
      ${flag(s.fleet)}<span><b>${esc(titleOf(s))}</b> <em>${esc(nativeName(s))}</em></span><span>${groupClass(s)}</span><span>${esc(s.formation.title)}</span>
      ${this.enemy(s)?'<span class="condition">未掌握</span>':`<span class="condition ${s.state.lost?'sunk':s.state.damage?'hurt':''}">${s.state.adrift?'已弃舰':s.state.lost?'已沉没':s.state.sinking?'正在沉没':s.state.damage?'有战损':this.sim.status(s)}</span>`}
      ${ic('ChevronRight',15)}</button>`).join('')||`<div class="empty">未找到对应舰艇。${idButton('resetFilter','清除筛选','','linkButton')}</div>`
    list.scrollTop=0
 }
 clear(){
    this.filter={fleet:'all',type:'all',unit:'all',outcome:'all',q:''};this.list()
 }
 relate(s){
    if(s.photo)return s
    return this.sim.ships.find(x=>x.class===s.class&&x.photo)
 }
 figure(s,big=false){
    const f=this.relate(s)
    if(!f)return `<div class="noPhoto">本舰及同级舰暂无经核对的可用图像。${s.reference?outLink(s.reference,'查阅单舰资料'):outLink(this.db.sources.B[2],'查阅舰艇名录')}</div>`
    const p=f.photo
    const caption=(f===s?'本舰':'同级参考 · '+titleOf(f))+' · '+p.type
    const image=`<img src="./history/${p.path}" alt="${esc(caption)}" width="${p.width}" height="${p.height}">`
    return `<figure>${big?image:idButton('photo',image+ic('Expand',18),s.id,'zoomPhoto')}
      <figcaption><b>${esc(caption)}</b>　${esc(p.date)}<p>${esc(p.note)}</p>
      <small>${outLink(p.src,p.title)}　${esc(p.author)} · ${outLink(p.url,p.licence)}</small></figcaption></figure>`
 }
 photo(s){
   this.frame(titleOf(s)+' · 馆藏参考',nativeName(s),`<div class="inside">${this.figure(s,true)}</div>`,'full','bigPhoto')
 }
 witness(s){
   const q=s.state,now=this.sim.time
   const contacts=s.airship?[[97200,'北方出现煤烟'],[97800,'发出第一份观察报告'],[98100,'遭到炮击'],[99300,'复仇号开火'],[99600,'发现第二群舰只'],[100200,'发现第三群舰只'],[100500,'英方下达对空射击令'],[101220,'马尔伯勒号开火'],[102000,'向东北脱离'],[102900,'下降至五百米']]:s.air?[[54360,'吊出水上飞机'],[54480,'离水起飞'],[55494,'低空接近德舰'],[55800,'观察员报告转向'],[56700,'油管破裂'],[56880,'迫降海面'],[57545,'吊回恩加丁号']]:[[51480,'英舰发现白汽'],[51600,'中立船受检'],[52080,'交火与撤离']]
   this.frame(flag(s.fleet)+esc(s.cn),s.sub,`<div class="shipGrid">
   <div class="leftModel">
     <div class="standButtons">
       <small>${ic('Orbit',15)} 场景复原</small>
       ${[['three','三维'],['side','侧视'],['top','俯视']].map(([id,label])=>idButton('stand',label,id,id==='three'?'active':'')).join('')}
       <button type="button" data-act="gauge" aria-pressed="false">标尺</button>
     </div>
     <div id="modelView" aria-label="独立三维模型"></div>
     <div class="standInfo"><span>拖动旋转 · 滚轮缩放 · 右键平移 · 双击重置</span><span>${s.spec.length} m</span></div>
     <div class="gallery"><p>${s.airship?['Z11P','Z11C'].map((k,i)=>outLink(this.db.sources[k][2],i?'对照试验迷彩':'对照 1915 年照片')).join('　'):outLink(this.db.sources[s.air?'S18V':'FJP'][2],s.air?'对照同型机历史照片':'对照商船照片 · 第 29 页')}</p></div>
   </div>
   <div class="rightText">
    <section class="sailData">
      <div class="sailTitle">${chapterTag(now)}<span>${this.sim.status(s)}</span></div>
      ${q.visible&&!this.app.command?`<div class="sailNums"><span>${dir(q.bearing)}<small>真航向</small></span><span>${(q.speed*(s.air?1.852:1)).toFixed(1)}<small>${s.air?'千米 / 时':'节'}</small></span><span class="fix">${s.air?Math.round(q.altitude)+' 米':positionText(q.x,q.z)}<small>${s.air?'高度':'位置'} · 推演</small></span></div>`:''}
      <p>${s.from>=86400?'6 月 1 日':'5 月 31 日'} ${gmt(s.from,false)}–${gmt(s.to,false)} GMT · 现场对象，未计入 250 艘军舰。</p>
      <div class="actionsSmall">${idButton('follow',ic('Crosshair',16)+(q.visible?'跟随观察':'跳至现场'),s.id,'primary')}${idButton('findShip',ic('Map',16)+' 海图定位',s.id,'secondary')}</div>
    </section>
    <section><h3>${esc(s.name)}<small>${roles[s.spec.type]}</small></h3>
       ${cells(s.facts)}<p>${s.story}</p>
       <div class="actionsSmall">${idButton('inspect',ic('Ship',15)+' '+titleOf(this.sim.byId[s.related])+'档案',s.related,'secondary')}</div>
    </section>
    <section><h3>行动时点<small>含推演</small></h3>${contacts.map(([t,n])=>jumpAt(t,n,s)).join('')}</section>
    <section><h3>证据与局限</h3><p>${s.note}</p>${refList(this.db,s.refs)}</section>
   </div></div>`,'full','detail')
   this.mountModel(s)
 }
 inspect(s){
   if(s.visitor)return this.witness(s)
   const [summary,refs,formation]=historyFor(s)
   const cd=s.spec,q=s.state,now=this.sim.time
   const recognition=silhouette(s)+wingNote(s.plan)+sightNote(s),ht=s.plan.high
   const leaf=ht?Math.floor(ht.page/2)+3:0
   const fieldNote=ht?`<p>英方识别资料估计，前烟囱口距设计水线约 ${ht.funnels[0].toFixed(1)} 米，下桅顶约 ${ht.lower.toFixed(1)} 米。全桅高度另据照片推演。</p>${outLink(this.db.sources.GN[2]+'#page='+leaf,'GN 识别册 · 印刷页 '+ht.page)}`:''
   const parts=s.hits?.map((n,i)=>n==null?'':(i?'中小口径':'大口径')+' '+n+' 发').filter(Boolean).join(' · ')
   const damage=s.damage.map(a=>jumpAt(a.time,a.desc,s,a,a.recover?(a.ship==='tiger'?'两处命中合为一轮是推演。':'')+'按记录推演至 '+gmt(a.recover)+' 恢复。':a.ship==='newzealand'?'保留报告的 16 时 26 分，符合德舰打击巴勒姆号后转火的顺序。同舰行动表初段若减六分钟，则为 20 分。':'')).join('')
   const wins=s.windows.map(a=>{
      const reconstructed=range(this.sim.at(s.id,a.start),this.sim.at(a.to,a.start))/1000
      const remark=a.reportedKm?'记录约 '+a.reportedKm+' km，复原初距 '+reconstructed.toFixed(1)+' km。':''
      return jumpAt(a.start,'至 '+gmt(a.end,false)+'　'+titleOf(this.sim.byId[a.to]),s,a,(a.secondary?`副炮 ${s.sideGun.calibre} mm。`:'')+remark+a.note)
   }).join('')
   const lit=this.db.searchlights.filter(v=>v.from===s.id||v.to===s.id)
   const lamps=lit.map(v=>jumpAt(v.start+Math.min(2,(v.end-v.start)*.25),
      (v.mode==='signal'?'识别灯　':'照射　')+titleOf(this.sim.byId[v.from])+' → '+titleOf(this.sim.byId[v.to]),s,v,v.note)).join('')
   const fish=this.sim.combat.torpedoes.filter(v=>v.from===s.id||v.to===s.id).sort((x,y)=>x.start-y.start).map(v=>jumpAt(v.start,titleOf(this.sim.byId[v.from])+' → '+titleOf(this.sim.byId[v.to]),s,v,v.speed+' 节 · 航程 '+(v.length/1000).toFixed(1)+' km · '+(v.result==='hit'?gmt(v.finish,false)+' 命中':'未中')+'。'+v.note)).join('')
   const related=this.db.chron.filter(e=>e.ship===s.id||mentions(this.sim,e.detail).some(m=>m.key===s.id)).map(e=>eventButton(e)).join('')
   const pre=s.loss&&q.lost,concealed=this.enemy(s),locked=!!this.app.command
   this.frame(flag(s.fleet)+esc(titleOf(s)),nativeName(s)+'　/　'+groupClass(s),`<div class="shipGrid">
   <div class="leftModel">
     <div class="standButtons">
       <small>${ic('Orbit',15)} 舰型复原</small>
       ${[['three','三维'],['side','侧视'],['top','俯视']].map(([id,label])=>idButton('stand',label,id,id==='three'?'active':'')).join('')}
       <button type="button" data-act="gauge" aria-pressed="false" title="在侧视和俯视图标出比例尺和炮位">标尺</button>
     </div>
     <div id="modelView" aria-label="独立三维模型"></div>
     <div class="standInfo"><span>拖动旋转 · 滚轮缩放 · 右键平移 · 双击重置</span><span>${cd.length} m</span></div>
     <div class="gallery">${this.figure(s)}</div>
   </div>
   <div class="rightText hasFolio">
    ${sections(locked)}
    <section class="sailData" data-chapter="current">
      ${concealed?`<div class="sailTitle">${chapterTag(now)}<span>敌情受限</span></div><p>指挥官只能查阅已接报的敌情范围。敌舰的当前舰位、航速、作战状态与交火记录均已隐去。</p><div class="actionsSmall">${idButton("omniscient",ic("BookOpen",16)+" 退出指挥官视角，查看全程档案",s.id,"secondary")}</div>`:`<div class="sailTitle">${chapterTag(now)}<span>${q.adrift?'已弃舰':q.lost?'沉没':q.sinking?'损失过程':q.damage?'战损':this.sim.status(s)}</span></div>
      <div class="sailNums"><span>${dir(q.bearing)}<small>真航向</small></span><span>${q.speed.toFixed(1)}<small>节</small></span><span class="fix">${positionText(q.x,q.z)}<small>${q.lost?'最后位置':'位置'} · 推演</small></span></div>
      ${q.damage?'<p>'+esc(this.sim.status(s))+'</p>':''}
      ${locked?'':liveSummary(this.sim,s,now)}
      <div class="actionsSmall">${idButton('follow',ic('Crosshair',16)+(pre?'回到损失前':'跟随此舰'),s.id,'primary')}${idButton('findShip',ic('Map',16)+' 海图定位',s.id,'secondary')}</div>`}
    </section>
    <section data-chapter="career">
     <h3>战斗序列</h3>
     ${cells([['所属',nations[s.fleet]],['编队',s.formation.title+(s.flag?' · 指挥舰':'')],['编队指挥',commander(s,locked)],['舰长',esc(s.captain)],[s.commission?'服役':'建成',s.commission||s.completed?(s.commission||s.completed)+' 年':'未核实']])}
    </section>
    ${this.sim.visitors.filter(v=>v.related===s.id).map(v=>'<div class="actionsSmall">'+idButton('inspect',ic('BookOpen',16)+' 现场附录 · '+v.cn,v.id,'secondary')+'</div>').join('')}
    ${shipyard(s,this.db)}
    <section data-chapter="design"><h3>技术诸元<small>舰级代表值</small></h3>
     ${cells([['全长 / 宽 / 吃水',[cd.length,cd.beam,cd.draught].join(' / ')+' m'],['排水量','约 '+cd.displacement.toLocaleString('en-US')+' 公吨'],['最高航速',cd.speed+' 节'],['主炮',cd.count+' × '+cd.calibre+' mm'],['其他武备',(s.plan.early?'推演 '+s.plan.early.guns+' × ':s.plan.shelter?'推演 ':'')+cd.secondary],['主装甲带',cd.belt?'最厚约 '+cd.belt+' mm':'无舷带或未列'],['烟囱',s.plan.stacks+' 座'],['推进轴',s.plan.shafts+' 轴'],['甲板鱼雷管',s.plan.banks.map(b=>b.mult===1?'单管':'双联').join(' · ')||'未列或水下式']])}
     ${sisterShips(s,this.sim,locked)}
     <small>尺度按舰级归纳，设计、常备与实载状态存在差异。原图不足的细部为艺术性复原。</small>
    </section>
    ${recognition?`<section class="hullNotes"><h3>舰型辨识<small>1916 年 · 据图推演</small></h3>
     <p>${esc(recognition)}</p>${fieldNote}<small>标尺在侧视和俯视图上显示主炮位置。数字按模型顺序标示，字母沿用英舰炮位名。馆藏照片可能摄于其他年份。</small></section>`:''}
    ${locked?'':gunnery(this.sim,s,now)}
    ${locked?'':`<section data-chapter="service"><h3>${formation?'编队行动':'日德兰战历'}</h3><p>${summary}</p>
      ${formation?'<small>此段只说明所在编队的任务，不能据此认定该舰单独参战的时刻和战果。</small>':''}
      ${related}
      <h3>本舰战损与结局</h3>
      ${parts?'<p>战史附表所列中弹　'+parts+'</p>':''}
      ${damage||(!parts?'<p>未录入确切中弹时点。</p>':'')}
      <p>${s.loss?.style==='adrift'?'人员已于 6 月 1 日早晨转移。此后无人目击沉没，舰体的漂流和吃水只作示意。':s.loss?days(s.lossAt)+' '+gmt(s.lossAt,false)+' 前后损失。时点指事故、爆炸或弃舰的起点，没入海中的时长为推演。':'本役幸存。部分损伤未留下可据以定位的记录。'}</p>
      ${s.later?`<div class="lateShip"><h4>此后舰历</h4><p>${esc(s.later.note)}</p>${s.later.dispute?`<p class="shipVariant">${esc(s.later.dispute)}</p>`:''}<div class="yardRefs">${s.later.refs.map((k,i)=>outLink(this.db.sources[k][2],(i?'对读':'舰历依据')+' · '+k)).join('')}</div></div>`:''}
      ${lamps?'<h3>夜间识别与照明</h3><small>目击报告可证有灯光。照射舰与目标的配对、准确秒数、扫动和光强为推演。选取下列时刻查看。</small>'+lamps:''}
      ${this.db.ranges[s.id]?rangeLink(this,s.id):''}${wins?'<h3>交火时段选录</h3><small>点选时间回到战场。交火对象以目击报告和相对位置推定。场景内的射次和逐发命中归属均为推演。</small>'+wins:''}${fish?'<h3>雷击选录</h3><small>按推算发射时刻排列。舰名指瞄准方向，部分射向整个编队。仅演示有资料支持的典型攻击。</small>'+fish:''}
    </section>`}
    <section data-chapter="bibliography"><h3>资料出处</h3>
      ${locked?'<small>指挥官视角只列舰型与建造资料，退出后可查交战记录与结局。</small>':''}
      ${s.reference&&!locked?outLink(s.reference,'单舰索引 · '+nativeName(s)):''}
      ${refList(this.db,locked?[s.build.source,s.build.compare,s.build.powerSource,s.gun.source].filter(Boolean):[...new Set([...citeKeys(s,this.sim,refs),...lit.flatMap(v=>v.refs)])])}
    </section>
   </div></div>`,'full','detail')
   this.mountModel(s)
   const sync=()=>this.syncFolio()
   for(const el of this.panel.querySelectorAll('.rightText,.shipGrid'))el.addEventListener('scroll',sync,{passive:true})
   sync()
 }
 mountModel(s){
   if(this.app.sea){
     try{
        this.stand??=new Stand(this.app.maps)
        this.stand.show($('modelView'),s)
     }catch(err){
        this.modelUnavailable(s)
     }
   }else this.modelUnavailable(s)
 }
 modelUnavailable(s){
    $('modelView').innerHTML=s.visitor?'<div class="empty">三维视图不可用，仍可查阅照片和报告。</div>':profile(s.plan)
    for(const b of this.panel.querySelectorAll('[data-act="stand"],[data-act="gauge"]'))b.disabled=true
    this.panel.querySelector('.standInfo span').textContent=s.visitor?'WebGL 2 不可用':'WebGL 2 不可用，仅显示舰型识别轮廓。'
 }
 view(mode){
   if(!this.stand?.actor)return
   if(mode==='three')this.stand.annotated=false
   if(this.stand.mode!==mode||!this.gaugeClick)this.stand.view(mode)
   else this.stand.draw()
   this.panel.querySelector('[data-act="gauge"]').setAttribute('aria-pressed',String(this.stand.annotated))
   for(const b of this.panel.querySelectorAll('[data-act="stand"]'))b.classList.toggle('active',b.dataset.key===mode)
 }

 gauge(){
   if(!this.stand?.actor)return
   this.stand.annotated=!this.stand.annotated
   this.gaugeClick=true
   this.view(this.stand.flatMode?this.stand.mode:'side')
   this.gaugeClick=false
 }
 officer(key){
   const [side,name,role,unit,platform,refs,view]=people[key]
   const list=this.db.chron.filter(e=>e.detail.includes(key)||e.title.includes(key))
   const s=this.sim.byId[platform],u=this.db.units[unit]
   const ships=[s,...(key==='伯尼'?['fearless','revenge']:key==='希佩尔'?['g39','moltke']:[]).map(id=>this.sim.byId[id])].filter(Boolean)
   const links=ships.map(s=>idButton('inspect',flag(s.fleet)+titleOf(s)+'　'+nativeName(s)+ic('ChevronRight',14),s.id,'shipLink')).join('')
   this.frame(flag(side)+' '+esc(key),esc(name),`<div class="inside">
     <section><p class="lead">${role}</p>
     <p>${nations[side]}　·　${u?.title??s.formation.title}</p>
     ${links}
     ${view?idButton('pointOfView',ic('Compass',16)+' 以当时掌握的情报观察',view,'secondary'):''}</section>
     <section><h3>解说中的记录</h3>${list.map(e=>eventButton(e,(e.time>=86400?'6 月 1 日　':e.time<0?'5 月 30 日　':'')+e.title)).join('')}</section>
     <section><h3>资料依据</h3>${refList(this.db,refs.split(' '))}</section>
   </div>`)
 }
 notes(){
   const sim=this.sim,c=sim.chapter,e=sim.now,next=sim.db.chron[e.id+1],s=sim.byId[e.ship]
   const snap=sim.at(e.ship,e.time),other=s.windows.find(w=>e.time>=w.start&&e.time<w.end)
   const rangeThen=other?range(snap,sim.at(other.to,e.time)):0
   const when=(e.approx?'约 ':'')+days(e.time)+' '+gmt(e.time,false)+' GMT'
   this.frame(e.title,chapterNo(c.id)+'　/　'+c.title,`<div class="inside">
    <div class="ticker">${ic('Clock3',15)} ${when}${next?'　 ·　下个时点前 '+duration(next.time-e.time):''}</div>
    <section><p class="lead">${annotated(sim,e.detail)}</p></section>
    <section><h3>当时的局势</h3><p>${annotated(sim,c.summary)}</p>
    ${idButton('inspect',flag(s.fleet)+titleOf(s)+'　'+nativeName(s)+ic('ChevronRight',14),s.id,'shipLink')}
    ${sim.visitors.filter(v=>v.related===s.id&&e.time>=v.from&&e.time<=v.to).map(v=>idButton('inspect',flag(v.fleet)+'现场附录 · '+v.cn+ic('ChevronRight',14),v.id,'shipLink')).join('')}
    <p class="muted">${titleOf(s)}在这一时点的复原位置<br><span class="mono">${positionText(snap.x,snap.z)}　${dir(snap.bearing)}　${snap.speed.toFixed(1)} kn</span></p>
    ${other?`<p>射击时段指向${titleOf(sim.byId[other.to])}，复原距离约 ${(rangeThen/1000).toFixed(1)} 千米。${other.reportedKm?'资料所列约 '+other.reportedKm+' 千米。':''}${esc(other.note)}</p>`:''}
    <div class="actionsSmall">${idButton('event',ic('RotateCcw',15)+' 回到时点',e.id,'secondary')}${idButton('mode',ic('Map',15)+' 从海图观察','tactical','secondary')}</div></section>
    <section><h3>史料与校勘</h3><p>${e.note}</p>
      <small>事件以史料为据。单舰瞬时位置、命令执行过程和逐次齐射为合理推演，烟焰及舱室损伤外观为艺术性复原。</small>${rangeLink(this,e.ship)}${refList(this.db,e.refs)}</section>
    <section><h3>本章时点</h3>${sim.db.chron.filter(v=>v.chapter===c.id).map(v=>eventButton(v)).join('')}</section>
    ${e.chapter===15?idButton('history','查看损失与战果　→','losses','primary'):''}
   </div>`)
 }
 intelligence(){
   const cmd=this.app.command
   const keys=new Set(['SIG','SG31','SG1'])
   const log=cmd.history.slice().reverse().map(row=>{
     row.refs.forEach(k=>keys.add(k))
     return `<article class="intel">${chapterTag(row.t)}<h4>${row.origin}</h4><p>${row.content}</p>
      <small>${row.signals.length?'信号 '+row.signals.join('、')+'　':''}${row.refs.join(' · ')}</small></article>`
   }).join('')
   this.frame(cmd.name+' · 情报记录',cmd.role+'　/　'+nativeName(cmd.s),`<div class="inside">
    <section><p>只列当前时刻以前的代表性消息与命令。均为转述，接报分钟不明时，按战史选定展示时点。</p>
    <small>本方舰艇采用战后推演的完整位置。敌情取目击时的复原位置，在两千米网格上取整后冻结，以虚线圈示意不确定范围。圈的扩大和消失为教学处理，不能当作误差统计。</small></section>
    <section>${log}</section><section><h3>资料出处</h3>${refList(this.db,keys)}</section>
    </div>`)
 }
 history(key){
   const items={method:'考证说明',losses:'损失与战果',sources:'资料目录',data:'数据下载'}
   let body=''
   if(key==='method')body=`<section>
     <h3>从战报到海图</h3>
     <p>1916 年 5 月 31 日，两支舰队接近时，没有一个人能看到全局。战报中的目击、发报、接收和执行，可能相隔数分钟，甚至数小时。</p>
     <p>本展以英方官方战史和战报为骨架，参照德方海战史图、两国指挥官的记述、馆藏档案与现代海床调查。每一条事件解说均列有依据和校勘说明。</p>
     ${idButton('notes',ic('ScrollText',16)+' 当前事件的依据　→','','linkButton')}
     ${rangeLink(this)}
   </section>
   <section><h3>如何判断可信程度</h3>
    <h4>史料确认</h4><p>参战编制、重要命令、关键遭遇以及舰艇损失。事件虽有记录，若时刻、归因或对应舰只存在争议，仍在事件页单独说明。</p>
    <h4>合理推演</h4><p>将航迹图与战报提供的方位、距离、时刻、航速及队形拟合到同一海面。位置读数是模型输出。转弯外倾按航速、转向速率与舰宽估算，叠加波浪和战损，倾角没有逐舰实测值。每轮齐射、雷迹、观测半径、局部风向和未留下记录的舰间空隙都不能当成实测。</p>
    <h4>艺术性复原</h4><p>舰桥细部、部分艇载设施、涂装旧化、天空云形、烟尘、火焰与破裂的视觉过程。场景音与音乐为后期制作。舰艇档案注明了图像年代与同级舰代用情况。</p>
   </section>
   <section><h3>时间、方向与距离</h3>
    <p>全展用格林尼治平时。英方战时报时按各文献说明换算。格罗斯战图通常为中欧标准时，减一小时。舍尔英文回忆录战斗段落多按德国夏令时，减两小时。德方信号表与回忆录需分开读。</p>
    <p>以北纬 57°、东经 6° 为投影原点，采用中纬度近似，方位从真北顺时针量取。1 海里为 1,852 米，1 节为每小时 1 海里，码乘 0.9144 得米。本图用于历史教学，不可用于导航。</p>
    <p>英方战史正文与罗经令使用磁北。取西磁偏角 13°15′ 作近似，向南的 180° 换算成真航向约 167°。向东南偏东的 123.75° 换算为约 110.5°。指挥日志保留原令，舰位读数用真北。命令发出、接收和各舰执行之间有时差。</p>
    <p>图上标尺按事件密度分段。导览改变播放速度，不会改变两舰间距或把多个舰队拉到同一海域。态势图上的图标和文字可放大。</p>
   </section>
   <section><h3>三个容易读错的时刻</h3>
   <h4>不倦号的两次爆炸</h4><p>战史与各舰钟表有几分钟差异。本展采用约 16 时 02 分，参考后来的水下考古区分舰艉破坏和前部爆炸。残骸位置不等同于爆炸时的水面舰位。</p>
   ${eventButton(this.db.chron.find(e=>e.time===57720))}
   <h4>迟到的方位报告</h4><p>信号 627 在索引里列于 18 时 01 分，铁公爵号注明 14 分收到。若从 01 分就给杰利科显示这一情报，会掩盖他下令展开时的困难。</p>
   ${eventButton(this.db.chron.find(e=>e.time===65640))}
   <h4>波美拉尼亚号的最后一刻</h4><p>当时的钟时、后来的纪念时间表和驱逐舰战斗记录并不完全相同。展览取 6 月 1 日约 02 时 10 分。确定是鱼雷造成损失，发射艇身份保留争议。</p>
   ${eventButton(this.db.chron.find(e=>e.time===94200))}
   </section>
   <section><h3>主要依据</h3>${refList(this.db,['C','D','S','J','G','H','A','DD','SG31','SG1','GE145','GE150'])}</section>`
   if(key==='losses')body=`<section><h3>二十五艘军舰，八千六百四十五人</h3>
     <p>两军宣布的战果和当夜各舰自行估计的数字出入很大。这里列出确认的舰艇损失。人员统计采用德国联邦国防军军事史与社会科学中心列出的阵亡数，因计入伤重后亡人员等口径不同，另有不同统计。</p>
     <div class="lossTable"><div><span></span><span>参战舰艇</span><span>损失舰艇</span><span>阵亡人数</span></div>
     <div><b>${flag('GB')}英</b><span>151</span><span>14</span><span>6,094</span></div>
     <div><b>${flag('DE')}德</b><span>99</span><span>11</span><span>2,551</span></div></div></section>
     <section><h3>战术和战略的两种尺度</h3>
     <p>英军失去了三艘战列巡洋舰。爆炸之所以致命，与炮塔防护、弹药输送和阻断传火的措施有关。海底调查也提醒我们，不能把三艘舰的毁坏过程想成完全一样。</p>
     <p>德国造成了更大损失，并在夜间撤走主力。舍尔没有消灭英国舰队中足以改变力量对比的部分。大舰队仍能封锁北海出口，德国也没有因此获得海上通道。</p>
     <p>若以损失交换看，德国占优。若从打破封锁的目的看，英国保住了战略地位。杰利科该不该冒险追击、英方如何处理截报，仍是理解这场海战的关键争论。</p></section>
     <section><h3>损失记录<small>近似时间 · GMT</small></h3>
     ${this.db.damage.filter(v=>v.kind==='lost').map(v=>{
       const s=this.sim.byId[v.ship]
       return idButton('inspect',flag(s.fleet)+'<time>'+gmt(v.time,false)+'</time>'+esc(titleOf(s))+'<small>'+roles[s.spec.type]+'</small>'+ic('ChevronRight',15),s.id,'jump')
     }).join('')}</section>
     <section>${refList(this.db,['Z','I','R','C','S','A','DH'])}</section>`
   if(key==='sources')body=`<section><p>共收录 ${Object.keys(this.db.sources).length} 项出版物、馆藏、航迹图及索引。单舰历史影像的提供者、来源和许可另见舰艇档案。外部文献需联网，部分为大幅地图或整册扫描件。</p>
     <label class="findReference">${ic('Search',16)}<input type="search" placeholder="检索档号、书名、馆藏或作者" aria-label="检索史料" id="queryRefs"></label>
     ${refList(this.db,Object.keys(this.db.sources))}</section>`
   if(key==='data')body=`<section><h3>复原底稿</h3><p>资料使用统一舰艇代号，并按 GMT 时点关联。秒数从 1916 年 5 月 31 日零时起算，负值表示前一天，超过 86,400 秒进入次日。</p>
    ${rangeLink(this)}
    ${[['battle.json','舰艇、编制、事件和资料索引'],['fleet.csv','舰艇名录与技术资料 · CSV'],['construction.csv','舰厂、下水与动力 · CSV'],['aftermath.csv','本役结局与此后舰历 · CSV'],['range-observations.csv','原始炮表与复原对照 · CSV'],['ammunition.csv','主力舰用弹表与演示核对 · CSV'],['fire.csv','射击演示记录 · CSV'],['damage.csv','战损与推演恢复记录 · CSV'],['torpedoes.csv','鱼雷推演记录 · CSV'],['searchlights.csv','探照灯与识别灯推演 · CSV'],['barrier.csv','阿卜迪尔号布雷推演 · CSV'],['photos.json','影像署名与出处'],['tracks.bin','压缩航迹数据 · 二进制'],['trajectory.csv','五分钟采样舰位 · CSV'],['witnesses.csv','商船、水上飞机与飞艇 · 10 秒航迹推演 · CSV'],['coast.json','海岸线坐标'],['intelligence.json','指挥记录选录']].map(([file,title])=>`<a class="download" href="./data/${file}" download>${ic('ArrowDownToLine',18)}<span>${title}<small>${file}</small></span></a>`).join('')}
   </section><section><h3>使用边界</h3><p>复原轨迹不具备实测精度。请在导出图表旁注明推演性质，并核对相应战报与海图。历史照片与馆藏资料各有权利声明，不因列入索引而统一改变。</p></section>`
   this.frame('史料考证','Archive　/　Sources & methods',`<div class="subnav">${Object.entries(items).map(([k,label])=>idButton('historyTab',label,k,k===key?'active':'')).join('')}</div><div class="inside">${body}</div>`,'side','evidence')
   if(key==='sources')$('queryRefs').oninput=e=>{
      for(const a of this.panel.querySelectorAll('.cites a'))a.hidden=!fold(a.textContent).includes(fold(e.target.value))
   }
 }
 guide(){
   const keys=[
     ['空格','播放或暂停'],['+　−','加速或减速，保持当前视角'],['0','恢复默认导览速度'],['←　→','前后移动 15 秒，按住 Shift 移动 5 分钟'],['[　]','上一个或下一个历史时点'],
     ['Home','回到序章'],['WASD','进入自由观察并移动'],['R','恢复电影导演或重置取景'],['V','选择视角'],['T','切换战术海图和三维战场'],['L','选择战术图层'],
     ['I','查看当前舰艇'],['C','章节和事件'],['M','开启或关闭声音'],['H','隐藏或显示界面'],['F','切换全屏'],['Esc','退出面板、菜单或纯净观赏']
   ]
   this.frame('观展指南','Viewing guide',`<div class="inside">
    <section><p class="lead">初次进入时，战场停在两列战列巡洋舰开始交火的一刻。选择「从序章播放」可从战前部署开始。</p>
      ${idButton('begin',ic('CirclePlay',17)+' 从序章播放 · 约 '+Math.round(this.app.director.tour.duration/60)+' 分钟','','primary')}</section>
    <section><h3>控制镜头</h3><p>在电影导演中，拖动鼠标绕当前舰艇旋转，滚轮或双指缩放。导演会按时切换舰艇和镜头。暂停时保留角度，播放时松手约三秒后逐渐恢复取景。按 W、A、S、D 任一键可直接进入自由观察并移动。右键拖动可平移，Q 下降，E 上升，Shift 加速。按 R 恢复电影导演。</p>
    <p>在三维战场，左键点舰名标签或舰体即可飞近并跟随，右键单击查看档案。触屏可点选舰艇后再点当前舰名查看档案。海图仍可单击查阅。战术图层中可分别开关炮弹轨迹和鱼雷轨迹。海图可拖动和缩放，用定位键重新跟随焦点。指挥官模式以虚线区域显示有限的敌情报告。</p></section>
    <section><h3>快捷键</h3><dl class="shortcuts">${keys.map(([k,desc])=>`<div><dt><kbd>${k}</kbd></dt><dd>${desc}</dd></div>`).join('')}</dl></section>
    <section><h3>播放与声音</h3><p>「导览」随事件自动变速。按 + 或 − 可整体调快或调慢导览，手动倍率下则按档切换。按 0 恢复默认导览，镜头与暂停状态保持不变。选择 1× 可按实时时间观察，关闭「手动倍率下慢放沉没过程」可保持恒定速度。点击时钟可以输入日期与秒数。声音控制可分别调节配乐、环境音与战斗音效。</p></section>
   </div>`)
 }
}
