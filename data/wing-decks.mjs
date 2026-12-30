// Early British 12-in battleships. Stations in metres, not pixel coordinates.
// Dimensions are read as fractions of the hull length between the extremities.
// Bellerophon NPA6832–3, Collingwood NPA8842–4 plans and the two R.A. Burt
// elevations provide control, but don't show the precise May 1916 gun ports.
// x, absolute z, tier, training angle at rest. 1 tier = 2.42 m between decks.
const plates={
 Bellerophon:{
  fore:[[30.45,3.04],[27.06,5.49],[18.27,5.49],[16.72,3.76]],
  aft:[[3.12,3.37],[-2.11,5.4],[-9.64,5.4],[-12.14,3.86]],
  forward:[[28.76,5,0,58],[24.01,5.5,0,82],[19.41,5.5,0,101]],
  after:[[-2.4,5.41,0,79],[-6.49,5.41,0,99],[-10.53,5.01,0,122]],
  walk:11.035,station:27.11,davits:-34.12
 },
 StVincent:{
  fore:[[30.81,3.52],[27.52,5.8],[18.24,5.8],[16.92,4.07]],
  aft:[[3.32,3.51],[-1.64,5.56],[-9.81,5.56],[-11.98,3.87]],
  forward:[[29.37,5.24,0,57],[24.97,5.83,0,78],[20.14,5.83,0,93],[25.41,5.12,1,78]],
  after:[[-1.92,5.57,0,75],[-6.12,5.57,0,96],[-10.21,5.41,0,122]],
  walk:11.25,station:27.39,davits:-35.24
 },
 Neptune:{
  fore:[[30.84,3.33],[27.61,6.01],[17.51,6.01],[15.23,4.87]],
  aft:[[-18.77,2.42],[-21.35,5.58],[-29.84,5.58],[-32.28,3.32]],
  forward:[[29.19,5.32,0,54],[24.18,6.02,0,75],[18.58,6.02,0,94],[25.52,5.38,1,67]],
  after:[[-21.47,5.59,0,78],[-25.42,5.59,0,94],[-29.62,5.56,0,117],[-26.64,5.21,1,106]],
  walk:12.48,station:27.66,offset:true
 },
 Colossus:{
  fore:[[33.18,3.55],[29.93,6.42],[19.48,6.42],[16.35,3.98]],
  aft:[[-19.56,2.41],[-22.58,5.38],[-31.23,5.38],[-33.92,2.69]],
  forward:[[31.31,5.68,0,48],[26.18,6.42,0,72],[20.71,6.42,0,95],[26.954,5.81,1,78],[21.88,5.81,1,89]],
  after:[[-22.87,5.38,0,77],[-26.96,5.38,0,97],[-31.23,5.38,0,123]],
  walk:12.42,station:29.65,offset:true
 }
}
export function wingDeck(k,base,top){
 const d=plates[k]
 if(!d)return null
 const stations=[]
 for(const side of [-1,1]){
   let j=0
   for(const list of [d.forward,d.after])for(const [x,z,tier,angle]of list){
      const front=list===d.forward,v=(front?top:base)+2.42*tier,home=side*angle*Math.PI/180
      stations.push({name:(side<0?'P':'S')+(++j)+'-4',x,z:z*side,rim:v+1.185,home,pitchY:0,pivot:0,
        k:.293,d:3.41,h:1.39,length:3.58,barrels:1,separation:0,bore:.102,secondary:true,
        light:true,bl:true,front,tier,sheltered:true,side})
   }
 }
 return {...d,stations}
}
export function wingNote(p){
 if(!p.shelter)return ''
 const s=p.shelter
 const note={
   Bellerophon:'竣工时有十六门四英寸炮，部分在主炮塔顶。参照战时改装记述移除塔顶炮，舰艉另复原高射炮平台。各舰拆移日期未能逐一核准。',
   StVincent:'竣工编制列二十门四英寸炮。前部改建、撤去塔顶炮后各书数量不一。前卫号残骸调查能确认后飞桥炮位及撤去塔顶炮，仍不足以确定全级逐舰配置。',
   Colossus:'主桅取消，前烟囱位于三脚桅之前。后部四门四英寸炮撤去时间有不同记述，这里按日德兰海战后拆除处理。'+(p.id==='hercules'?'指挥仪置于罗经台的后伸部分，X 塔增设测距仪。':'指挥仪位于观测桅楼之下。'),
   Neptune:'前桅位于前烟囱之前，后部保留三脚主桅。艇架按战时拆去前横梁后简化复原。尾鱼雷管是否已拆除及原管径的记载不一致。'
 }[p.key]
 return note+'本役四英寸平射炮推定前 '+s.forward.length*2+' 门、后 '+s.after.length*2+' 门。单炮位置及射界为推演，不能据此判定逐炮战果。'
}
