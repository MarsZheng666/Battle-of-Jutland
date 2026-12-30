import {base,dir,save} from './helpers.mjs'
import {readFileSync} from 'node:fs'
const csv=(await (await fetch(base+'data/range-observations.csv')).text()).trim()
const rows=csv.split(/\r?\n/).slice(1).map(r=>r.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(f=>f.replaceAll('"','')))
if(rows.some(row=>row.length!==20))throw new Error('CSV schema')
const pairs=rows.filter(r=>r[12]!==''&&Number.isFinite(+r[12])).sort((a,b)=>Math.abs(+a[12])-Math.abs(+b[12]))
const reports=['first','sweep','controls','profiles','performance','physics','cold-session-0','cold-session-1','cold-session-2','finish','regenerate','more'].map(id=>JSON.parse(readFileSync(dir+id+'.json')))
const shots=reports.flatMap(q=>q.frames)
const summary={screenshots:shots.length,events:new Set(shots.map(f=>f.event)).size,browserReports:reports.length,
 failures:reports.flatMap(q=>q.failures),console:reports.flatMap(q=>q.console),runs:reports.map(r=>[r.task,r.readyMs,r.frames.length]),
 controls:reports.flatMap(r=>r.steps||[]).map(q=>[q.label,q.ok]),archiveRerun:!reports[3].error&&reports[3].frames.length===36,
 gunnery:{rows:rows.length,usable:pairs.length,mae:pairs.reduce((s,r)=>s+Math.abs(+r[12]),0)/pairs.length,medianAbsolute:(Math.abs(+pairs[Math.floor((pairs.length-1)*.5)][12])+Math.abs(+pairs[Math.floor(pairs.length*.5)][12]))/2,over2000:pairs.filter(r=>Math.abs(+r[12])>2000).length,largest:pairs.slice(-4).map(r=>r.slice(0,15))}}

save('summary',summary);console.log(summary)

