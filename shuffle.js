const blankPage={layers:[]}
const themes=request('themes',blankPage).map((line,index)=>{
  const [name,ids,occasions,scenes]=line.split('|')
  return {name,index,ids:ids.split(' '),occasions:occasions.split(' ').map(s=>s.replace('-',' ')),scenes:scenes.split(' ')}
})
const occasions=[...new Set(themes.flatMap(t=>t.occasions))].sort()
const tags=new Map()
for(const theme of themes)for(const id of theme.ids){
  if(!tags.has(id))tags.set(id,new Set())
  for(const tag of [theme.name,...theme.occasions])tags.get(id).add(tag)
}
const stickerLabel=id=>library.labels[id]?.[0]||id
const stickerTerms=id=>[...(library.labels[id]||[id]),...tags.get(id)||[]].join(' ')
const searchTerms=(terms,q)=>q.toLowerCase().trim().split(/\s+/).every(w=>terms.toLowerCase().includes(w))
const catalog=cards.map((card,index)=>({
  index,card,name:card.name,category:card.category,
  terms:[card.name,card.category,...card.pages[0].layers.map(l=>l.value)].join(' ')
}))
const classics=catalog.length
// Interleave collections. Give each focal print two different layouts and
// occasions. Only ask Blood to instantiate a card when it becomes visible.
for(let edition=0;edition<2;edition++){
  for(let slot=0;slot<Math.max(...themes.map(t=>t.ids.length));slot++){
    for(const theme of themes){
      const {ids,occasions,scenes,index}=theme
      if(slot>=ids.length)continue
      const id=ids[slot],category=occasions[(slot+edition)%occasions.length]
      const name=theme.name+' · '+stickerLabel(id)+(edition?' II':'')
      const seed=((Math.imul(1+index*127+slot*317+edition*717,2654435761)>>>0)%100000000)*scenes.length+(slot+index+edition*3)%scenes.length
      catalog.push({index:catalog.length,name,category,theme,id,slot,seed,terms:name+' '+category+' '+library.labels[id][1]})
    }
  }
}
function composeCard(theme,slot,occasion,seed){
  const card=request('mix',blankPage,theme.index,occasion.replace(' ','-'),seed,slot)
  card.theme=theme.name
  return card
}
// Keep the familiar first screen. Surface a different selection on each visit
// as soon as the user starts scrolling, without changing saved card IDs.
const browseOrder=catalog.slice(classics)
for(let i=browseOrder.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[browseOrder[i],browseOrder[j]]=[browseOrder[j],browseOrder[i]]
}
for(let i=0;i<classics;i+=8)browseOrder.splice(i*4,0,...catalog.slice(i,i+8))
function cardFor(entry){
  if(!entry.card){
    entry.card=composeCard(entry.theme,entry.slot,entry.category,entry.seed)
    entry.card.name=entry.name
  }
  return entry.card
}
function selectOptions(values,label){
  return [new Option(label,'').outerHTML,...values.map(v=>new Option(v,v).outerHTML)].join('')
}
const randomInt=n=>Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*n)
let chosenTheme='',keepText=false,deck=[],deckKey='',lastMotif=''
function candidates(){
  const result=[]
  for(const t of themes){
    if(chosenTheme&&t.name!==chosenTheme||category!=='All'&&!t.occasions.includes(category))continue
    t.ids.forEach((id,slot)=>{
      const words=[t.name,...library.labels[id],...(category==='All'?t.occasions:[category])].join(' ')
      if(searchTerms(words,query))result.push({t,slot,id})
    })
  }
  return result
}
function shuffleCard(pool){
  const key=JSON.stringify([category,chosenTheme,query])
  if(key!==deckKey||!deck.length){
    deckKey=key
    // Sample every distinct lead within this filter before restarting.
    deck=[...new Set(pool.map(p=>p.id))]
  }
  let at=randomInt(deck.length)
  if(deck[at]===lastMotif&&deck.length>1)at=(at+1)%deck.length
  lastMotif=deck.splice(at,1)[0]
  const eligible=pool.filter(p=>p.id===lastMotif)
  const {t,slot}=eligible[randomInt(eligible.length)]
  const occasion=category==='All'?t.occasions[randomInt(t.occasions.length)]:category
  const previous=doc.card.pages[0].layers.find(l=>l.kind==='design')?.value.split('/')
  let card
  for(let i=0;i<12;i++){
    card=composeCard(t,slot,occasion,randomInt(2147483647))
    const [,scene,palette]=card.pages[0].layers[0].value.split('/')
    if(scene!==previous?.[1]&&palette!==previous?.[2])break
  }
  card.name=t.name+' · '+stickerLabel(t.ids[slot])+' — '+occasion
  if(keepText){
    const [front,inside,back]=doc.card.pages
    const text=front.layers.filter(l=>l.kind==='text')
    if(text.length){
      card.pages[0].layers[1].value=text[0].value
      card.pages[0].layers.push(...structuredClone(text.slice(1)))
    }
    card.pages[1]=structuredClone(inside)
    card.pages[3]=structuredClone(doc.card.pages[3])
    card.matchInside=doc.card.matchInside!==false
    if(back.layers.some(l=>l.kind==='text'))card.pages[2]=structuredClone(back)
  }
  return card
}
// Append small batches and release offscreen canvas buffers.
const nextBatch=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting&&e.target.isConnected)e.target.onclick()
},{rootMargin:'340px'})
function populate(grid,items,append){
  nextBatch.disconnect()
  grid.replaceChildren()
  let cursor=0
  function more(){
    const end=Math.min(items.length,cursor+36)
    for(;cursor<end;cursor++)append(items[cursor])
    if(cursor===items.length)return
    const button=document.createElement('button')
    button.className='loadMore';button.textContent='Show more'
    button.onclick=()=>{nextBatch.unobserve(button);button.remove();more()}
    grid.append(button);nextBatch.observe(button)
  }
  more()
}
function templates(){
  panel.innerHTML=`<div class="mixControls">
    <div class="mixFilters"><select id="occasion" aria-label="Occasion"></select><select id="theme" aria-label="Theme"></select></div>
    <div class="row between"><button class="primary" id="shuffle">${icon('shuffle')}Shuffle</button><label class="row keep"><input id="keep" type="checkbox">Keep my text</label></div>
    <div class="search">${icon('search')}<input type="search" placeholder="Search templates" aria-label="Search templates"></div>
    <div class="row between"><span id="resultCount" role="status"></span><button class="libraryLink" id="blank">${icon('plus')}Blank card</button></div>
  </div><div class="grid"></div>`
  const search=$('.search input'),occasion=$('#occasion'),theme=$('#theme'),grid=$('.grid'),shuffle=$('#shuffle')
  occasion.innerHTML=selectOptions(occasions,'All occasions')
  occasion.value=category==='All'?'':category
  $('#keep').checked=keepText
  $('#keep').onchange=e=>{keepText=e.target.checked}
  search.value=query
  search.oninput=()=>{query=search.value;filter()}
  occasion.onchange=()=>{category=occasion.value||'All';updateThemes();filter()}
  theme.onchange=()=>{chosenTheme=theme.value;filter()}
  $('#blank').onclick=()=>applyCard({name:'Blank',category:'',pages:sides.map(()=>({paper:'#ffffff',layers:[]}))})
  function updateThemes(){
    const options=themes.filter(t=>category==='All'||t.occasions.includes(category)).map(t=>t.name).sort()
    if(!options.includes(chosenTheme))chosenTheme=''
    theme.innerHTML=selectOptions(options,'Any theme')
    theme.value=chosenTheme
  }
  function filter(){
    panel.scrollTop=0
    const matches=browseOrder.filter(d=>(category==='All'||category===d.category)&&(!chosenTheme||d.theme?.name===chosenTheme)&&searchTerms(d.terms,query))
    const pool=candidates()
    shuffle.disabled=!pool.length
    shuffle.onclick=()=>applyCard(shuffleCard(pool),true)
    $('#resultCount').textContent=matches.length.toLocaleString()+' template'+(matches.length===1?'':'s')
    thumbnailObserver.disconnect()
    populate(grid,matches,d=>{
      const el=thumbFor(d),btn=document.createElement('button')
      btn.className='tile';btn.title=d.name+' · '+d.category;btn.setAttribute('aria-label',btn.title);btn.append(el)
      if(doc.card.name===d.name){btn.classList.add('picked');btn.insertAdjacentHTML('beforeend','<span class="tick">'+icon('check')+'</span>')}
      btn.onclick=()=>applyCard(structuredClone(cardFor(d)))
      grid.append(btn)
      thumbnailObserver.observe(el)
    })
    if(!matches.length)grid.innerHTML='<p>'+(pool.length?'Shuffle to make a new design with these choices.':'Try another search or theme.')+'</p>'
  }
  async function applyCard(card,rolling=false){
    const before=doc.card
    if(needsVectors(card)&&!vectors){
      try{await loadVectors()}catch{return vectorError()}
      if(!grid.isConnected||doc.card!==before)return
    }
    record()
    doc.card=card
    go(0);scaleTo(1);save()
    const picked=$('.tile.picked')
    picked?.classList.remove('picked');picked?.querySelector('.tick')?.remove()
    if(rolling){
      $('#resultCount').textContent=card.category+' · '+card.theme
      return
    }
    if(mobile())showTool('')
    else{
      const active=$$('.tile').find(b=>b.title===card.name+' · '+card.category)
      if(active){active.classList.add('picked');active.insertAdjacentHTML('beforeend','<span class="tick">'+icon('check')+'</span>')}
    }
  }
  updateThemes();filter()
}
function vectorError(){notify('Artwork could not load. Check your connection and try again.')}
