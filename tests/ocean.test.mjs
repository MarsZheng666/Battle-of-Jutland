import test from 'node:test'
import assert from 'node:assert/strict'
import {bands,flows,bitreverse,waveSeed,phaseUniforms,PERIOD,DIM}from '../src/sim/spectrum.mjs'
import {Vector2}from 'three'
const cycle=x=>x-Math.round(x)
test('风浪基底在浮点原点变动及时间回绕处保持相位',()=>{
 const all=[...flows,...bands.map(b=>[b.L,0,0])]
 for(const t of [-.004,0,255.99,256.01,57343.99,57344.01,65536.0,125441]){
   const a=all.map(()=>new Vector2()),b=all.map(()=>new Vector2())
   for(const [x,z]of [[-2444,-61121],[245810,-81142],[3243,33811],[-500452,82139]]){
       const base={x:Math.floor(x/2048)*2048,z:Math.floor(z/2048)*2048}
       phaseUniforms(a,{time:t},base);phaseUniforms(b,{time:t+.02},{x:base.x+4096,z:base.z-2048})
       for(const [j,[L,u,v]]of all.entries()){
          assert.ok(Math.abs(cycle(b[j].x-a[j].x-(4096+.02*u)/L))<1.e-9)
          assert.ok(Math.abs(cycle(b[j].y-a[j].y-(-2048+.02*v)/L))<1.e-9)
       }
   }
 }
})
test('四段风浪能量有界，按索引倒序预存后可还原波数和空间方向',()=>{
 const fields=waveSeed()
 assert.ok(PERIOD>48*3600)
 for(let i=0;i<DIM;i++)assert.equal(bitreverse(bitreverse(i,DIM),DIM),i)
 for(const [j,{rms}]of bands.entries()){
    let variance=0
    for(let i=4*j*DIM*DIM;i<4*(j+1)*DIM*DIM;i+=4){
      variance+=.5*(fields[i]**2+fields[i+1]**2)*(fields[i+2]**2+fields[i+3]**2)
    }
    assert.ok(Math.abs(Math.sqrt(variance)-rms)<1e-7)
 }
})