import {bursts,emission}from '../sim/destruction.mjs'
import {lastWhere,clamp,mix,range,bearing,seed}from '../sim/geo.mjs'

const files=['north-sea','spray','turbine','heavy','impact','column']
export function acousticEvents(sim){
 const rows=[]
 const push=(time,p,kind,key,level,pitch,far)=>rows.push({time,x:p.x,y:p.y??0,z:p.z,kind,key,level,pitch,far})
 for(const q of sim.flak)push(q.time,q,'flak','flak'+q.i,.249,1.44+.32*seed(q.id),325)
 for(const v of sim.combat.salvos){
    const m=v.calibre/343
    for(const [i,round]of v.stars.entries()){
       const level=(.35+1.44*m)/Math.sqrt(v.stars.length)
       push(round.start,round.muzzle,'gun','gun'+v.id+'.'+i,level,1.36-.392*m+(seed(v.id+i)-.5)*.135,760+710*m)
    }
    const star=v.stars.find(k=>!k.hit)
    if(star){
       push(star.time,star,'splash','splash'+v.id,.27+.66*m,1.45-.38*m,341)
       push(star.time-.81,star,'pass','pass'+v.id,.076+.091*m,1.02,248)
    }
 }
 for(const [j,d]of sim.db.damage.entries()){
   const s=sim.byId[d.ship]
   const at=(delay=0)=>emission(s,d,{at:d.at,delay})
   for(const [i,b]of bursts(d).entries()){
     const p=emission(s,d,b),when=d.time+b.delay,k=b.kind+j+'.'+i
     if(b.kind==='blast')push(when,p,b.kind,k,2.46*b.gain,i?.75:.67,3130*b.gain)
     else if(b.kind==='underwater')push(when,p,b.kind,k,2.14*b.gain,.83,2150)
     else push(when,p,b.kind,k,Math.max(.28,d.power*1.6)*b.gain,.71+.28*seed(j),740)
   }
   if(d.style==='foregone'){
     push(d.time,at(),'break','tear'+j,1.07,.87,370)
     push(d.time+32,at(32),'sink','flood'+j,.93,.81,510)
   }
   if(d.kind==='lost'&&d.style!=='adrift'){
     const u=d.duration*.25,v=d.duration*.61
     push(d.time+u,at(u),'break','break'+j,.7,.64,510)
     push(d.time+v,at(v),'sink','sink'+j,1.4,.61,691)
   }
 }
 for(const c of sim.db.contacts){
   const p=emission(sim.byId[c.b],{time:c.time},{at:c.station,delay:0})
   push(c.time,p,'break','contact'+c.a,1.49,.86,630)
   push(c.time+.4,p,'splash','spray'+c.a,.88,1.32,410)
 }
 return rows.sort((a,b)=>a.time-b.time)
}
export function propagation(e,ear,heading){
 const r=Math.hypot(range(e,ear),(ear.y??0)-(e.y??0))
 return {distance:r,arrival:e.time+r/343,pan:Math.sin(bearing(ear,e)-heading)*.96,
         attenuation:Math.exp(-r/14900)*e.far/(e.far+r),
         cutoff:clamp(12100/(1+r/1236),470,14600)}
}
export class Sound{
 constructor(sim,notify,settings={}){
   this.sim=sim;this.notify=notify
   this.events=acousticEvents(sim)
   this.levels={music:45,ambient:69,action:73,voice:0,...settings}
   this.enabled=false;this.touched=false;this.running=false
   this.sources=new Set();this.fired=new Set()
   this.buffers={};this.loops={};this.live={}
   this.listening=false;this.last=null;this.lastShot=null;this.shotCount=0
   // Preload local compressed sound without starting an audio context.
   this.data=Promise.allSettled(files.map(async id=>{
      const r=await fetch('./audio/'+id+'.mp3')
      if(!r.ok)throw Error('Audio '+id+' '+r.status)
      return [id,await r.arrayBuffer()]
   }))
   this.speech=window.speechSynthesis
   this.speech?.getVoices()
 }
 hasSpeech(){
   return this.speech?.getVoices().find(v=>/^zh[-_](CN|Hans)/i.test(v.lang))||this.speech?.getVoices().find(v=>/^zh$/i.test(v.lang))
 }
 async init(){
   try{
      if(!this.ctx){
        const ctx=this.ctx=new AudioContext({latencyHint:'interactive'})
        const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-15;compressor.ratio.value=5;compressor.connect(ctx.destination)
        this.out=ctx.createGain();this.out.gain.value=0;this.out.connect(compressor)
        for(const k of ['ambient','music','action']){
            const node=ctx.createGain();node.connect(this.out);this.live[k]=node
        }
        this.noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
        const a=this.noise.getChannelData(0)
        let state=356839
        for(let j=0;j<a.length;j++){
           state=Math.imul(1664525,state)+1013904223|0
           a[j]=state/2147483648
        }
        this.ready=this.data.then(async data=>{
           const results=await Promise.allSettled(data.map(async r=>{
             if(r.status==='rejected')throw r.reason
             const [k,array]=r.value
             this.buffers[k]=await ctx.decodeAudioData(array)
           }))
           const missing=files.filter((_,i)=>results[i].status==='rejected')
           if(missing.length)this.notify('部分声音资源不可用（'+missing.join('、')+'），其余声部继续播放。')
           this.loop('music',this.buffers['north-sea'],'music',1)
           this.loop('spray',this.buffers.spray,'ambient',.62)
           this.loop('turbine',this.buffers.turbine,'ambient',.4)
           this.loop('wind',this.noise,'ambient',.026,'lowpass',459)
           this.loop('fire',this.noise,'action',0,'lowpass',1543)
           this.loop('flood',this.buffers.spray,'action',0,'lowpass',870)
           this.listening=true
        })
      }
      await this.ctx.resume()
      await this.ready
      this.adjust()
   }catch(err){
      this.enabled=false;this.notify('音频无法启动，已保留字幕和战场画面。')
   }
 }
 loop(id,buffer,bus,level,type,hz){
    const ctx=this.ctx,n=ctx.createBufferSource(),a=ctx.createGain()
    n.buffer=buffer||this.noise;n.loop=true
    // Keep automation targets valid for a missing local stem without playing noise.
    const silent=!buffer
    let p=n
    if(type){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;n.connect(f);p=f}
    a.gain.value=level
    if(!silent){p.connect(a);a.connect(this.live[bus]);n.start(0,id==='fire'?1.925:0)}
    this.loops[id]={gain:a.gain,rate:n.playbackRate}
 }
 adjust(){
    if(!this.ctx)return
    const k=this.ctx.currentTime
    for(const [name,g]of Object.entries(this.live)){
      const scale={music:1.16,ambient:1.07,action:1.12}[name]
      g.gain.setTargetAtTime(scale*this.levels[name]/100,k,.054)
    }
    this.out.gain.setTargetAtTime(this.running&&this.enabled?1:0,k,this.enabled?.12:.025)
 }
 enable(on,user=true){
    if(user)this.touched=true
    this.enabled=on
    if(on)this.init()
    else this.stop()
    this.adjust()
    if(on&&this.running)this.speak(true)
 }
 level(k,value){
    this.levels[k]=value
    if(value>0&&!this.enabled)this.enable(true)
    this.adjust()
    if(k==='voice'){
      clearTimeout(this.timer)
      this.timer=setTimeout(()=>this.speak(true),380)
    }
 }
 play(on){
    if(on&&!this.touched&&!this.enabled)this.enable(true,false)
    this.running=on
    if(on){if(this.enabled)this.init();this.speak(true)}
    else this.stop()
    this.adjust()
 }
 reset(){
    this.last=null;this.stop()
    this.lastScript=null;this.script=null
 }
 stop(){
    this.spokenAt=null
    clearTimeout(this.timer)
    if(this.utterance){this.speech.cancel();this.utterance=null}
    for(const node of this.sources)try{node.stop()}catch{}
    this.sources.clear();this.fired.clear()
 }
 setScript(s){
    this.script=s
    if(this.lastScript!==s&&this.running)this.speak()
 }
 speak(force=false){
    if(!force&&this.script===this.lastScript)return
    if(this.utterance){this.speech.cancel();this.utterance=null}
    this.spokenAt=null
    this.lastScript=this.script
    const voice=this.hasSpeech()
    if(!voice||!this.levels.voice||!this.enabled||!this.running||!this.script)return
    const u=this.utterance=new SpeechSynthesisUtterance(this.script.replace(/(\d),(\d)/g,'$1$2'))
    u.voice=voice;u.lang='zh-CN';u.rate=1.02;u.volume=this.levels.voice*.01
    this.spokenAt=0
    this.voiceUntil=performance.now()+1000*Math.min(48,5+u.text.length*.46)
    u.onboundary=e=>{if(this.utterance===u)this.spokenAt=e.charIndex}
    u.onend=()=>{if(this.utterance===u){this.utterance=null;this.spokenAt=this.script?.length??null}}
    u.onerror=()=>{if(this.utterance===u){this.utterance=null;this.spokenAt=null}}
    this.speech.speak(u)
 }
 // Wait at the end of an entry, never across a user seek. A missing
 // engine completion callback cannot block the tour indefinitely.
 speaking(){
   if(!this.utterance||!this.enabled||!this.levels.voice)return false
   if(performance.now()<this.voiceUntil)return true
   this.speech.cancel()
   this.utterance=null;this.spokenAt=null
   return false
 }

