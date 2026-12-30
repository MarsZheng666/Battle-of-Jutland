import {chromium}from 'playwright'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {bands,DIM,waveSeed,bitreverse,PERIOD}from '../src/sim/spectrum.mjs'
import {weather}from '../src/sim/weather.mjs'
import {TAU}from '../src/sim/geo.mjs'
const url=process.argv[2]||'http://127.0.0.1:1916/'
const folder=process.argv[3]||'output/tmp/sea/'
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']})
const v={width:1920,height:1080}
const page=await browser.newPage({viewport:v})
const report={url,ua:browser.version(),errors:[],comparison:[],seeks:[]}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,220))})
const inputs=new Map()
const coeff=waveSeed()
function at(t,j,x,y){
 const w=weather(t),{energy,L}=bands[j]
 const dx=.819*(1-energy)+energy*w.flowX,dz=.574*(1-energy)+energy*w.flowZ
 const h=Math.hypot(dx,dz)
 const c=[0,0,0,0]
 for(let a=0;a<DIM;a++)for(let b=0;b<DIM;b++){
    const i=4*((j*DIM+a)*DIM+b),kx=coeff[i+2],kz=coeff[i+3],q=Math.hypot(kx,kz)
    if(q<.0001)continue
    const wind=Math.max(0,(kx*dx+kz*dz)/(q*h))
    const m=Math.sqrt(.135+4.61*wind**4)
    const omega=Math.round(PERIOD/TAU*Math.sqrt(9.81*q))*TAU/PERIOD
    const theta=(kx*x+kz*y)*L/DIM-t*omega,r=Math.cos(theta)*m,s=Math.sin(theta)*m
    const real=r*coeff[i]-s*coeff[i+1],imag=s*coeff[i]+r*coeff[i+1]
    c[0]-=kx*imag;c[1]-=kz*imag;c[2]+=real;c[3]+=real*q
 }
 return c
}
const seek=async(t,mode='follow',id='lion')=>{
   await page.evaluate(({t,mode,id})=>{
     const a=window.jutland
     a.play(false)
     if(!a.clean)a.action('clean')
     a.mode(mode,id);a.seek(t)
   },{t,mode,id})
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
}
async function measure(t){
 const coords=[[0,0],[17,7],[244,13],[58,97],[176,244],[87,16],[128,199]]
 const frames=await page.evaluate(coords=>{
    const {renderer:r,seaField:f}=jutland.sea
    if(!f||!f.enabled)return null
    function float(k){
      const s=k>=32768?-1:1,e=k>>10&31,m=k&1023
      return s*(e?Math.pow(2,e-15)*(1+m/1024):m*Math.pow(2,-24))
    }
    return f.out.map(rt=>{
       const data=new Uint16Array(4*rt.width*rt.height)
       r.readRenderTargetPixels(rt,0,0,rt.width,rt.height,data)
       const sum=[0,0,0,0]
       for(let i=0;i<data.length;i++)sum[i%4]+=float(data[i])**2
       return {rms:sum.map(q=>Math.sqrt(q*4/data.length)),points:coords.map(([x,y])=>Array.from(data.subarray((x+y*rt.width)*4,(x+y*rt.width)*4+4),float))}
    })
 },coords)
 if(!frames)return
 for(let j=0;j<frames.length;j++){
    const delta=frames[j].points.flatMap((p,i)=>{const c=at(t,j,...coords[i]);return p.map((v,a)=>v-c[a])})
    const mean=Math.sqrt(delta.reduce((z,v)=>z+v*v,0)/delta.length)
    const max=Math.max(...delta.map(v=>Math.abs(v)))
    report.comparison.push({t,j,rms:frames[j].rms,max,mean})
    console.log(t,j,frames[j].rms.map(v=>v.toFixed(4)).join('/'),max.toFixed(6),mean.toFixed(6))
 }
}
const capture=async(t,tag='')=>{
  await seek(t)
  const data=await page.screenshot({animations:'disabled'})
  const out=folder+'jump'+t+tag
  if(!tag)await sharp(data).jpeg({quality:93}).toFile(out+'.jpg')
  inputs.set(t+tag,await sharp(data).extract({left:0,top:852,width:1920,height:228}).greyscale().raw().toBuffer())
}
function difference(a,b){
 const A=inputs.get(String(a)),B=inputs.get(String(b))
 let n=0,z=0,max=0
 for(let j=0;j<A.length;j++){const d=Math.abs(A[j]-B[j]);n+=+(d>18);z+=d;max=Math.max(max,d)}
 const d={a,b,n:n/A.length,mad:z/A.length,max}
 report.seeks.push(d);console.log(a,b,d.n.toFixed(4),d.mad.toFixed(2))
}
try{
  await page.goto(url+'?quality=3&inspect=1&clean=1')
  await page.waitForSelector('body[data-ready=true]')
  await page.waitForTimeout(325)
  for(const t of [57343.99,57344.01,57344.03,57344.05]){
    await capture(t)
    if(t===57343.99||t===57344.01)await measure(t)
  }
  await seek(66598,'director','invincible')
  await page.screenshot({path:folder+'grid.jpg',quality:94})
  await capture(57343.99,'back')
  difference(57343.99,57344.01)
  difference(57344.01,57344.03)
  difference(57344.03,57344.05)
  difference(57343.99,'57343.99back')
  assert.ok(!report.errors.length)
  assert.ok(!report.comparison.some(v=>v.max>.004),'DFT error')
}finally{
  await browser.close()
  fs.writeFileSync(folder+'samples.json',JSON.stringify(report,null,2))
}