import {direction,cues,shots}from '../data/storyboard.mjs'
/** The static export contains facts and original Chinese narrative, no external HTML. */
import {contacts,assists,transfers} from '../data/contacts.mjs'
import {ranges}from './ranges.mjs'
import fs from 'node:fs'
import { strict as assert } from 'node:assert'
const read=(name)=>fs.readFileSync('data/'+name,'utf8').replace(/^\uFEFF/,'')
const json=name=>JSON.parse(read(name+'.json'))
const table=(name,delim='|')=>read(name+'.txt').trim().split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('#')).map(s=>s.split(delim))
export const time=(s)=>{
  let [dt,hh]=s.includes('/')?s.split('/'):['31',s]
  const [h,m,sec=0]=hh.split(':').map(Number)
  return (dt=='30'?-86400:dt=='01'||(!s.includes('/')&&h<12)?86400:0)+h*3600+m*60+sec
}
const shipyards=json('shipyards')
const sources=json('sources'), classes={},byID={},units={},ships=[],roster=json('roster')
const names=Object.fromEntries(table('names',' ').map(([k,...v])=>[k,v]))
const dates={v71:1916,v73:1916,v69:1916,g88:1916,g86:1916,g87:1916}
for(let [key,cn,type,length,beam,draught,displacement,speed,count,calibre,secondary,belt,stacks,layout,ids] of table('classes')){
 classes[key]={key,cn,type,length:+length,beam:+beam,draught:+draught,displacement:+displacement,speed:+speed,count:+count,calibre:+calibre,secondary,belt:belt=='-'?null:+belt,stacks:+stacks,layout}
 for(const id of ids.split(' ')){assert(!byID[id],id);byID[id]=key}
}
for(const [unit,title,command,route,list] of table('formations')){
 const fleet=unit.match(/^(G|T|R)/)?'DE':'GB'
 const ids=list.replaceAll('*','').split(' ')
 assert(!units[unit])
 units[unit]={unit,title,command,route,fleet,ids}
 if(names[unit])assert.equal(ids.length,names[unit].length,unit)
 list.split(' ').forEach((tag,i)=>{
   const id=ids[i], record=roster[id]
   assert(record&&byID[id],id)
   const build=shipyards[id]
   assert(build&&build.hp.length&&(!build.powerSource||sources[build.powerSource])&&sources[build.source]&&(!build.compare||sources[build.compare])&&build.launched<'1916-05-31',id+' construction')
   if(dates[id])record.completed=dates[id]
   ships.push({...record,build,id,cn:names[unit]?.[i]||record.name,flag:tag[0]=='*',fleet,unit,order:i,class:byID[id]})
 })
}
assert.equal(new Set(ships.map(s=>s.id)).size,250)
assert.equal(ships.filter(s=>s.fleet==='GB').length,151)
const refset=(s)=>s.trim().split(' ').map(k=>{if(!sources[k]&&/^[GH]\d+$/.test(k)){
 const [name,_,__,desc]=sources[k[0]], n=+k.slice(1)
 sources[k]=[name,(k[0]==='G'?'格罗斯':'哈珀')+' · 航迹图 '+n,'https://www.jutland1916.com/wp-content/uploads/'+String(n).padStart(2,'0')+(k[0]==='H'?'1':'')+'.jpg',desc]
}assert(sources[k],k);return k})
// Compare independent witnesses without folding a discrepancy into a
// derived firing allocation. Zero, a blank and a sunk ship are distinct.
const integer=(n)=>{
 if(n==null||n==='')return null
 assert(/^\d+$/.test(n),n)
 return +n
}
for(const [id,main,secondary,tubes,refs,kind,note]of table('expenditure')){
 const s=ships.find(s=>s.id===id)
 assert(s&&!s.ammo&&note,id)
 s.ammo={main:integer(main),secondary:integer(secondary),tubes:integer(tubes),kind,note,refs:refset(refs)}
}
for(const [id,main,secondary,calibre,note]of table('figures')){
 const s=ships.find(s=>s.id===id)
 assert(s&&!s.figures&&['PD','BB','BC'].includes(classes[s.class].type),id)
 const source=s.fleet==='GB'?'FJ51':'FJ52'
 s.figures={main:integer(main),secondary:integer(secondary),calibre:integer(calibre),note,source}
 assert(sources[source]&&(s.figures.secondary==null)===(s.figures.calibre==null),id)
}
for(const s of ships)assert.equal(!!s.figures,['PD','BB','BC'].includes(classes[s.class].type),s.id)
const chron=table('chronology').map(([s,c,ship,title,detail,src,note,shot],id)=>{
 assert(byID[ship]&&shot,ship);return {id,time:time(s),chapter:+c,ship,title,detail,refs:refset(src),note:note.replace(/^~/,''),approx:note[0]==='~',shot}
})
for(const q of chron){
 const seq=cues[q.time]||direction[q.shot]
 assert(seq?.length,'Unknown camera for '+q.title+' ('+q.shot+')')
 for(const track of seq){
    const [key,id]=track.split('@')
    assert(shots[key]||key==='chart',key)
    if(id)assert(byID[id]||id==='l11'||id==='short184'||id==='fjord',id)
 }
}
for(let k=1;k<chron.length;k++){
 const a=chron[k-1],b=chron[k]
 assert(a.time<b.time,b.title)
 assert(a.chapter<=b.chapter&&b.chapter<=a.chapter+1,'Chapter sequence at '+b.title)
}
const chapters=json('chapters').map(([title,en,_,summary],i)=>({id:i,title,en,summary,time:chron.find(e=>e.chapter===i).time}))
const damage=table('incidents').map(([ship,s,kind,desc,src,at,power,style,duration,disabled,recovery,shooter,manual])=>{
 assert(byID[ship]&&duration&&(!shooter||byID[shooter]),ship)
 if(recovery)assert(disabled&&time(recovery)>time(s),ship)
 return {ship,manual:manual||undefined,shooter:shooter||undefined,time:time(s),recover:recovery?time(recovery):undefined,kind,desc,refs:refset(src),at:+at,power:+power,style,duration:+duration,disabled:disabled?.split(' ').filter(Boolean)||[]}
}).sort((a,b)=>a.time-b.time)
const gunfire=table('fire').map(([a,b,from,to,km,src,note,count,mount,waves,station,aim])=>{
 assert(byID[from]&&(byID[to]||to==='l11'),from+' '+to)
 let start=time(a),end=time(b);assert(end>start)
 const secondary=mount==='secondary'||undefined,paired=mount==='paired'||undefined
 assert(!mount||secondary||paired)
 const salvo=(waves||undefined)?.split(' ').map(Number)
 if(salvo)assert.equal(salvo.length,+count)
 assert(!aim||aim==='short'||aim==='screens'&&station==='A'&&+count===1&&waves==='1')
 const stations=(station||undefined)?.split(' ')
 return {from,to,start,end,secondary,paired,stations,aim:aim||undefined,salvo,count:count?+count:undefined,reportedKm:+km||null,refs:refset(src),note}
})
const torpedoes=table('torpedoes').map(([from,to,s,speed,range,result,src,note,bias,slot,at,delay,launch])=>{
 assert(byID[from]&&byID[to]);return {from,to,time:time(s),speed:+speed,range:+range,result,refs:refset(src),note,
    launch:launch||undefined,bias:+bias||0,slot:+slot||0,at:at?+at:null,delay:+delay||0}
})
const searchlights=table('searchlights').map(([a,b,from,to,src,note,mode='beam'])=>{
 const start=time(a),end=time(b)
 assert(byID[from]&&byID[to]&&from!==to&&end>start&&note&&['beam','signal'].includes(mode))
 return {start,end,from,to,mode,refs:refset(src),note}
})
const loss=damage.filter(d=>d.kind=='lost')
assert.equal(loss.length,25);assert.equal(loss.filter(d=>ships.find(s=>s.id==d.ship).fleet==='GB').length,14)
for(const [ids,note,refs,dispute] of table('aftermath')){
 for(const id of ids.split(' ')){
   const s=ships.find(s=>s.id===id)
   assert(s&&!s.later&&note&&refs,id+' after the battle')
   s.later={note,refs:refset(refs.replace('*',s.build.source)),dispute}
 }
}
for(const s of ships)assert.equal(Boolean(s.later),!loss.some(d=>d.ship===s.id),s.id+' has either loss or later history')
import {operationM}from '../data/barrier.mjs'
const db={operationM,version:'1916.3',ranges:ranges(read('ranges.txt'),byID,sources),contacts,assists,transfers,start:chron[0].time,end:chron.at(-1).time,chapters,chron,ships,classes,units,damage,gunfire,torpedoes,searchlights,sources}
fs.mkdirSync('public/data',{recursive:true})
fs.writeFileSync('public/data/battle.json',JSON.stringify(db))
console.log('Catalogue',Object.entries(db).map(([k,v])=>typeof v==='object'?k+' '+Object.keys(v).length:'').filter(Boolean).join(' · '))
export default db
