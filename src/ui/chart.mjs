import {NM,DEG,TAU,bearing,range,compass,mix,clamp,positionText,project,unproject,gmt,days,lastWhere}from '../sim/geo.mjs'
import {drawPaths}from './paths.mjs'
import {titleOf,roles}from '../sim/campaign.mjs'
import {hornBank,lightvessel}from '../sim/barrier.mjs'
import {dir}from './shared.mjs'
import {reports,commanders}from '../../data/commands.mjs'

export const layerTypes=[
 ['name','舰艇名称',1],['dense','展开远舰名',0],['country','舰艇国籍',0],['unit','舰级与编队',0],['track','历史航迹',1],
 ['heading','当前航向',0],['speed','当前航速',0],['aim','射击目标',1],['distance','交战距离',1],
 ['reach','主炮射程',0],['shell','炮弹轨迹',1],['fish','鱼雷轨迹',1],['sight','能见度范围',0],['wind','风向与风速',1],
 ['grid','经纬网格',1],['rose','指北针与比例尺',1],['orders','战术命令',0],['event','关键事件',0],
 ['mine','布雷与触雷',1],['shoal','霍恩礁水道',1]
]
export const defaultLayers=()=>Object.fromEntries(layerTypes.map(([id,,flag])=>[id,!!flag]))
const sites=[
 [-3.05,58.91,'斯卡帕湾'],[-4.037,57.68,'克罗马蒂'],[-3.43,56.025,'罗塞斯'],[8.14,53.53,'威廉港'],[8.68,53.86,'易北河口'],
 [7.15,54.19,'黑尔戈兰'],[7.56,55.58,'霍恩礁'],[10.6,57.74,'斯卡恩角'],[7.98,58.1,'克里斯蒂安桑'],
 [-1.37,54.9,'桑德兰'],[8.41,55.465,'埃斯比约'],[3.7,54.91,'多格尔沙洲',1],[-5.02,56.42,'大不列颠',1],
 [9.85,56.47,'日德兰半岛',1],[7.36,52.41,'德意志帝国',1],[9.59,59.4,'挪威',1],[1.85,56.97,'北　海',2],
 [7.5,57.7,'斯卡格拉克海峡',1]
].map(([lon,lat,name,kind])=>[...project(lon,lat),name,kind])
const colour={DK:'#dacfb1',GB:'#8bbbd3',DE:'#e8907b',focus:'#ffe0a2',land:'#344244'}
const dot=(g,x,y,r,fill,stroke)=>{g.beginPath();g.arc(x,y,r,0,TAU);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.stroke()}}
const line=(g,x,y,a,b,col)=>{g.strokeStyle=col;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()}
const mapFont=(n,mono=false)=>mono?n+'px "IBM Plex Mono",monospace':n+'px system-ui,"Microsoft Yahei",sans-serif'
const ink=(g,s,x,y,col,outline=3.5)=>{
 if(outline){g.lineWidth=outline;g.strokeStyle='#091a23dc';g.strokeText(s,x,y);g.lineWidth=1}
 g.fillStyle=col;g.fillText(s,x,y)
}
// These automatic map inserts use the ships' current positions. Only the
// text selection changes. An explicit tactical view retains every label.
const inserts=[
 [59580,60420,{lion:'贝蒂',barham:'第五战列舰分队',southampton:'侦察线',lutzow:'希佩尔',konig:'德军主力前导',friedrichdergrosse:'舍尔'}],
 [69780,69900,{ironduke:'杰利科',marlborough:'第一战列舰分队',kinggeorgev:'第二战列舰分队',g41:'雷击方向',s35:'雷击方向',derfflinger:'德国战巡',friedrichdergrosse:'舍尔'}]
]
const scaleSize=(z,length=115)=>{
 let n=length/z/1000,base=10**Math.floor(Math.log10(n))
 return base*(n/base<1.55?1:n/base<3.5?2:n/base<7.5?5:10)
}
export function getCommand(sim,key){
 const data=commanders[key],t=sim.time,all=reports[key],i=Math.max(0,lastWhere(all,'t',t))
 const history=all.slice(0,i+1)
 const contacts=history.filter(q=>q.where&&t>=q.t&&t<q.t+q.ttl*60)
 const id=data.platforms.findLast(p=>p[0]<=t)[1]
 const s=sim.byId[id]
 return {...data,id,history,contacts,s,latest:all[i],fleet:s.fleet}
}

