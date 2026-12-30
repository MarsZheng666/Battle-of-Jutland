import { launch,save } from './common.mjs'
export const leap=async(page,t)=>{
 const day=Math.floor(t/86400),value=new Date(t*1000).toISOString().slice(11,19)
 await page.locator('#hour').click()
 await page.locator('select[name=date]').selectOption(String(day))
 await page.locator('input[type=time]').fill(value)
 await page.getByRole('button',{name:'跳转',exact:true}).click()
 await page.waitForTimeout(225)
}
export const state=()=>{const j=window.jutland, s=j.focus, t=s.state, d=j.director, q=d.shot, aim=j.sim.ships.find(r=>r.id===(q?.aim||t?.target?.id)),pos=q?.position||{},cam=q?.look||{},a=aim?.state||{},az=(x,z)=>Math.atan2(x,-z)*180/Math.PI
 return {time:j.t,event:j.sim.now?.id,chapter:j.sim.chapter?.title,mode:d.mode,manual:!!d.manual,map:j.mapping,ship:s.id,targ:t?.target?.id,setting:q?.aim,aimError:aim&&((az(cam.x-pos.x,cam.z-pos.z)-az(a.x-pos.x,a.z-pos.z)+540)%360-180),dir:document.querySelector('aside')?.innerText?.slice(0,300),enhanced:j.enhanced,shot:q?.id,height:pos.y,station:[t.x,t.z,t.speed,t.bearing,t.roll,t.pitch,t.sink,t.split,t.blast,t.disabled],lost:t.lost,sinking:t.sinking,weather:j.met,simlevel:j.level,performance:j.sea.stat}
}
