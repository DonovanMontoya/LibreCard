import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {createEditorServer} from './librecard-serve.mjs'
import {once} from 'node:events'
mkdirSync('.checks',{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
const server=createEditorServer().listen(0,'127.0.0.1')
await once(server,'listening')
try{
  for(const width of [1366,390]){
    const offline=width>760
    const p=await browser.newPage({offline,viewport:{width,height:840}})
    const errors=[]
    p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
    p.setDefaultTimeout(5500)
    await p.goto(offline?new URL('index.html',import.meta.url).href:'http://127.0.0.1:'+server.address().port+'/')
    const ready=()=>p.waitForSelector('#save svg',{state:'attached'})
    await ready()
    if(offline){
      console.log(await p.evaluate(()=>{
        const scenes=new Map(),hashes=new Set(),prints=new Set(),errors=[]
        const sheet=canvas(1100,1232),ctx=sheet.getContext('2d'),el=canvas(220,308)
        sheet.id='proof'
        for(const id of stickers){
          const thumb=canvas(80,80),c=thumb.getContext('2d')
          c.translate(40,40);c.scale(.4,.4);illustrate(c,id)
          if(!c.getImageData(0,0,80,80).data.some(b=>b))errors.push('blank '+id)
          prints.add(thumb.toDataURL())
        }
        for(const item of catalog.slice(classics)){
          const card=cardFor(item),front=card.pages[0]
          const [,scene,pal,...ids]=front.layers[0].value.split('/')
          if(!ids.slice(0,3).every(id=>item.theme.ids.includes(id)&&library.labels[id]))errors.push('tag mismatch '+item.name)
          if(card.category!==item.category||!item.theme.occasions.includes(card.category))errors.push('occasion '+item.name)
          const bounds=render(el,front,220,308)
          if(bounds[1].w>790||bounds[1].h>380)errors.push('type '+item.name)
          const px=el.toDataURL()
          hashes.add(px)
          if(!scenes.has(scene)){
            scenes.set(scene,item.name)
            ctx.drawImage(el,Number(scene)%5*220,Math.floor(Number(scene)/5)*308)
          }
        }
        if(errors.length)throw Error(errors.slice(0,10).join(', '))
        if(scenes.size!==20||hashes.size!==catalog.length-classics)throw Error('Duplicate covers or missing layouts')
        sheet.style='position:fixed;inset:0;z-index:200'
        document.body.append(sheet)
        return {templates:catalog.length,drawings:drawings.length,stickers:stickers.length,distinctStickers:prints.size,occasions:occasions.length,themes:themes.length}
      }))
      await p.locator('#proof').screenshot({path:'.checks/proof.png'})
      await p.evaluate(()=>document.querySelector('#proof').remove())
    }else await p.click('nav button')
    await p.selectOption('#occasion','Birthday')
    await p.selectOption('#theme','Ocean')
    await p.click('#shuffle')
    await p.waitForFunction(()=>doc.card.theme==='Ocean')
    await p.screenshot({path:'.checks/shuffle'+width+'.png'})
    const first=await p.evaluate(()=>doc.card)
    assert.equal(first.category,'Birthday')
    await p.click('#keep')
    const ids=new Set([first.pages[0].layers[0].value.split('/')[3]])
    for(let i=1;i<18;i++){
      await p.click('#shuffle')
      const card=await p.evaluate(()=>doc.card)
      ids.add(card.pages[0].layers[0].value.split('/')[3])
      assert.equal(card.theme,'Ocean')
      assert.equal(card.category,'Birthday')
      assert.deepEqual(card.pages[1],first.pages[1])
      assert.equal(card.pages[0].layers[1].value,first.pages[0].layers[1].value)
    }
    assert.equal(ids.size,18)
    const last=await p.evaluate(()=>doc.card)
    await p.click('#undo')
    assert.notDeepEqual(await p.evaluate(()=>doc.card),last)
    await p.click('#redo')
    await p.reload();await ready()
    assert.deepEqual(await p.evaluate(()=>doc.card),last)
    assert.ok(await p.evaluate(()=>!!vectors))
    await p.click('nav button:nth-child(3)')
    await p.click('.artTabs button:nth-child(3)')
    await p.fill('#artPicker input','whale')
    await p.click('.artgrid button')
    assert.equal(await p.evaluate(()=>layer().value),'a6')
    await p.click('.artTabs button:nth-child(2)')
    await p.selectOption('[aria-label="Drawing theme"]','Winter')
    await p.click('.artgrid button')
    assert.match(await p.evaluate(()=>layer().value),/^mix\//)
    await p.click('#preview')
    await p.waitForFunction(()=>live&&textures.every(t=>t.el.width===1000))
    await p.click('#download')
    await Promise.all([p.waitForEvent('download'),p.click('#png')])
    assert.deepEqual(errors,[])
    console.log('Shuffle, restore, sticker, drawing, 3D, PNG passed at',width)
    await p.close()
  }
}finally{await browser.close();server.close()}
