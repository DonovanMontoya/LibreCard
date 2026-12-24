import {chromium} from 'playwright'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
try{
  const page=await browser.newPage({viewport:{width:1366,height:820}})
  await page.goto(new URL('index.html',import.meta.url).href)
  await page.waitForSelector('.tile')
  const stats=await page.evaluate(async()=>{
    const readyMs=performance.now()
    const v=new Float64Array(engine.memory.buffer,motionPtr,16)
    v.set([0,-12,-10,180,0,0],10)
    for(let i=0;i<1000;i++)engine.animate(motionPtr,16,i/1000,2)
    let t=performance.now()
    for(let i=0;i<100000;i++)engine.animate(motionPtr,16,i%1000/1000,2)
    const poseUs=(performance.now()-t)/100
    const edits=[]
    for(let i=0;i<50;i++){
      const before=performance.now()
      for(let j=0;j<25;j++)request('text',current(),1,'HAPPY BIRTHDAY '+j)
      edits.push((performance.now()-before)/25)
    }
    const median=xs=>xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)]
    // Time the actual animation in the visible 3D scene over a complete tour.
    toggleStudio();tour()
    const times=[]
    do{times.push(await new Promise(requestAnimationFrame))}while(playing)
    const intervals=times.slice(1).map((n,i)=>n-times[i])
    const elapsed=times.at(-1)-times[0]
    return {readyMs,poseUs,editMedianMs:median(edits),editP95Ms:edits[47],
      frames:intervals.length,elapsed,fps:1000*intervals.length/elapsed,
      medianFrameMs:median(intervals),p95FrameMs:intervals[Math.floor(intervals.length*.95)]}
  })
  console.log(browser.version(),stats)
}finally{await browser.close()}
