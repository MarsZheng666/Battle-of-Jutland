import {open,save} from './helpers.mjs'
const {p,act,seek,shot,wait,report,close}=await open('sweep',{query:'&clean=1'})
try{
 const sets=[
 ['lion',56880,[0,4.245,5,14,26,30]],['lion-hit',57600,[.4,4,18]],
 ['indef',57720,[-2,.65,5,28,46.65,49,70,118,151]],
 ['qm',59160,[-2,.6,1.5,2.4,5,13,23,34,48,63]],
 ['inv',66600,[-1,.6,2.4,7,21,34,60,85]],
 ['turn',66780,[0,18,60,120,170]],['attack',69600,[0,18,47,103]],
 ['dusk',72420,[-60,0,32,180,480,721,900]],
 ['night',80400,[-150,0,12,28,73,153,180.6,198]],
 ['collide',85020,[-4,.4,6,28]],
 ['prince',87360,[-4,.68,3.7,12,25,49]],
 ['lutzow',92700,[.1,3.7,34,58]],
 ['pommern',94200,[-1,.6,1.8,3.3,7,18,29,35,41,48]],
 ['dawn',96300,[-240,0,130,910,1500,1920,2700,3540]],
 ['others',0,[-22800,-9000,51600,52080,54483,55489,55800,60520,65841,69182,70188,73980,80582,84782,91800,95822,99122,106800,118803,122400,129600]]]
 for(const [name,t,ages] of sets)for(const age of ages){await seek(t+age);await shot(name+'_'+age)}
 save('ordnance',await p.evaluate(()=>{let a=window.jutland,s=a.sim;return{db:Object.keys(a.db),combat:Object.keys(s.combat),combatAt:s.active.map(x=>x.time),fish:a.db.torpedoes?.slice(0,2),lamps:a.db.searchlights?.slice(0,4),warmup:s.byId.lion.damage}}))
}finally{await close()}
