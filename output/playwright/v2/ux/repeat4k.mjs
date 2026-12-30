import {run} from './common.mjs'
await run('repeat4k',async({load,click,perf,record,shot,app})=>{
 await load('&speed=1&stats=1')
 await click('play')
 for(let i=0;i<5;i++)record('window-'+i,await perf(4200))
 await shot('repeat4k-end')
 record('final',await app(()=>({t:jutland.t,quality:jutland.quality,level:jutland.level,ratio:jutland.sea.ratio,stat:jutland.sea.stat,render:[document.getElementById('sea').width,document.getElementById('sea').height]})))
},{width:3840,height:2160})
