import {people}from '../../data/people.mjs'
import {esc}from './shared.mjs'
import {titleOf,nativeName}from '../sim/campaign.mjs'

const tags={GB:'英',DE:'德',DK:'丹'}
const captions={GB:'英国',DE:'德国',DK:'丹麦'}
const books=new WeakMap()
const escaped=v=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
export function lexicon(sim){
 if(books.has(sim))return books.get(sim)
 const index=new Map()
 for(const row of sim.actors){
    const title=titleOf(row)
    const item={fleet:row.fleet,key:row.id,action:'inspect',detail:nativeName(row)}
    index.set(title,item)
    // Abbreviated mentions where two ships share a noun. Avoid tagging
    // unqualified ordinary words like 命令, 防御 or 前卫 as ship names.
    if(['moltke','seydlitz','castor','magic','marne'].includes(row.id))index.set(row.cn,item)
    if(row.airship){index.set('L11 号飞艇',item);index.set('L 11',item)}
    if(row.id==='short184')index.set('肖特 184 型',item)
    if(row.id==='kinggeorgev')index.set('乔治五世国王号',item)
    if(row.id==='vondertann')index.set('冯·德·坦号',item)
 }
 for(const [key,[fleet,name,role]]of Object.entries(people)){
    index.set(key,{fleet,key,action:'officer',detail:name+' · '+role})
 }
 index.set('帕金',{fleet:'GB',detail:'英国水兵'})
 const names=[...index.keys()].sort((a,b)=>b.length-a.length)
 const regex=new RegExp(names.map(s=>/^[A-Z]\d/.test(s)?'(?<![A-Z0-9])'+escaped(s)+'(?![A-Z0-9])':escaped(s)).join('|'),'g')
 const book={regex,index}
 books.set(sim,book)
 return book
}
export function mentions(sim,text){
 const {index,regex}=lexicon(sim)
 return [...text.matchAll(regex)].map(hit=>({...index.get(hit[0]),name:hit[0],at:hit.index}))
}
export function annotated(sim,text,links=true){
 let html='',i=0
 for(const m of mentions(sim,text)){
   const fleet=m.fleet,action=m.action
   const active=links&&action
   const tag=active?'button':'span'
   const data=active?' type="button" data-act="'+action+'" data-key="'+esc(m.key)+'"':''
   const label=captions[fleet]+' · '+m.name+'　'+m.detail
   html+=esc(text.slice(i,m.at))
   html+=`<${tag} class="mention"${data} title="${esc(label)}"><i class="sideTag ${fleet}">${tags[fleet]}</i>${esc(m.name)}</${tag}>`
   i=m.at+m.name.length
 }
 return html+esc(text.slice(i))
}
