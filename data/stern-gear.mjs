// The class table determines rudder topology, blade count and the known
// diameters (metres). Station offsets,chords and foil sections below are
// proportional reconstructions and may be revised from builders' lines.
const parts={
 Invincible:['pair','RIV'],Indefatigable:['pair','A'],
 Lion:['pair','RBR'],QueenMary:['pair','RBR'],Tiger:['pair','RBR'],
 Bellerophon:['pair','RBR'],StVincent:['pair','WGS6'],Colossus:['pair','RBR'],Neptune:['pair','RBR'],
 KGV:['pair','RBR'],Orion:['pair','RBR'],IronDuke:['pair','RIR'],QE:['pair','RBR'],Revenge:['pair','RRO'],
 Canada:['pair','RBR'],Erin:['pair','RBR'],Agincourt:['pair','RBR'],
 Lutzow:['tandem','RDF',3,3.90],Derfflinger:['tandem','RDF',3,3.90],
 Moltke:['tandem','RMO',3,3.74],Seydlitz:['tandem','RSY',3,3.88],VonDerTann:['pair','RVT',3,3.6],
 Helgoland:['pair','RHE',4,5.10],Nassau:['pair','RNA',3,5.00],
 Konig:['pair','RKO',3,3.80],Kaiser:['pair','RKA',3,3.75]
}
export function sternGear(p){
 const [layout,ref,blades=3,diameter]=parts[p.key]||['single',null]
 return {layout,ref,blades,diameter:p.id==='prinzregentluitpold'?4:diameter}
}
// [longitudinal position / half length, half-breadth multiplier, chord / draught, heel depth]
export function steeringStations(p){
 const {layout}=sternGear(p)
 if(layout==='tandem')return [[-.859,0,.558,.898],[-.942,0,.662,.917]]
 if(layout==='pair'){
    const wing=p.german&&p.shafts!==4
    const z=wing?.176:p.german?.205:.228,x=wing?-.936:-.909
    return [[x,-z,wing?.501:.544,.911],[x,z,wing?.501:.544,.911]]
 }
 return [[p.shafts===3?-.941:-.925,0,p.type==='torpedo'?.712:.657,.919]]
}
