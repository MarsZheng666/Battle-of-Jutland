// German light cruisers. Metres are derived from station ratios on Admiralty
// plates reprinted as ONI 19. Reconstruct the original outfit on Regensburg
// and Rostock, not that shown for refitted cruisers surviving Jutland.
// Each row is stations at x/L, half spacing as a fraction of beam, funnels,
// fore and main mast, bridge, forecastle, and the limits of the short poop.
const profiles={
 Wiesbaden:{
    fore:.317,foreZ:.217,waist:[.173,-.181],single:[-.273,-.355],
    funnels:[.128,.048,-.031],masts:[.201,-.216],bridge:.242,break:.199,poop:[-.331,-.207]
 },
 Pillau:{
    fore:.293,foreZ:.238,waist:[.065,-.092],aft:-.258,aftZ:.225,
    funnels:[.139,.043,-.051],masts:[.198,-.197],bridge:.226,break:.191,poop:[-.476,-.202]
 },
 Graudenz:{
    fore:.312,foreZ:.226,waist:[.155,.048,-.078,-.188],aft:-.309,aftZ:.19,
    funnels:[.117,.037,-.038],masts:[.198,-.229],bridge:.239,break:.171,poop:[-.41,-.219]
 },
 Karlsruhe:{
    fore:.31,foreZ:.216,waist:[.187,.046,-.065,-.18],aft:-.332,aftZ:.177,
    funnels:[.151,.072,-.005,-.087],masts:[.226,-.232],bridge:.263,break:.216,poop:[-.409,-.212]
 },
 Konigsberg:{
    fore:.313,foreZ:.217,waist:[.181,-.015,-.24],aft:-.367,aftZ:.172,
    funnels:[.163,.079,-.043],masts:[.228,-.268],bridge:.248,break:.206,poop:[-.487,-.269]
 },
 Bremen:{
    fore:.326,foreZ:.176,waist:[.197,-.016,-.235],aft:-.366,aftZ:.17,
    funnels:[.148,.061,-.019],masts:[.252,-.281],bridge:.268,break:.226,poop:[-.48,-.261]
 },
 Gazelle:{
    fore:.309,foreZ:.193,waist:[.185,.024,-.214],aft:-.364,aftZ:.181,
    funnels:[.119,-.017],masts:[.241,-.241],bridge:.243,break:.216,poop:[-.49,-.245]
 }
}
export function cruiser(key){return profiles[key]}
export function cruisers(c){
 const r=profiles[c.key],L=c.length,w=c.beam,arms=[]
 const pair=(x,z)=>arms.push([L*x,w*z],[L*x,-w*z])
 pair(r.fore,r.foreZ)
 for(const x of r.waist)pair(x,.408)
 if(r.single)arms.push(...r.single.map(x=>L*x))
 else pair(r.aft,r.aftZ)
 const high=c.calibre===150
 const S=r.funnels.map((u,i)=>[u*L,w*(high?.291:.216),w*(high?.231:.188),Math.min(20.1,L*.136)])
 const M=r.masts.map((x,i)=>[x*L,L*.277,1,L*(i?.124:.147),-1])
 return [arms,S,M,r.bridge*L,r.break*L,3.39,2.12,[]]
}