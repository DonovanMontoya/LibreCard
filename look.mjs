import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
mkdirSync('.checks',{recursive:true})
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({viewport:{width:1366,height:820}})
p.on('pageerror',console.error)
p.on('console',m=>console.log(m.text().slice(0,300)))
await p.goto(new URL('index.html',import.meta.url).href)
await p.waitForSelector('.tile',{timeout:3500})
await p.click('#preview')
const snap=async name=>{await p.waitForFunction(()=>!raf);await p.screenshot({path:'.checks/'+name+'.png'})}
await snap('studio')
await p.click('#tabs button:nth-child(2)');await snap('inside')
await p.click('#guide');await snap('guide')
await p.click('#nextStep');await p.click('#nextStep');await snap('fold')
await p.setViewportSize({width:390,height:844});await snap('small')
await p.click('#walk .close');await snap('mobile')
await p.setViewportSize({width:1200,height:1000})
await p.evaluate(()=>{const div=document.createElement('div');div.id='gallery';div.style='position:fixed;inset:0;z-index:100;background:white;display:grid;grid-template-columns:repeat(6,174px);width:1044px;height:976px'
thumbs.slice(12).forEach(t=>{paintThumb(t);t.style.width='174px';div.append(t)});document.body.append(div)})
await p.locator('#gallery').screenshot({path:'.checks/new.png'})
}finally{await browser.close()}
