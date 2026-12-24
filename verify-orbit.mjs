import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'

const browser=process.env.BROWSER_CHANNEL==='webkit'?await webkit.launch():
  await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
try{
  const p=await browser.newPage({viewport:{width:1340,height:850},reducedMotion:'reduce'})
  p.setDefaultTimeout(8000)
  p.on('pageerror',console.error)
  await p.goto(process.argv[2]||new URL('index.html',import.meta.url).href)
  await p.waitForSelector('#save svg',{state:'attached'})
  await p.click('[aria-label="Winter Pines · Holiday"]')
  await p.click('#preview')
  await p.waitForFunction(()=>live&&!raf)
  const surface=p.locator('.cover canvas')
  const rect=await surface.boundingBox()
  const x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2)
  const readPose=()=>p.evaluate(()=>pose.slice())
  const start=await readPose()
  const results=[]
  for(const count of [1,2,3]){
    await p.mouse.move(x,y)
    if(count>1)await p.mouse.click(x,y,{clickCount:count-1})
    await p.mouse.down({clickCount:count})
    await p.mouse.move(x+45,y+22,{steps:5})
    const selected=await p.evaluate(()=>!getSelection().isCollapsed)
    await p.mouse.up({clickCount:count})
    results.push({count,selected,pose:await readPose()})
  }
  for(const [i,result] of results.entries()){
    assert.equal(result.selected,false)
    assert.notEqual(result.pose[1],i?results[i-1].pose[1]:start[1])
  }
  assert.ok(await p.evaluate(()=>!orbit&&document.activeElement===scene))
  await p.keyboard.press('ArrowRight')
  assert.notEqual((await readPose())[1],results.at(-1).pose[1])
  assert.equal(await p.evaluate(([x,y])=>scene===document.elementFromPoint(x,y),[x,y]),true)
  for(const type of ['selectstart','dragstart']){
    assert.ok(await surface.evaluate((el,type)=>!el.dispatchEvent(new Event(type,{bubbles:true,cancelable:true})),type))
  }
  await p.locator('#opening').fill('125')
  assert.equal((await readPose())[0],125)
  await p.click('#preview')
  await p.click('nav button:nth-child(2)')
  await p.locator('textarea').selectText()
  assert.ok(await p.locator('textarea').evaluate(el=>el.selectionEnd>el.selectionStart))
  console.log('3D rotation and selection checks passed in',browser.browserType().name())
}finally{await browser.close()}
