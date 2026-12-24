import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('.checks',{recursive:true})
const browser=process.env.BROWSER_CHANNEL==='webkit'?await webkit.launch():
  await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
try{
  for(const width of [1366,390]){
    const p=await browser.newPage({viewport:{width,height:840},hasTouch:width<760,reducedMotion:'reduce'})
    p.setDefaultTimeout(6000)
    const errors=[]
    p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
    const ready=()=>p.waitForSelector('#save svg',{state:'attached'})
    const sideIndex=()=>p.evaluate(()=>side)
    const click=selector=>width<760?p.tap(selector):p.click(selector)
    const snap=name=>p.screenshot({path:'.checks/'+name+width+'.png'})
    await p.goto(process.argv[2]||new URL('index.html',import.meta.url).href)
    await ready()
    await click('[data-side="1"]')
    const before=await p.evaluate(()=>structuredClone(current()))
    const left=await p.locator('#otherPage').boundingBox(),right=await p.locator('#page').boundingBox()
    assert.ok(left.x>0&&right.x+right.width<width)
    assert.ok(Math.abs(left.x+left.width-right.x)<1)
    await snap('openInside')
    await click('[aria-label="Add text to inside left"]')
    assert.equal(await sideIndex(),3)
    await p.fill('textarea','A little note on the left')
    assert.deepEqual(await p.evaluate(()=>doc.card.pages[1]),before)
    await snap('editInside')
    await click('#otherPage')
    assert.equal(await sideIndex(),1)
    assert.equal(await p.inputValue('textarea'),before.layers[0].value)
    await p.fill('textarea','A message on the right')
    if(width>760){
      const start=await p.evaluate(()=>doc.card.pages[3].layers[0].x)
      const x=left.x+left.width/2,y=left.y+left.height/2
      await p.mouse.move(x,y);await p.mouse.down()
      await p.mouse.move(x+35,y+12,{steps:5});await p.mouse.up()
      assert.equal(await sideIndex(),3)
      assert.ok(await p.evaluate(x=>current().layers[0].x>x,start))
      await click('#undo')
      assert.equal(await p.evaluate(()=>current().layers[0].x),start)
      await click('[data-side="1"]')
    }
    await click('#otherPage')
    assert.equal(await sideIndex(),3)
    assert.equal(await p.inputValue('textarea'),'A little note on the left')
    await click('#preview')
    await p.waitForFunction(()=>!raf&&live)
    const point=async sel=>{
      const box=await p.locator(sel).boundingBox()
      return [Math.round(box.x+box.width/2),Math.round(box.y+box.height/2)]
    }
    async function tapFace(sel){
      const [x,y]=await point(sel)
      if(width<760)await p.touchscreen.tap(x,y)
      else await p.mouse.click(x,y)
    }
    await tapFace('.inner')
    assert.equal(await sideIndex(),1)
    assert.equal(await p.inputValue('textarea'),'A message on the right')
    const [x,y]=await point('.insideLeft')
    await p.mouse.move(x,y);await p.mouse.down()
    await p.mouse.move(x+16,y+10,{steps:4});await p.mouse.up()
    assert.equal(await sideIndex(),1)
    await tapFace('.insideLeft')
    assert.equal(await sideIndex(),3)
    await p.fill('textarea','Written on the left in 3D')
    assert.equal(await p.evaluate(()=>textures[3].page.layers[0].value),'Written on the left in 3D')
    await p.reload();await ready()
    await click('[data-side="3"]')
    assert.deepEqual(await p.evaluate(()=>[3,1].map(i=>doc.card.pages[i].layers[0].value)),
      ['Written on the left in 3D','A message on the right'])
    if(width>760){
      for(const mode of ['flat','3D']){
        await click('[data-side="1"]')
        if(mode==='3D'){
          await click('#preview')
          await p.waitForFunction(()=>!raf&&live)
        }
        await p.evaluate(async ([x,y])=>{
          const data=new DataTransfer()
          const blob=await new Promise(resolve=>canvas(32,32).toBlob(resolve))
          data.items.add(new File([blob],'photo.png',{type:'image/png'}))
          document.elementFromPoint(x,y).dispatchEvent(new DragEvent('drop',{
            bubbles:true,dataTransfer:data,clientX:x,clientY:y
          }))
        },await point(mode==='3D'?'.insideLeft':'#otherPage'))
        await p.waitForFunction(()=>!busy&&layer()?.kind==='photo')
        assert.equal(await sideIndex(),3)
        assert.equal(await p.evaluate(()=>doc.card.pages[1].layers.length),1)
        await click('#undo')
        assert.equal(await p.evaluate(()=>current().layers.length),1)
      }
      await click('#preview')
    }
    await click('[data-side="2"]')
    assert.ok(await p.isHidden('#facing'))
    assert.deepEqual(errors,[])
    console.log('Two-page editing, 3D tapping, rotation and saved messages passed at',width)
    await p.close()
  }
}finally{await browser.close()}
