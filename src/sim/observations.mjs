import {range,bearing,arc,DEG}from './geo.mjs'
export function compareObservation(sim,r){
 const metres=r.yards===null?null:r.yards*.9144
 let model=null,azimuth=null,difference=null
 if(r.target){
    const a=sim.at(r.ship,r.time),b=sim.at(r.target,r.time)
    model=range(a,b)
    azimuth=arc(bearing(a,b)-a.bearing)/DEG
    if(metres!==null)difference=model-metres
 }
 const alternateModel=r.alternate?range(sim.at(r.ship,r.time),sim.at(r.alternate,r.time)):null
 const alternateDifference=alternateModel===null||metres===null?null:alternateModel-metres
 return {...r,metres,model,azimuth,difference,alternateModel,alternateDifference}
}