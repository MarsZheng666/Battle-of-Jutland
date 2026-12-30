// Count modelled projectiles individually. A half salvo, a full salvo
// and two ships firing at the same time are never interchangeable.
export function expenditureAt(s,t=Infinity){
 const out={main:0,secondary:0,mainSalvos:0,secondarySalvos:0,tubes:0,byMount:Object.create(null)}
 for(const action of s.salvos){
    if(action.time>t)break
    let n=0
    for(const star of action.stars){
       if(star.start>t)continue
       out.byMount[star.mount]=(out.byMount[star.mount]??0)+1
       n++
    }
    if(!n)continue
    if(action.window.secondary){out.secondary+=n;out.secondarySalvos++}
    else{out.main+=n;out.mainSalvos++}
 }
 for(const b of s.releases||[])if(b.start<=t)out.tubes++
 return out
}
export const ammunitionKeys=s=>[...s.ammo?.refs||[],...s.figures?['FJ0',s.figures.source]:[]]
export const sideCalibre=s=>s.sideGun?.calibre??s.figures?.calibre??Number(s.spec.secondary.match(/× (1[0-7]\d) mm/)?.[1]||0)