 tick(ear,view,subject,speed){
    const sim=this.sim,t=sim.time
    if(!this.enabled||!this.running||!this.listening)return
    const a=this.loops,n=this.ctx.currentTime,q=subject.state
    const altitude=ear.y??0
    const r=Math.hypot(range(ear,q),altitude-(q.heave??0)),near=1/(1+r/451)
    const v=clamp(q.speed/23),fromWind=clamp(sim.weather.windSpeed/7)
    const fade=(p,x)=>p.setTargetAtTime(x,n,.21)
    if(this.nextMix==null||n>this.nextMix){
      this.nextMix=n+.112
      fade(a.wind.gain,.014+.046*fromWind)
      fade(a.spray.gain,(.34+v*.39+fromWind*.19)/(1+Math.max(0,altitude-58)/158))
      fade(a.turbine.gain,(.31+v*.81)*near*(q.deadMachinery?0:1))
      fade(a.turbine.rate,.57+v*.64)
      fade(a.fire.gain,near*Math.min(.13,q.fires.length*.068))
      fade(a.flood.gain,near*(q.sinking&&!q.lost?1.13:q.adrift?.41:0))
      fade(a.flood.rate,.61)
      fade(a.music.gain,this.utterance?.55:1)
    }
    let past=this.last
    const moved=this.ear&&Math.hypot(range(this.ear,ear),altitude-this.ear.y)>630
    if(past===null||past>t||t-past>36||moved){
       past=t-.75
       this.fired.clear()
    }
    this.last=t;this.ear={x:ear.x,y:altitude,z:ear.z}
    const hdg=bearing(ear,view)
    const ev=this.events,i=lastWhere(ev,'time',t),j=lastWhere(ev,'time',past-91)
    const queue=[]
    if(this.fired.size>370)this.fired.clear()
    for(let k=i;k>j;k--){
       const e=ev[k]
       if(this.fired.has(e.key))continue
       const p=propagation(e,ear,hdg)
       if(p.arrival<=past-.005||p.arrival>t||p.distance>29900)continue
       this.fired.add(e.key)
       let volume=p.attenuation*e.level
       if(speed>8)volume/=Math.min(4,(speed/6)**.31)
       if(volume>.006)queue.push({e,p,volume})
    }
    if(queue.length){
       queue.sort((a,b)=>b.volume-a.volume)
       const cap=speed>19?2:4
       for(const [k,{e,p,volume}]of queue.slice(0,cap).entries()){
         if(volume<.3&&n<this.lastShot+.086&&speed>5)continue
         this.lastShot=n;this.shotCount++
         if(this.sources.size<66)this.hit(e,p,volume,n+k*.013)
       }
    }
 }
 hit(e,p,v,n){
    const c=this.ctx
    const stage=c.createStereoPanner(),filter=c.createBiquadFilter()
    stage.pan.value=p.pan;filter.type='lowpass';filter.frequency.value=p.cutoff
    filter.connect(stage).connect(this.live.action)
    const hold=(node,tail)=>{
      this.sources.add(node)
      node.onended=()=>{this.sources.delete(node);node.disconnect()}
      node.start(n+tail)
    }
    const sample=(key,amp,tone=1,after=0)=>{
      if(!this.buffers[key])return
      const src=c.createBufferSource(),g=c.createGain()
      src.buffer=this.buffers[key];src.playbackRate.value=e.pitch*tone
      g.gain.value=v*amp;src.connect(g).connect(filter)
      hold(src,after)
    }
    const partial=(tone,end,span,amp,when=0,type='sine')=>{
       const osc=c.createOscillator(),g=c.createGain(),start=n+when
       osc.type=type;osc.frequency.setValueAtTime(tone,start);osc.frequency.exponentialRampToValueAtTime(end,start+span)
       g.gain.setValueAtTime(.00001,start);g.gain.linearRampToValueAtTime(v*amp,start+.017);g.gain.exponentialRampToValueAtTime(.00001,start+span)
       osc.connect(g).connect(filter);hold(osc,when);osc.stop(start+span)
    }
    switch(e.kind){
     case 'gun':
       sample('heavy',1.24);partial(128*e.pitch,33,.97,.164)
       sample('heavy',.24,.81,.37+.55*clamp(p.distance/4800))
       break
     case 'flak':
       sample('impact',.84,1.74);sample('heavy',.21,1.92,.054)
       partial(245,103,.22,.124)
       break
     case 'pass':
       partial(1269,370,.52,.122,0,'triangle')
       sample('impact',.31,2.01,.38);break
     case 'splash':sample('column',1);break
     case 'underwater':
       filter.frequency.value=Math.min(p.cutoff,525)
       sample('impact',.85,.66);partial(108,34,.84,.39)
       sample('column',.73,.81,.094);partial(72,42,1.59,.26,.124)
       partial(287,176,.44,.099,.29,'triangle')
       break
     case 'blast':
       sample('heavy',1.19);sample('heavy',.72,.64,.227)
       sample('column',.46,.7,.5);partial(112,28,2.4,.29)
       sample('heavy',.29,.87,1.36);break
     case 'strike':
       sample('impact',.82,1.32)
       partial(603,415,.733,.147);partial(1281,991,.42,.074,.07,'triangle');break
     case 'break':
       for(const u of [487,892,1604,2361])partial(u,u*.8,2.64,.071,seed(u)*.63,'triangle')
       sample('impact',1.04,.57,.67);break
     case 'sink':sample('column',.92,.57);sample('impact',.6,.58,.76);break
     default:
       sample('impact',1.34,1.13);sample('heavy',.77,1.18)
       partial(84,35,1.23,.138)
       partial(1254,923,.64,.056,.083,'triangle')
    }
 }
}
