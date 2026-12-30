import {Anchor,ShipWheel,Ship,BookOpen,ScrollText,Compass,Map,Clapperboard,Film,Layers,Layers2,Volume2,VolumeX,Settings,Settings2,Maximize,Minimize,Expand,Eye,EyeOff,Play,Pause,SkipBack,SkipForward,RotateCcw,RotateCw,ChevronDown,ChevronUp,ChevronRight,ChevronLeft,ArrowLeft,ArrowRight,ChevronsRight,Clock3,Navigation,Wind,Waves,Sun,Sunset,Sunrise,Moon,CloudSun,BookMarked,X,PanelLeftClose,GalleryVerticalEnd,Library,Search,Check,CheckCheck,Info,ExternalLink,Flag,Move3d,Scan,Globe2,Binoculars,Minus,Plus,LocateFixed,ArrowUpRight,Timer,ChartNoAxesCombined,TableOfContents,List,AudioLines,Music,Headphones,Mic,Volume1,SlidersHorizontal,Target,Orbit,Move,Image,Route,MapPin,Focus,RefreshCcw,ArrowDownToLine,Video,Rotate3d,Star,CircleHelp,Keyboard,SquareArrowOutUpRight,Captions,Radio,FileText,Crosshair,MousePointer2,Fullscreen,MoveDiagonal2,CirclePlay,PauseCircle,StepForward,StepBack,PanelRight,NotebookText,Shield,Waypoints,MessageSquareText,Columns2,LayoutGrid,AlignLeft,ArrowUp,Milestone,PanelRightClose,History,Square,ArrowDown,Hand}from 'lucide'
import {compass,pad}from '../sim/geo.mjs'
const icons={Anchor,ShipWheel,Ship,BookOpen,ScrollText,Compass,Map,Clapperboard,Film,Layers,Layers2,Volume2,VolumeX,Settings,Settings2,Maximize,Minimize,Expand,Eye,EyeOff,Play,Pause,SkipBack,SkipForward,RotateCcw,RotateCw,ChevronDown,ChevronUp,ChevronRight,ChevronLeft,ArrowLeft,ArrowRight,ChevronsRight,Clock3,Navigation,Wind,Waves,Sun,Sunset,Sunrise,Moon,CloudSun,BookMarked,X,PanelLeftClose,GalleryVerticalEnd,Library,Search,Check,CheckCheck,Info,ExternalLink,Flag,Move3d,Scan,Globe2,Binoculars,Minus,Plus,LocateFixed,ArrowUpRight,Timer,ChartNoAxesCombined,TableOfContents,List,AudioLines,Music,Headphones,Mic,Volume1,SlidersHorizontal,Target,Orbit,Move,Image,Route,MapPin,Focus,RefreshCcw,ArrowDownToLine,Video,Rotate3d,Star,CircleHelp,Keyboard,SquareArrowOutUpRight,Captions,Radio,FileText,Crosshair,MousePointer2,Fullscreen,MoveDiagonal2,CirclePlay,PauseCircle,StepForward,StepBack,PanelRight,NotebookText,Shield,Waypoints,MessageSquareText,Columns2,LayoutGrid,AlignLeft,ArrowUp,Milestone,PanelRightClose,History,Square,ArrowDown,Hand}
export const $=id=>document.getElementById(id)
export function ic(name,size=19,cls=''){
 const elements=icons[name]
 if(!elements)throw Error('Unknown icon '+name)
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true" class="icon ${cls}">${elements.map(([tag,attrs])=>`<${tag} ${Object.keys(attrs).map(k=>k+'="'+attrs[k]+'"').join(' ')}/>`).join('')}</svg>`
}
export const esc=t=>String(t??'').replace(/[&<>'"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[m]))
export const iButton=(id,key,name,attrs='',size=20)=>`<button id="${id}" data-act="${id}" title="${name}" aria-label="${name}" class="ib" ${attrs}>${ic(key,size)}</button>`
export const idButton=(action,label,id='',cls='')=>`<button class="${cls}" data-act="${action}" data-key="${esc(id)}">${label}</button>`
export const num=i=>['〇','一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五'][i]
export const chapterNo=i=>i===0?'序章':i===15?'终章':'第'+num(i)+'章'
export const dir=r=>pad(compass(r),3)+'°'
export const flag=fleet=>`<img class="ensign" src="./${fleet}.svg" alt="${fleet==='DK'?'丹麦国旗':fleet==='GB'?'英国军旗':'德国军旗'}">`
export const outLink=(u,title,cls='sourceLink')=>`<a class="${cls}" href="${esc(u)}" target="_blank" rel="noreferrer noopener">${esc(title)}${ic('ArrowUpRight',14)}</a>`
export function makeRose(){
 const lines=Array.from({length:120},(_,i)=>`<path transform="rotate(${i*3})" d="M0 -55v${i%15===0?9:i%5===0?6:3}" stroke-width="${i%15===0?1.5:.75}"/>`)
 const points=Array.from({length:8},(_,i)=>{
   const l=i%2?21:32
   return `<g transform="rotate(${i*45})"><path d="M0 -${l}L4 -4L0 0Z" stroke-width=".7"/><path d="M0 -${l}L-4 -4L0 0Z" fill="currentColor" stroke="none"/></g>`
 })
 return `<svg viewBox="-65 -65 130 130" aria-label="视线方位与真北"><g transform="rotate(0)" id="dial" stroke="currentColor" fill="none">
 <circle r="58" opacity=".67" stroke-width=".65"/><circle r="47" opacity=".55" stroke-width=".7"/>
 ${lines.join('')}
 <g fill="currentColor" stroke="none" text-anchor="middle" font-family="'Cinzel Variable',serif" font-size="12" font-weight="600">
 <text y="-34" fill="#ffda94">N</text><text x="39" y="4">E</text><text y="43">S</text><text x="-39" y="4">W</text></g>
 <g opacity=".7">${points.join('')}</g>
 <circle r="2.75" fill="#132734" stroke-width="1"/>
 <path d="M0 -58L3 -49H-3Z" fill="#efc080" stroke="none"/></g>
 <path d="M-4 -64H4L0 -57Z" fill="#ffe0a1"/>
 </svg>`
}
// The engraving uses the same stations as the 3D hull. Bow at left.
export function profile(p){
 if(p.type==='merchant')return '<svg class="outline" viewBox="0 0 82 29" fill="currentColor" aria-hidden="true"><path d="M1 21Q27 23 81 22L78 26H2ZM26 22V18H43V22ZM27 18V15H32V18ZM35 19L34 8H37L38 19ZM66 22V19H74V22Z"/><path stroke="currentColor" stroke-width=".58" d="M15 24L17 7M55 23L57 3M10 14L16 21L20 15M49 14L55 21L59 15M78 23L79 15M17 7L57 3" fill="none"/></svg>'
 if(p.type==='airship')return '<svg class="outline" viewBox="0 0 166 54" fill="currentColor" aria-hidden="true"><path d="M2 26Q4 17 45 16H96Q134 16 157 23L165 26L157 29Q128 36 96 36H45Q4 35 2 26ZM130 22L153 16L162 19L163 25ZM130 30L153 37L162 34L163 27ZM35 37H56L55 40H38ZM100 37H117L115 40H102Z"/><path stroke="currentColor" stroke-width="1" d="M41 33V39M52 33V39M105 33V39M114 33V39"/></svg>'
 if(p.type==='aircraft')return '<svg class="outline" viewBox="0 0 126 48" fill="currentColor" aria-hidden="true"><path d="M7 14Q25 11 43 15L99 21Q119 3 124 21L118 26L34 23H7ZM18 3L51 2L52 4L18 5ZM1 39Q16 37 70 41L72 45H23ZM100 36L118 37L119 40L101 39Z"/><path d="M4 0V40M22 4L28 40M47 4L49 40M105 22L108 37M116 23V37" stroke="currentColor" stroke-width="2" fill="none"/></svg>'
 const h=p.h,t=p.top,b=p.bridge,r=p.side,L=p.length,m=p.large?1:p.med?.89:p.type==='cruiser'?.74:.54
 const path=d=>`<path d="${d}"/>`
 const rect=(x,y,w,h)=>`<rect x="${x-w/2}" y="${y}" width="${w}" height="${h}"/>`
 const wire=(x,y,a,b,u=.41)=>`<path d="M${x} ${y}L${a} ${b}" stroke="currentColor" fill="none" stroke-width="${u}"/>`
 let details=path(`M${-h} ${r-.75}L${-h+L*.036} -.33H${h-L*.027}L${h} ${t+1.9}Q${.38*L} ${t} ${p.step} ${t}V${r}Z`)
 details+=rect(0,r-1,L*.43,m*4)+rect(b,t-1,13.75*m,m*11.5)+rect(b,t+7*m,18.2*m,m*3.55)+rect(b-1,t+9*m,9*m,m*3.6)
 for(const [x,a,c,v]of p.stacksPlan)details+=rect(x,r,a,v-r)+rect(x,v-m,a*1.12,1.24*m)
 for(const [x,y,n,k,d]of p.masts){
   if(!n)continue
   details+=wire(x,r,x,y,1*m)+wire(x-10*m,y-8*m,x+10*m,y-8*m,.76*m)+rect(x,k,5.2*m,m*2.64)+wire(x,y,Math.sign(x)*h*.972,t,.36)
   if(n>1)details+=wire(x,k,x-(d||1)*9*m,t,1.35*m)
 }
 if(p.masts[1]?.[2])details+=wire(p.masts[0][0],p.masts[0][1]-4*m,p.masts[1][0],p.masts[1][1]-3*m)
 for(const {x,lvl,aft}of p.tors){
    const y=(x>=p.step?t:r)+lvl*4*m
    details+=rect(x,r-1,8.45*m,y-r+4.9*m)+rect(x,y+2*m,11.1*m,2.33*m)+wire(x,y+3.66*m,x+(aft?-1:1)*16.5*m,y+4.77*m,1.68*m)
 }
 const y=Math.max(...p.masts.map(a=>a[1]))
 return `<svg class="outline" viewBox="${-h-2} -${y+1} ${L+4} ${y+5}" fill="currentColor" aria-hidden="true"><g transform="scale(-1 -1)">${details}</g></svg>`
}
