import { launch,save } from './common.mjs'
const {browser,page,go,snap,info}=await launch({log:'arrival'})
try{
 await go('',250)
 await snap('01-entry',0)
 await snap('02-start',1800)
 await save('start',await info())
 console.log((await page.locator('body').ariaSnapshot()).slice(0,4000))
}finally{await browser.close()}
