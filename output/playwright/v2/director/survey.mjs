import {page,browser,record,shot,press,click,frame,wait,state,seek,drag} from './session.mjs'
try{
const cases={
 '10-prologue':-22800,'11-launch':54486,'12-contact':52080.3,'13-hit':57600.24,'14-inde1':57720.8,'15-inde2':57766.6,'16-inde3':57835,
 '17-queen1':59151,'18-queen2':59162.1,'19-queen3':59193,'20-queen4':59220,'21-queen5':59224,'22-north':60079,'23-warspite':60911,
 '24-line':64800,'25-turn':65735,'26-signal':66793,'27-cover':69181,'28-ironduke':69850.84,
 '29-s35a':70199.702,'30-s35b':70199.803,'31-s35c':70200.1,'32-dusk':72420,
 '33-night':80400.3,'34-ram':85020.85,'35-prince':87362.3,'36-mine':91442,'37-lutzow':92774.2,
 '38-pommern':94203.7,'39-upturned':94228,'40-dawn':96305,'41-L11':97210,'42-aa':98220.44,
 '43-day':109810,'44-end':129600}
for(const [name,t] of Object.entries(cases)){await seek(t);await shot(name)}
await click('#notes');await wait(370);await shot('45-results')
}finally{await browser.close()}
