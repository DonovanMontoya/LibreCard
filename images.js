let toastTimer
function notify(message){
  clearTimeout(toastTimer)
  const t=$('#toast');t.textContent=message;t.hidden=false
  toastTimer=setTimeout(()=>t.hidden=true,4000)
}
// Keep large photo blobs out of the draft JSON so typing never serializes
// imported pixels. Older inline photo drafts remain readable.
const photoDB=new Promise(resolve=>{
  try{
    const req=indexedDB.open('paperjoy-photos',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('photos')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=req.onblocked=()=>resolve(null)
  }catch{resolve(null)}
})
async function photoStore(id,blob){
  const db=await photoDB
  if(!db)throw Error('Local image storage unavailable')
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('photos',blob?'readwrite':'readonly')
    const store=tx.objectStore('photos')
    const req=blob?store.put(blob,id):store.get(id)
    tx.oncomplete=()=>resolve(req.result)
    tx.onabort=tx.onerror=()=>reject(tx.error)
  })
}
// Undo and redo can restore removed photos until the next page load.
// Only retire keys explicitly recorded by this draft, never other file URLs.
async function discardRetired(ids){
  const db=await photoDB
  if(!db)return
  const tx=db.transaction('photos','readwrite')
  const store=tx.objectStore('photos')
  for(const id of ids)if(!photos.has(id))store.delete(id)
}
async function loadImage(id,src){
  const file=src||await photoStore(id)
  if(!file)throw Error('Missing image')
  const url=src||URL.createObjectURL(file)
  try{
    const img=new Image();img.src=url;await img.decode()
    photos.set(id,img);images[id]=src||null
  }finally{if(!src)URL.revokeObjectURL(url)}
}
let busy=false
async function importImages(files,replace=false){
  const list=Array.from(files)
  if(!list.length||busy)return
  busy=true
  const original=current(),slot=selected
  const ready=[]
  try{
    for(const file of list){
      if(!/^image\/(png|jpeg|webp|avif|gif|bmp)$/i.test(file.type))continue
      const url=URL.createObjectURL(file)
      try{
        const img=new Image();img.src=url;await img.decode()
        const scale=Math.min(1,2400/Math.max(img.width,img.height))
        const el=canvas(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)))
        el.getContext('2d').drawImage(img,0,0,el.width,el.height)
        const blob=await new Promise(resolve=>el.toBlob(resolve,'image/webp',.92))
        if(!blob)continue
        const id=crypto.randomUUID?.()||Date.now()+'-'+Math.random()
        try{
          await photoStore(id,blob)
          await loadImage(id,null)
        }catch{
          await loadImage(id,el.toDataURL('image/webp',.9))
        }
        ready.push({id,w:el.width,h:el.height})
      }catch{}finally{URL.revokeObjectURL(url)}
    }
    if(!ready.length){notify('Could not read this image. Try a JPG, PNG or WebP file.');return}
    if(current()!==original){
      for(const {id} of ready){photos.delete(id);delete images[id]}
      await discardRetired(ready.map(item=>item.id))
      notify('The card changed. Import again on the intended side.');return
    }
    record()
    let page=original
    for(const [i,{id,w,h}] of ready.entries()){
      if(replace&&i===0)page=request('text',page,slot,id)
      else{
        page=request('photo',page,0,id,w,h)
        if(ready.length>1){
          const idx=page.layers.length-1
          const coords=new Float64Array(engine.memory.buffer,motionPtr,4)
          coords.set([w,h,i,ready.length])
          engine.grid(motionPtr,4)
          const [x,y,size]=coords
          page=request('size',page,idx,'',size)
          page=request('move',page,idx,'',x,y)
        }
      }
    }
    doc.card.pages[side]=page
    editLayer(replace?slot:page.layers.length-1);save()
    if(ready.length!==list.length)notify('Imported '+ready.length+' of '+list.length+' images.')
  }finally{busy=false}
}
function fileDrag(e){return e.dataTransfer.types.includes('Files')}
window.addEventListener('dragover',e=>{
  if(!fileDrag(e))return
  e.preventDefault();if(!$('dialog').open)$('#dropzone').hidden=false
})
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('#dropzone').hidden=true})
window.addEventListener('drop',e=>{
  if(!fileDrag(e))return
  e.preventDefault();$('#dropzone').hidden=true
  if($('dialog').open)return
  if(live&&step<0){
    const index=insideFaceAt(e)
    if(index!==null&&index!==side)go(index,false)
  }else if(!live&&insidePage()&&facing.contains(e.target))go(opposite(),false)
  importImages(e.dataTransfer.files)
})
document.addEventListener('paste',e=>{
  if($('dialog').open||!e.clipboardData.files.length)return
  e.preventDefault();importImages(e.clipboardData.files)
})
