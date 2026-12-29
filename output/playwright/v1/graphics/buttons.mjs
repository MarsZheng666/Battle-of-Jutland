export default async ({page,record,snap,click,act,key,show,drag,out,fs,path})=>{
 const wait=ms=>page.waitForTimeout(ms);
 const menu=async(id,key)=>{await click('#'+id);await act(id==='view'?'mode':'rate',key,'#popup')};
 const list=async(s)=>page.locator(s).evaluateAll(ns=>ns.map(n=>n.dataset.key));
 const step=async(id,fn)=>{try{await fn();record('pass',id)}catch(e){record('fail',[id,e.message.slice(0,350)]);await snap('error_'+id);await key('Escape');await key('Escape')}};
 await step('settings',async()=>{
 await click('#settings');await snap('ui_settings');
 for(let q of [0,1,2,3,-1]){await act('quality',q,'#popup');await snap('quality_'+q)}
 for(let k of ['stats','captions','slow'])await act('switch',k,'#popup');
 for(let k of ['subtitle','off','panel'])await act('comment',k,'#popup');
 await act('guide',null,'#popup');await snap('ui_guide');await click('#dismiss');
 });
 await step('mix',async()=>{
 await click('#sound');
 await act('mute',null,'#popup');
 for(let c of ['ambient','music','action','voice'])await page.locator('[data-fader='+c+']').press('ArrowRight');
 await snap('ui_audio');await key('Escape');
 await click('#play');await wait(1950);
 record('audiostate',await page.evaluate(()=>{let a=jutland.audio;return [a.ctx?.state,a.enabled,a.listening,a.shotCount,a.hasSpeech()?.lang,a.levels,Object.keys(a.buffers),Object.keys(a.loops)]}));await click('#play');await key('m');
 });
 await step('pureFullscreen',async()=>{
 await click('#clean');await snap('ui_clean');await key('Escape');
 await click('#fullscreen');record('fullscreen',await page.evaluate(()=>!!document.fullscreenElement));await key('f');
 });
 await step('modes',async()=>{
 await click('#nav-map');await click('#zoomOut');await click('#zoomIn');await drag(910,450,195,64);await click('#recenter');await snap('ui_map');
 for(let k of ['strategy','command','tactical','director','aerial','bridge','sea','follow','free']){
 await menu('view',k);await snap('ui_'+k);
 if(k==='command'){for(const id of await list('#commandBar button')){await act('commander',id);record('commander',await page.evaluate(()=>[jutland.commander,jutland.focus.id]))}}
 if(k==='follow'){await drag(780,483,175,195);await snap('ship_overhead');await drag(810,570,325,-120);await snap('ship_stern');await page.mouse.wheel(0,-218);await snap('ship_zoom')}
 }
 await page.keyboard.down('w');await wait(270);await page.keyboard.up('w');await drag(710,579,217,-85);await snap('ui_freeMoved');await click('#recover');await snap('ui_recovered');
 });
 await step('layers',async()=>{
 await click('#enhance');await click('#layers');
 const labels=page.locator('#popup label');const N=await labels.count();for(let n=0;n<N;n++)await labels.nth(n).click();record('toggledLayers',await page.evaluate(()=>jutland.layers));
 await snap('ui_layers');await act('defaults',null,'#popup');await key('Escape');await click('#real');
 });
 await step('rates',async()=>{for(let k of [.25,.5,1,5,15,30,60,120,300,600,1800,'guide'])await menu('speed',k);await snap('ui_speed')});
 await step('dateAndDrag',async()=>{
 await click('#hour');await page.locator('#dateForm select').selectOption('0');await page.locator('#dateForm input').fill('18:30:00');await click('#dateForm button');await snap('ui_jump');
 const r=await page.locator('#rail').boundingBox(),left=r.x+.54*r.width,right=r.x+.81*r.width,y=r.y+r.height/2;
 const dest=await page.evaluate(()=>jutland.timeline.events.find(x=>x.id===43).left/100);
 await drag(left,y,right-left,0,19);await snap('ui_nightDrag');await drag(right,y,r.x+dest*r.width-right,0,19);await snap('ui_dragRestore');
 await click('#chapters');await act('chapter',5,'#popup');await act('event',24,'#popup');await snap('ui_chapters');
 await click('#notes');await snap('ui_notes');await click('#dismiss');
 });
 await step('archive',async()=>{
 await click('#nav-archive');await page.locator('input[data-filter=q]').fill('Lion');await act('inspect','lion','#sheet');await snap('ui_lion');
 for(let id of ['side','top','three']){await act('stand',id,'#sheet');await wait(250);await snap('ui_stand_'+id)}
 const r=await page.locator('#modelView').boundingBox();await drag(r.x+r.width*.4,r.y+r.height*.42,138,35);await page.mouse.wheel(0,-154);await snap('ui_rotated');
 await act('photo','lion','#sheet');await snap('ui_photo');await act('backSheet',null,'#sheet');await act('follow','lion','#sheet');await snap('ui_following');
 await click('#subject');await act('findShip','lion','#sheet');await snap('ui_find');await click('#nav-film');
 });
 await step('history',async()=>{await click('#nav-history');for(let id of ['method','losses','sources','data']){await act('historyTab',id,'#sheet');await snap('ui_history_'+id)}await click('#dismiss')});
 await step('intro',async()=>{await click('#chapters');await act('begin',null,'#popup');await wait(1000);await snap('ui_intro');await click('.wordmark');await snap('ui_home')});
}
