import {expenditureAt,ammunitionKeys,sideCalibre}from '../src/sim/expenditure.mjs'
import fs from 'node:fs'
import {Campaign}from '../src/sim/campaign.mjs'
import {commanders,reports}from '../data/commands.mjs'
import {nativeName}from '../src/sim/campaign.mjs'
import {gmt,dateString,compass,unproject}from '../src/sim/geo.mjs'
const dst='public/data/'
const db=JSON.parse(fs.readFileSync(dst+'battle.json','utf8'))
const sim=new Campaign(db,fs.readFileSync(dst+'tracks.bin').buffer)
const rows=['\uFEFF性质,GMT,日期,舰艇代号,舰名,舰队,航向_真北顺时针,航速_节,推演纬度,推演经度']
for(let t=db.start;t<=db.end;t+=300){
   const then='合理推演,'+gmt(t)+','+dateString(t)+','
   for(const s of sim.ships){
      if(t>s.lossAt)continue
      const p=sim.at(s.id,t)
      const [lon,lat]=unproject(p.x,p.z)
      rows.push(then+[s.id,nativeName(s),s.fleet,compass(p.bearing),p.speed.toFixed(2),lat.toFixed(5),lon.toFixed(5)].join(','))
   }
}
fs.writeFileSync(dst+'trajectory.csv',rows.join('\r\n')+'\r\n')
fs.writeFileSync(dst+'intelligence.json',JSON.stringify({note:'时刻为本站允许观察者获得该信息的时间。where 为推演中心的参考舰，不能据此判定报告者识别了具体舰名。ttl 为教学显示时间，单位为分钟。',commanders,reports},null,2))
console.log(rows.length-1,'estimated coordinates',sim.combat.salvos.length,'firing groups')

