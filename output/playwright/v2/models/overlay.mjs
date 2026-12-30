import{launch,save}from'./common.mjs'
const{page,shot,click,stable,close,errors}=await launch()
const rows=[]
try{
 await click('enhance')
 const view=async(t,id,mode)=>{await page.evaluate(({t,id,mode})=>{const a=jutland;a.seek(t);a.mode(mode,id);a.draw()},{t,id,mode});await stable()}
 const flip=async k=>{await click('layers');await page.locator('label:has([data-layer='+k+'])').click();await page.keyboard.press('Escape');await stable()}
 const inspect=async key=>{await shot(key);rows.push([key,await page.evaluate(()=>[jutland.t,jutland.focus.id,jutland.layers.fish,jutland.layers.shell,jutland.sim.torpedoes.length,jutland.sim.active.length])])}
 await view(56886,'lion','director');await inspect('shell-on');await flip('shell');await inspect('shell-off')
 await view(69918,'g41','aerial');await inspect('fish-on');await flip('fish');await inspect('fish-off')
 await click('real');await view(69903.78,'g41','follow');await inspect('fish-start')
 await view(57740.61,'indefatigable','follow');await inspect('indefatigable-second')
 await view(57768.61,'indefatigable','follow');await inspect('indefatigable-break')
 await view(66638,'invincible','follow');await inspect('invincible-return')
}finally{save('overlay',{rows,errors});await close()}
