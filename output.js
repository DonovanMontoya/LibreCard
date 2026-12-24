const dialog=$('dialog')
function modal(title,body){
  $('#modal').innerHTML='<div class="stack"><div class="row between"><h2>'+title+'</h2><button aria-label="Close" class="close">'+icon('close')+'</button></div>'+body+'</div>'
  $('.close').onclick=()=>dialog.close()
  if(!dialog.open)dialog.showModal()
}
dialog.onclick=e=>{if(e.target===dialog&&e.target.getBoundingClientRect().left>e.clientX)dialog.close()}
function help(){
  modal('Making a card',`<p>Pick a template, then click a message to edit it. Drag text, artwork and photos on the card. Select the full illustration in Artwork to move or remove it.</p>
  <p>Choose an occasion and theme in Templates, then Shuffle to make a new card. Keep my text carries your words over to each new design. Undo returns to the previous card.</p>
  <p>Choose Inside left or Inside right to see both pages. Tap either page to edit it, even in 3D. Use Add text on an empty page or drop a photo onto either side. Open Colors for paper patterns, spacing and intensity. Uncheck Match inside paper to give each page its own background.</p>
  <p>Changes save to this browser as one draft. Choosing a template replaces the card. Use Undo to get it back during this session.</p>
  <hr><h3>Public domain library</h3><p>The <a href="https://www.artic.edu/collection?is_public_domain=1" target="_blank" rel="noopener">Art Institute of Chicago</a> works, original LibreCard illustrations, <a href="https://www.assetpolish.com/licenses/" target="_blank" rel="noopener">AssetPolish</a> stickers, <a href="https://typodermicfonts.com/public-domain/" target="_blank" rel="noopener">Typodermic</a> and <a href="https://pulpweaver.dev/fonts" target="_blank" rel="noopener">Pulpweaver</a> fonts are available under CC0. Use photos you have rights to. Unsupported characters may use your device’s fallback fonts.</p>`)
}
$('#rename').onclick=()=>{
  modal('Name your card','<form class="stack"><input aria-label="Card name" maxlength="60"><button class="primary">Save name</button></form>')
  const input=$('dialog input');input.value=doc.name;input.select()
  $('form').onsubmit=e=>{e.preventDefault();record();doc.name=input.value.trim()||'Untitled card';save();dialog.close()}
}
$('#dimensions').onclick=()=>{
  modal('Folded card size','<p>Choose the finished size after trimming. The artwork fills the selected size.</p>'+[5,4].map(n=>'<button class="outline" data-width="'+n+'">'+n+' × '+(n+2)+' in '+(doc.width===n?icon('check'):'')+'</button>').join(''))
  $$('[data-width]').forEach(b=>b.onclick=()=>{record();doc.width=+b.dataset.width;refresh();save();dialog.close()})
}
$('#download').onclick=()=>{
  modal('Download card','<label class="group">Card side<select id="which">'+sideOrder.map(i=>'<option value="'+i+'">'+sides[i]+'</option>').join('')+'</select></label><p>High-resolution PNG · '+doc.width*300+' × '+(doc.width+2)*300+' px. To save the folded layout as a PDF, use Print card.</p><button class="primary" id="png">'+icon('download')+'Download PNG</button>')
  $('#which').value=side
  $('#png').onclick=async()=>{
    const i=+$('#which').value,el=canvas(1,1)
    if(!await outputReady([doc.card.pages[i]]))return
    render(el,doc.card.pages[i],doc.width*300,(doc.width+2)*300)
    el.toBlob(blob=>{
      const link=document.createElement('a');link.href=URL.createObjectURL(blob)
      link.download=doc.name+' - '+sides[i]+'.png';link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    })
    dialog.close()
  }
}
let settings={paper:'Letter',mode:'fold',marks:true}
$('#print').onclick=()=>{
  modal('Print card',`<label class="group">Layout<select id="mode"><option value="fold">Folded card · ${doc.width} × ${doc.width+2} in</option><option value="flat">Front only · ${doc.width} × ${doc.width+2} in</option></select></label>
    <label class="group">Paper<select id="stock"><option>Letter</option><option>A4</option></select></label>
    <label class="row" style="gap:9px"><input id="marks" type="checkbox">Include trim and fold marks</label>
    <button class="outline" id="printGuide">Show 3D folding guide</button><p id="instructions"></p><button class="primary" id="printnow">${icon('print')}Print or save PDF</button>`)
  $('#stock').value=settings.paper;$('#mode').value=settings.mode;$('#marks').checked=settings.marks
  $("#printGuide").onclick=()=>{dialog.close();startGuide()}
  function instructions(){
    $("#printGuide").hidden=$("#mode").value==="flat"
    $('#instructions').textContent='Choose landscape, actual size (100%), no margins and no headers. '+($('#mode').value==='fold'?'Print double-sided, flip on the short edge. Trim the outside edges and fold down the middle.':'Print one side and trim to size.')
  }
  instructions();$('#mode').onchange=instructions
  $('#printnow').onclick=async()=>{
    settings={paper:$('#stock').value,mode:$('#mode').value,marks:$('#marks').checked}
    if(!await outputReady(settings.mode==='flat'?[doc.card.pages[0]]:doc.card.pages))return
    dialog.close();prepare();window.print()
  }
}
async function outputReady(pages){
  const modal=$('#modal')
  modal.inert=true
  try{
    await Promise.all(pendingFonts(pages))
    return dialog.open&&modal===dialog.firstElementChild
  }catch{
    dialog.close();fontError()
    return false
  }finally{modal.inert=false}
}
function prepare(){
  const {paper,mode,marks}=settings
  const plan=request('print',current(),0,mode,doc.width,Number(paper==='A4'))
  const {width:w,height:h,left:x,top:y,panels}=plan
  $('#paperStyle').textContent='@page{size:'+paper+' landscape;margin:0}'
  const sheets=$('#sheets');sheets.replaceChildren()
  const flat=mode==='flat'
  for(let i=0;i<panels.length;i+=2){
    const sheet=document.createElement('div');sheet.className='sheet';sheet.style.height='1in'
    const width=w*(flat?1:2)
    const el=canvas(Math.round((width+400)*.3),Math.round((h+400)*.3)),c=el.getContext('2d')
    Object.assign(el.style,{top:(y-200)/1000+'in',left:(x-200)/1000+'in',width:(width+400)/1000+'in',height:(h+400)/1000+'in'})
    c.translate(60,60)
    panels.slice(i,i+2).forEach((n,j)=>{
      const face=canvas(1,1);render(face,doc.card.pages[n],w*.3,h*.3);c.drawImage(face,j*w*.3,0)
    })
    if(marks&&i===0){
      c.strokeStyle='#444';c.lineWidth=1.5
      for(const dy of [0,h*.3]){
        const sy=dy===0?-1:1
        for(const dx of [0,width*.3]){
          const sx=dx===0?-1:1
          c.beginPath();c.moveTo(dx+sx*9,dy);c.lineTo(dx+sx*48,dy)
          c.moveTo(dx,dy+sy*9);c.lineTo(dx,dy+sy*48);c.stroke()
        }
        if(!flat){c.beginPath();c.moveTo(w*.3,dy+sy*6);c.lineTo(w*.3,dy+sy*48);c.stroke()}
      }
    }
    sheet.append(el);sheets.append(sheet)
  }
}
window.onbeforeprint=()=>{if(!$('#sheets').children.length)prepare()}
window.onafterprint=()=>$('#sheets').replaceChildren()
init()
