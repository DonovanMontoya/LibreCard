const works=new Map(library.works.map(work=>[String(work.id),work]))
const paintings=new Map(),pendingPaint=new Map()
const isPainting=l=>l.kind==='museum'||l.kind==='background'
const stickers=['heart','star','bloom','sun','balloon','spark','cherry','pine',...Object.keys(library.labels)]
const categories=['Museum','Drawings','Stickers']
const artSearch=['','','']
const drawings=[...new Map(catalog.slice(0,classics).map(d=>[d.card.pages[0].layers[0].value,d])).values(),...catalog.slice(classics)]
const artFilter=['','','']
const vectorObserver=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting)target.paint()
    else if(target.width>1){target.width=target.height=1}
  }
},{rootMargin:'130px'})
let collection=0
function artTitle(work){
  return work.id===24645?'The Great Wave':work.title.split(/ \(|, from /)[0]
}
function layerName(obj){
  if(isPainting(obj))return artTitle(works.get(obj.value))
  if(obj.kind==='design'){
    if(obj.value.startsWith('mix/'))return stickerLabel(obj.value.split('/')[3])+' scene'
    return drawings.find(d=>d.card?.pages[0].layers[0].value===obj.value)?.name||obj.value
  }
  if(obj.kind==='art')return stickerLabel(obj.value)
  return obj.value||'Empty text'
}
function loadPainting(id){
  if(paintings.has(id))return Promise.resolve(paintings.get(id))
  if(!pendingPaint.has(id)){
    const img=new Image()
    img.decoding='async'
    img.src=works.get(String(id))?.url??'data:image/jpeg;base64,'+document.getElementById('art-'+id).textContent
    pendingPaint.set(id,img.decode().then(()=>{
      paintings.set(id,img)
      return img
    }).finally(()=>pendingPaint.delete(id)))
  }
  return pendingPaint.get(id)
}
function paintingInfo(l){
  const w=works.get(l.value)
  return `<div class="artInfo"><h3>${esc(artTitle(w))}</h3><p>${esc(w.artist)}, ${esc(w.date)}</p>
    <a href="${w.source}" title="${esc(w.title)}" target="_blank" rel="noopener">Art Institute of Chicago · CC0 ↗</a></div>
    <button class="outline" id="fitArt">${icon('fit')}${l.kind==='museum'?'Fill side behind text':'Fit whole image'}</button>`
}
async function galleryImage(id){
  const url=works.get(id).preview
  if(!url||paintings.has(id))return loadPainting(id)
  const img=new Image()
  img.src=url
  await img.decode()
  return img
}
// The web gallery only fetches the original when it goes on a card.
const artObserver=new IntersectionObserver(entries=>{
  for(const {isIntersecting,target} of entries){
    if(!isIntersecting)continue
    artObserver.unobserve(target)
    galleryImage(target.dataset.painting).then(img=>{
      const c=target.getContext('2d')
      const scale=Math.max(target.width/img.width,target.height/img.height)
      const w=scale*img.width,h=scale*img.height
      c.drawImage(img,(target.width-w)/2,(target.height-h)/2,w,h)
    }).catch(()=>notify('Museum image unavailable.'))
  }
},{rootMargin:'120px'})
function showArtPicker(){
  const picker=$('#artPicker')
  const item=layer()
  if(item&&isPainting(item))$('#fitArt').onclick=()=>{
    const img=paintings.get(item.value)
    change(item.kind==='museum'?'fill':'fit',item.value,img.width,img.height)
    editLayer(selected)
  }
  picker.innerHTML=`<div class="artTabs">${categories.map((name,i)=>'<button aria-pressed="'+(i===collection)+'">'+name+'</button>').join('')}</div>
    <div class="search">${icon('search')}<input type="search" aria-label="Search artwork" placeholder="${collection===0?'Title or artist':'Search '+categories[collection].toLowerCase()}"></div>
    <div class="artNote"></div><div class="artgrid" data-collection="${collection}"></div>`
  const grid=picker.querySelector('.artgrid'),input=picker.querySelector('input')
  if(collection){
    const choices=collection===1?themes.map(t=>t.name):[...new Set(Object.values(library.labels).map(row=>row[1]))]
    const select=document.createElement('select')
    select.setAttribute('aria-label',collection===1?'Drawing theme':'Sticker collection')
    select.innerHTML=selectOptions(choices.sort(),collection===1?'All themes':'All collections')
    select.value=artFilter[collection]
    select.onchange=()=>{artFilter[collection]=select.value;filter()}
    picker.querySelector('.search').after(select)
  }
  picker.querySelectorAll('.artTabs button').forEach((b,i)=>b.onclick=()=>{
    collection=i;showArtPicker()
  })
  input.value=artSearch[collection]
  input.oninput=()=>{artSearch[collection]=input.value;filter()}
  const info=picker.querySelector('.artNote')
  info.textContent=[
    'Art Institute of Chicago · CC0',
    drawings.length+' drawings · Replace the illustration and keep your text.',
    stickers.length+' stickers · Add a movable decoration.'
  ][collection]
  function filter(){
    artObserver.disconnect()
    vectorObserver.disconnect()
    nextBatch.disconnect()
    grid.replaceChildren()
    const simple=s=>s.normalize('NFD').replace(/\p{Mark}/gu,'').toLowerCase()
    const matches=text=>simple(input.value).trim().split(/\s+/).every(word=>simple(text).includes(word))
    function tile(name,caption,description,el,select){
      const b=document.createElement('button')
      b.title=description;b.setAttribute('aria-label',name)
      b.append(el)
      if(caption){
        const title=document.createElement('span')
        title.textContent=name
        const line=document.createElement('small')
        line.textContent=caption
        b.append(title,line)
      }
      b.onclick=select;grid.append(b)
    }
    if(collection===0){
      for(const [id,w] of works){
        if(!matches(w.title+' '+w.artist+' '+w.date))continue
        const el=canvas(320,240)
        el.dataset.painting=id;artObserver.observe(el)
        tile(artTitle(w),w.artist,w.title+' · '+w.artist+' · CC0',el,async()=>{
          const page=current()
          const button=el.parentElement
          button.disabled=true
          button.querySelector('span').textContent='Loading…'
          try{
            const img=await loadPainting(id)
            if(current()!==page||!el.isConnected)return
            change('museum',id,img.width,img.height)
            editLayer(selected)
          }catch{notify('Could not load museum artwork.')}
          finally{button.disabled=false;button.querySelector('span').textContent=artTitle(w)}
        })
      }
    }else if(collection===1){
      const filtered=drawings.filter(d=>(!artFilter[1]||d.theme?.name===artFilter[1])&&matches(d.terms))
      populate(grid,filtered,entry=>{
        const el=canvas(1,1)
        el.paint=async()=>{
          if(entry.theme)try{await loadVectors()}catch{return vectorError()}
          const page=cardFor(entry).pages[0]
          render(el,{paper:page.paper,layers:[page.layers[0]]},220,308)
        }
        tile(entry.name,'',entry.name+' · CC0',el,async()=>{
          if(entry.theme&&!vectors)try{await loadVectors()}catch{return vectorError()}
          if(!el.isConnected)return
          const original=cardFor(entry).pages[0],art=original.layers[0]
          change('illustration',art.value)
          if(entry.theme){
            current().paper=original.paper
            const title=current().layers[1]
            if(title?.kind==='text'){
              title.y=original.layers[1].y;title.x=500;title.ink=original.layers[1].ink
              title.size=Math.min(150,title.size)
            }
            textures[side].page=null
            draw();save()
          }
          editLayer(selected)
        })
        vectorObserver.observe(el)
      })
    }else{
      const filtered=stickers.filter(id=>(!artFilter[2]||library.labels[id]?.[1]===artFilter[2])&&matches(stickerTerms(id)))
      populate(grid,filtered,id=>{
        const el=canvas(1,1),name=stickerLabel(id)
        el.paint=async()=>{
          if(library.labels[id])try{await loadVectors()}catch{return vectorError()}
          el.width=el.height=180
          const c=el.getContext('2d')
          c.translate(90,90);c.scale(.83,.83);illustrate(c,id)
        }
        tile(name,'',name+' · CC0',el,async()=>{
          if(library.labels[id]&&!vectors)try{await loadVectors()}catch{return vectorError()}
          if(el.isConnected){change('art',id,700);editLayer(selected)}
        })
        vectorObserver.observe(el)
      })
    }
    if(!grid.children.length)grid.innerHTML='<p>No matches in this collection.</p>'
  }
  filter()
}
function showFont(id){
  const button=$('#font'),sample=button.querySelector('span')
  sample.textContent=fonts[id]||id
  sample.style.fontFamily=id+',Sans,sans-serif'
  button.setAttribute('aria-label','Choose font, currently '+sample.textContent)
}
function browseFonts(){
  const styles=['All',...new Set(library.fonts.map(f=>f.style))]
  modal('Choose a font',`<div id="fontBrowser">
    <input id="sampleText" aria-label="Preview text" maxlength="48" placeholder="Try a phrase">
    <div class="fontFilters">${styles.map(style=>'<button>'+style+'</button>').join('')}</div>
    <div id="samples"></div>
    <p>All ${library.fonts.length} fonts are CC0 · <a target="_blank" rel="noopener" href="https://typodermicfonts.com/public-domain/">Typodermic</a> &amp; <a target="_blank" rel="noopener" href="https://pulpweaver.dev/fonts">Pulpweaver</a></p>
  </div>`)
  const input=$('#sampleText'),grid=$('#samples')
  input.value=layer().value.split('\n').find(line=>line.trim())?.slice(0,32)||'Happy Birthday!'
  function update(){
    for(const preview of grid.querySelectorAll('span'))preview.textContent=input.value||'Happy Birthday!'
  }
  function show(style){
    $$('.fontFilters button').forEach(b=>{
      b.classList.toggle('active',b.textContent===style)
      b.setAttribute('aria-pressed',b.textContent===style)
    })
    grid.replaceChildren()
    for(const f of library.fonts){
      if(style!=='All'&&style!==f.style)continue
      const b=document.createElement('button')
      b.innerHTML='<span style="font-family:'+f.id+',Sans,sans-serif"></span><small>'+esc(f.name)+'</small>'+icon('check')
      b.title=f.source+' · '+f.license;b.dataset.font=f.id
      b.setAttribute('aria-label',f.name);b.setAttribute('aria-pressed',layer().font===f.id)
      b.onclick=()=>{
        if(layer().font!==f.id){change('font',f.id);showFont(f.id)}
        dialog.close()
      }
      grid.append(b)
    }
    update();grid.scrollTop=0
  }
  input.oninput=update
  $$('.fontFilters button').forEach(b=>b.onclick=()=>show(b.textContent))
  show('All')
  const selectedFont=grid.querySelector('[aria-pressed=true]')
  selectedFont?.focus({preventScroll:true})
  selectedFont?.scrollIntoView({block:'nearest'})
}
