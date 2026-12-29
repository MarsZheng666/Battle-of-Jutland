import {chromium} from 'playwright';
const b=await chromium.launch({channel:'chrome',headless:true});
const context=await b.newContext({viewport:{width:1460,height:940}});
for(const id of [58341,58649,58653]){
 const p=await context.newPage();
 try{
  await p.goto('https://www.rmg.co.uk/collections/objects/rmgc-object-'+id,{waitUntil:'domcontentloaded',timeout:22000});
  await p.waitForTimeout(2000);
  const reject=p.getByRole('button',{name:'Reject all cookies'});
  if(await reject.count())await reject.first().click({timeout:2400});
  await p.waitForTimeout(8600);
  console.log('museum-'+id+' '+(await p.screenshot({type:'jpeg',quality:90,clip:{x:272,y:321,width:918,height:510}})).toString('base64'));
 }catch(e){console.log(String(e))}finally{await p.close()}
}
await b.close();

