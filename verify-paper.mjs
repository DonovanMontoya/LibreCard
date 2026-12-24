import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {mkdirSync} from 'node:fs'
mkdirSync('.checks',{recursive:true})
const browser=process.env.BROWSER_CHANNEL==='webkit'?await webkit.launch():
  await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
try{
  for(const width of [1366,390]){
    const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'})
    const errors=[]
    p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
    p.setDefaultTimeout(6000)
    await p.goto(process.argv[2]||new URL('index.html',import.meta.url).href)
    const ready=()=>p.waitForSelector('#save svg',{state:'attached'})
    const click=s=>p.locator(s).first().click()
    const read=()=>p.evaluate(()=>doc.card.pages)
    await ready()
    // Simulate a previous three-page save with no pattern fields.
    await p.evaluate(()=>{
      const draft=JSON.parse(localStorage.getItem(key))
      draft.doc.card.pages=draft.doc.card.pages.slice(0,3).map(({paper,layers})=>({paper,layers}))
      localStorage.setItem(key,JSON.stringify(draft))
    })
    await p.reload();await ready()
    const original=await read()
    assert.equal(original.length,4)
    await click('[data-side="1"]')
    await click('nav button:nth-child(5)')
    assert.equal(await p.locator('#patternGrid button').count(),24)
    assert.equal(await p.evaluate(()=>new Set($$('#patternGrid canvas').map(c=>c.toDataURL())).size),24)
    await click('[data-pattern="Daisies"]')
    await p.fill('#patternInk','#b42968')
    await p.fill('[data-op="intensity"]','36')
    await p.fill('[data-op="spacing"]','13')
    const faded=await p.evaluate(()=>pageEl.toDataURL())
    await click('#fadeText')
    assert.equal(await p.evaluate(before=>pageEl.toDataURL()!==before,faded),true)
    await click('#fadeText')
    await click('#palette button[title="#fff8e6"]')
    const patterned=await read()
    assert.deepEqual(patterned[1].layers,original[1].layers)
    assert.deepEqual(patterned[3].layers,[])
    assert.equal(patterned[1].repeats,6)
    assert.equal(patterned[1].intensity,36)
    assert.equal(patterned[3].patternInk,'#b42968')
    assert.equal(patterned[3].pattern,'Daisies')
    assert.equal(patterned[3].paper,'#fff8e6')
    assert.deepEqual(patterned[0],original[0])
    assert.deepEqual(patterned[2],original[2])
    await p.screenshot({path:'.checks/paper'+width+'.png'})
    await click('#preview')
    await p.waitForFunction(()=>!raf&&textures.length===4)
    assert.ok(await p.evaluate(()=>textures[3].page.pattern==='Daisies'&&textures[3].el.toDataURL()!==pageEl.toDataURL()))
    await p.screenshot({path:'.checks/spread'+width+'.png'})
    await click('#preview')
    await click('[data-side="3"]')
    if(width<760)await click('nav button:nth-child(5)')
    await click('#matchInside')
    await click('[data-pattern="Waves"]')
    assert.equal((await read())[1].pattern,'Daisies')
    assert.equal((await read())[3].pattern,'Waves')
    await click('#undo')
    assert.equal((await read())[3].pattern,'Daisies')
    await click('#redo')
    assert.equal((await read())[3].pattern,'Waves')
    await click('nav button:nth-child(2)')
    await click('#add')
    await p.fill('textarea','A note on the left')
    const saved=await read()
    await p.reload();await ready()
    assert.deepEqual(await read(),saved)
    const correct=await p.evaluate(()=>{
      for(const size of [5,4]){
        doc.width=size
        prepare()
        const sheet=$$('#sheets canvas')[1]
        const w=size*300,h=(size+2)*300
        for(const [i,n] of [3,1].entries()){
          const el=canvas(1,1)
          render(el,doc.card.pages[n],w,h)
          const proof=canvas(w,h)
          proof.getContext('2d').drawImage(sheet,-60-i*w,-60)
          if(proof.toDataURL()!==el.toDataURL())return false
        }
      }
      return true
    })
    assert.ok(correct,'Folded print should match both inside faces')
    await click('[data-side="3"]')
    await click('#download')
    assert.equal(await p.locator('#which').inputValue(),'3')
    const [dl]=await Promise.all([p.waitForEvent('download'),click('#png')])
    assert.ok(dl.suggestedFilename().endsWith('Inside left.png'))
    await click('nav button:nth-child(5)')
    await click('[data-pattern=""]')
    assert.equal((await read())[3].pattern,'')
    assert.equal((await read())[1].pattern,'Daisies')
    assert.deepEqual(errors,[])
    await p.close()
    console.log('Patterns, migration, 3D, print and PNG passed at',width)
  }
}finally{await browser.close()}
