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