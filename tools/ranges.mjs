import assert from 'node:assert/strict'
/** A reading is not a firing event. Keep order, literal clock and missing observations. */
export function ranges(text,byID,sources){
 const result={}
 let group
 for(const line of text.trim().split(/\r?\n/)){
    if(!line||line.startsWith('#'))continue
    if(line[0]==='@'){
      const [ship,page,offset,pair,...desc]=line.slice(1).split(' ')
      const [target,alternate,extra]=pair.split('+')
      assert(!extra&&(!alternate||byID[alternate]),line)
      assert(byID[ship]&&sources[page]&&Number.isFinite(+offset)&&(target==='-'||byID[target])&&desc.length,line)
      group={ship,page,alternate,offset:+offset,target:target==='-'?null:target,object:desc.join(' ')}
      result[ship]??=[]
      continue
    }
    const [clock,reading,note='',train,...etc]=line.split('|')
    const m=/^(\d{1,2})\.(\d{1,2})(?:\.(\d{1,2})|([¼½¾]))?$/.exec(clock)
    assert(group&&m&&+m[1]<=12&&+m[2]<60&&(!m[3]||+m[3]<60)&&!etc.length,line)
    assert(/^(?:~?\d+|-)$/.test(reading)&&(!train||Math.abs(+train)<=180),line)
    const time=(+m[1]%12+12)*3600+(+m[2])*60+(+m[3]||{'¼':15,'½':30,'¾':45}[m[4]]||0)+group.offset
    const yards=reading==='-'?null:+reading.replace('~','')
    result[group.ship].push({...group,clock,time,yards,estimate:reading[0]==='~',note,train:train?+train:null})
 }
 return result
}