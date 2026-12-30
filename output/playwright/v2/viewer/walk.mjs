import { launch,save } from './common.mjs'
import { createInterface } from 'node:readline'
const {browser,page,go,snap,info,btn,click,drag}=await launch({log:'walk'})
const print=console.log
const ui=async()=>print(await page.locator('body').ariaSnapshot())
const area=async()=>print((await page.locator('body').innerText()).slice(0,2500))
const key=async(k)=>{await page.keyboard.press(k);await page.waitForTimeout(280)}
const run=async(src)=>{try{await eval('(async()=>{'+src+'})()')}catch(e){console.log(e.message)}}
const rl=createInterface({input:process.stdin,output:process.stdout})
await go('?inspect=1',1100)
print((await info()).api)
print('READY')
for await(const line of rl){if(line.trim()==='exit')break;await run(line);print('DONE')}
await browser.close()
