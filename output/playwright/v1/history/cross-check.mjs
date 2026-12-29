import {chromium} from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const folder=path.dirname(fileURLToPath(import.meta.url)), out=name=>path.join(folder,name)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1920,height:1080}})
try{
await page.goto('http://127.0.0.1:1921/?inspect=1&chartOnly=1')
await page.waitForSelector('body[data-ready="true"]',{timeout:40000})
const data=await page.evaluate(()=>{
 const {sim,db}=window.jutland, ships=sim.ships, by=sim.byId
 const at=(id,t)=>sim.at(id,t),d=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z),deg=a=>Math.round((a*180/Math.PI+720)%360),br=(p,q)=>deg(Math.atan2(q.x-p.x,p.z-q.z))
 const t=x=>Math.floor(x/100)*3600+x%100*60
 function row(id,time){const p=at(id,time);const lat=57-p.z/111120, lon=6+p.x/111120/Math.cos((lat+57)*Math.PI/360); return {id,time,lat:+lat.toFixed(5),lon:+lon.toFixed(5),east:+(p.x/1852).toFixed(3),north:+(-p.z/1852).toFixed(3),course:deg(p.bearing),kn:+p.speed.toFixed(2)}}
 function pair(ids,time){const [id,k]=ids.split(' ');let p=at(id,time),q=at(k,time);return {ids,time,m:Math.round(d(p,q)),br:br(p,q),hd1:deg(p.bearing),hd2:deg(q.bearing),kn1:+p.speed.toFixed(2),kn2:+q.speed.toFixed(2)}}
 let pairs=[];for(const [ids,...times]of [
 ['galatea b109',1420,1428,1431],['galatea elbing',1434,1436],['barham lion',1432,1440,1545,1548,1556,1602,1640,1648],['derfflinger princessroyal',1548,1552,1558],['lion lutzow',1522,1534,1548,1552,1602,1612,1620,1629,1640],['lutzow derfflinger',1542,1548,1552,1612],['konig grosserkurfurst',1525,1535,1548,1600,1815,1833,1915],['invincible derfflinger',1824,1826,1828,1830],['barham vondertann',1608],['ironduke invincible',1840,1850,1857],['benbow invincible',1857],['konig marlborough',1816,1818,1822,1826],['newzealand indefatigable',1601,1602],['warspite warrior',1819,1822,1825,1827],['galatea phaeton',1428],['vondertann indefatigable',1602],['derfflinger queenmary',1626],['ironduke lion',1800,1801,1810,1814,1815],['lion konig',1801,1814],['ironduke konig',1814,1829,1831,1835,1905,1913,1915,1917,1925],['ironduke derfflinger',1913,1915],['marlborough grosserkurfurst',1912,1915],['colossus derfflinger',1911,1917],['konig southampton',1900,1904],['invincible lutzow',1820,1826,1830],['lion invincible',1830,1840,1845],['lutzow g39',1848,1855,1900,1905],['g39 moltke',2120,2130,2155,2200],['g38 lutzow',2545,2605],['defender onslow',1915,1935,2000,2300,2500,2600,3100],['engadine warrior',1915,1935,2000,2300,2500,2600,3100,3225],['nassau spitfire',2334],['elbing posen',2340],['broke sparrowhawk',2355],['thuringen blackprince',2404,2409],['southampton frauenlob',2215,2223],['faulknor pommern',2605,2610],['westfalen ironduke',2300,2330,2400,2430,2500,2600,2640,2730]
 ])for(const k of times)pairs.push({...pair(ids,t(k)),time:k});
const losses=db.damage.filter(x=>x.kind==='lost').map(x=>row(x.ship,x.time));
const guns=db.gunfire.map(f=>{const a=by[f.from],b=by[f.to],salvos=a.salvos.filter(s=>s.window===f);let max=0,min=Infinity,over=0,total=0;for(let i=f.start;i<=f.end;i+=5){let dist=d(at(f.from,i),at(f.to,i));max=Math.max(max,dist);min=Math.min(min,dist);if(dist>a.gun.range)over++;total++}return {ids:f.from+' '+f.to,t:f.start,report:f.reportedKm,open:Math.round(d(at(f.from,f.start),at(f.to,f.start))),lo:Math.round(min),hi:Math.round(max),limit:a.gun.range,overPct:Math.round(over*100/total),n:salvos.length,hits:salvos.filter(x=>x.hit).length}})
const fish=sim.combat.torpedoes.map(x=>({id:x.from+' '+x.to,start:Math.round(x.start),end:x.time,run:Math.round(x.length),speed:x.speed,result:x.result,finalGap:Math.round(d(x.origin,x.end)-x.speedMS*(x.time-x.start)),initial:Math.round(d(x.origin,at(x.to,x.start)))}))
const select={};for(const k of [0,100,230,1200,1420,1548,1552,1602,1626,1633,1640,1648,1655,1700,1800,1802,1804,1806,1808,1810,1814,1815,1819,1820,1822,1825,1829,1830,1833,1835,1836,1838,1840,1850,1855,1857,1900,1904,1913,1915,1917,1919,1921,1923,1928,1932,2007,2019,2101,2110,2117,2124,2127,2200,2330,2400,2500,2610,2639,2730,2920,3100,3600])select[k]=ships.filter(x=>['BB','BC','PD'].includes(x.spec.type)||'g39 engadine warrior defender onslow'.split(' ').includes(x.id)).map(s=>row(s.id,t(k)))
const contacts=['nassau spitfire','elbing posen','broke sparrowhawk','defender onslow','engadine warrior','g39 moltke','lutzow g39','g38 lutzow','lion invincible','tiger queenmary'].map((ids,i)=>{const [lo,hi]=[[2320,2350],[2320,2410],[2340,2410],[1910,3600],[1910,3225],[2110,2210],[1840,1910],[2535,2605],[1830,1900],[1626,1630]][i];let best={m:Infinity};for(let x=t(lo);x<=t(hi);x++){const r=pair(ids,x);if(best.m>r.m)best=r}return best});
const shipsum=ships.map(s=>({id:s.id,name:s.name,cn:s.cn,flag:s.flag,class:s.class,unit:s.unit,year:s.commission||s.completed,captain:s.captain,hits:s.hits,photo:!!s.photo,hasRef:!!s.reference,action:s.windows.length,salvos:s.salvos.length,dmg:s.damage.length,loss:s.lossAt,nation:s.fleet}))
const peak=[];for(const s of ships){let best=0,idx=0,count=0;for(let i=db.start;i<Math.min(s.lossAt,db.end);i+=15){const p=at(s.id,i);if(p.speed>best){best=p.speed;idx=i}if(p.speed>s.spec.speed*1.1)count++}peak.push({id:s.id,max:+best.toFixed(2),rated:s.spec.speed,time:idx,excessSec:count*15})}
const damage=db.damage.map(x=>({...x,...row(x.ship,x.time),shot:sim.combat.salvos.find(a=>a.hit===x)?.from.id,fish:sim.combat.torpedoes.find(a=>a.to===x.ship&&a.time===x.time)?.from}));
return {shipsum,losses,contacts,select,pairs,guns,fish,peak,damage,events:db.chron.map(e=>({id:e.id,t:e.time,title:e.title,refs:e.refs}))}
})
fs.writeFileSync(out('data.json'),JSON.stringify(data,null,1));console.log('ranges',data.pairs,'contacts',data.contacts,'outOfRange',data.guns.filter(g=>g.overPct>8||g.n===0),'fish',data.fish,'excess speed',data.peak.filter(x=>x.excessSec>1000),'no photos',data.shipsum.filter(x=>!x.photo).length)
}finally{await browser.close()}
