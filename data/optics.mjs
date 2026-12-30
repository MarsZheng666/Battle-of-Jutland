// Baseline in metres. Allocation is the represented configuration,
// not an assertion that every operating instrument was reported.
// Do not apply post-Jutland 25 ft / 30 ft side extensions to 1916.
const ft=.3048
export const sightSources={
 Bellerophon:['WGB1','WGB2','WGB3','WGB4','YD','NB4VII'],StVincent:['WGS1','WGS2','WGS3','WGS4','WGS5','WGS6','WGS7','YD','NB4VII'],
 Neptune:['WGN1','WGN2','WGN3','WGN4','WGC3','YD','NB4VII'],Colossus:['WGC1','WGC2','WGC3','WGC4','YD','NB4VII'],
 Lion:['RF9','RFL','LY'],QueenMary:['LY','RFL'],Tiger:['RFT','RFL'],
 QE:['RF15','NBR38','RFQ'],Revenge:['NBR38','RF15'],
 Orion:['RFOR','RF9'],Invincible:['RFE1','RF9'],Indefatigable:['RFE2','RF9']
}
export function baseline(c,name,i,id){
 if(c.type==='CA')return 0
 switch(c.key){
 case 'Lion':return 'BX'.includes(name)?9*ft:0
 case 'QueenMary':case 'Tiger':case 'IronDuke':case 'KGV':case 'Erin':case 'Canada':return 9*ft
 case 'QE':case 'Revenge':return 15*ft
 case 'StVincent':return 9*ft
 case 'Colossus':return name==='X'&&id==='hercules'?9*ft:0
 case 'Invincible':case 'Indefatigable':case 'Agincourt':
 case 'Bellerophon':case 'Neptune':return i===0?9*ft:0
 case 'Orion':return name==='B'?9*ft:0
 case 'Derfflinger':case 'Lutzow':return 3
 case 'Seydlitz':case 'Moltke':case 'Konig':case 'Kaiser':case 'Helgoland':case 'VonDerTann':return i===0||i===c.count/2-1?3:0
 default:return 0
 }
}
export function sightNote(s){
 const p=s.plan
 if(!p.large)return ''
 const present=p.tors.filter(t=>t.rangeFinder)
 if(!present.length)return ''
 const desc=p.german?'前后位置及基线采用现有资料推定，未逐塔核实。':'未把战后照片中的大型测距仪套用到本役。'
 const m=present.length===p.tors.length?'每座主炮塔':present.map(t=>p.german?String(t.index+1):t.name).join('、')+' 塔'
 return '本模型按'+m+'配备基线约 '+present[0].rangeFinder.toFixed(2)+' 米的测距仪复原。'+desc
}
