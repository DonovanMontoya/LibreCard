import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
mkdirSync('.checks',{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
try{
  const errors=[]
  for(const width of [1366,390]){
    const p=await browser.newPage({viewport:{width,height:840},offline:true})
    p.setDefaultTimeout(5500)
    p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
    await p.goto(new URL('index.html',import.meta.url).href)
    const click=s=>p.locator(s).first().click()
    const snap=f=>p.screenshot({path:'.checks/'+f+width+'.png'})
    await p.waitForSelector('#save svg',{state:'attached'})
    await click('nav button:nth-child(3)')
    assert.equal(await p.locator('.artgrid button').count(),24)
    await p.waitForFunction(()=>paintings.size>3)
    await snap('museum')
    await p.fill('#artPicker input','hokusai')
    assert.equal(await p.locator('.artgrid button').count(),3)
    await click('.artgrid button')
    await p.waitForSelector('#fitArt')
    await click('#fitArt')
    assert.equal(await p.evaluate(()=>current().layers[0].kind),'background')
    assert.equal(await p.evaluate(()=>current().layers[1].value),'HAPPY\nBIRTHDAY!')
    await snap('painting')
    await p.reload()
    await p.waitForSelector('#save svg',{state:'attached'})
    assert.ok(await p.evaluate(()=>paintings.get('24645').naturalWidth===1200))
    await click('nav button:nth-child(2)')
    assert.equal(await p.locator('#font span').textContent(),'Gargle Bold')
    await click('#font')
    assert.equal(await p.locator('#samples button').count(),33)
    assert.ok(await p.evaluate(()=>$$('#samples button').every(b=>getComputedStyle(b.querySelector('span')).fontFamily.split(',')[0]===b.dataset.font)))
    assert.equal(await p.locator('#samples button[aria-pressed=true]').getAttribute('data-font'),'Gargle')
    await p.fill('#sampleText','Happy Holidays!')
    assert.ok(await p.locator('#samples span').first().evaluate(el=>el.clientHeight>=32 && el.textContent==='Happy Holidays!'))
    await snap('fonts')
    await click('[data-font="Deftone"]')
    assert.equal(await p.evaluate(()=>layer().font),'Deftone')
    assert.ok(await p.locator('#font span').evaluate(el=>getComputedStyle(el).fontFamily.startsWith('Deftone')&&el.textContent==='Deftone Stylus'))
    await snap('selectedFont')
    await click('#preview')
    await p.waitForFunction(()=>!raf)
    await snap('liveArt')
    await click('#preview')
    await click('nav button:nth-child(3)')
    await click('.artTabs button:nth-child(2)')
    assert.equal(await p.evaluate(()=>drawings.length),1022)
    assert.ok(await p.locator('.artgrid button').count()>32)
    await click('.artgrid button:nth-child(3)')
    assert.equal(await p.evaluate(()=>current().layers[0].kind),'design')
    assert.equal(await p.evaluate(()=>current().layers[1].font),'Deftone')
    if(width>1000){
      await p.evaluate(async()=>{
        for(const id of works.keys()){
          const img=await loadPainting(id)
          if(!img.naturalWidth)throw Error('Bad JPEG '+id)
        }
        for(const f of library.fonts){
          if(!document.fonts.check('32px '+f.id))throw Error('Missing font '+f.id)
          render(canvas(200,280),{paper:'#fff',layers:[{...current().layers[1],font:f.id}]},200)
        }
      })
    }
    await p.close()
    console.log('Offline library tests passed at width',width)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
