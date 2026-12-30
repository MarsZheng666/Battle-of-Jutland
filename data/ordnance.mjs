import {boatGun}from './destroyers.mjs'
// Approximate reference rounds. Distances are metres, speeds m/s, angles
// degrees, times seconds. 4crh rows reduced to sparse control points
// (distance, flight, elevation) for interpolation in this exhibit.
// German tubes: speed and range anchors, flight is numerical inference.
// Machinery limits are independent of practical spotting and rate of fire.
export const guns={
 // 1916 destroyer ammunition. The B97 curve ends at the last tabulated
 // 30 degree observation, below the later LC/16 mechanical limit.
 NB4Q:{velocity:722,range:8780,max:20,cycle:7,train:10.4,raise:9},
 NB4B:{velocity:697,range:9340,max:20,cycle:8.7,train:9.1,raise:7.9},
 NDE88T:{velocity:650,range:9150,max:25,cycle:6,train:10.5,raise:9.5},
 NDE88S:{velocity:616,range:6890,max:20,cycle:5.6,train:10.5,raise:9.5},
 NDE105T:{velocity:710,range:12700,max:30,cycle:6.6,train:10,raise:8},
 // WNBR 9.2in, 2crh. Use yards in the source to avoid the Mk XI
 // metric transcription discrepancy. Training and cycle are approximations.
 NB75I:{range:12800,velocity:843,train:3,raise:4.5,max:15,cycle:18},
 NB92XI:{range:14813,velocity:881,train:3,raise:5,max:15,cycle:24},
 NB92X:{range:14173,velocity:847,train:3,raise:5,max:15,cycle:24},
 NBR38:{range:22360,velocity:747,train:2,raise:5,max:20,cycle:34,
   arc:[[4570,6.62,2.55],[9140,14.39,5.71],[13720,23.5,9.68],[18290,34.26,14.62],[22400,45.37,20.05]]},
 NBR34:{range:21780,velocity:762,train:2,raise:3,max:20,cycle:34,
   arc:[[4570,6.48,2.48],[9140,14.3,5.61],[13720,23.65,9.64],[18290,34.72,14.75],[21780,44.2,20]]},
 NBR34L:{range:21780,velocity:777,train:2,raise:3,max:20,cycle:34,
   arc:[[4570,6.48,2.42],[9140,14.28,5.55],[13720,23.8,9.64],[18290,34.98,14.78],[21780,44.6,20]]},
 NBR30:{range:17375,velocity:823,train:2,raise:3,max:13.5,cycle:30,
   arc:[[4570,6.66,2.2],[9140,14.03,5.35],[13720,23.72,9.29],[17375,32.93,13.46]]},
 NBR30B:{range:19380,velocity:869,train:4,raise:3,max:15,cycle:30,
   arc:[[4570,5.94,2.01],[9140,13.31,4.73],[13720,22.59,8.42],[18290,33.66,13.24],[19380,36.8,15]]},
 NDE30:{range:20400,velocity:855,train:3,raise:4,max:16,cycle:30},
 NDE28:{range:19100,velocity:880,train:3,raise:4,max:16,cycle:28},
 NDE28A:{range:20400,velocity:855,train:3.5,raise:3.5,max:20,cycle:30},
 NDE28B:{range:18830,velocity:820,train:2.8,raise:3,max:30,cycle:36}
}
const ordnance={
 'Devonshire':'NB75I','Warrior Edinburgh':'NB92X','Minotaur':'NB92XI',
 'QE Revenge':'NBR38','Orion Lion':'NBR34L','KGV Erin IronDuke QueenMary Tiger':'NBR34',
 'Bellerophon Indefatigable Invincible':'NBR30','StVincent Neptune Colossus':'NBR30B',
 'Helgoland Konig Kaiser Derfflinger Lutzow':'NDE30','Seydlitz Moltke':'NDE28',
 'VonDerTann Nassau':'NDE28A','Deutschland Braunschweig':'NDE28B'
}
export const gunClasses=Object.fromEntries(Object.entries(ordnance).flatMap(([set,k])=>set.split(' ').map(id=>[id,k])))
export function battery(c,ship){
 const k=gunClasses[c.key]||boatGun(c,ship||{})
 if(k){
    const out={...guns[k],source:k==='NBR34L'?'NBR34':k}
    if(ship?.id==='invincible')out.train=4
    if(c.key==='Moltke')out.train=3.3
    // Raise on Seydlitz is an estimate from the preceding mount.
    if(c.key==='VonDerTann'){out.train=3.6;out.raise=4}
    return out
 }
 // Uncalibrated models with no gun-specific table are marked as inferred.
 const [range,velocity,cycle,train]=c.calibre>335?[21300,759,34,2]:c.calibre>300?[18800,832,30,3]:
   c.calibre>180?[15800,848,24,3]:c.calibre>=140?[14200,807,15.5,7]:[11000,755,11.2,9]
 return {range,velocity,cycle,train,raise:train+2,max:20,source:null}
}

// The MPL C/06 and C/06.11 guns on the German capital ships need their
// own ballistic table, independent of their turrets. NavWeaps NDE15.
// The rate of manual laying is inferred, not a design specification.
export function caseBattery(spec,tower=false){
 if(['Minotaur','Warrior'].includes(spec.key))return {range:13100,velocity:862,cycle:15,train:3,raise:4.5,max:15,calibre:190,kick:.322,source:'NB75V'}
 if(spec.key==='Edinburgh'||spec.key==='Devonshire')return {range:11156,velocity:846,cycle:12.5,train:3.35,raise:4.7,max:15,calibre:152,kick:.259,source:'NB6VII'}
 if(spec.type==='PD')return {range:tower?17000:14500,velocity:850,cycle:12.8,train:tower?2.4:3.1,raise:tower?2.2:3.3,max:tower?30:22,calibre:170,kick:.341,source:'NDE17'}
 if(['Bellerophon','StVincent','Neptune','Colossus'].includes(spec.key))return {range:10610,velocity:873,cycle:9.6,train:4.5,raise:6,max:15,calibre:102,kick:.207,source:'NB4VII'}
 if(spec.key==='Agincourt')return {range:12320,velocity:844,cycle:16.3,train:2.6,raise:3,max:15,calibre:152,kick:.254,source:'NB6XIII'}
 if(spec.key==='Canada')return {range:12500,velocity:885,cycle:15.5,train:2.6,raise:3,max:15,calibre:152,kick:.242,source:'NB6XVII'}
 if(spec.key==='IronDuke')return {range:11720,velocity:846,cycle:12,train:2.45,raise:3,max:15,calibre:152,kick:.256,source:'NB6VII'}
 if(['Revenge','QE'].includes(spec.key))return {range:11750,velocity:853,cycle:12,train:2.45,raise:3,max:14,calibre:152,kick:.256,source:'NB6XII'}
 // PX Mark I low-angle, separate ammunition. Inferred handling & range.
 if(spec.type==='CL')return {range:11100,velocity:805,cycle:6,train:7.55,raise:8.5,max:20,calibre:102,kick:.277,source:'NBR4'}
 const later=['Konig','Seydlitz','Derfflinger','Lutzow'].includes(spec.key)
 return {range:later?13500:14900,velocity:835,cycle:11.4,train:2.72,raise:3,max:later?19:20,calibre:150,
   kick:later?.43:.29,source:'NDE15'}
}
