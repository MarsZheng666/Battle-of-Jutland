import {chromium} from 'playwright'
import fs from 'node:fs'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1920,height:1080},locale:'zh-CN'})
p.setDefaultTimeout(5000)
const log=console.log, delay=n=>p.waitForTimeout(n), base='http://127.0.0.1:1921/'
const ev=(f, v)=>p.evaluate(f,v)
const record=(f,v)=>fs.appendFileSync(f+'.ndjson',JSON.stringify(v)+'\n')
p.on('console',m=>record('console',[m.type(),m.text(),m.location()]))
p.on('pageerror',e=>record('console',['pageerror',String(e)]))
p.on('requestfailed',r=>record('console',['requestfailed',r.url(),r.failure()]))
p.on('response',r=>{if(r.status()>=400) record('console',['http',r.status(),r.url()])})
const go=async (query='')=>{await p.goto(base+query);await delay(1250)}
const body=()=>p.locator('body').innerText()
const ui=()=>ev(()=>Array.from(document.querySelectorAll('a,button,input,select,summary,details,textarea,[role=button]')).filter(e=>e.offsetWidth>0&&e.offsetHeight>0).map(e=>e.outerHTML.split('>')[0]+'>'+e.innerText.slice(0,35)))
const snap=async(name,wait=200)=>{await delay(wait);const b=await p.screenshot({path:name+'.jpg',quality:94});await sharp(b).resize(1140).jpeg({quality:87}).toFile(name+'-s.jpg');record('captions',{name,url:p.url(),text:await body()})}
const click=(sel)=>p.locator(sel).first().click()
const tap=(s)=>p.getByText(s,{exact:true}).first().click()
const key=s=>p.keyboard.press(s)
const pos=(x,y)=>p.mouse.move(x,y)
const drag=async(x,y,a,b,n=12)=>{await pos(x,y);await p.mouse.down();await p.mouse.move(a,b,{steps:n});await p.mouse.up()}
const local = {}
const line = async (code)=>{try {let r=await eval('(async()=>{'+code+'})()');if(r!==undefined) log(r)} catch(e){log(e.message)}}
if(process.argv[2]) {
for(const c of fs.readFileSync(process.argv[2],'utf8').split('\n').filter(Boolean)){await line(c)}
} else {
const r=createInterface({input:process.stdin,terminal:false})
log('READY')
for await (let c of r) {if(c===':exit')break;if(!c.trim())continue;fs.appendFileSync('flow.txt',c+'\n');await line(c);log('DONE')}
}
await browser.close()
