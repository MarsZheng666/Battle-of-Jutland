import {captionSlices,subtitlePage}from './captions.mjs'
import {annotated}from './mentions.mjs'
import {$,ic,flag,idButton,iButton,profile,makeRose,chapterNo,dir,esc}from './shared.mjs'
import {transport,speeds,rateName}from './timeline.mjs'
import {opening,viewOptions}from '../../data/storyboard.mjs'
import {commanders,orders}from '../../data/commands.mjs'
import {layerTypes}from './chart.mjs'
import {days,dateString,gmt,positionText,compass,clamp,pad,lastWhere}from '../sim/geo.mjs'
import {titleOf,nativeName,roles}from '../sim/campaign.mjs'
const navItem=(id,key,label)=>`<button type="button" data-act="${id}" id="nav-${id}" aria-label="${label}" title="${label}">${ic(key,18)}<span>${label}</span></button>`
export function shell(){
 $('exhibit').innerHTML=`<header>
 <button class="wordmark" data-act="home" title="返回开场镜头" aria-label="日德兰海战，返回开场镜头"><img src="./crest.svg" alt=""><span><b>日德兰海战</b><small>Battle of Jutland</small></span></button>
 <nav aria-label="展览分区">
 ${navItem('film','Clapperboard','战役复现')}${navItem('map','Map','战术海图')}${navItem('archive','Ship','舰艇档案')}${navItem('history','BookOpen','史料考证')}
 </nav>
 <div class="topTools">
 ${iButton('sound','VolumeX','声音控制（M）','aria-expanded="false"')}
 ${iButton('settings','Settings','观看设置（,）','aria-expanded="false"')}
 <i class="v"></i>
 ${iButton('clean','Eye','纯净观赏（H）')}
 ${iButton('fullscreen','Maximize','全屏（F）')}
 </div>
 </header>
 <div id="briefing">
 <aside id="narrative" aria-label="逐时解说">
   <div class="kicker"><i></i><span id="number"></span><em></em><span id="interval"></span></div>
   <h1 id="headline"></h1>
   <p id="copy"></p>
   <div class="storyLinks"><button data-act="notes" id="notes">${ic('ScrollText',16)}<span>事件详解</span>${ic('ChevronRight',14)}</button>
   <button data-act="begin" id="prologue" hidden title="按导览速度从序章播放全战役">${ic('CirclePlay',17)}从序章观看</button></div>
 </aside>
 <div id="orders"></div>
 </div>
 <div id="instrument">
    <div id="rose">${makeRose()}<div id="azimuth"></div></div>
    <div id="meteo"></div>
 </div>
 <button id="subtitle" data-act="notes" title="查看完整解说" aria-label="中文字幕"></button>
 <div id="chartTools" hidden>
    <div class="cart"><span class="uk">英</span><span class="de">德</span><span class="sel">焦点</span></div>
    <div class="strip">${iButton('zoomIn','Plus','放大海图', '',18)}${iButton('zoomOut','Minus','缩小海图','',18)}${iButton('recenter','LocateFixed','重置海图，跟随焦点','',18)}</div>
 </div>
 <div id="commandBar"></div>
 <div id="coordinates"></div>
 <div id="statusRow">
   <button id="subject" title="打开舰艇详情（I）" data-act="subject"></button>
   <div class="actions">
     <button id="recover" title="回到电影导演视角（R）" aria-keyshortcuts="R" data-act="film">${ic('Clapperboard',16)}<span>恢复导演</span></button>
     <button id="view" data-act="view" class="glass menuButton" aria-expanded="false"></button>
     <div id="scale" class="glass"><button id="real" data-act="real" title="按实际尺寸显示，不叠加战术标识">真实比例</button><button id="enhance" data-act="enhance" title="按同一比例增加标识与战术信息">战术增强</button></div>
     <div id="mapModes" class="glass" hidden>${idButton('mode','战略','strategy')}${idButton('mode','战术','tactical')}${idButton('mode','指挥官','command')}</div>
     ${iButton('layers','Layers','战术图层（L）','aria-expanded="false"',19)}
   </div>
 </div>
 ${transport()}
 <div id="popup" role="region" aria-label="控制选单" hidden></div>
 <div id="sheet" role="dialog" aria-modal="true" hidden></div>
 <div id="popover" role="tooltip" hidden></div>
 <div id="fps" hidden></div>
 </div>`
 document.body.insertAdjacentHTML('beforeend',`<button id="return" data-act="clean">${ic('Eye',18)}显示界面 <kbd>H</kbd></button>`)
}
export function controls(app){
 const mode=app.director.mode
 const find=viewOptions.find(row=>row[0]===mode)
 const v=$('view')
 v.innerHTML=ic(find[2],18)+'<span>'+find[1]+'</span>'+ic('ChevronUp',14)
 v.title='选择视角（V）'
 $('real').setAttribute('aria-pressed',!app.enhanced)
 $('enhance').setAttribute('aria-pressed',app.enhanced)
 $('layers').classList.toggle('active',app.enhanced||app.mapping)
 $('scale').hidden=app.mapping
 $('mapModes').hidden=!app.mapping
 $('chartTools').hidden=!app.mapping
 for(const b of $('mapModes').children)b.setAttribute('aria-pressed',b.dataset.key===mode)
 const recover=$('recover')
 recover.hidden=mode==='director'&&!app.director.handle||app.mapping||!app.sea
 recover.querySelector('span').textContent=mode==='director'?'重置取景':'恢复导演'
 recover.title=mode==='director'?'重置当前镜头的取景（R）':'回到电影导演视角（R）'
 $('nav-film').classList.toggle('active',mode==='director'||!app.mapping)
 $('nav-map').classList.toggle('active',app.mapping&&mode!=='director')
 $('nav-film').disabled=!app.sea
 $('sound').innerHTML=ic(app.audio.enabled?'Volume2':'VolumeX',20)
 $('fullscreen').innerHTML=ic(document.fullscreenElement?'Minimize':'Maximize',20)
 $('fullscreen').title=document.fullscreenElement?'退出全屏（F）':'全屏（F）'
 document.body.classList.toggle('mapping',app.mapping)
 document.body.classList.toggle('command',mode==='command')
 document.body.classList.toggle('pure',app.clean)
 document.body.classList.toggle('brief',app.commentary!=='panel'&&mode!=='command')
 $('rose').hidden=!app.layers.rose
 $('prologue').hidden=app.running||app.t!==opening||mode!=='director'||!!app.director.handle
 $('meteo').hidden=!app.layers.wind
 $('fps').hidden=!app.stats
 $('sea').hidden=app.mapping
 $('chart').hidden=!app.mapping&&!app.enhanced
 const pages=$('chapters'),caption=mode==='command'?'情报记录':'战役章节'
 pages.title=caption;pages.setAttribute('aria-label',caption);pages.querySelector('span').textContent=caption
 const bar=$('commandBar')
 bar.hidden=!(mode==='command')
 if(mode==='command'){
    bar.innerHTML=Object.entries(commanders).map(([k,v])=>idButton('commander',v.name,k,k===app.commander?'selected':'')).join('')
    $('chartTools').querySelector('.cart').innerHTML='<span class="'+(commanders[app.commander].role[0]==='英'?'uk':'de')+'">己方</span><span class="fog">敌情推测区</span>'
 }else $('chartTools').querySelector('.cart').innerHTML='<span class="uk">英国</span><span class="de">德国</span><span class="sel">焦点</span>'
}
const periods={上午:'Sun',午后:'CloudSun',黄昏:'Sunset',暮光:'Sunset',夜间:'Moon',拂晓:'Sunrise',日出:'Sunrise'}
export function information(app,subject,shot){
 const {sim,t,command,commentary,enhanced}=app
 const e=sim.now,c=sim.chapter,q=subject.state,w=sim.weather
 const cid=e.id+'/'+(command?app.commander+command.latest.t:'')+'/'+commentary
 if(cid!==app.lastChapter){
   app.lastChapter=cid
   const goal=sim.db.chapters[c.id+1]
   const label=command?command.role:chapterNo(c.id)
   const dayChange=goal&&days(goal.time)!==days(c.time)?'次日 ':''
   $('number').textContent=label
   $('interval').textContent=command?gmt(command.latest.t,false)+' GMT':gmt(c.time,false)+(goal?' — '+dayChange+gmt(goal.time,false):' GMT')
   const name=command?command.name:c.title
   $('headline').innerHTML=annotated(sim,name,false)
   $('headline').classList.toggle('long',name.length>6)
   $('copy').innerHTML=annotated(sim,command?command.latest.content:e.detail,!command)
   $('notes').querySelector('span').textContent=command?'情报记录':e.chapter===15?'战役总结':'事件详解'
   app.pageId=null
   $('subtitle').textContent=''
   $('narrative').hidden=commentary!=='panel'&&!command
   $('subtitle').hidden=commentary!=='subtitle'||!!command
 }
 if(commentary==='subtitle'&&!command){
   const limit=innerWidth<=512?clamp(Math.floor((innerWidth-105)/14)*2-1,24,46):innerWidth<761?52:Infinity
   if(!app.pageId||app.pageId.limit!==limit){
     app.pageId={limit,i:-1,parts:captionSlices(e.detail,limit)}
   }
   const now=app.director.tour.fromTime(t),a=app.director.tour.fromTime(e.time)
   const b=app.director.tour.fromTime(sim.db.chron[e.id+1]?.time??sim.db.end)
   const {parts}=app.pageId
   const pos=clamp((now-a)/Math.max(1,b-a))*e.detail.length
   const i=subtitlePage(parts,e.detail.length,pos)
   if(i!==app.pageId.i){
      app.pageId.i=i
      $('subtitle').innerHTML='<span>'+annotated(sim,parts[i],false)+'</span>'+(parts.length>1?'<small>'+(i+1)+' / '+parts.length+'</small>':'')
      $('subtitle').setAttribute('aria-label',parts[i]+' · 打开完整解说')
   }
 }
 if(subject.id!==app.lastSubject){
   app.lastSubject=subject.id;app.position=null
   $('subject').innerHTML=`${profile(subject.plan)}<span class="spine"></span>
    <span class="designation"><b>${flag(subject.fleet)}${esc(titleOf(subject))} <em>${subject.visitor?(subject.airship?'LZ 41':subject.air?'Short 184':'DANMARK'):esc(nativeName(subject))}</em></b>
    <span>${subject.visitor?'':esc(subject.spec.cn)+'级'}${roles[subject.spec.type]}<i></i><span id="shipSpeed"></span></span></span>${ic('ChevronRight',17)}`
   $('subject').setAttribute('aria-label','查看'+titleOf(subject)+'档案')
 }
 const d=app.mapping?0:Math.atan2(shot.look.x-shot.position.x,shot.position.z-shot.look.z)
 const heading=dir(d)
 $('dial').setAttribute('transform','rotate('+(-d*180/Math.PI).toFixed(2)+')')
 if(heading!==app.hdg||app.prevMap!==app.mapping){app.prevMap=app.mapping;$('azimuth').textContent=app.mapping?'真北 ↑':heading;app.hdg=heading}
 const val=subject.air?Math.round(q.speed*1.852)+' km/h　'+Math.round(q.altitude)+' m':q.adrift?'已弃舰':q.lost?'已沉没':q.sinking?'正在沉没':q.speed.toFixed(1)+' 节'+'　'+dir(q.bearing)
 if(val!==app.position){app.position=val;$('shipSpeed').textContent=val}
 const windNames='北 东北 东 东南 南 西南 西 西北'.split(' ')
 const met=ic(periods[w.period],15)+w.period+'<i></i>'+ic('Wind',15)+windNames[Math.round(compass(w.wind)/45)%8]+'风 '+w.windSpeed.toFixed(1)+' m/s'
 if(app.met!==met){app.met=met;$('meteo').innerHTML=met}
 const coords=$('coordinates')
 const tag=(app.mapping||enhanced)&&!app.clean
 coords.hidden=!tag
 if(tag){
   const p=app.mapping&&app.pointer?app.chart.world(app.pointer.x,app.pointer.y):q
   coords.textContent=(app.mapping&&app.pointer?'光标　':'推演　')+positionText(p.x,p.z)
 }
 const sign=$('orders')
 sign.hidden=!app.layers.orders&&!command
 if(!sign.hidden){
    const order=command?command.latest:orders[Math.max(0,lastWhere(orders,'t',t))]
    if(app.lastOrder!==order||app.orderMode!==!!command){
      app.lastOrder=order;app.orderMode=!!command
      sign.innerHTML=command?'友舰位置为推演 · 敌情按报告更新':`<b>${ic('Flag',13)}${gmt(order.t,false)}　${annotated(sim,commanders[order.key].name+' · '+order.origin,false)}</b><span>${annotated(sim,order.content,false)}</span>`
    }
 }
}
const choose=(action,txt,k,active)=>`<button data-act="${action}" data-key="${k}" aria-pressed="${active}">${txt}</button>`
export function layerMenu(app){
 const paths=['shell','fish']
 const box=([id,label])=>`<label><input type="checkbox" data-layer="${id}" ${app.layers[id]?'checked':''}><b>${ic('Check',13)}</b>${label}${paths.includes(id)?'<i class="'+id+'Key"></i>':''}</label>`
 return `<h3>战术图层 ${idButton('defaults','恢复默认')}</h3>
 <p>${app.mapping?'以同一组航迹绘制，舰位及射线为推演。':app.enhanced?'弹道与雷迹按已行进的距离绘制。':'调整战术标识将开启战术增强。'}</p>
 <div class="gridCheck motionKeys">${layerTypes.filter(r=>paths.includes(r[0])).map(box).join('')}</div>
 <div class="gridCheck infoKeys">${layerTypes.filter(r=>!paths.includes(r[0])).map(box).join('')}</div>
 <p>${app.command?'指挥官模式隐藏敌舰实时坐标、鱼雷及射线。':'炮弹实线，鱼雷虚线。关闭标线仍保留水花和尾流。'}</p>`
}
export function cameras(app){
 return `<h3>观察视角<kbd>V</kbd></h3>`+viewOptions.map(([key,title,symbol,detail])=>
 `<button class="selectRow" data-act="mode" data-key="${key}" aria-pressed="${app.director.mode===key}" ${!app.sea&&!['tactical','command','strategy'].includes(key)?'disabled':''}>${ic(symbol,18)}<span>${title}</span><small>${detail}</small></button>`).join('')
}
export function rateMenu(app){
 return `<h3>播放速度</h3><p>导览随战况变速。按 + 或 − 调整当前节奏，按 0 恢复默认导览。</p>
 <div class="options speeds">${speeds.map(k=>choose('rate',rateName(k),k,app.speed===k)).join('')}</div>
 <p>${app.speed==='guide'?'当前导览节奏 '+rateName(app.guideScale)+'。选择数字可切换为手动倍率。':'当前手动倍率 '+rateName(app.speed)+'。1× 为历史原速。'}</p>`
}
export function settings(app){
 return `<h3>观看设置 ${idButton('guide',ic('Keyboard',15)+' 操作说明')}</h3>
 <h4>画质</h4>
 <div class="options">${['自动','低','中','高','极高'].map((name,i)=>choose('quality',name,i-1,app.quality===i-1)).join('')}</div>
 <p>${app.sea?'自动模式会依据实际帧率调整渲染分辨率和阴影。':'无法使用 WebGL 2，当前使用海图模式。'}</p>
 <h4>中文解说</h4>
 <div class="options">${[['panel','解说面板'],['subtitle','底部字幕'],['off','关闭']].map(([k,t])=>choose('comment',t,k,app.commentary===k)).join('')}</div>
 <h4>画面与播放</h4>
 <div class="switches">${[['stats','显示渲染统计'],['captions','标示事件时间'],['slow','手动倍率下慢放沉没过程']].map(([k,t])=>choose('switch',t+'<i></i>',k,app[k])).join('')}</div>
 ${idButton('clean',ic('EyeOff',16)+' 纯净观赏　H','','linkButton')}
 `
}
export function mixMenu(app){
 const a=app.audio
 return `<h3>声音控制 ${idButton('mute',ic(a.enabled?'Volume2':'VolumeX',17)+(a.enabled?' 全部静音':' 开启声音'))}</h3>
 <div class="mix">${[['music','Music','配乐'],['ambient','Waves','环境音'],['action','AudioLines','战斗音效']].map(([id,key,label])=>`<label>${ic(key,16)}${label}<input aria-label="${label}音量" type="range" min="0" max="100" data-fader="${id}" value="${a.levels[id]}"><output>${a.levels[id]}</output></label>`).join('')}</div>
 <p>播放时可单独调整这三路声音。文字解说与字幕在观看设置中切换。</p>`
}

