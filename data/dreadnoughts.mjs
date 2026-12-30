// Supported centreline and edge positions are entered in metres.
// Estimate, not a moulded dimension or a naval architect's offset table.
// Larger x is forward. Each section of the battery under the forecastle
// is cut into the hull, leaving a narrow walk at the top of the belt.
// 'deck' denotes an extra gun with an open-back shield on either beam.
const pattern={
 // RMG NPA6505, N16489 and photograph 35173, not the later AA fit.
 QE:{
    ports:[[36.77,8.77,33],[29.05,10.09,48],[21.26,11.39,58],[13.25,11.88,78],[5.18,12.04,106],[-2.86,11.83,123]],
    ends:[43.87,-10.48],deck:[-14.47,11.77,137,0]
 },
 // NPB4696 plus Parkes p.18. The two main-deck guns at the stern
 // were moved up to the forward shelter deck before this action.
 IronDuke:{
    ports:[[39.1,8.74,39],[31.9,10.078,54],[24.58,11.15,71],[16.93,11.61,95],[9.48,11.79,114]],
    ends:[46.37,2.04],deck:[16.53,10.774,107,2.69]
 },
 // The battery was concentrated farther aft on the R class.
 Revenge:{
    ports:[[27.22,10.4,42],[19.34,11.24,64],[11.586,11.76,80],[3.34,11.81,102],[-4.92,11.82,117],[-13.64,10.91,134]],
    ends:[34.18,-19.62],deck:[6.97,10.84,81,2.69]
 }
}
export function sixInch(key){
 return pattern[key]
}
export function returns(spec){
 const [a,b]=spec.ends
 const section=[[a,0],[a-.51,.29]]
 for(const [i,[x,w,h]]of spec.ports.entries()){
    const shift=Math.cos(h*Math.PI/180)
    const front=w-.97*shift,back=w+.97*shift
    section.push([x+2.921,front-.083],[x+2.089,front-.62],[x+1.47,w-.861],[x-1.47,w-.861],[x-2.089,back-.62],[x-2.914,back-.083])
 }
 return [...section,[b+.51,.29],[b,0]]
}
export function armourWidth(at,x,wl){
 if(!at||x>=at[0][0]||x<=at.at(-1)[0])return wl
 let j=1
 while(x<at[j][0])j++
 const [a,v]=at[j-1],[b,u]=at[j],f=(x-a)/(b-a)
 const adjust=w=>w<1?wl-w:Math.min(wl,w)
 return adjust(v)*(1-f)+adjust(u)*f
}
