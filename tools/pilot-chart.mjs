// Offline plotting for auditing ONLY. Units in local nautical miles.
import fs from 'node:fs'
import sharp from 'sharp'
import {sample,readTracks}from '../src/sim/tracks.mjs'
import {NM,gmt}from '../src/sim/geo.mjs'
const DB=JSON.parse(fs.readFileSync('public/data/battle.json')),shore=JSON.parse(fs.readFileSync('public/data/coast.json'))
const tracks=readTracks(Uint8Array.from(fs.readFileSync('public/data/tracks.bin')).buffer,DB.ships)
const crops=[
 ['forth',-319,-65,54,20,22,-4*3600,0,'lion southampton onslow warspite galatea falmouth',2],
 ['scapa',-298,99,32,21,34,-2*3600,0,'ironduke tipperary invincible active dublin',2],
 ['cromarty',-326,35,35,16,30,-2*3600,0,'orion ajax monarch kinggeorgev',2],
 ['jade',51,-190,50,33,20,0,5*3600,'g41 derfflinger koenig g39 v30 konig',2],
 ['skagen',95,-50,100,110,8,28*3600,35*3600,'b98',5],
 ['horn',22,-112,56,52,16,26*3600,30*3600,'westfalen moltke seydlitz pillau s24 s19 friedrichdergrosse',2],
 ['amrum',43,-163,44,52,19,29*3600,36*3600,'ostfriesland seydlitz pillau g40 g39 v73 g38',2],
 ['voyage',-3,-130,78,83,11,22*3600,30*3600,'seydlitz abdiel westfalen ostfriesland frankfurt s24 moltke',5],
 ['field',30,-122,38,38,21,24.39*3600,30.8*3600,'abdiel westfalen moltke ostfriesland pillau',5],
 ['reef',31,-120,32,32,27,26*3600,32*3600,'westfalen pillau seydlitz v4 g40 friedrichdergrosse',2]
]
for(const [id,e,n,w,h,k,t1,t2,ships,step]of crops){
 if(process.argv[2]&&!process.argv.slice(2).includes(id))continue
 const W=w*k,H=h*k
 const str=(x,y)=>[(x-e)*k,(n+h-y)*k].map(v=>+v.toFixed(2)).join(',')
 let l='',map='',photo=''
 for(const ring of shore){
   const pts=[]
   for(let j=0;j<ring.length;j+=2)pts.push(str(ring[j]/NM,-ring[j+1]/NM))
   l+='M'+pts.join(' ')+' Z'
 }
 for(let i=e;i<e+w;i++){
   if(i%step)continue
   map+=`<path d="M${str(i,n)}v-${H}"/><text x="${(i-e)*k+2}" y="17">${i}</text>`
 }
 for(let i=n;i<n+h;i++){
   if(i%step)continue
   map+=`<path d="M${str(e,i)}h${W}"/><text y="${(n+h-i)*k-2}" x="2">${i}</text>`
 }
 const colors=['#ffa000','#6cf2ff','#fff174','#ffc5e5','#bd92ff','#baffc1','#699eff']
 for(const [j,s]of ((process.env.SHIPS||ships).split(' ')).entries()){
    const c=colors[j%colors.length]
    if(!tracks[s])continue
    const pts=[]
    let dots=''
    for(let t=t1;t<=t2;t+=15){
       const q=sample(tracks[s],t),p=str(q.x/NM,-q.z/NM)
       pts.push(p)
       if(t%900===0)dots+=`<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="3"/>`
    }
    photo+=`<path d="M${pts.join(' ')}" stroke="${c}" stroke-width="1.65" fill="none"/><g fill="${c}">${dots}<text x="${26+j*129}" y="${H-10}">${s}</text></g>`
 }
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#15334b"/><path d="${l}" fill="#7c745c" fill-rule="evenodd"/><g font-family="Arial" font-size="14" stroke-opacity=".23" stroke="#fafafa" fill="white">${map}</g><g font-size="17" font-family="Arial">${photo}</g></svg>`
 await sharp(Buffer.from(svg),{limitInputPixels:false}).png().toFile('output/tmp/'+id+'.png')
}