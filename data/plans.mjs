import {wingDeck}from './wing-decks.mjs'
import {baseline}from './optics.mjs'
import {earlyWorks}from './early.mjs'
import {highSeas}from './high-seas.mjs'
import {sixInch,returns}from './dreadnoughts.mjs'
import {cruiser,cruisers}from './german-cruisers.mjs'
import {propellerCount,tubeLayout}from './outfit.mjs'
/**
 * Parametric lines and deck plans. Local positions in metres. X increases toward the bow.
 * Kept separate from the renderer so a replacement drawing only changes one record.
 * Jane 1919 recognition sketches are not scale builders' plans. Match to photos,
 * armament inventories and pre-refit profiles. See docs/舰型与图像.md.
 *
 * record = [main gun centres (optional athwartship / upper tier), funnel footprints and caps,
 *           fore + aft mast [x,height,legs,spotting platform height,foot orientation],
 *           bridge centre x, foc'sle step x, freeboard, foc'sle height increment, secondary stations]
 */
function germanPlan(key,guns,stacks,stays,bridge,step,second){
 const {funnels,heights,lower,side,raise}=highSeas[key]
 return [guns,stacks.map((v,i)=>[...v,funnels[i]]),stays.map((x,i)=>[x,heights[i],1,lower*(i?.946:1)]),bridge,step,side,raise,second]
}
export const capitalPlans={
 Lion:[
   // Turret spacing from NPB5846/47 (magazine and trunk centres) checked
   // against RQM. Superstructure and boat shifts are reconstructed.
   [59.59,[46.83,0,1],-9.01,-70.24],[[21.87,4.84,5.68,25.12],[6.91,7.37,5.85,25.33],[-30.39,6.45,5.89,25.12]],
   [[26.9,47.3,3,29.4,-1],[-36.76,42.2,1,26.11]],30.76,-60.24,5.47,2.88,[37.41,33.18,28.59,31.09,-31.77,-37.6,-43.22,-49.01]
 ],
 QueenMary:[
   [59.47,[46.66,0,1],-9.39,-70.72],[[22.31,4.75,5.28,25.38],[7.38,7.12,6.64,25.61],[-30.81,6.6,4.52,25.41]],
   [[27.66,47.16,3,29.2,-1],[-36.98,42.5,1,26.72]],31.52,-60.86,5.44,2.8,[37.32,33.84,29.1,30.72,-31.2,-37.84,-43.54,-49.21]
 ],
 Tiger:[
   // NPC3383. Short signal/derrick post among the funnels. No post-1918
   // mainmast, flying-off platforms, director tops or deflection scales.
   [57.78,[44.04,0,1],-23.04,-66.36],[[18.41,6.22,5.93,25.83],[4.78,7.72,6.19,25.83],[-10.37,7.42,6.12,25.83]],
   [[27.81,48.15,3,30.31,-1],[10.87,21.57,0,16.25]],31.44,-38.42,5.28,2.96,[23.02,12.28,1.45,-8.46,-18.2,-32.36]
 ],
 Invincible:[
   // RMG NPB4633 & NPB4642. P faces forward to port, Q aft to starboard.
   [45.17,[.07,-7.94],[-7.88,7.94],-45.43],[[27.21,5.25,4.18,25.93],[11.18,5.63,4.21,21.842],[-16.79,5.03,4.16,21.23]],
   [[33.84,47.3,3,29,-1],[-22.714,44.1,3,27.1,1]],33.27,18.67,5.76,2.71,[34.9,29.8,24.8,-19.13,-24.16,-29.2]
 ],
 Indefatigable:[
   // NPB4384: No. 2 between the wing barbettes. Step and mast stations also
   // tied to the broadside view, not the shortened Invincible layout.
   [56.4,[8.16,-6.32],[-16.1,6.28],-57.4],[[25.52,6.18,5.33,23.57],[-3.48,6.48,5.54,19.72],[-30.38,5.1,5.25,19.2]],
   [[31,52.23,3,31.42,-1],[-45.65,48.92,3,29.91,1]],37.4,18.2,5.64,2.82,[46,40.7,35.4,30.2,-27.6,-32.9,-38.2,-43.5]
 ],
 QE:[
   [52.41,[37.68,0,1],[-46.57,0,1],-61.22],[[11.2,6.64,6.31,26.67],[-1.46,6.74,6.25,26.18]],
   [[20.28,46.68,3,32.14,-1],[-27.94,45.53,1,29.47]],23.72,-32.4,5.77,2.72,[]
 ],
 Revenge:[
   [49.39,[35.56,0,1],[-40.4,0,1],-54.82],[[9.58,10.62,6.82,27.67]],
   [[17.98,46.46,3,32.2,-1],[-23.41,43.76,1,28.16]],21.19,-21.1,5.64,2.77,[]
 ],
 IronDuke:[
   [49.55,[35.61,0,1],-14.81,[-46.2,0,1],-60.3],[[12.26,5.09,5.44,25.63],[-2.799,5.08,5.28,25.58]],
   [[19.95,51.1,3,32.13,-1],[-32.13,17.62,0,14.81]],23.57,-31.61,5.72,2.82,[]
 ],
 KGV:[
   [57.04,[41.14,0,1],-5.3,[-40.11,0,1],-56.22],[[14.95,6.92,6.23,25.77],[6.33,5.7,5.56,25]],
   [[21.84,50.2,3,31.5,-1],[-26.1,38.44,1,22.6]],27.7,-27.28,5.75,2.67,[37.8,32.4,27,21.6,-12.44,-17.52,-22.6,-27.68]
 ],
 Erin:[
   [54.7,[38.7,0,1],-3.37,[-36.62,0,1],-52.9],[[13.66,6.6,5.96,26.32],[-15.91,6.26,5.72,25.72]],
   [[20.34,50.11,3,32.3,-1],[-23.3,40.19,1,24.2]],26.05,-23.5,5.65,2.78,[46,39.7,33.4,27.1,20.8,14.5,8.2,1.9]
 ],
 Orion:[
   [56.85,[40.69,0,1],-6.8,[-39.03,0,1],-55.2],[[17.66,6.37,6.09,25.3],[5.32,6.46,5.98,24.79]],
   [[11.1,48.6,3,31.96,1],[-26.17,39.7,1,21.3]],27.1,-26.68,5.56,2.67,[37.9,32.2,26.5,20.8,-12.2,-17.54,-22.9,-28.21]
 ],
 Canada:[
   [67.23,[49.33,0,1],-8.1,[-44.9,0,1],-62.8],[[18.04,7.53,6.54,25.8],[4.93,7.55,6.42,25.67]],
   [[26.66,49.6,1,31.55],[-30.41,39.11,1,23.41]],33.28,-31,5.94,2.97,[48.8,42.1,35.4,28.7,22,15.3,-18.3,-25.9]
 ],
 Agincourt:[
   [68.5,[51.9,0,1],11.13,-9.57,-34.2,[-50.8,0,1],-67.4],[[24.6,6.16,6.03,26.52],[-22.04,6.23,5.98,26.2]],
   [[32.35,48.9,3,32.17,-1],[-24.86,44.32,3,30.3,1]],38.88,-21.74,5.58,2.65,[47.41,40.8,34.2,27.6,21,14.4,7.8,1.2,-5.4,-12]
 ],
 // NPA 6832–3, Collingwood upper & flying decks, Burt's plan views.
 // Gun centres use the inboard ring on the plan rather than the hood.
 Colossus:[
   [39.74,[5.36,-8.22],[-13.12,8.22],[-40.64,0,1],-53.15],[[23.35,5.74,5.48,24.14],[-3.34,5.1,5.3,21.8]],
   [[18.32,51.11,3,29.98,1],[-25.71,18.76,0,14.91]],29.71,16.31,5.03,2.52,[]
 ],
 Neptune:[
   [37.71,[4.83,-8.06],[-14.12,8.06],[-38.91,0,1],-52.29],[[19.23,5.35,5.12,22.15],[-5.38,5.43,5.23,21.83]],
   [[25.34,48.03,3,30.25,-1],[-30.01,44.57,3,27.2,1]],27.68,15.2,5.1,2.56,[]
 ],
 StVincent:[
   [37.09,[10.78,-8.5],[10.78,8.5],-19.18,-50.12],[[19.66,4.75,4.13,21.13],[-5.36,5.93,4.31,21.53]],
   [[26.39,47.26,3,29.53,-1],[1.13,44.32,3,28.83,-1]],27.26,16.87,5.49,2.55,[]
 ],
 Bellerophon:[
   [36.86,[11.09,-8.15],[11.09,8.15],-19.79,-45.81],[[19.41,4.88,3.96,21.6],[-5.31,5.52,4.03,21.49]],
   [[25.45,47.41,3,29.49,-1],[1.24,43.93,3,27.3,-1]],27.06,16.69,5.44,2.5,[]
 ],
 // ONI No.15 plates (PDF leaves 48–50). In particular the after stack in
 // Moltke and Seydlitz is between, rather than abaft, the wing barbettes.
 Derfflinger:germanPlan('Derfflinger',
   [55.53,[42.5,0,1],[-31.6,0,1],-56.49],[[13.77,6.64,5.72],[-12.34,6.57,5.48]],
   [25.03,-21.48],29.62,-120,[32.6,20.8,7.29,-5.56,-18.33,-31.2]
 ),
 Lutzow:germanPlan('Lutzow',
   [55.21,[42.24,0,1],[-31.94,0,1],-56.13],[[13.4,6.69,5.63],[-12.58,6.52,5.41]],
   [24.33,-21.97],29.21,-120,[34.11,23.47,12.83,2.19,-8.45,-19.09,-29.74]
 ),
 Seydlitz:germanPlan('Seydlitz',
   [49.67,[8.52,7.96],[-17.5,-7.96],[-45.4,0,1],-57.9],[[26.05,6.81,6.5],[-3.58,6.73,6.35]],
   [34.08,-33.21],37.98,17.31,[40.11,32.14,23.38,3.41,-5.27,-14.11]
 ),
 Moltke:germanPlan('Moltke',
   [48.06,[13.08,8.16],[-11.8,-8.16],[-43.11,0,1],-54.55],[[26.35,6.79,6.45],[1.3,6.27,5.96]],
   [32.11,-31.08],35.01,-38.04,[37.86,29.46,21.17,9.44,1.43,-6.87]
 ),
 VonDerTann:germanPlan('VonDerTann',
   [45.33,[1.12,7.19],[-19.94,-7.19],-54.63],[[22.91,6.6,5.96],[-9.04,6.11,6.11]],
   [29.19,-39.96],33.8,16.29,[40.98,32,23.02,-4,-27]
 ),
 Konig:germanPlan('Konig',
   [44.4,[31.46,0,1],-1.41,[-33.96,0,1],-47.89],[[10.28,5.53,5.26],[-16.35,5.17,5.15]],
   [17.42,-21.14],21.51,-27.5,[40.5,30.8,21.1,11.4,1.7,-8,-17.7]
 ),
 Kaiser:germanPlan('Kaiser',
   [52.29,[7.21,8.37],[-9.07,-8.37],[-35.93,0,1],-50.45],[[20.87,6.16,5.83],[-17.52,6.15,5.79]],
   [27.5,-24.55],32.45,-29.8,[43,34.8,26.6,18.4,-1,-24.3,-31.4]
 ),
 Helgoland:germanPlan('Helgoland',
   [44.63,[17.62,8.93],[17.62,-8.93],[-16.09,8.93],[-16.09,-8.93],-42.27],[[10.32,5.03,4.13],[1.41,5.11,4.66],[-9.58,5.1,4.68]],
   [27.3,-27.4],32.29,27.8,[42,33,25,6,-5,-32,-39]
 ),
 Nassau:germanPlan('Nassau',
   [45.62,[13.7,8.34],[13.7,-8.34],[-14.43,8.34],[-14.43,-8.34],-45.2],[[6.71,5.6,4.72],[-6.72,5.55,4.72]],
   [24.17,-23.51],27.52,24.7,[36.5,25.4,6,-5,-26.2,-33.2]
 ),
 Deutschland:germanPlan('Deutschland',
   [32.94,-37.16],[[10.79,4.12,3.636],[3.32,4.03,3.61],[-4.61,4.05,3.68]],
   [16.638,-17.84],18.77,90,[19.32,7.91,-2.38,-13.11,-25.34,13.45,-20.18]
 ),
 Braunschweig:germanPlan('Braunschweig',
   [32.36,-36.27],[[10.37,4.48,3.871],[2.79,4.35,3.85],[-5.24,4.39,3.872]],
   [16.6,-18.83],18.78,90,[17.8,6.67,-2.52,-10.38,-22.31,11.84,-15.18]
 )
}

