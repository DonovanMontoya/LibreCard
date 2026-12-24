import {chromium} from 'playwright'
const url=process.argv[2]||'http://127.0.0.1:4189/'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
try{
  const p=await browser.newPage({viewport:{width:390,height:844}})
  p.on('pageerror',console.error)
  const session=await p.context().newCDPSession(p)
  await session.send('Network.enable')
  await session.send('Network.emulateNetworkConditions',{
    offline:false, latency:60, downloadThroughput:1000000, uploadThroughput:500000
  })
  for(const run of ['cold','warm']){
    await p.goto(url,{waitUntil:'commit',timeout:90000})
    await p.waitForFunction(()=>document.querySelector('#save svg')&&document.querySelector('#page').width===1000,null,{timeout:90000})
    const result=await p.evaluate(async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const ms=Math.round(performance.now())
      const nav=performance.getEntriesByType('navigation')[0]
      return {ms,htmlBytes:nav.encodedBodySize,transferBytes:nav.transferSize,resources:performance.getEntriesByType('resource').map(r=>[r.name.split('/').pop(),r.transferSize])}
    })
    console.log(run,result)
    if(process.argv.includes('--cold'))break
  }
}finally{await browser.close()}