const writeCSV=(name,heads,rows)=>{
 const word=x=>/["\r\n,]/.test(x)?'"'+String(x).replaceAll('"','""')+'"':x
 fs.writeFileSync(dst+name+'.csv','\uFEFF'+[heads,...rows].map(row=>row.map(word).join(',')).join('\r\n')+'\r\n')
}
const {salvos,torpedoes}=sim.combat
writeCSV('searchlights',['性质','日期','开始GMT','结束GMT','照明舰推定','观察对象推定','灯型','依据','说明'],
 db.searchlights.map(v=>['目击照明，时段与舰艇配对为推演',dateString(v.start),gmt(v.start),gmt(v.end),v.from,v.to,v.mode==='signal'?'识别灯':'探照灯',v.refs.join(' '),v.note]))
writeCSV('torpedoes',['性质','发射日期','发射GMT','发射舰','目标示意','直航速度_节','方位_真北顺时针','发射距离_m','实际运行_m','最大航程_m','终止GMT','结果','命中舷侧','依据','说明'],
 torpedoes.toSorted((a,b)=>a.start-b.start).map(v=>['合理推演',dateString(v.start),gmt(v.start),v.from,v.to,v.speed,compass(v.heading),Math.round(v.launchRange),v.length.toFixed(0),v.range,gmt(v.finish),v.result==='hit'?'中':'未中',v.sign>0?'右':v.sign<0?'左':'',v.refs.join(' '),v.note]))
writeCSV('fire',['性质','日期','发射GMT','发射舰','目标示意','口径_mm','首发飞行_s','可见弹道数','战损演示关联','战史依据','时段说明','火炮资料','炮组','发射炮位_每弹一项'],
 salvos.map(f=>['合理推演',dateString(f.time),gmt(f.time),f.from.id,f.to.id,f.calibre,(f.stars[0].time-f.time).toFixed(2),f.stars.length,f.hits?.map(a=>a.desc).join(' · ')||'',f.window.refs.join(' '),f.window.note,f.arm.source??'经验插值',f.window.secondary?'副炮':'主炮',f.stars.map(k=>k.mount).join(' ')]))
writeCSV('damage',['日期','GMT','舰艇','事件','说明','停用炮塔','推演恢复GMT','证据','视觉效果推演','视觉持续秒_推演','改手动的炮塔'],
 db.damage.map(v=>[dateString(v.time),gmt(v.time),v.ship,v.kind,v.desc,v.disabled.join(' '),v.recover?gmt(v.recover):'',v.refs.join(' '),v.style,v.duration,v.manual||'']))
writeCSV('fleet',['舰艇代号','原名','中文名','舰队','编制','编队指挥官','舰长','级','全长_m','型宽_m','吃水_m','排水量近似_t','速度_kn','主炮门数','主炮_mm','其他武备','舷带最大_mm','损失节点GMT','名录索引'],
 sim.ships.map(s=>[s.id,nativeName(s),s.cn,s.fleet,s.formation.title,s.formation.command,s.captain,s.spec.key,s.spec.length,s.spec.beam,s.spec.draught,s.spec.displacement,s.spec.speed,s.spec.count,s.spec.calibre,s.spec.secondary,s.spec.belt,s.loss?dateString(s.lossAt)+' '+gmt(s.lossAt):'',s.reference]))
import {compareObservation}from '../src/sim/observations.mjs'
writeCSV('range-observations',['舰艇','海军部页码','原表午后时分秒','本展校时_秒','校时后GMT','原表目标概述','原表_码','注明估计','原表折算_米','相对方位_右正左负','比对舰_推定','复原舰心距_米','复原减原表_米','复原相对方位_右正左负','摘要','原始扫描','另一比对舰_推定','另一舰心距_米','另一差值_米','对读材料'],
 Object.values(db.ranges).flat().map(v=>{
   const r=compareObservation(sim,v)
   return [r.ship,r.page,r.clock,r.offset,gmt(r.time),r.object,r.yards??'',r.estimate?'是':'',r.metres?.toFixed(1)??'',r.train??'',r.target??'',r.model?.toFixed(0)??'',r.difference?.toFixed(0)??'',r.azimuth?.toFixed(1)??'',r.note,db.sources[r.page][2],r.alternate||'',r.alternateModel?.toFixed(0)??'',r.alternateDifference?.toFixed(0)??'',r.alternate?db.sources[r.ship==='monarch'?'D112':'D85'][2]:'']
 }))
import {airshipAltitude,height as flightHeight}from '../src/sim/witnesses.mjs'
const theatre=[]
for(const s of sim.visitors)for(let t=s.from;t<=s.to;t+=10){
 const p=sim.at(s.id,t),[lon,lat]=unproject(p.x,p.z)
 theatre.push(['合理推演',dateString(t),gmt(t),s.id,s.name,compass(p.bearing),p.speed.toFixed(2),lat.toFixed(5),lon.toFixed(5),s.air?(s.airship?airshipAltitude(t):flightHeight(t)).toFixed(1):'',s.refs.join(' ')])
}
writeCSV('witnesses',['性质','日期','GMT','代号','名称','真航向','航速_节','纬度_推演','经度_推演','离水高度_m','背景资料'],theatre)
writeCSV('barrier',['性质','日期','GMT_约','舰名','序号','船艉纬度_推演','船艉经度_推演','低潮下深度_英尺','来源','注'],
 sim.barrier.drops.map(q=>{
   const [lon,lat]=unproject(q.x,q.z)
   return ['合理推演',dateString(q.time),gmt(q.time),'abdiel',q.index+1,lat.toFixed(4),lon.toFixed(4),sim.barrier.feet,db.operationM.refs.join(' '),'无逐枚布放记录，按复原航迹等距分布。与 5 月 4 日雷障分开。']
 }))
writeCSV('construction',['舰艇代号','原名','承造厂','承造厂原文','下水','完工','动力','表列马力','计量口径','航速_节','续航_海里','资料','异文','取舍','校勘','下水日期对读','补充动力资料'],
 sim.ships.map(s=>{
  const b=s.build
  return [s.id,nativeName(s),b.yardCN,b.yard,b.launched,b.finished||'',b.machinery,b.hp.join('–'),b.transcription?'hp，测量方式待核':b.unit||'',b.reach?.[1]||'',b.reach?.[0]||'',db.sources[b.source][2],b.alternate||'',b.decision||'',b.compare?db.sources[b.compare][2]:'',b.parallel||'',b.powerSource?db.sources[b.powerSource][2]:'']
 }))
writeCSV('aftermath',['舰艇代号','原名','中文名','本役结局','损失事件_GMT','此后舰历','考证说明','资料编号','相关来源'],
 sim.ships.map(s=>{
  const refs=s.later?.refs||s.loss.refs
  return [s.id,nativeName(s),s.cn,s.loss?s.loss.desc:'本役幸存',s.loss?dateString(s.lossAt)+' '+gmt(s.lossAt):'',s.later?.note||'',s.later?.dispute||'',refs.join(' '),refs.map(k=>db.sources[k][2]).join(' ')]
 }))
writeCSV('ammunition',['代号','舰名','舰队','主炮_mm','副炮_mm','资料类型','主炮_英方报告','主炮_藤本','主炮_本展','副炮_英方或另注','副炮_藤本','副炮_本展','鱼雷_报告','鱼雷_本展','异文及收录范围','出处','查阅链接'],
 sim.ships.filter(s=>s.figures||s.ammo).map(s=>{
   const a=s.ammo,f=s.figures,r=expenditureAt(s),keys=[...new Set(ammunitionKeys(s))]
   return [s.id,nativeName(s),s.fleet,s.spec.calibre,sideCalibre(s)||'',a?.kind||'战后汇编',a?.main??'',f?.main??'',r.main,a?.secondary??'',f?.secondary??'',r.secondary,a?.tubes??'',r.tubes,
    [a?.note,f?.note].filter(Boolean).join(' '),keys.join(' '),keys.map(k=>db.sources[k][2]).join(' ')]
 }))
