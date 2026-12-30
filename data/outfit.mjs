import {isStandardK}from './destroyers.mjs'
import {armourTypes}from './armoured-cruisers.mjs'
// 1916 outfits. The turbine/shaft arrangements and above-water tubes differ
// within classes. Physical locations are lofting stations, not yard dimensions.
// References assigned per class in sourceKeys. See docs/舰型与图像.md.
const four=new Set(['Arethusa','Caroline','Calliope','Cambrian','Birmingham','Weymouth','Birkenhead','Boadicea','Active','Blonde'])
const three=new Set(['Engadine','M','Faulknor','Marksman','Abdiel','Talisman','Acheron'])
export function propellerCount(c,s){
 if(s.id==='prinzregentluitpold')return 2
 if(s.id==='stettin')return 4
 if(c.type==='BC')return 4
 if(c.type==='BB'||c.type==='PD')return s.fleet==='DE'?3:4
 if(c.type==='CA')return 2
 if(c.key==='Chatham'||c.key==='Bristol')return s.id==='bristol'?2:4
 if(four.has(c.key))return 4
 if(three.has(c.key))return 3
 return 2
}
const openBanks={
 Arethusa:[-.102,2],Caroline:[-.097,2],Calliope:[-.098,2],Cambrian:[-.094,2],
 Pillau:[-.004,1],Wiesbaden:[.021,1]
}
export function tubeLayout(c,s){
 const L=c.length,w=c.beam/2,items=[]
 const rack=(station,mult,a=0,home=0,fixed=false)=>{
    items.push({x:station*L,z:a*w,home,mult,fixed,number:items.length,
      length:s.fleet==='DE'?7.05:6.68,diameter:s.fleet==='DE'?.5:.533})
 }
 if(c.type==='TB'){
    // Single flank tubes behind the forecastle, banks on the centreline
    // abaft the aft funnel and auxiliary gun position.
    const pair=c.secondary.includes('6 ×')
    const large=['B97','G101'].includes(c.key)
    rack(large?.166:.172,1, .738, .27,true)
    rack(large?.166:.172,1,-.738,-.27,true)
    rack(large?-.153:c.count===2?-.136:-.087,pair?2:1)
    rack(large?-.265:-.252,pair?2:1)
 }else if(c.key==='Marksman'){
    rack(-.126,2);rack(-.21,2)
 }else if(s.id==='lydiard'){
    rack(-.136,2);rack(-.249,2)
 }else if(isStandardK(c,s)){
    rack(-1.09/L,1);rack(-11.812/L,1)
 }else if(c.type==='DL'||c.type==='DD'){
    const large=c.type==='DL',mult=c.secondary.includes('2 ×')?1:2
    const short=c.stacks===2
    rack(large?-.19:short?-.118:-.149,mult)
    rack(large?-.27:short?-.237:-.251,mult)
 }else if(openBanks[c.key]){
    const [station,n]=openBanks[c.key]
    for(const dir of [-1,1])rack(station,n,dir*.721,dir*.19)
 }
 return items
}
// A low-speed ship can keep her bank trained on the predicted line. Use
// circular interpolation to keep both reversal and traversal seekable.
export function bearingOfBank(ship,bank,t){
 const shots=ship.releases
 if(!shots?.length||bank.fixed)return bank.home
 let last=null,next=null
 for(const q of shots)if(q.mount===bank.number){
   if(q.start<=t)last=q
   else{next=q;break}
 }
 if(!last&&!next)return bank.home
 const angle=q=>q.relative*Math.PI/180
 const across=(a,b,u)=>{
   const d=Math.atan2(Math.sin(b-a),Math.cos(b-a)),k=Math.min(1,Math.max(u,0))
   return a+d*k*k*(3-2*k)
 }
 if(next&&last&&next.start-last.start<65)return across(angle(last),angle(next),(t-last.start)/(next.start-last.start))
 if(next&&t>next.start-34)return across(bank.home,angle(next),(t-next.start+34)/31)
 if(last&&t<last.start+27)return across(angle(last),bank.home,(t-last.start-3)/24)
 return bank.home
}
// Per-class catalogue entries, keyed into data/sources.json.
export const sourceKeys={
 ...Object.fromEntries(Object.entries(armourTypes).map(([k,row])=>[k,[...row.refs,'CARIG']])),
 "Helgoland": ["GN","GA"],
 "Nassau": ["GN","GA"],
 "Braunschweig": ["GN","GA"],
 "G37": [
  "ND37",
  "NVD",
  "RGP"
 ],
 "G41": [
  "ND37",
  "NVD"
 ],
 "V25": [
  "ND25",
  "NVD"
 ],
 "S31": [
  "ND31",
  "NVD"
 ],
 "V1": [
  "ND1"
 ],
 "S13": [
  "ND1"
 ],
 "G7": [
  "ND7"
 ],
 "G85": [
  "ND85",
  "NVD"
 ],
 "V189": [
  "ND180"
 ],
 "G101": [
  "ND101"
 ],
 "B97": [
  "ND97","NDE97D","NDE111"
 ],
 "Kaiser": [
  "GN",
  "GA",
  "NDK"
 ],
 "Konig": [
  "GN",
  "GA",
  "NDG"
 ],
 "Deutschland": [
  "GN",
  "GA",
  "NDD"
 ],
 "Seydlitz": [
  "GN",
  "GA",
  "NDS",
  "GNE",
  "SP16"
 ],
 "Wiesbaden": [
  "NDW",
  "GC",
  "RWS"
 ],
 "Pillau": [
  "NDP",
  "GC"
 ],
 "Graudenz": [
  "NDGR",
  "RG17",
  "GC"
 ],
 "Konigsberg": [
  "NDST",
  "GC"
 ],
 "Bremen": [
  "NDB",
  "GC"
 ],
 "Minotaur": ["NBM",...armourTypes.Minotaur.refs,"CARIG"],
 "Acasta": [
  "NBA","SPA","SPAS","SPAF","SPAR","SP4IV","NB4B","NB4Q","SK1916","SKVC"
 ],
 "Acheron": [
  "NBAI"
 ],
 "Laforey": [
  "NBL","SPL3","SP4IV"
 ],
 "Faulknor": [
  "NBF"
 ],
 "Marksman": [
  "NBMA","PK135","PK136","R59701"
 ],
 "Abdiel": [
  "NBMA","PK135","PK136","R48468","D298"
 ],
 "Talisman": [
  "NBT"
 ],
 "M": [
  "NBMD",
  "NBMR","DDM1","DDMI","SP4IV"
 ],
 "Yarrow": [
  "NBMD","DDM1","SP4IV"
 ],
 "Active": [
  "NBCA"
 ],
 "Arethusa": [
  "NBAR"
 ],
 "Caroline": [
  "NBC"
 ],
 "Birmingham": [
  "NBB"
 ],
 "Bristol": [
  "NBBR"
 ],
 "Birkenhead": [
  "NBBI"
 ],
 "Engadine": [
  "NBE"
 ],
 "Indefatigable": [
  "NPB4384",
  "NPB4377",
  "INPH",
  "NZ4M",
  "NZ4N",
  "NZ4G"
 ],
 "V43": [
  "NVD"
 ],
 "V48": [
  "NVD"
 ],
 "S49": [
  "NVD"
 ],
 "V67": [
  "NVD"
 ],
 "Invincible": [
  "NPB4633",
  "NPB4636",
  "NPB4642",
  "IND16",
  "IF4",
  "NPB4638",
  "INN4",
  "INF4",
  "INV4N"
 ],
 "IronDuke": [
  "NB6VII",
  "P",
  "ID",
  "PK18"
 ],
 "QE": [
  "NB6XII",
  "NPA6505",
  "WA6",
  "WA6B",
  "WHS",
  "WMS",
  "QEG",
  "QEB",
  "QEV",
  "PK22"
 ],
 "QueenMary": [
  "RQM",
  "QAS",
  "LUS"
 ],
 "Tiger": [
  "NPC3383",
  "RGT",
  "D155",
  "JCT",
  "US25"
 ],
 "Lion": [
  "PRC",
  "PRA",
  "NPB5846",
  "NPB5847",
  "LNET",
  "PNET",
  "LUS",
  "LAS"
 ],
 "Karlsruhe": [
  "RKS",
  "GC"
 ],
 "Gazelle": [
  "GC"
 ],
 "Moltke": [
  "GN",
  "GA",
  "GNE"
 ],
 "VonDerTann": [
  "GN",
  "GA",
  "GNE"
 ],
 "Lutzow": [
  "GN",
  "GA",
  "GNE"
 ],
 "Derfflinger": [
  "GN",
  "GA",
  "GNE"
 ],
 "Revenge": [
  "NB6XII",
  "RV6",
  "RVW",
  "RVL",
  "PK22"
 ]
}
