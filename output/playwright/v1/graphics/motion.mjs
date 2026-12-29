export default async ({page,record,snap,click,act,key,show,drag,out,fs,path})=>{
 await show(85200,'director',null,false);await snap('elbing_event');
 await show(85200,'tactical','elbing',false);for(let i=0;i<7;i++)await click('#zoomIn');await snap('elbing_chart');
 await show(56880,'follow','lion',false);await page.waitForTimeout(500);
 const xy=await page.evaluate(()=>{let a=jutland,q=a.focus.state;return a.sea.project(q.x,4,q.z)});await page.mouse.click(xy.x,xy.y);await snap('picked_ship');await key('Escape');
 await show(69600,'tactical','s35',false);await snap('turn_map');await show(64800,'strategy','ironduke',false);await snap('fleet_strategy');
 await show(96400,'sea','kinggeorgev');await snap('dawn');await show(129600,'director',null,false);await snap('ending');
 await show(57718,'director','indefatigable',false);await click('#speed');await act('rate','5','#popup');await click('#play');
 for(let i=0;i<8;i++){await snap('movie_'+i);await page.waitForTimeout(i===3?800:50)}
 await click('#play');
 await show(61012,'follow','seydlitz',false);await click('#play');for(let i=0;i<7;i++){await snap('torp_movie_'+i)}await click('#play');
 await show(60611,'follow','s52');await page.evaluate(()=>{let a=jutland,d=a.director,s=a.focus;a.mode('free',s.id);d.freeTarget.set(s.state.x,2,s.state.z);d.freeDistance=2.9*s.spec.length;d.freeHeight=1.45;d.freeAzimuth=0;d.manual.zoom=1;a.speed=1;a.timeline.sync();a.refresh()});
 await key('Space');for(let i=0;i<6;i++){await page.waitForTimeout(680);await snap('spin_movie_'+i)}await key('Space');
}
