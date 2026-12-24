// Blood owns the card model. Pass UTF-8 JSON through two reusable WASM buffers.
const wasm=Uint8Array.fromBase64?Uint8Array.fromBase64(binary):Uint8Array.from(atob(binary),c=>c.charCodeAt(0))
const engine=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports
engine.__wasm_call_ctors?.()
const capacity=1024*1024, input=engine.blood_alloc(capacity,16), output=engine.blood_alloc(capacity,16)
function request(op,page,index=0,value='',a=0,b=0){
  const bytes=new TextEncoder().encode(op?JSON.stringify({op,page,index:Math.max(0,index),value,a:Math.round(a),b:Math.round(b)}):'')
  if(bytes.length>capacity)throw Error('Card is too large.')
  new Uint8Array(engine.memory.buffer,input,bytes.length).set(bytes)
  const length=engine.dispatch(input,bytes.length,output,capacity)
  return JSON.parse(new TextDecoder().decode(new Uint8Array(engine.memory.buffer,output,length)))
}
const cards=request(), sides=['Front','Inside right','Back','Inside left'],sideOrder=[0,3,1,2]
let doc={name:'Untitled card',card:structuredClone(cards[0]),width:5},side=0,selected=-1,tool='',zoom=1
let bounds=[],query='',category='All',drag=null,lastEdit='',lastTime=0
const past=[],future=[],thumbs=[],images={},key='paperjoy-v1'
const thumbnailObserver=new IntersectionObserver(entries=>{
  for(const {isIntersecting,target} of entries){
    if(isIntersecting)paintThumb(target)
    else if(target.dataset.ready){target.width=1;target.height=1;delete target.dataset.ready}
  }
},{rootMargin:'100px'})
// Canvas pixels don't update automatically when a web font arrives.
function pendingFonts(pages){
  const pending=[]
  for(const page of pages)for(const layer of page.layers){
    if(layer.kind!=='text')continue
    const spec='16px '+layer.font+',Sans'
    const text='Hg'+layer.value
    if(!document.fonts.check(spec,text))pending.push(document.fonts.load(spec,text))
  }
  return pending
}
function fontError(){notify('A font could not load. Check your connection and reload before printing.')}
function thumbFor(entry){
  if(thumbs[entry.index])return thumbs[entry.index]
  const el=canvas(1,1)
  el.dataset.index=entry.index
  el.style.background=entry.card?.pages[0].paper||'#f3f2f8'
  thumbs[entry.index]=el
  return el
}
async function paintThumb(el){
  if(el.dataset.ready)return
  const entry=catalog[Number(el.dataset.index)]
  const page=cardFor(entry).pages[0]
  if(entry.theme)try{await loadVectors()}catch{return vectorError()}
  try{await Promise.all(pendingFonts([page]))}catch{fontError()}
  render(el,page,300,420)
  el.dataset.ready='true'
}
const current=()=>doc.card.pages[side], layer=()=>current().layers[selected]
const stage=$('#stage'),frame=$('#frame'),panel=$('#panel'),box=$('#selection'),pageEl=$('#page')
const spread=$('#spread'),facing=$('#facing'),otherPage=$('#otherPage')
const opposite=()=>side===1?3:1
let facingPage=null
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const mobile=()=>matchMedia('(max-width:760px)').matches
function save(){
  $('#name').textContent=doc.name
  $('#undo').disabled=!past.length;$('#redo').disabled=!future.length
  $('#dimensions span').textContent=doc.width+' × '+(doc.width+2)+' in'
  const used=doc.card.pages.flatMap(p=>p.layers.filter(l=>l.kind==='photo').map(l=>[l.value,images[l.value]]))
  try{
    const active=Object.fromEntries(used)
    const retired=Object.keys(images).filter(id=>images[id]===null&&!(id in active))
    localStorage.setItem(key,JSON.stringify({doc,images:active,retired}))
    $('#save').innerHTML=icon('saved')+'Saved'
    $('#save').title='Saved on this device'
  }catch{
    $('#save').textContent='Unsaved'
    $('#save').title='Browser storage is full or blocked. Download a copy before closing.'
  }
}
function snapshot(){return {doc:structuredClone(doc),side}}
function record(group=''){
  const now=Date.now()
  if(!group||group!==lastEdit||now-lastTime>700)past.push(snapshot())
  if(past.length>60)past.shift()
  lastEdit=group;lastTime=now;future.length=0
}
function restore(from,to){
  if(!from.length)return
  to.push(snapshot());({doc,side}=from.pop());selected=-1;lastEdit=''
  showTool(tool);refresh();faceView();save()
}
$('#undo').onclick=()=>restore(past,future)
$('#redo').onclick=()=>restore(future,past)
function change(op,value='',a=0,b=0,continuous=false){
  const page=request(op,current(),selected,value,a,b)
  record(continuous?side+'-'+selected+'-'+op:'')
  doc.card.pages[side]=page
  if(paperEdits.has(op)){
    if(insidePage()&&doc.card.matchInside!==false)matchPaper()
    if(tool==='Colors')updatePaperControls()
  }
  if(['add','art','photo','museum','duplicate','raise'].includes(op))selected=page.layers.length-1
  if(op==='fill'||op==='illustration')selected=0
  if(op==='remove')selected=-1
  draw();save()
}
// Keep the active canvas and selection handles together. The opposite page
// only needs new pixels when its content, fonts or aspect ratio changes.
function drawSpread(height){
  const open=insidePage()
  spread.classList.toggle('open',open)
  facing.hidden=!open
  facing.style.order=side===1?'-1':'1'
  pageEl.setAttribute('aria-label',sides[side]+' canvas')
  const write=frame.querySelector('.writeHere')
  write.hidden=!open||current().layers.length>0
  write.setAttribute('aria-label','Add text to '+sides[side].toLowerCase())
  if(!open){facingPage=null;return}
  const index=opposite(),page=doc.card.pages[index]
  otherPage.setAttribute('aria-label',sides[index]+' canvas')
  const otherWrite=facing.querySelector('.writeHere')
  otherWrite.hidden=page.layers.length>0
  otherWrite.setAttribute('aria-label','Add text to '+sides[index].toLowerCase())
  if(facingPage===page&&otherPage.height===height)return
  facingPage=page
  const loading=pendingFonts([page])
  if(loading.length)Promise.all(loading).then(()=>{
    if(facingPage===page&&otherPage.height===height)render(otherPage,page,1000,height)
  },fontError)
  render(otherPage,page,1000,height)
}
function draw(fontsReady=false){
  if(live)textureUpdate()
  else{
    const page=current()
    const loading=fontsReady?[]:pendingFonts([page])
    if(loading.length)Promise.all(loading).then(()=>{
      if(!live&&current()===page)draw(true)
    },fontError)
    const height=doc.width===4?1500:1400
    drawSpread(height)
    bounds=render(pageEl,page,1000,height)
  }
  const r=bounds[selected]
  box.hidden=!r
  if(r)Object.assign(box.style,{left:(r.x-r.w/2)/10+'%',top:(r.y-r.h/2)/14+'%',width:r.w/10+'%',height:r.h/14+'%',transform:'rotate('+r.angle+'deg)'})
}
function fit(){
  if(live){sizeBook();return}
  const pad=mobile()?26:innerHeight<781?42:60
  const ratio=doc.width/(doc.width+2)
  const available=(stage.clientWidth-pad)/(insidePage()?2:1)
  const width=Math.max(1,Math.min(available,(stage.clientHeight-pad)*ratio))*zoom
  spread.style.setProperty('--pageWidth',width+'px')
  spread.style.setProperty('--pageHeight',width/ratio+'px')
  $('#percent').textContent=Math.round(zoom*100)+'%'
  $('#minus').disabled=zoom<=.5;$('#plus').disabled=zoom>=2.5
}
new ResizeObserver(fit).observe(stage)
function centerPage(){
  stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2
  stage.scrollLeft=frame.offsetLeft+(frame.offsetWidth-stage.clientWidth)/2
}
function scaleTo(n){zoom=n;fit();centerPage()}
$('#minus').onclick=()=>scaleTo(zoom-.25)
$('#plus').onclick=()=>scaleTo(zoom+.25)
$('#fit').onclick=()=>scaleTo(1)
function refresh(){
  $$('#tabs button').forEach(btn=>{
    const active=+btn.dataset.side===side
    btn.classList.toggle('active',active)
    btn.setAttribute('aria-pressed',active)
  })
  draw();fit()
}
function go(n,focusPage=true){
  side=n;selected=-1;lastEdit=''
  if(tool&&tool!=='Templates')showTool(tool)
  refresh()
  if(focusPage){
    if(live)faceView()
    else centerPage()
  }
}
for(const button of $$('.writeHere'))button.onclick=()=>{
  if(facing.contains(button))go(opposite())
  if(tool!=='Text')showTool('Text')
  $('#add').click()
}
$('#tabs').innerHTML=sideOrder.map(i=>'<button data-side="'+i+'" onclick="go('+i+')">'+icon(sides[i])+sides[i]+'</button>').join('')
const tools=['Templates','Text','Artwork','Photos','Colors','Help']
$('nav').innerHTML=tools.map(t=>'<button>'+icon(t)+t+'</button>').join('')
$$('nav button').forEach((btn,i)=>btn.onclick=()=>{selected=-1;draw();showTool(tool===tools[i]?'':tools[i])})
$('#collapse').onclick=()=>{selected=-1;draw();showTool('')}
function showTool(t){
  if(t==='Help'){help();return}
  nextBatch.disconnect();thumbnailObserver.disconnect();artObserver.disconnect();vectorObserver.disconnect()
  tool=t
  $('aside').hidden=!t
  $$('nav button').forEach((b,i)=>b.classList.toggle('active',tools[i]===t))
  if(!tool)return
  $('h1').textContent=t==='Colors'?'Paper & patterns':t
  panel.scrollTop=0
  if(t==='Templates')templates()
  else if(t==='Colors')paperControls()
  else properties()
}
const colors=['#fff8e6','#ffffff','#ffdfcb','#ffc8d5','#e4ddff','#cfe7ff','#b7ebda','#ffce63','#fb886f','#d73447','#92415c','#5843a6','#2f60b7','#16796c','#19473f','#27304d','#151518']
function palette(op,color){
  const choices=op==='ink'?['rainbow',...colors]:colors
  const root=$('#palette')
  root.className='swatches'
  root.innerHTML=choices.map(v=>'<button title="'+v+'" aria-label="'+v+'" style="background:'+(v==='rainbow'?'linear-gradient(130deg,#f28994,#fad54a,#27b18c,#6879fa)':v)+'" class="'+(v===color?'chosen':'')+'"></button>').join('')+'<label>'+icon('plus')+'<input type="color" aria-label="Custom color"></label>'
  $$('#palette button').forEach((b,i)=>b.onclick=()=>{change(op,choices[i]);palette(op,choices[i])})
  const picker=$('#palette input')
  picker.value=color==='rainbow'?'#ff0000':color
  picker.oninput=()=>{change(op,picker.value,0,0,true);root.querySelector('.chosen')?.classList.remove('chosen');picker.parentNode.style.background=picker.value}
}
function editLayer(i){
  selected=i;lastEdit=''
  const t=layer()?.kind
  showTool(t==='text'?'Text':t==='photo'?'Photos':'Artwork');draw()
}
function range(label,op,value,min,max){
  return `<label class="group"><span class="row between">${label}<output>${value}</output></span><input type="range" data-op="${op}" min="${min}" max="${max}" value="${value}"></label>`
}
function properties(){
  const text=tool==='Text',photo=tool==='Photos'
  const list=current().layers.map((l,i)=>[l,i]).filter(([l])=>text?l.kind==='text':photo?l.kind==='photo':['art','design'].includes(l.kind)||isPainting(l))
  if(text&&selected<0&&list.length===1){selected=list[0][1];draw()}
  const l=layer()
  let html='<div class="stack">'
  if(text)html+='<button class="primary" id="add">'+icon('plus')+'Add text</button>'
  else if(photo)html+='<button id="upload">'+icon('upload')+'Import images<small>Choose files, drop here or paste</small></button><input type="file" multiple accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp" hidden><p>JPG, PNG, WebP, AVIF, BMP or GIF (still). Images stay on this device.</p>'
  const layers=list.map(([obj,i])=>'<button class="layer '+(selected===i?'active':'')+'" onclick="editLayer('+i+')">'+icon(tool)+'<span>'+esc(photo?'Photo '+(i+1):layerName(obj))+'</span></button>').join('')
  if((text||photo)&&(list.length>1||!l))html+=layers
  if(l){
    if(isPainting(l))html+=paintingInfo(l)
    if(text||photo)html+='<hr>'
    if(photo)html+='<button class="outline" id="replacePhoto">Replace image</button>'
    if(text){
      html+='<label class="group">Message<textarea maxlength="800" rows="4"></textarea></label><div class="group fontField"><div class="row between"><label for="font">Font</label><small>'+library.fonts.length+' typefaces</small></div><button id="font" aria-haspopup="dialog"><span></span>'+icon('down')+'</button></div>'
    }
    html+=range('Size','size',l.size,text?18:50,text?340:1800)
    if(text)html+='<div id="palette"></div><label class="group">Alignment<select id="align"><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>'
    html+=range('Rotation','rotate',l.angle,-180,180)+'<div class="row between">'+['raise','duplicate','remove'].map((op,i)=>'<button class="outline" title="'+['Bring to front','Duplicate','Delete'][i]+'" data-action="'+op+'">'+icon(op)+'</button>').join('')+'</div>'
  }
  if(!text&&!photo){
    if(l)html+='<hr>'
    html+='<div id="artPicker"></div>'
    if(list.length)html+='<h3>On this side</h3>'+layers
  }
  panel.innerHTML=html+'</div>'
  if(text)$('#add').onclick=()=>{change('add','Your text',side===0?1150:940);editLayer(selected);$('textarea').select()}
  if(photo){
    const input=$('input[type=file]')
    $('#upload').onclick=()=>{input.multiple=true;input.click()}
    if(l)$('#replacePhoto').onclick=()=>{input.multiple=false;input.click()}
    input.onchange=()=>{importImages(input.files,!input.multiple);input.value=''}
    $$('.layer svg').forEach((svg,i)=>{
      const image=photos.get(list[i][0].value)
      if(image){
        const thumb=canvas(96,80),scale=Math.min(96/image.width,80/image.height)
        thumb.className='photoThumb'
        thumb.getContext('2d').drawImage(image,0,0,image.width*scale,image.height*scale)
        svg.replaceWith(thumb)
      }
    })
  }
  if(!text&&!photo)showArtPicker()
  if(!l)return
  if(text){
    showFont(l.font)
    $('#font').onclick=browseFonts
    const area=$('textarea')
    area.value=l.value
    area.oninput=()=>{change('text',area.value,0,0,true);const active=$('.layer.active span');if(active)active.textContent=area.value||'Empty text'}
    const align=$('#align')
    align.value=l.align;align.onchange=()=>change('align',align.value)
    palette('ink',l.ink)
  }
  $$('[data-op]').forEach(r=>r.oninput=()=>{r.previousElementSibling.querySelector('output').value=r.value;change(r.dataset.op,'',+r.value,0,true)})
  $$('[data-action]').forEach(b=>b.onclick=()=>{change(b.dataset.action);properties()})
}
function position(e){
  const r=e.currentTarget.getBoundingClientRect()
  return {x:(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*1400/r.height}
}
// Hit test the ink of a full-page illustration, leaving the empty paper
// available to deselect. Cache a small alpha mask for pointer movement.
const masks=new Map()
function painted(name,x,y){
  if(!masks.has(name)){
    const c=canvas(250,350).getContext('2d')
    c.scale(.25,.25);illustrate(c,name)
    masks.set(name,c.getImageData(0,0,250,350).data)
  }
  return masks.get(name)[(Math.floor(y*350)*250+Math.floor(x*250))*4+3]>20
}
function hit(p){
  return bounds.findLastIndex((r,i)=>{
    const a=r.angle*Math.PI/180,x=p.x-r.x,y=p.y-r.y
    const dx=x*Math.cos(a)+y*Math.sin(a),dy=y*Math.cos(a)-x*Math.sin(a)
    if(Math.abs(dx)>r.w/2+8||Math.abs(dy)>r.h/2+8)return false
    const l=current().layers[i]
    return l.kind!=='design'||painted(l.value,dx/r.w+.5,dy/r.h+.5)
  })
}
pageEl.onpointerdown=otherPage.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||drag)return
  const p=position(e),switching=e.currentTarget===otherPage
  if(switching)go(opposite(),false)
  const i=hit(p)
  if(i<0){
    if(switching)return
    selected=-1;draw()
    if(!['Templates','Colors',''].includes(tool))showTool(mobile()?'':'Templates')
    return
  }
  selected=i;draw();pageEl.setPointerCapture(e.pointerId)
  drag={p,x:layer().x,y:layer().y,moved:false}
}
pageEl.onpointermove=e=>{
  const p=position(e)
  pageEl.style.cursor=hit(p)<0?'default':'move'
  if(!drag)return
  const dx=p.x-drag.p.x,dy=p.y-drag.p.y
  if(!drag.moved){
    if(Math.hypot(dx,dy)<5)return
    record()
    // The facing-page and 3D renderers cache by page identity.
    doc.card.pages[side]=structuredClone(current())
    drag.moved=true
  }
  engine.drag(motionPtr,2,Math.round(drag.x+dx),Math.round(drag.y+dy))
  const coords=new Float64Array(engine.memory.buffer,motionPtr,2)
  layer().x=coords[0];layer().y=coords[1]
  if(!drag.frame)drag.frame=requestAnimationFrame(()=>{if(drag){drag.frame=0;draw()}})
}
pageEl.onlostpointercapture=()=>{if(drag){cancelAnimationFrame(drag.frame);drag=null;save();editLayer(selected)}}
document.addEventListener('keydown',e=>{
  if($('dialog').open||e.target.matches('input,textarea,select'))return
  if(e.ctrlKey||e.metaKey){
    if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}
    if(e.key.toLowerCase()==='y'){e.preventDefault();$('#redo').click()}
    if(e.key.toLowerCase()==='p'){e.preventDefault();$('#print').click()}
  }else if(e.key==='Escape')$('#collapse').click()
  else if(layer()&&(e.key==='Delete'||e.key==='Backspace')){change('remove');properties()}
  else if(layer()&&e.key.startsWith('Arrow')){
    e.preventDefault();const n=e.shiftKey?10:1
    change('move','',layer().x+n*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),layer().y+n*((e.key==='ArrowDown')-(e.key==='ArrowUp')),true)
  }
})
async function init(){
  const artwork=loadArtwork()
  const offlineFonts=library.works[0].url?[]:[...document.fonts].map(f=>f.load())
  let failed=false
  document.querySelector('main').inert=true
  document.querySelector('header').inert=true
  try{
    const loaded=JSON.parse(localStorage.getItem(key))
    const front=loaded?.doc.card.pages[0]??current()
    const ready=Promise.all([...offlineFonts,...pendingFonts([front])]).catch(fontError)
    if(loaded){
      await Promise.all([
        ready,
        needsVectors(loaded.doc.card)?loadVectors():null,
        ...Object.entries(loaded.images).map(([id,url])=>loadImage(id,url)),
        ...loaded.doc.card.pages.flatMap(p=>p.layers.filter(isPainting).map(l=>loadPainting(l.value)))
      ])
      doc=loaded.doc
      if(doc.card.pages.length===3){
        const left=structuredClone(cards[0].pages[3])
        doc.card.pages.push(left)
        doc.card.matchInside=doc.card.pages[1].paper===left.paper
      }
      if(loaded.retired?.length)await discardRetired(loaded.retired)
    }else await ready
  }catch{failed=true;notify('The saved draft could not be loaded. Check browser storage before editing.')}
  await artwork
  showTool(mobile()?'':'Templates');refresh()
  document.querySelector('main').inert=false
  document.querySelector('header').inert=false
  if(!failed)save()
}
