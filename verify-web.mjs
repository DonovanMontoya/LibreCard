import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {createEditorServer} from './librecard-serve.mjs'

const server=createEditorServer().listen(0,'127.0.0.1')
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/'
let browser
try{
  const html=await fetch(url,{headers:{'Accept-Encoding':'br'}})
  assert.equal(html.headers.get('content-encoding'),'br')
  assert.ok(+html.headers.get('content-length')<160000)
  assert.ok(!(await html.text()).includes('data:font/woff2'))
  const cached=await fetch(url,{headers:{'If-None-Match':html.headers.get('etag')}})
  assert.equal(cached.status,304)
  for(const path of ['README.md','editor.js','artwork/catalog.json','assets/index.html','package.json']){
    assert.equal((await fetch(url+path)).status,404)
  }
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
  for(const width of [390,1366]){
    const p=await browser.newPage({viewport:{width,height:840}})
    const errors=[],requests=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>requests.push(r.url()))
    p.setDefaultTimeout(6000)
    await p.goto(url)
    const ready=()=>p.waitForSelector('#save svg',{state:'attached'})
    await ready()
    if(width>760)await p.waitForFunction(()=>thumbs.slice(0,4).every(t=>t.dataset.ready))
    assert.ok(requests.every(r=>!r.endsWith('.jpg')))
    assert.ok(requests.filter(r=>r.endsWith('.woff2')).length<=9)
    const bytes=await p.evaluate(()=>performance.getEntriesByType('navigation')[0].transferSize+
      performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0))
    assert.ok(bytes<600000,'Startup bytes: '+bytes)
    const click=selector=>p.locator(selector).first().click()
    const thumb=p.waitForResponse(r=>r.url().endsWith('-small.jpg'))
    await click('nav button:nth-child(3)')
    assert.match((await thumb).headers()['cache-control'],/immutable/)
    assert.ok(requests.every(r=>!r.endsWith('.jpg')||r.endsWith('-small.jpg')))
    await p.fill('#artPicker input','hokusai')
    await click('.artgrid button')
    await p.waitForSelector('#fitArt')
    assert.equal(await p.evaluate(()=>paintings.get('24645').naturalWidth),1200)
    await click('nav button:nth-child(2)')
    await click('#font')
    await click('[data-font="Deftone"]')
    await p.waitForFunction(()=>document.fonts.check('16px Deftone'))
    await p.fill('textarea','Ahoj světe')
    await click('#font')
    await click('[data-font="Garamond"]')
    await p.waitForFunction(()=>document.fonts.check('16px Garamond','ě'))
    await p.reload()
    await ready()
    assert.ok(await p.evaluate(()=>paintings.size===1&&current().layers[1].value==='Ahoj světe'))
    await click('#preview')
    await p.waitForFunction(()=>live&&textures.every(t=>t.el.width===1000))
    await p.evaluate(()=>window.print=()=>{window.printed=document.querySelectorAll('.sheet').length})
    await click('#print')
    await click('#printnow')
    await p.waitForFunction(()=>window.printed===2)
    assert.deepEqual(errors,[])
    await p.close()
    console.log('Web tests passed at width',width,'with',bytes,'startup bytes')
  }
}finally{
  await browser?.close()
  server.close()
}
