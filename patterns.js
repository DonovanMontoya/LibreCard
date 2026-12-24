// Original CC0 paper motifs. Each tile spans 100 square units. Repeat
// neighbouring motifs across its boundary so strokes never stop at an edge.
const patterns=['Plain','Dots','Hearts','Stars','Daisies','Sprigs','Bows','Confetti',
  'Snow','Sparkles','Cherries','Pines','Waves','Scales','Arches','Zigzag',
  'Stripes','Gingham','Checks','Diamonds','Grid','Lined','Stitch','Crosses']
const paperEdits=new Set(['paper','pattern','patternInk','repeats','intensity','fadeText'])
const insidePage=()=>side===1||side===3
function matchPaper(){
  const other=side===1?3:1
  doc.card.pages[other]={...current(),layers:doc.card.pages[other].layers}
}
function paperInk(page){
  if(page.patternInk)return page.patternInk
  const rgb=parseInt(page.paper.slice(1),16)
  const light=(rgb>>16)*.299+(rgb>>8&255)*.587+(rgb&255)*.114
  return light<142?'#fff8e6':'#534486'
}
const tiles=new Map()
function paperTile(name,color,size){
  const key=name+color+size
  if(tiles.has(key))return tiles.get(key)
  const tile=canvas(size,size),c=tile.getContext('2d')
  c.scale(size/100,size/100)
  c.strokeStyle=c.fillStyle=color
  c.lineCap=c.lineJoin='round'
  function path(d,w=0){
    const p=new Path2D(d)
    if(w){c.lineWidth=w;c.stroke(p)}else c.fill(p)
  }
  function oval(x,y,rx,ry=rx){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()
  }
  function at(x,y,deg,fn){
    c.save();c.translate(x,y);c.rotate(Math.PI*deg/180);fn();c.restore()
  }
  function petals(n,fn){
    for(let i=0;i<n;i++)at(0,0,360*i/n,fn)
  }
  function mark(dir){
    switch(name){
      case 'Dots':oval(0,0,9);break
      case 'Hearts':path('M0 17 C-4 13 -20 3 -20 -7 A10.5 10.5 0 0 1 0 -11 A10.5 10.5 0 0 1 20 -7 Q20 2 0 17');break
      case 'Stars':path('M0 -22 L6 -7 22 -6 10 5 14 21 0 12 -14 21 -10 5 -22 -6 -6 -7Z');break
      case 'Daisies':petals(8,()=>oval(0,-15,4.5,8));oval(0,0,5);break
      case 'Sprigs':
        at(0,0,dir*32,()=>{
          path('M0 26Q-5 4 0 -22',2.5)
          path('M-2 15Q-20 14 -19 -3Q-5 -2 -2 15 M-2 6Q-2 -10 15 -13Q15 4 -2 6 M-2 -5Q-16 -9 -12 -24Q0 -20 -2 -5')
          oval(3,-24,5)
        });break
      case 'Bows':
        oval(0,0,5)
        path('M-2 0Q-26 -26 -22 -4Q-21 6 -2 0 M2 0Q26 -26 22 -4Q21 6 2 0 M-2 3Q-5 17 -15 19 M2 3Q5 17 15 19',3.5);break
      case 'Confetti':
        at(0,0,dir*30,()=>{
          c.fillRect(-21,-17,6,16);oval(13,17,4);oval(27,-23,3)
          path('M1 -4Q9 -22 10 -8T22 -9',3.5)
        });break
      case 'Snow':petals(6,()=>path('M0 0V-24 M-6 -18L0 -12L6 -18',3));break
      case 'Sparkles':path('M0 -25 Q2 -3 18 0 Q2 3 0 25 Q-2 3 -18 0 Q-2 -3 0 -25');oval(27,1,3);break
      case 'Cherries':
        oval(-11,10,9);oval(10,13,9)
        path('M-11 8 Q-3 1 3 -19 Q4 -1 10 10',2.5)
        path('M3 -18 Q-9 -25 -17 -14Q-5 -8 3 -18');break
      case 'Pines':path('M0 -25L-14 -5H-8L-17 7H-10L-20 20H-3V26H3V20H20L10 7H17L8 -5H14Z');break
      case 'Crosses':path('M-12 0H12 M0 -12V12',5);break
    }
  }
  function repeat(){
    switch(name){
      case 'Waves':path('M0 25Q25 1 50 25T100 25 M0 75Q25 51 50 75T100 75',5);break
      case 'Scales':path('M0 50A50 50 0 0 1 100 50 M-50 100A50 50 0 0 1 50 100',4);break
      case 'Arches':
        for(let i=10;i<=50;i+=10)path('M'+(50-i)+' 70a'+i+' '+i+' 0 0 1 '+(i*2)+' 0',4)
        break
      case 'Zigzag':path('M0 38L50 10L100 38 M0 88L50 60L100 88',8);break
      case 'Stripes':path('M0 100L100 0 M0 50L50 0 M50 100L100 50',11);break
      case 'Gingham':c.globalAlpha=.53;c.fillRect(0,0,50,100);c.fillRect(0,0,100,50);break
      case 'Checks':c.fillRect(0,0,50,50);c.fillRect(50,50,50,50);break
      case 'Diamonds':path('M50 0L100 50L50 100L0 50Z',3);path('M50 31L65 50L50 69L35 50Z');break
      case 'Grid':path('M0 25H100 M0 75H100 M25 0V100 M75 0V100',2);break
      case 'Lined':path('M0 25H100 M0 75H100',2.5);break
      case 'Stitch':
        c.setLineDash([10,10]);path('M0 50H100 M50 0V100',3);break
      default:at(25,25,0,()=>mark(1));at(75,75,0,()=>mark(-1))
    }
  }
  for(let x=-100;x<=100;x+=100)for(let y=-100;y<=100;y+=100)at(x,y,0,repeat)
  if(tiles.size>=48)tiles.delete(tiles.keys().next().value)
  tiles.set(key,tile)
  return tile
}
function paintPaper(c,page,width,height,preview=false){
  const tile=paperTile(page.pattern,paperInk(page),preview?96:512)
  const pattern=c.createPattern(tile,'repeat')
  // An integer number of square tiles per panel keeps the two halves aligned.
  const scale=width/((preview?2.5:page.repeats||8)*tile.width)
  pattern.setTransform(new DOMMatrix().scale(scale))
  c.save();c.resetTransform()
  c.imageSmoothingQuality='high'
  c.globalAlpha=preview ? .65 : (page.intensity??25)/100
  c.fillStyle=pattern;c.fillRect(0,0,width,height)
  c.restore()
  if(preview||page.fadeText===false)return
  // Blend back to the paper beneath the writing before drawing any layers.
  for(const l of page.layers){
    if(l.kind!=='text'||!l.value.trim())continue
    c.save()
    const {w,h}=lettering(c,l,page,true)
    c.translate(l.x,l.y)
    c.scale(1,width*1.4/height)
    c.rotate(l.angle*Math.PI/180)
    c.scale(w*.8+90,h*.8+90)
    const fade=c.createRadialGradient(0,0,0,0,0,1)
    fade.addColorStop(0,page.paper+'ef')
    fade.addColorStop(.58,page.paper+'e6')
    fade.addColorStop(1,page.paper+'00')
    c.fillStyle=fade
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
}
function paperControls(){
  panel.innerHTML='<div class="stack paperControls">'+
    (insidePage()?'<label class="row linkPaper"><input type="checkbox" id="matchInside">Match inside paper</label>':'')+
    '<div class="group"><h3>Paper color</h3><div id="palette"></div></div>'+
    '<div class="group"><div class="row between"><h3>Pattern</h3><span id="patternName"></span></div>'+
    '<div id="paperOptions"><div class="row between"><label class="row" for="patternInk"><span class="inkPreview"><input type="color" id="patternInk"></span>Pattern color</label>'+
    '<button class="libraryLink" id="autoInk">Auto</button></div>'+
    range('Spacing','spacing',11,1,16)+range('Intensity','intensity',25,1,100)+
    '<label class="row linkPaper"><input type="checkbox" id="fadeText">Fade behind text</label></div>'+
    '<div id="patternGrid"></div></div></div>'
  palette('paper',current().paper)
  const link=$('#matchInside')
  if(link){
    link.checked=doc.card.matchInside!==false
    link.onchange=()=>{
      record();doc.card.matchInside=link.checked
      if(link.checked)matchPaper()
      draw();save()
    }
  }
  for(const name of patterns){
    const btn=document.createElement('button')
    btn.dataset.pattern=name==='Plain'?'':name
    btn.append(canvas(150,96),name)
    btn.onclick=()=>change('pattern',btn.dataset.pattern)
    $('#patternGrid').append(btn)
  }
  $('#patternInk').oninput=e=>change('patternInk',e.target.value,0,0,true)
  $('#autoInk').onclick=()=>change('patternInk','')
  $('#fadeText').onchange=e=>change('fadeText','',Number(e.target.checked))
  $('[data-op="spacing"]').oninput=e=>change('repeats','',19-e.target.valueAsNumber,0,true)
  $('[data-op="intensity"]').oninput=e=>change('intensity','',e.target.valueAsNumber,0,true)
  updatePaperControls()
}
function updatePaperControls(){
  const page=current(),ink=paperInk(page),grid=$('#patternGrid')
  $('#patternName').textContent=page.pattern||'Plain'
  $('#paperOptions').hidden=!page.pattern
  $('#patternInk').value=ink
  $('.inkPreview').style.background=ink
  $('#autoInk').disabled=!page.patternInk
  $('#fadeText').checked=page.fadeText!==false
  for(const [key,value,suffix] of [['spacing',19-(page.repeats??8),''],['intensity',page.intensity??25,'%']]){
    const input=$('[data-op="'+key+'"]')
    input.value=value
    input.parentElement.querySelector('output').value=value+suffix
  }
  const colors=page.paper+ink
  for(const btn of grid.children){
    const pattern=btn.dataset.pattern
    btn.setAttribute('aria-pressed',pattern===(page.pattern||''))
    if(grid.dataset.colors===colors)continue
    const el=btn.firstChild,c=el.getContext('2d')
    c.fillStyle=page.paper;c.fillRect(0,0,el.width,el.height)
    if(pattern)paintPaper(c,{...page,pattern},el.width,el.height,true)
  }
  grid.dataset.colors=colors
}