export function labelSize({w,sea,z},s,focus=false,hot=false){
 const base=w<700?13:w>=2160?16:14
 if(focus)return base+3
 if(hot)return base+2
 if(!sea)return base+Math.round(2*clamp((z-.022)*2))
 const cam=sea.camera.position,q=s.state
 const range=Math.hypot(q.x-sea.base.x-cam.x,cam.y,q.z-sea.base.z-cam.z)
 return base+Math.round(2*clamp((5200-range)/4800))
}
export class Chart{
 constructor(canvas,sim,coast){
   this.canvas=canvas;this.g=canvas.getContext('2d',{alpha:true})
   this.sim=sim
   this.coast=new Path2D()
   for(const ring of coast){
      this.coast.moveTo(ring[0],ring[1])
      for(let i=2;i<ring.length;i+=2)this.coast.lineTo(ring[i],ring[i+1])
      this.coast.closePath()
   }
   this.base=document.createElement('canvas')
   this.w=1;this.h=1;this.z=.02;this.x=0;this.y=0
   this.manual=false;this.zoomed=false
   this.taps=[];this.typography=[];this.labels=[];this.plotted={fish:0,shell:0}
   this.points=new Map()
   this.groups=Object.values(sim.db.units)
   this.priority=[...sim.actors].sort((a,b)=>(b.spec.length-a.spec.length)+(b.flag-a.flag)*95)
   this.probe={}
 }
 resize(w,h){
    if(this.w===w&&this.h===h&&this.dpr===devicePixelRatio)return
    this.w=w;this.h=h;this.dpr=devicePixelRatio
    const r=this.ratio=Math.min(2,devicePixelRatio,4650/Math.max(w,h))
    this.base.width=this.canvas.width=Math.round(w*r)
    this.base.height=this.canvas.height=Math.round(h*r)
    this.baseKey=''
 }
 reset(){this.manual=false;this.zoomed=false}
 pan(dx,dy){this.manual=true;this.x-=dx/this.z;this.y-=dy/this.z}
 zoom(d,x=this.ax,y=this.ay){
    const old=this.z
    this.z=clamp(old*Math.exp(-clamp(d,-320,320)*.00172),Math.min(this.w/1260000,this.h/1320000),3.6)
    if(x!==this.ax||y!==this.ay){
       this.x+=(x-this.ax)*(1/old-1/this.z);this.y+=(y-this.ay)*(1/old-1/this.z)
       this.manual=true
    }
    this.zoomed=true
 }
 auto(mode,focus,clean){
   const sim=this.sim,t=sim.time
   this.ax=this.w*(clean||this.w<840?.5:.565)
   this.ay=this.h*(clean?.5:this.h<580?.48:.47)
   const field=this.w<680?this.w*1.06:this.h
   if(this.manual)return
   if(mode==='strategy'||mode==='director'&&(t<51600||t>103000)){
      ;[this.x,this.y]=project(2.06,56.47)
      if(!this.zoomed)this.z=Math.min(this.h/979000,this.w/1170000)
   }else{
      let span=mode==='command'?88400:mode==='director'?96000:54600
      let centre=focus.state
      if(mode==='director'){
         const k=sim.now.time
         const a=sim.byId.lion.state,b=sim.byId.ironduke.state,d=sim.byId.friedrichdergrosse.state
         const mid=(p,q)=>({x:(p.x+q.x)*.5,z:(p.z+q.z)*.5})
         if(k>=64560&&k<72420){
            centre=mid(b,d);span=Math.max(44700,range(b,d)*2.16)
         }else if(focus.id==='abdiel'&&t>=90000){
            centre=mid(focus.state,sim.barrier.drops[0]);span=Math.max(40400,range(focus.state,sim.barrier.drops[0])*1.68)
         }else if(focus.id==='seydlitz'&&t>=95120){
            centre=focus.state;span=41300
         }else if(k>=72420&&k<99000){
            centre=mid(d,b);span=Math.max(62000,range(d,b)*1.44)
         }else{
            centre=mid(a,d);span=Math.max(86000,range(a,d)*1.73)
         }
      }
      this.x=centre.x;this.y=centre.z
      if(!this.zoomed)this.z=Math.min(field/span,this.w/(span*1.09))
   }
 }
 screen(x,z,h=0){
   if(this.sea)return this.sea.project(x,h,z)
   const a=(x-this.x)*this.z+this.ax,b=(z-this.y)*this.z+this.ay
   return {x:a,y:b,visible:a>=-10&&a<=this.w+10&&b>=-10&&b<=this.h+10}
 }
 world(x,y){return {x:(x-this.ax)/this.z+this.x,z:(y-this.ay)/this.z+this.y}}
 pick(x,y){
   for(const a of this.labels)if(x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h)return a.id
   let best=null,d=Infinity
   for(const [p,q,r,id]of this.taps){
      const n=Math.hypot(p-x,q-y)
      if(n<=r&&n<d){best=id;d=n}
   }
   return best
 }
 background(g,layers){
   const {z,w,h,ratio}=this
   const key=[Math.round(this.x*z),Math.round(this.y*z),z,this.ax,this.ay,layers.grid].join(':')
   if(key!==this.baseKey){
      const a=this.base.getContext('2d')
      this.baseKey=key
      a.setTransform(ratio,0,0,ratio,0,0)
      const fill=a.createRadialGradient(w*.53,h*.45,h*.026,w*.56,h*.4,w*.72)
      fill.addColorStop(0,'#1c3541');fill.addColorStop(.57,'#102732');fill.addColorStop(1,'#091821')
      a.fillStyle=fill;a.fillRect(0,0,w,h)
      a.save()
      a.translate(this.ax-this.x*z,this.ay-this.y*z);a.scale(z,z)
      for(let k=3;k>0;k--){
         a.lineWidth=(k*k*1.53)/z;a.strokeStyle=k===1?'#bdad86':'#708b8d36';a.stroke(this.coast)
      }
      a.fillStyle=colour.land;a.fill(this.coast,'evenodd')
      a.restore()
      if(layers.grid)this.grid(a)
      a.textAlign='center'
      for(const [x,y,n,k]of sites){
         const p=this.screen(x,y)
         if(!p.visible||k&&z>.012)continue
         if(!k)dot(a,p.x,p.y,2.22,'#dec38b','#1a2a30')
         a.font=k?'500 '+(k===2?24:16)+'px "Noto Serif SC Variable",serif':mapFont(12)
         ink(a,n,p.x,p.y+(k?2:19),k?'#e0ca988c':'#daccab',k?0:2)
      }
   }
   g.drawImage(this.base,0,0,w,h)
 }
 grid(g){
   const {z,w,h}=this,m=this.world(w*.5,h*.5),angle=unproject(m.x,m.z)
   const nice=v=>[.0005,.001,.002,.005,.01,.02,.05,.1,.25,.5,1,2,5,10].find(n=>n>=v)
   const dy=nice(94/(111120*z)),dx=nice(115/(111120*z*Math.cos(angle[1]*DEG)))
   const format=(v,n)=>Math.abs(+v.toFixed(4))+'°'+(n?v<0?'W':'E':v<0?'S':'N')
   g.font=mapFont(10,true);g.textAlign='left'
   const hi=this.world(0,0),lo=this.world(w,h)
   const a=unproject(hi.x,hi.z),b=unproject(lo.x,lo.z)
   for(let lat=Math.floor(b[1]/dy)*dy;lat<a[1]+dy;lat+=dy){
     const p=this.screen(...project(6,lat)),c=p.y
     line(g,0,c,w,c,'#9fb9c322')
     if(c>75&&c<h-52)ink(g,format(lat,false),14,c-6,'#9fb9c3a4',0)
   }
   for(let lon=Math.floor((a[0]-dx*2)/dx)*dx;lon<b[0]+dx*3;lon+=dx){
     const p=this.screen(...project(lon,a[1])),q=this.screen(...project(lon,b[1]))
     line(g,p.x,0,q.x,h,'#9fb9c322')
     ink(g,format(lon,true),mix(p.x,q.x,75/h)+6,84,'#9fb9c3a4',0)
   }
 }
 placeScale(g,bounds){
    const edge=Math.max(17,this.w*.032),bottom=Math.round((bounds?.lowerBound??this.h)-17)
    const min=(bounds?.header??0)+32
    const blocks=this.typography
    g.font=mapFont(11,true)
    const narrow=this.w<580||this.h<450
    for(const size of narrow?[75,48]:[115,76,46]){
      const km=scaleSize(this.z,size),L=km*1000*this.z
      const text=(km<1?Math.round(km*1000)+' m':Number(km.toPrecision(4))+' km')+(size>=75?'  /  '+(km/1.852).toPrecision(2)+' nmi':'')
      const w=Math.ceil(Math.max(g.measureText(text).width,L))
      const fits=(x,y)=>!blocks.some(r=>r.l<x+w+4&&r.r>x-4&&r.t<y+8&&r.b>y-24)
      const options=[bottom]
      if(bounds){
        const dock=blocks.find(r=>r.id==='transport')
        for(let y=(dock?.t??this.h)-13;y>=min;y-=19)if(Math.abs(y-bottom)>6)options.push(y)
      }
      for(const y of options){
        if(y<min)continue
        for(let x=edge;x<=this.w-w-12;x+=22)if(fits(x,y)){
           const box={l:x-5,r:x+w+5,t:y-25,b:y+9,id:'distance'}
           blocks.push(box)
           return {text,x,y,L,box}
        }
      }
    }
    return null
 }
 scale(g,{text,L,x,y}){
    g.font=mapFont(11,true);g.textAlign='left'
    ink(g,text,x,y-8,'#d0d8d8')
    for(let j=0;j<4;j++){
       g.fillStyle=j%2?'#10212a':'#aebec4';g.fillRect(x+j*L/4,y,L/4,3)
    }
    g.strokeStyle='#b5c5c8';g.lineWidth=.75;g.strokeRect(x,y,L,3)
 }
 clear(){this.g.clearRect(0,0,this.w,this.h);this.taps.length=0;this.labels.length=0;this.plotted.fishTips=this.plotted.shellTips=this.plotted.fish=this.plotted.shell=0}