export function dateMenu(app){
 const t=app.t
 return `<h3>跳到指定时间 <small>GMT</small></h3>
 <form id="dateForm">
  <select name="date" aria-label="日期">${[-1,0,1].map(n=>`<option value="${n}" ${Math.floor(t/86400)===n?'selected':''}>${days(n*86400)}</option>`).join('')}</select>
  <input type="time" step="1" required name="hour" aria-label="时间" value="${gmt(t)}"><button>跳转</button>
 </form>
 <p>5 月 30 日 17:40 至 6 月 1 日 12:00。标尺按战况疏密分段，拖动可定位任意时刻。</p>`
}
function signalLog({command,sim}){
 const {history,latest,name}=command
 const lines=history.map(r=>`<button data-act="report" data-key="${r.t}" class="${r===latest?'active':''}"><small>${gmt(r.t,false)}</small>${esc(r.origin)}${ic('ChevronRight',14)}</button>`).join('')
 return `<h3>情报记录<small>${name} · ${history.length} 条</small>${idButton('fullChronology',ic('BookOpen',16)+' 退出指挥官视角，查看全史')}</h3>
 <div class="contents">
 <div class="chapterList">${lines}</div>
 <div class="eventsList"><small>${days(latest.t)}　${gmt(latest.t,false)} GMT</small><h2>${annotated(sim,latest.origin,false)}</h2>
 <p>${annotated(sim,latest.content,false)}</p>
 <p>仅展示截至当前时刻的已知情报。点选左侧记录可回到当时，也可在底部时间轴上另选日期。</p>
 ${idButton('notes',ic('Radio',14)+' 记录与来源')}</div></div>`
}
export function chapterMenu(app){
 if(app.command)return signalLog(app)
 const {db,now}=app.sim
 const i=app.browseChapter??now.chapter
 return `<h3>战役章节<small>${db.chapters.length} 章 · ${db.chron.length} 个时点</small>${idButton('begin',ic('CirclePlay',16)+' 从序章播放')}</h3>
 <div class="contents">
 <div class="chapterList">${db.chapters.map(c=>`<button data-act="chapter" data-key="${c.id}" class="${i===c.id?'active':''}"><small>${chapterNo(c.id)}</small>${c.title}${ic('ChevronRight',14)}</button>`).join('')}</div>
 <div class="eventsList"><small>${days(db.chapters[i].time)}　${gmt(db.chapters[i].time,false)} GMT</small><h2>${db.chapters[i].title}</h2><p>${db.chapters[i].summary}</p>
 ${db.chron.filter(e=>e.chapter===i).map(e=>`<button class="${now.id===e.id?'active':''}" data-act="event" data-key="${e.id}"><time>${gmt(e.time,false)}</time>${e.title}${ic('ChevronRight',13)}</button>`).join('')}
 </div></div>`
}
export const menus={view:cameras,settings,sound:mixMenu,speed:rateMenu,layers:layerMenu,calendar:dateMenu,chapters:chapterMenu}
export function popPosition(key){
 if(!key)return
 const node=$('popup'),btn=$(key==='calendar'?'hour':key),rect=btn.getBoundingClientRect()
 const below=rect.y<innerHeight*.5
 const left=clamp(rect.left+rect.width*.5-node.offsetWidth*.64,13,innerWidth-node.offsetWidth-13)
 const y=below?rect.bottom+14:rect.top-13-node.offsetHeight
 node.style.left=left+'px'
 node.style.top=clamp(y,11,innerHeight-node.offsetHeight-12)+'px'
}
