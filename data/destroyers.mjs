// A ship name can select a different fitting even within one class.
// Only documented groups receive separate patterns. Stations on the
// general arrangements are reconstructions, not survey marks.
const set=s=>new Set(s.split(' '))
const qf=set('shark owl unity ardent fortune garland')
const thorn=set('milbrook minion michael munster')
const admiralty=set('moorsom morris')
const twinBoiler=set('V1 G7 S13 V189')
export function boatGun(c,s){
 if(c.type==='TB')return twinBoiler.has(c.key)?'NDE88S':c.key==='B97'?'NDE105T':'NDE88T'
 if(!['DD','DL','ML'].includes(c.type))return null
 return c.key==='Acheron'||c.key==='Acasta'&&!qf.has(s.id)?'NB4B':'NB4Q'
}
export function fitting(c,s){
 if(c.key==='M'){
   if(thorn.has(s.id))return 'ThornycroftM'
   if(admiralty.has(s.id))return 'OriginalM'
 }
 if(c.key==='Acasta'){
   if(s.id==='ardent')return 'ArdentK'
   if(s.id==='fortune')return 'FortuneK'
   if(s.id==='shark')return 'SharkK'
   if(s.id==='spitfire')return 'SpitfireK'
   if(qf.has(s.id))return 'QFK'
 }
 if(c.key==='Laforey'&&s.id==='lydiard')return 'FairfieldL'
 if(c.key==='Acheron'){
    if(s.id==='acheron'||s.id==='ariel')return 'ThornycroftI'
    if(s.id==='oak')return 'YarrowI'
 }
 return c.key
}
const stations={
 // Stacks use true metres forward. The I class had two 12-pounders
 // outboard between the funnels. Only the standard K layout places
 // a single torpedo tube between funnels 2 and 3.
 Acasta:[[12.32,4.71,-6.95],[-19.24,0,1],[-29.41,0,0],[-15.83,11.52],.76],
 ArdentK:[[10.21,-4.31],[2.94,0,1],[-28.02,0,0],[-16.71,12.39],.98],
 FortuneK:[[12.62,4.42,-6.69],[-.93,0,1],[-27.84,0,0],[-16.71,12.49],.86],
 Acheron:[[9.62,-1.92],null,[-25.24,0,0],[-13.29,12.41],1.01],
 ThornycroftI:[[10.55,-1.83],null,[-25.43,0,0],[-13.23,12.35],1.04],
 YarrowI:[[8.51,-2.48],null,[-25.27,0,0],[-13.96,12.53],1.12],
 Laforey:[[8.97,-4.21],[2.24,0,1],[-28.31,0,0],[-14.68,12.57],1.18],
 FairfieldL:[[12.08,4.73,-5.94],[-.84,0,1],[-28.39,0,0],[-15.69,12.69],.96],
 M:[[11.89,3.71,-6.91],[-1.29,0,1],[-29.26,0,1],[-17.03,12.93],.86],
 ThornycroftM:[[12.27,4.06,-6.43],[-1.08,0,1],[-29.49,0,1],[-17.04,13.27],.96],
 OriginalM:[[11.29,3.09,-7.38],[-1.95,0,1],[-29.24,0,0],[-17.19,12.88],.84],
 Yarrow:[[8.24,-4.53],[1.93,0,1],[-28.54,0,0],[-14.78,12.79],1.24]
}
export function destroyerPlan(c,s){
 const k=fitting(c,s),row=stations[k]||stations[c.key]
 if(!row)return null
 const L=c.length,th=k==='ThornycroftM',d=th?2.461:k==='ArdentK'?2.743:c.key==='Acheron'?2.443:2.19
 const [funnels,mid,aft,rear,ratio]=row
 const guns=[L*(k==='FortuneK'?.338:.329),...mid?[mid]:[],aft]
 const stacks=funnels.map((x,i)=>{
    const diameter=d*ratio*(k==='Yarrow'&&!i?1.17:1)
    const f=c.key==='Acheron'&&!i?.784:c.key==='Laforey'?.181:0
    return [x,diameter,th?1.864:Math.min(2.71,diameter),L*.102+f+(th?.75:0)]
 })
 const masts=[[L*.199,21.78,1,14.46,-1],[...rear,1,8.97,1]]
 return [guns,stacks,masts,L*.238,L*.201,th?2.569:2.274,1.76,c.key==='Acheron'?[.5*(funnels[0]+funnels[1])]:[]]
}
export function isStandardK(c,s){return c.key==='Acasta'&&!['ardent','fortune'].includes(s.id)}
export function deckNote(s){
 const p=s.plan,k=p?.pattern
 if(!p?.boatGun)return ''
 const h=({
    SharkK:'逐舰档案 SK1916 记为 Mk IV。部分舰级表将其列入采用 Mk VIII 的批次，在此保留差异。艏艉炮先后被毁，后续仅中炮继续射击。',
    SpitfireK:'左舷舰艏的白色 41 见本舰 6 月 2 日战损照片。右舷标字及尺寸为推演。',
    ArdentK:'丹尼船厂特型，采用两座烟囱，第二门炮置于前后锅炉舱之间。',
    FortuneK:'菲尔菲尔德船厂特型，中炮位于后两烟囱之间的高平台上。舰艏外飘，未取得线型实测尺寸。',
    FairfieldL:'对照 IWM Q 75135 复原菲尔菲尔德船厂的三烟囱外形。其余三艘参战的本级舰为两烟囱。',
    ThornycroftM:'桑尼克罗夫特特型。按较高的干舷和侧壁较平的烟囱复原。具体尺寸取同级近似值。',
    OriginalM:'采用早期 M 级三轴方案，中炮在后两根烟囱之间。',
    M:'按后续海军部 M 级复原。艉部 4 英寸炮架设于升高的平台。',
    Yarrow:'亚罗厂方案。前烟囱合并烟道，双轴。后部炮位和艇架为推演。',
    B97:'部分资料将换装 10.5 厘米炮定在 1916 年 3 至 4 月。缺少逐艇换装证明，此处采用已换炮的解释。',
    G101:'资料仅确认在 1916 年换装。未取得月份，按原装 8.8 厘米炮推演。'
 })[k]||''
 const label=({NB4B:'4 英寸后装炮 Mk VIII',NB4Q:'4 英寸速射炮 Mk IV',NDE88S:'短管 8.8 厘米炮',NDE88T:'45 倍径 8.8 厘米炮',NDE105T:'45 倍径 10.5 厘米炮'})[p.boatGun]
 const order=isStandardK(p,s)?'中炮移至第二鱼雷管之后，前鱼雷管在二、三号烟囱间。':''
 return h+order+'模型采用'+label+'。炮座和炮盾细部按同期构造推演。甲板上的防滑铺面参照同期涂装综述，铺设范围与材质颜色为艺术复原。'
}
