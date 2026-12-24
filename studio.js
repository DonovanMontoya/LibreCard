// The browser composites four physical surfaces. Blood evaluates the hinge,
// lighting and camera on each frame. Face textures only change after edits.
const scene=$('#scene'),book=$('#book'),base=$('#base'),lid=$('#lid'),slider=$('#opening')
const workspace=$('.workspace'),walk=$('#walk'),foldTools=$('#foldTools')
const motionPtr=engine.blood_alloc(16*8,16)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let live=false,playing=false,raf=0,step=-1,orbit=null,leafWidth=1,space=1
let pose=[0,0,0],guides=[]
const views=[[0,-13,-5],[164,8,-4],[0,193,-5],[164,8,-4]]
const textures=['.cover','.inner','.rear','.insideLeft'].map(sel=>{
  const el=canvas(1,1);$(sel).append(el)
  return {el,page:null}
})
function textureUpdate(){
  if(!live)return
  doc.card.pages.forEach((page,i)=>{
    const target=textures[i]
    if(target.page===page&&target.width===doc.width)return
    target.page=page;target.width=doc.width
    const loading=pendingFonts([page])
    if(loading.length)Promise.all(loading).then(()=>{
      if(target.page===page)render(target.el,page,1000,target.width===4?1500:1400)
    },fontError)
    render(target.el,page,1000,doc.width===4?1500:1400)
  })
}
function paintPose(start,end,t){
  const v=new Float64Array(engine.memory.buffer,motionPtr,16)
  v.set(start,10);v.set(end,13)
  engine.animate(motionPtr,16,t,space)
  pose=[v[0],v[1],v[2]]
  const tilt=Math.sin(v[2]*Math.PI/180)
  const scale=v[5]/(1+.31*Math.abs(tilt))
  const w=leafWidth*scale
  book.style.transform=`translate3d(${w*v[3]}px,${w*v[9]*tilt}px,${w*v[4]}px) rotateX(${v[2]}deg) scale3d(${scale},${scale},${scale})`
  lid.style.transform=`rotateY(${v[1]-v[0]}deg) translateZ(1.1px)`
  base.style.transform=`rotateY(${v[1]}deg) translateZ(-1.1px)`
  lid.style.setProperty('--shade',v[6])
  base.style.setProperty('--shade',v[7])
  book.style.setProperty('--crease',v[8])
  scene.style.setProperty('--shadowWidth',w*(1+v[0]/180)+'px')
  scene.style.setProperty('--floor','calc(50% + '+w*(doc.width+2)/doc.width*.49+'px)')
  const deg=Math.round(v[0])
  if((deg>90)!==scene.classList.contains('open')){
    scene.classList.toggle('open',deg>90)
    $('.turnHint').textContent=deg>90?'Tap either inside page to edit · Drag to rotate':'Drag to rotate'
  }
  if(slider.valueAsNumber!==deg)slider.value=deg
  if($('#degrees').value!==deg+'°')$('#degrees').value=deg+'°'
}
function sizeBook(){
  if(!live)return
  const ratio=doc.width/(doc.width+2)
  leafWidth=Math.max(1,Math.min(scene.clientHeight*.82*ratio,scene.clientWidth*.78))
  space=scene.clientWidth*.86/leafWidth
  scene.style.perspective=Math.max(1150,leafWidth*4.8)+'px'
  book.style.width=leafWidth+'px';book.style.height=leafWidth/ratio+'px'
  paintPose(pose,pose,1)
}
new ResizeObserver(sizeBook).observe(scene)
matchMedia('(max-width:760px)').onchange=e=>{if(e.matches&&live)showTool('')}
function playback(on){
  playing=on
  const b=$('#playFold')
  b.innerHTML=icon(on?'pause':'play')
  b.title=on?'Pause':'Play folding animation';b.setAttribute('aria-label',b.title)
}
function stopMotion(){
  cancelAnimationFrame(raf);raf=0
  if(playing)playback(false)
}
function glide(to,duration=850,done){
  cancelAnimationFrame(raf)
  const initial=pose,begin=performance.now()
  function frame(now){
    const t=reduced.matches?1:Math.min(1,(now-begin)/duration)
    paintPose(initial,to,t)
    if(t<1)raf=requestAnimationFrame(frame)
    else {raf=0;done?.()}
  }
  raf=requestAnimationFrame(frame)
}
function tour(){
  if(playing){stopMotion();return}
  stopMotion()
  if(reduced.matches){go(pose[0]>90?0:1);return}
  playback(true)
  const sequence=request('tour',{paper:'',layers:[]})
  function next(){
    if(sequence.length){const [a,y,p,d]=sequence.shift();glide([a,y,p],d,next)}
    else {playback(false);go(0)}
  }
  next()
}
function guideStep(n){
  stopMotion()
  step=n
  workspace.classList.toggle('guiding',n>=0)
  foldTools.hidden=n>=0;walk.hidden=n<0
  scene.classList.toggle('trim',n===0)
  scene.classList.toggle('mark',n===1)
  if(n<0){walk.replaceChildren();glide(views[side]);return}
  const info=guides[n]
  walk.innerHTML=`<h3><span>${n+1} / ${guides.length}</span>${info.title}</h3><button class="close" aria-label="Exit folding guide">${icon('close')}</button><p>${info.detail}</p><div class="row"><button id="previousStep" aria-label="Previous step" class="outline" ${n===0?'disabled':''}>${icon('left')}</button><button id="nextStep" class="primary">${n===guides.length-1?'Done':'Next'}${icon('right')}</button></div>`
  $('#walk .close').onclick=()=>guideStep(-1)
  $('#previousStep').onclick=()=>guideStep(n-1)
  $('#nextStep').onclick=()=>guideStep(n===guides.length-1?-1:n+1)
  glide(info.view,1100)
}
function startGuide(){
  if(!live)toggleStudio()
  if(mobile())showTool('')
  guides=request('guide',current(),0,'',doc.width)
  guideStep(0)
}
function toggleStudio(){
  if(step>=0)guideStep(-1)
  stopMotion();live=!live
  workspace.classList.toggle('live',live)
  $('#studio').hidden=!live
  const button=$('#preview')
  button.setAttribute('aria-pressed',String(live))
  button.innerHTML=icon(live?'edit':'cube')+'<span>'+(live?'Edit flat':'3D preview')+'</span>'
  button.setAttribute('aria-label',live?'Edit flat':'3D preview')
  if(live){
    if(mobile())showTool('')
    textureUpdate()
    pose=views[side];sizeBook()
    if(side===0)glide([32,-13,-10],900)
  }else{refresh();centerPage()}
}
function faceView(){
  if(!live)return
  stopMotion()
  if(step>=0)guideStep(-1)
  glide(views[side])
}
$('#preview').onclick=toggleStudio
$('#guide').onclick=startGuide
$('#playFold').onclick=tour
$('#resetView').onclick=faceView
slider.oninput=()=>{
  stopMotion()
  const a=slider.valueAsNumber
  paintPose([a,0,-9],[a,0,-9],1)
}
// The scene owns the gesture. Native selection or a canvas drag can
// otherwise take over during a repeated click-and-drag in WebKit.
scene.onselectstart=scene.ondragstart=e=>e.preventDefault()
scene.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault()
  if(step>=0||orbit||!e.isPrimary)return
  scene.focus({preventScroll:true})
  stopMotion();scene.setPointerCapture(e.pointerId)
  orbit={id:e.pointerId,x:e.clientX,y:e.clientY,start:pose,moved:false}
}
scene.onpointermove=e=>{
  if(orbit?.id!==e.pointerId)return
  if(!orbit.moved&&Math.hypot(e.clientX-orbit.x,e.clientY-orbit.y)<5)return
  orbit.moved=true
  const [angle,yaw,pitch]=orbit.start
  const p=[angle,yaw+(e.clientX-orbit.x)*.55,pitch-(e.clientY-orbit.y)*.35]
  paintPose(p,p,1)
}
scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=e=>{
  if(orbit?.id!==e.pointerId)return
  const tap=e.type==='pointerup'&&!orbit.moved&&Math.hypot(e.clientX-orbit.x,e.clientY-orbit.y)<5
  orbit=null
  if(!tap||step>=0||!live)return
  const index=insideFaceAt(e)
  if(index===null)return
  go(index,false)
  if(!tool||tool==='Templates')showTool('Text')
}
// Use the browser's 3D hit testing only on a tap or file drop, so the
// canvases never become native drag targets during rotation.
function insideFaceAt(e){
  const [opening,yaw]=pose
  if(opening<1)return null
  scene.classList.add('picking')
  const leaf=document.elementFromPoint(e.clientX,e.clientY)
  scene.classList.remove('picking')
  // WebKit can hit the hidden reverse surface. Resolve the visible face
  // from the same hinge and yaw angles used to render each leaf.
  const rad=Math.PI/180
  if(leaf===lid&&Math.cos((yaw-opening)*rad)<0)return 3
  if(leaf===base&&Math.cos(yaw*rad)>0)return 1
  return null
}
scene.onkeydown=e=>{
  if(step>=0||!e.key.startsWith('Arrow'))return
  e.preventDefault();e.stopPropagation();stopMotion()
  const p=[pose[0],pose[1]+12*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),pose[2]+8*((e.key==='ArrowUp')-(e.key==='ArrowDown'))]
  paintPose(p,p,1)
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&live&&!$('dialog').open){
    e.stopImmediatePropagation()
    if(step>=0)guideStep(-1)
    else toggleStudio()
  }
},true)
