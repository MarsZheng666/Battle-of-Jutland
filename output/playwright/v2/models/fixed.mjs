import {registerHooks}from 'node:module'
import{fileURLToPath}from 'node:url'
import{relative}from 'node:path'
import{execFileSync}from 'node:child_process'
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const diff=new Set(execFileSync('git',['diff','--name-only','4fa76f4','--','src','data'],{encoding:'utf8',cwd:root}).trim().split(/\r?\n/))
registerHooks({
 load(url,context,next){
  if(url.startsWith('file:')){
   const f=relative(root,fileURLToPath(url)).replaceAll('\\','/')
   if(diff.has(f)&&f.endsWith('.mjs'))return {shortCircuit:true,format:'module',source:execFileSync('git',['show','4fa76f4:'+f],{encoding:'utf8',cwd:root})}
  }
  return next(url,context)
 }
})