 reserve(x,y,w,h){
   const r={l:x,r:x+w,t:y,b:y+h}
   if(x<5||x+w>this.w-5||y<57||y+h>this.h-36)return false
   if(this.typography.some(s=>s.l<r.r&&s.r>r.l&&s.t<r.b&&s.b>r.t))return false
   this.typography.push(r);return true
 }
 ring(g,q,r,stroke,text,dash=[8,7]){
   const p=this.screen(q.x,q.z)
   g.strokeStyle=stroke;g.setLineDash(dash);g.beginPath()
   if(!this.sea){
      g.arc(p.x,p.y,r*this.z,0,TAU);g.stroke()
      g.font=mapFont(12);g.textAlign='center'
      ink(g,text,p.x,p.y-r*this.z-7,stroke)
   }else{
      this.curve(g,192,i=>this.screen(q.x+Math.sin(i*TAU/192)*r,q.z+Math.cos(i*TAU/192)*r))
   }
   g.setLineDash([])
 }
 curve(g,n,f){
   g.beginPath()
   let on=false
   for(let i=0;i<=n;i++){
      const p=f(i)
      if(on&&(!this.sea||p.visible))g.lineTo(p.x,p.y)
      else g.moveTo(p.x,p.y)
      on=p.visible||!this.sea
   }
   g.stroke()
 }
 trail(g,s,focus){
    const {time,db}=this.sim,l=this.layers
    const q=s.state,t=this.tactical,sea=!!this.sea
    const major=s===focus
    const c=major?colour.focus:colour[s.fleet]
    const scale=sea?.04:this.z
    const p=this.screen(q.x,q.z)
    if(l.track&&(!sea||major||p.visible)&&(!this.command||s.fleet===this.command.fleet)){
      const len=Math.min(time-(s.from??db.start),scale<.003?14400:scale<.012?3900:scale<.12?1120:sea?167:390)
      const n=major?108:37
      g.lineWidth=major?2:1
      g.strokeStyle=c+(major?'b4':sea?l.dense?'9c':'4c':scale<.012?'4b':'72')
      this.curve(g,n,i=>{
        const a=this.sim.at(s.id,time-len+len*i/n,this.probe)
        return this.screen(a.x,a.z,.38)
      })
      g.lineWidth=1
    }
    if(l.heading){
       const u=clamp(79/scale,140,3300)
       g.strokeStyle=c+'9e';g.setLineDash([4,4])
       this.curve(g,12,i=>this.screen(q.x+Math.sin(q.bearing)*u*i/12,q.z-Math.cos(q.bearing)*u*i/12,.47))
       g.setLineDash([])
    }
 }
 gunline(g,s,focus){
    const {layers:l,sea}=this,q=s.state,o=q.target?.state
    if(!o||(!l.aim&&!l.distance)||this.command||o.sinking||o.lost)return
    const hero=s===focus||q.target===focus
    const aimHeight=q.target.air?o.heave:Math.max(3,q.target.plan.top)
    const a=this.screen(q.x,q.z,Math.max(3,s.plan.top)),b=this.screen(o.x,o.z,aimHeight)
    if(sea&&!(a.visible||b.visible))return
    const c=s===focus?colour.focus:colour[s.fleet]
    g.lineWidth=hero?1.5:1
    if(l.aim){
       g.strokeStyle=c+(hero?'c4':'77');g.setLineDash([7,6])
       this.curve(g,40,i=>this.screen(mix(q.x,o.x,i/40),mix(q.z,o.z,i/40),mix(s.plan.top,aimHeight,i/40)))
       g.setLineDash([])
       if(!sea||a.visible&&b.visible){
         const u=b.x-a.x,v=b.y-a.y,mag=Math.hypot(u,v)
         if(mag>46){
           g.save();g.translate(a.x+u*.68,a.y+v*.68)
           g.rotate(Math.atan2(v,u));g.beginPath();g.moveTo(-9,-4);g.lineTo(0,0);g.lineTo(-9,4)
           g.stroke();g.restore()
         }
       }
    }
    // One reading suffices when the two ships target one another.
    // Keep the range on the leader if the focus label is off screen.
    const reciprocal=sea&&this.w<580&&q.target===focus&&focus.state.target===s&&this.points.get(focus.id)?.visible
    if(l.distance&&(!sea||s!==focus)&&!reciprocal){
       const p=this.screen(mix(q.x,o.x,.46),mix(q.z,o.z,.46),8)
       const str=(range(q,o)/1000).toFixed(1)+' km'
       if(p.visible&&(hero||this.z>.023)&&this.reserve(p.x-39,p.y-12,78,22)){
         g.font=mapFont(hero?13:11,true);g.textAlign='center';ink(g,str,p.x,p.y+3,c,5)
       }
    }
    g.lineWidth=1
 }
 boat(g,s,focus){
   const l=this.layers,q=s.state,id=s.id
   const p=this.points.get(id)
   if(!p?.visible)return
   const primary=s===focus
   const c=primary?colour.focus:colour[s.fleet]
   const z=this.z
   const len=Math.max(primary?17:s.plan.large?10.5:s.spec.length>112?8.2:6.25,s.spec.length*z)
   const wid=Math.max(primary?6.8:s.plan.large?4.6:3.75,s.spec.beam*z)
   const x=p.x,y=p.y
   if(this.sea&&this.layers.name&&!this.layers.dense&&!primary){
     dot(g,x,y,1.61,c+'a5','#132638a1')
     this.taps.push([x,y,7,id])
   }
   if(!this.sea){
     g.save();g.translate(x,y);g.rotate(q.bearing)
     if(primary){
        dot(g,0,0,Math.max(13,len*.62),'#eeb96616','#ffdb91cf')
        dot(g,0,0,Math.max(16,len*.62+3),null,'#ffe7bb35')
     }
     g.beginPath()
     const k=wid*.5
     g.moveTo(0,-len*.56);g.lineTo(k,-len*.18)
     g.lineTo(k,len*.32);g.lineTo(0,len*.47);g.lineTo(-k,len*.32);g.lineTo(-k,-len*.18);g.closePath()
     g.lineWidth=.86;g.strokeStyle='#0b202e';g.fillStyle=c;g.fill();g.stroke()
     if(s.flag&&len>12)dot(g,0,0,1.33,'#192630')
     if(q.damage){
       if(q.sinking){line(g,-5,-5,5,5,'#ffae59');line(g,5,-5,-5,5,'#ffae59')}
       else if(q.fires.length)dot(g,k,0,2.38,'#ff993e','#46220c')
     }
     g.restore()
     this.taps.push([x,y,Math.max(9,Math.min(38,len*.5)),s.id])
     if(len>68){
       const co=Math.sin(q.bearing),sn=-Math.cos(q.bearing)
       for(let j=-3;j<=3;j++)this.taps.push([x+co*j*len*.123,y+sn*j*len*.123,Math.max(13,Math.min(38,len*.12)),id])
     }
   }
 }
 label(g,s,focus,hover){
   const l=this.layers,p=this.points.get(s.id),q=s.state
   if(!p?.visible||q.lost)return
   const main=s===focus,high=s.id===hover,sea=!!this.sea
   let parts=[],notes=[],more=[]
   if(l.country)parts.push(s.fleet==='DK'?'丹':s.fleet==='GB'?'英':'德')
   if(l.name)parts.push(titleOf(s))
   if(l.name&&this.brief?.[s.id]&&!l.unit)more.push(this.brief[s.id])
   if(l.heading)notes.push(dir(q.bearing))
   if(l.speed)notes.push(q.speed.toFixed(1)+' kn')
   if(l.unit)more.push(s.visitor?s.sub:s.spec.cn+'级 · '+s.formation.title)
   if(main&&q.target&&!this.command){
     if(l.aim)more.push('目标  '+titleOf(q.target))
     if(l.distance)more.push((range(q,q.target.state)*.001).toFixed(1)+' km')
   }
   if(main&&l.event&&!this.command)more.push(this.sim.now.title)
   const title=[parts.join(' · '),notes.join('  ')].filter(Boolean).join('  ')
   const lines=[title,more.join('   ')].filter(Boolean)
   if(!lines.length)return
   const x=p.x,y=p.y
   // Font sizes are in CSS pixels and are independent of the WebGL
   // rendering scale. Distance changes the label size only within bounds.
   const priority=s===focus.state.target
   const size=labelSize(this,s,main,priority||(!sea&&high))
   const font=mapFont(size)
   g.font=font;g.textAlign='left'
   const subSize=Math.max(12,size-2.5)
   const rowHeight=Math.ceil(size+5)
   const w=Math.ceil(Math.max(...lines.map((v,i)=>{
     g.font=mapFont(i?subSize:size)
     return g.measureText(v).width
   })))+18,h=lines.length*rowHeight+7
   const d=sea?main?29:14:main?18:10
   const offsets=sea?[[0,-d-h],[0,-d-h-43],[0,-d-h-83],[0,-d-h-121],[0,25]]:
    [[d+w/2,-h*.5],[-d-w/2,-h*.51],[0,-d-h],[0,d],[d+w/2,-h-27],[-d-w/2,31],[d+w/2,29],[-d-w/2,-h-29],[d+w/2,-h-69],[-d-w/2,72]]
   for(const [dx,dy]of offsets){
       const a=Math.round(x+dx-w*.5),b=Math.round(y+dy)
       if(!this.reserve(a,b,w,h))continue
       const c=main?colour.focus:colour[s.fleet]
       const opaque=main||high||sea
       line(g,x,y,clamp(x,a+2,a+w-2),clamp(y,b+2,b+h-2),c+(opaque?'ca':'72'))
       g.fillStyle=high&&sea?'#203a4bf5':opaque?'#0a1721d9':'#0c202ac6'
       g.fillRect(a,b,w,h)
       if(opaque){
          g.fillStyle=c;g.fillRect(a,b+1,2,h-2)
          dot(g,x,y,2.17,c,'#14202a')
       }
       for(let i=0;i<lines.length;i++){
          g.font=mapFont(i?subSize:size)
          ink(g,lines[i],a+9,b+rowHeight+1+i*rowHeight,i?'#d7deda':c,0)
       }
       this.labels.push({x:a,y:b,w,h,id:s.id,size})
       break
   }
 }
 contacts(g,command){
    g.font=mapFont(12);g.textAlign='center'
    const c=colour[command.fleet==='GB'?'DE':'GB']
    for(const d of command.contacts){
       const age=this.sim.time-d.seen
       const v=this.sim.at(d.where,d.seen)
       const e=this.screen(v.x,v.z)
       // A deliberately imprecise 2 km grid. The estimate is frozen at sighting time.
       const p=this.screen(Math.round(v.x/2000)*2000,Math.round(v.z/2000)*2000)
       const r=(3100+Math.max(0,age)*8.5)*this.z
       g.setLineDash([4,4]);dot(g,p.x,p.y,r,c+'10',c+'aa');g.setLineDash([])
       ink(g,'?   '+d.label+'   '+gmt(d.seen,false),p.x,p.y,c,4.3)
    }
 }

