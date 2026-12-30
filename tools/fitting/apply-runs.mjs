import fs from 'node:fs'
import assert from 'node:assert/strict'
const file='data/tracks.mjs'
const data=JSON.parse(fs.readFileSync('output/tmp/fit-runs.json'))
let txt=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
for(const [name,marks]of Object.entries(data)){
 const regex=new RegExp(' '+name+':(\\[.*\\])')
 assert.ok(txt.match(regex),name)
 const past=JSON.parse(txt.match(regex)[1])
 const next=[...past.filter(([t])=>t<marks[0][0]),...marks,...past.filter(([t])=>t>marks.at(-1)[0])]
 txt=txt.replace(regex,' '+name+':'+JSON.stringify(next))
}
fs.writeFileSync(file,txt)