// Profile specific funnel stations (% length), forward of stern is positive, 0 at midship.
const stacks={
  Minotaur:[11.5,4,-4.6,-11.3],Edinburgh:[10,3,-3,-10],Warrior:[10.6,3.2,-3.2,-10.6],Devonshire:[10.6,3.4,-3.4,-10.6],
  Arethusa:[11.2,3.4,-7.4],Caroline:[11.3,4.5,-5.6],Calliope:[9.6,-2.2],Cambrian:[11.2,-1.4],
  Chatham:[12.6,5.5,-3.1,-10.3],Birmingham:[11.3,4.3,-4.8,-11.7],Birkenhead:[9.8,0,-10.3],
  Weymouth:[10.6,2.7,-5.8,-13.1],Bristol:[12,4.1,-3.8,-11.7],Boadicea:[9.2,-5.7],Blonde:[10.1,-6.4],Active:[9.6,-6.8],
  Wiesbaden:[10.3,1.3,-9.7],Pillau:[11.8,2.1,-9.3],Graudenz:[10.3,1,-9.9],Karlsruhe:[12,4,-10],
  Konigsberg:[11.4,2,-11.4],Bremen:[9.9,-.5,-10.8],Gazelle:[7.2,-6.92],Engadine:[11.7,3.36],
  Faulknor:[13,4.5,-6.3,-13.4],Marksman:[18.2,10.5,4.01,-3.88],Abdiel:[13.56,5.68,-1.15,-9.03],
  Acasta:[13.95,4.1,-8.2],Acheron:[11.8,-1.9],Laforey:[11.91,-1.2],Talisman:[13.5,5.6,-7.2],M:[13.12,3.7,-7.72],Yarrow:[12.5,-2.2],
  V1:[12.71,-4.31],G7:[13.36,-3.72],S13:[12.24,-3.66],V189:[10.6,-6.8],V25:[13.48,-3.63],
  S31:[13.1,-3.4],G37:[12.7,-3.67],V43:[12.63,-3.21],S49:[12.6,-3.41],V67:[12.61,-3.76],G85:[12.24,-4.82],
  B97:[11.22,3.81,-9.12],G101:[11.51,3.97,-9.46],G41:[13.26,-3.88],V48:[12.39,-3.51]
}
function lightPlan(c,s){
 if(cruiser(c.key))return cruisers(c)
 const L=c.length,w=c.beam,arm=c.type==='CA',cr=arm||['CL','AV'].includes(c.type),gb=s.fleet==='GB'
 const fp=stacks[c.key]
 const S=fp.map((u,i)=>[u*.01*L,w*(cr?(.204+Number(fp.length===2)*.112):(.194+(fp.length===2?.073:0))),w*(cr?.191:.202),L*((cr?.138:.149)+(gb?.008:0)-(i?0:-.003))])
 const M=[[L*(cr?.186:c.type==='TB'?.254:.201),L*(cr?.275:.256),arm?3:1,L*(cr?.178:.178),-1],[-L*(cr?.21:.239),L*(cr?.26:.178),1,L*.157,1]]
 const first=L*(c.type==='TB'?.34:.333),last=-L*.342
 let stations=[first,last]
 // Parkes pp.135–136. The two central 4-inch pieces sit on the
 // centreline. Abdiel lost both after guns to make room for her mine deck.
 if(c.key==='Abdiel'||c.key==='Marksman'){
    const mine=c.key==='Abdiel'
    for(const [i,stack]of S.entries()){
       stack[1]=2.28;stack[2]=2.19;stack[3]=!mine&&!i?14.52:11.33
    }
    const gun=i=>.5*(S[i][0]+S[i+1][0])-.22
    return [[mine?31.74:35.91,[gun(0),0,1],...(mine?[]:[[gun(2),0,1],-36.52])],S,
       mine?[[16.12,33.1,1,18.47,-1],[-32.73,19.25,1,12,1]]:[[21.17,27.6,1,17.3,-1],[-28.03,16.5,1,11.09,1]],
       mine?22.21:26.06,mine?15.13:20.64,2.69,2.14,[]]
 }
 if(c.layout==='AC6')stations=[first,[L*.128,w*.358],[L*.128,-w*.358],[-L*.12,w*.358],[-L*.12,-w*.358],last]
 if(c.layout==='AC4')stations=[first,[L*.071,w*.355],[L*.071,-w*.355],last]
 if(c.layout==='C1')stations=[[-L*.253,0,1],last]
 if(c.type==='AV'){
    stations=[[L*.316,w*.195],[L*.316,-w*.195],[-L*.35,w*.17],[-L*.35,-w*.17]]
    M[0]=[L*.268,L*.277,1,L*.153,-1]
    M[1]=[-L*.306,L*.16,1,L*.139,1]
 }
 if(!arm&&c.type!=='AV'){
   if(c.count===3){
     stations=[first,[-L*.238,0,cr?1:0],last]
     M[1][0]=-L*.186
   }
   if(c.count===4)stations=[first,[L*.102,w*.36],[L*.102,-w*.36],last]
   if(c.count===5)stations=[first,[L*.102,w*.35],[L*.102,-w*.35],-L*.19,last]
   if(c.count>=6){
     const amount=Math.floor((c.count-2)/2)
     stations=[first]
     for(let i=0;i<amount;i++){
       const centre=L*(.125-i*.296/(amount-1))
       stations.push([centre,w*.376],[centre,-w*.376])
     }
     if(c.count%2===1)stations.push([-L*.253,0,1])
     stations.push(last)
   }
 }
 const alt={
   Minotaur:[36,17,0,-17,-36],Warrior:[10,-10],
   Edinburgh:[33.1,16.7,.3,-16.1,-32.5],Devonshire:[24,0,-24],
   Caroline:[.321,.175,-.039,-.164],Calliope:[.321,.175,-.039,-.164],
   Cambrian:[.150,-.018,-.146],Arethusa:[.149,.004,-.165],
   Bristol:[.192,.097,.008,-.081,-.17],Acheron:[.047]
 }
 const secondary=(alt[c.key]||[]).map(x=>Math.abs(x)<.4?x*L:x)
 if(!cr){
   const tb=c.type==='TB',leader=c.type==='DL',long=tb&&c.count===4
   M[1]=[-L*(tb?long?.214:c.count===2?.198:.312:leader?.23:c.stacks===2?.175:.205),L*(tb?.206:.157),1,L*.133,1]
   if(tb&&c.count===3){
       S[0][0]=L*.146;S[1][0]=L*(c.key==='G37'?0:-.007)
   }
   if(c.count===3){
     const middle=tb?-.1775:c.key==='M'?-.017:c.stacks===3?-.021:-.059
     stations=[first,[L*middle,0,1],[-.353*L,0,c.key==='M'?1:0]]
   }
   if(leader)stations=c.count===6?[[L*.312,w*.247],[L*.312,-w*.247],[L*.013,w*.352],[L*.013,-w*.352],[-L*.345,w*.21],[-L*.345,-w*.21]]:[first,[.016*L,w*.34],[.016*L,-w*.34],last]
   if(long)stations=[first,[L*.004,w*.346],[L*.004,-w*.346],[-L*.36,0,0]]
   if(c.key==='Talisman')stations=[[.333*L,.228*w],[.333*L,-.228*w],[L*.028,w*.334],[L*.028,-w*.334],last]
 }
 const step=c.type==='AV'?.144:c.type==='TB'?.228:arm?.18:cr?.164:.203
 return [stations,S,M,L*(arm?.228:c.type==='TB'?.277:.24),L*step,arm?5.06:cr?3.86:2.21,arm?2.68:cr?2.34:1.74,secondary]
}
export function planFor(c,s){
 const [guns,stacks,masts,bridge,step,side,raise,second]=capitalPlans[c.key]||lightPlan(c,s)
 const german=s.fleet==='DE',large=!!capitalPlans[c.key],med=c.type==='CA',twin=large||c.key==='Minotaur'
 const type=large?'heavy':med?'armour':c.type==='AV'?'tender':c.type==='CL'?'cruiser':'torpedo'
 const names=large?({HEX:'ABFCED',AC6:'APQRXY'}[c.layout]||c.layout):'APQRSTUVWZYX'
 const tors=guns.map((v,i)=>{
   const [x,z=0,lvl=0]=Array.isArray(v)?v:[v],aft=x<0
   let home=z?Math.sign(z)*(aft?2.28:.86):aft?Math.PI:0
   const name=large?names[i]:i===0?'A':i===guns.length-1?'X':names[i]
   if(large){
      if(name==='Q'&&['KGV','Orion','Canada','IronDuke','Erin','Konig'].includes(c.key))home=2.04
      if(c.key==='Konig'&&name==='Q')home=-2.04
      if(c.key==='Agincourt'&&'CDE'.includes(name))home=({C:2.29,D:-.98,E:1.3})[name]
      if(z)home=Math.sign(z)*(aft?2.02:1.14)
      if(name==='X'&&['StVincent','Bellerophon'].includes(c.key))home=2.365
      if(c.key==='VonDerTann'&&name==='Q')home=-Math.PI
      if(c.key==='Invincible'&&z)home=aft?Math.PI:0
   }else if(z)home=Math.sign(z)*(aft?2.01:1.26)
   else if(Math.abs(x)<.245*c.length)home=1.571
   if(cruiser(c.key)&&z&&Math.abs(x)>c.length*.25)home=Math.sign(z)*(aft?Math.PI-.081:.081)
   if(c.type==='AV')home=Math.sign(z)*(aft?2.79:.35)
   return {x,z,lvl,name,home,aft,axis:c.key==='Bellerophon'&&z?8.315:highSeas[c.key]?.axes[i],barrels:twin?2:1,index:i,rangeFinder:large?baseline(c,name,i,s.id):0}
 })
 // Individual recognition features, fittings and small visible differences.
 const mods={
   lion:['foreStruts','flagship'],princessroyal:['foreStruts','afterPlatform'],queenmary:['ovalTubes','foreStruts','extendedBridge'],
   ironduke:['flagship','platform'],barham:['flagship'],warspite:['searchlightWings'],malaya:['ownColours'],valiant:['forwardHood'],
   invincible:['flagship','spotter'],inflexible:['forwardHood'],indomitable:['spotter'],newzealand:['flagship'],
   friedrichdergrosse:['flagship','platform'],lutzow:['flagship','tallCowl'],derfflinger:['singleMast'],
   seydlitz:['deepCowl'],tiger:['poleTop'],konig:['flagship'],marlborough:['flagship']
 }
 const shelter=wingDeck(c.key,side,side+raise),battery=sixInch(c.key),early=earlyWorks(c.key,s.id)
 return {...c,preDread:c.type==='PD',shelter,tors,high:highSeas[c.key],poop:cruiser(c.key)?.poop,banks:tubeLayout(c,s),shafts:propellerCount(c,s),stacksPlan:stacks,masts,bridge,step,side,raise,
   battery,early,recess:battery?returns(battery):null,second:shelter?[...shelter.forward,...shelter.after].map(v=>v[0]):early?[...early.f,...early.a].map(v=>v[0]):battery?[...battery.ports.map(v=>v[0]),battery.deck[0]]:second,german,large,med,type,
   h:c.length*.5,w:c.beam*.5,top:side+raise,flag:s.flag,mod:mods[s.id]||[],id:s.id}
}