 draw({layers,focus,mode,hover,sea=null,command=null,clean=false,bounds=null}){
   const {w,h,g,sim,ratio:r}=this,t=sim.time
   g.setTransform(r,0,0,r,0,0);g.lineWidth=1;g.lineJoin='round'
   this.clear()
   this.sea=sea;this.command=command;this.layers=layers
   this.brief=mode==='director'&&!sea&&!layers.dense?inserts.find(([a,b])=>a<=t&&t<b)?.[2]:null
   this.typography.length=0;this.points.clear()
   const q=focus.state
   if(!sea){
     this.auto(mode,focus,clean)
     this.background(g,layers)
   }else if(layers.grid)this.worldGrid(g,sea)
   const list=sea?sea.fleet.visible.map(v=>v.ship):this.priority
   const side=command?.fleet
   const keep=list.filter(s=>s.state.visible&&!s.state.lost&&(!side||s.fleet===side))
   const coarse=!sea&&this.z<.0045
   if(sea&&!layers.dense){
      const order=s=>{
        const d=range(s.state,focus.state)
        return (d<3400?225:0)+(s.state.target===focus?218:0)+Number(!!s.flag)*45+s.spec.length-d*.008
      }
      keep.sort((a,b)=>order(b)-order(a))
   }
   const taking=this.sim.byId[hover]
   // Keep the 3D label under the pointer stable until the click lands.
   if(!sea&&taking&&keep.includes(taking)){keep.splice(keep.indexOf(taking),1);keep.unshift(taking)}
   const target=focus.state.target
   if(!side&&target&&keep.includes(target)){keep.splice(keep.indexOf(target),1);keep.unshift(target)}
   if(keep.includes(focus)){keep.splice(keep.indexOf(focus),1);keep.unshift(focus)}
   if(bounds&&!clean)this.typography.push(...bounds.blocks)
   this.ruler=layers.rose&&!sea?this.placeScale(g,bounds):null
   for(const s of keep){
      const p=s.state
      this.points.set(s.id,this.screen(p.x,p.z,sea?(s.air?p.heave:0)+s.plan.top+Math.min(13,s.plan.h*.08):0))
      if(!coarse||s.flag||s===focus)this.trail(g,s,focus)
   }
   if(!sea&&layers.shoal)this.shallows(g)
   if(!side&&layers.mine)this.barrier(g,focus)
   if(!sea)for(const {x,y,visible}of this.points.values())if(visible)this.typography.push({l:x-3,t:y-4,r:x+3,b:y+4})
   if(layers.sight)this.ring(g,q,sim.weather.visibility,'#94ccdfb3','能见度示意  '+(sim.weather.visibility/1000).toFixed(1)+' km')
   if(layers.reach&&focus.gun.range)this.ring(g,q,focus.gun.range,'#efc47eb3','主炮约 '+(focus.gun.range/1000).toFixed(1)+' km',[2,5])
   if(!side){
      for(const s of keep)if(s===focus||!coarse)this.gunline(g,s,focus)
      drawPaths(this,g,focus)
   }
   for(let i=keep.length-1;i>=0;i--)this.boat(g,keep[i],focus)
   if(command)this.contacts(g,command)
   const capacity=sea&&!layers.dense?clamp(Math.floor(w/148),3,16):Infinity
   for(const s of keep){
      if(this.labels.length>=capacity)break
      if(this.brief&&!this.brief[s.id]&&s!==focus&&s.id!==hover)continue
      if(!this.brief&&coarse&&s!==focus&&s.id!==hover&&!s.flag)continue
      this.label(g,s,focus,hover)
   }
   if(this.ruler)this.scale(g,this.ruler)
 }
 pilotNote(g,p,str,col){
   if(!p.visible)return
   g.save();g.font=mapFont(12);g.textAlign='left'
   const n=Math.ceil(g.measureText(str).width)
   const spots=[[20,-14],[20,25],[-20-n,-14],[-20-n,25],[20,47],[20,-43]]
   for(let dx of [54,87,126,170])spots.push([dx,-19],[-dx-n,-19],[dx,26],[-dx-n,26])
   for(const [x,y]of spots){
     const a=p.x+x,b=p.y+y
     if(!this.sea&&[...this.points.values()].some(q=>q.x>=a-8&&q.x<a+n+8&&q.y>=b-18&&q.y<b+8))continue
     if(!this.reserve(a-4,b-15,n+8,19))continue
     line(g,p.x,p.y,x>0?a-5:a+n+5,b-4,col+'90')
     g.fillStyle='#0e202bd4';g.fillRect(a-4,b-14,n+8,19)
     ink(g,str,a,b,col,0);break
   }
   g.restore()
 }
 shallows(g){
    if(this.z<.0017)return
    const ps=hornBank.map(a=>this.screen(...a))
    const h=this.screen(lightvessel.x,lightvessel.z)
    const [e,n]=project(...this.sim.db.operationM.vyl)
    const v=this.screen(e,n)
    g.save()
    g.lineWidth=1.18;g.setLineDash([3,3]);g.strokeStyle='#89bbbbad'
    this.curve(g,ps.length-1,i=>ps[i])
    g.fillStyle='#92c8bb1c';g.fill();g.setLineDash([])
    for(const [p,name] of [[h,'霍恩礁'],[v,'Vyl']]){
       if(!p.visible)continue
       dot(g,p.x,p.y,4.11,'#163947','#b5d8ce')
       line(g,p.x,p.y-7,p.x,p.y+7,'#b5d8ce')
       line(g,p.x-7,p.y,p.x+7,p.y,'#b5d8ce')
       this.pilotNote(g,p,name+' 灯船 · 约位','#c2d9cf')
    }
    if(this.z>.003)this.pilotNote(g,ps[28],'10 m 浅滩轮廓 · 德图 35','#9fc9be')
    g.restore()
 }
 barrier(g,focus){
    const {sim,sea,z}=this,n=sim.laid,{drops}=sim.barrier
    if(!n||sea&&focus.id!=='abdiel'&&focus.id!=='ostfriesland')return
    g.save()
    const ps=drops.slice(0,n).map(d=>this.screen(d.x,d.z,.12))
    const gold='#ebcb8e',detailed=sea||z>.037
    g.strokeStyle='#efc37f97';g.lineWidth=1.1
    if(!sea)this.curve(g,n-1,i=>ps[i])
    let last
    for(let i=0;i<ps.length;i++){
      const p=ps[i]
      if(!p.visible||last&&Math.hypot(last.x-p.x,last.y-p.y)<(detailed?5.5:3.6))continue
      last=p
      dot(g,p.x,p.y,detailed?2.54:1.325,detailed?'#282c2e':gold,gold)
      if(detailed){
        line(g,p.x,p.y-4.7,p.x,p.y-1.3,gold)
        line(g,p.x-3.9,p.y+2.25,p.x-1.1,p.y+.72,gold)
        line(g,p.x+3.9,p.y+2.25,p.x+1.1,p.y+.72,gold)
      }
    }
    if(!sea&&last&&(z>.002||focus.id==='abdiel')){
       const note='6 月 1 日布雷区 · '+n+' 枚  推演'
       this.pilotNote(g,ps[0].visible?ps[0]:ps.find(p=>p.visible),note,gold)
    }
    if(sim.time>=sim.oldMine.time){
       const p=this.screen(sim.oldMine.x,sim.oldMine.z,.11)
       if(p.visible){
         dot(g,p.x,p.y,5.3,'#573835','#f4ad99')
         for(let k of [-1,1])line(g,p.x-4,p.y+k*4,p.x+4,p.y-k*4,'#f4ad99')
         if(!sea&&z>.00164)this.pilotNote(g,p,'触雷处 · 5 月 4 日旧雷障（约）','#f4b69d')
       }
    }
    g.restore()
 }
 worldGrid(g,sea){
   const p=sea.base.clone().add(sea.camera.position)
   const [x,y]=unproject(p.x,p.z)
   const step=p.y<90?.002:p.y<330?.005:p.y<900?.01:p.y<4000?.025:.1
   const a=Math.round(x/step)*step,b=Math.round(y/step)*step
   g.strokeStyle='#cee1e340';g.lineWidth=.8
   for(let i=-12;i<=12;i++){
      this.curve(g,51,j=>this.screen(...project(a+(j-25)*step/2,b+i*step),.23))
      this.curve(g,51,j=>this.screen(...project(a+i*step,b+(j-25)*step/2),.23))
   }
 }
}
