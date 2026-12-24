const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const fonts=Object.fromEntries(library.fonts.map(f=>[f.id,f.name]))
const photos=new Map()
function canvas(w,h){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el
}
// A deterministic paper grain, identical for screen, PNG and print.
const grain=canvas(384,384)
{
  const c=grain.getContext('2d'), im=c.createImageData(384,384)
  let seed=7851
  for(let i=0;i<im.data.length;i+=4){
    seed=seed*16807%2147483647
    const v=seed/2147483647
    im.data.fill(v<.42?64:255,i,i+3)
    im.data[i+3]=Math.floor((v<.42?.42-v:v-.42)*53)
  }
  c.putImageData(im,0,0)
}
function wrap(c,str,max){
  const lines=[]
  for(const part of str.split('\n')){
    let row=''
    for(const word of part.split(' ')){
      let next=row?row+' '+word:word
      if(row && c.measureText(next).width>max){lines.push(row);next=word}
      row=next
      if(c.measureText(row).width>max){
        row=''
        for(const ch of next){
          if(c.measureText(row+ch).width>max){lines.push(row);row=''}
          row+=ch
        }
      }
    }
    lines.push(row)
  }
  return lines
}
function lettering(c,l,page,measureOnly=false){
  const rainbow=l.ink==='rainbow'
  let size=l.size
  const family=l.font+',Sans,sans-serif'
  let rows,gap
  if(l===page.layers[1]&&page.layers[0]?.value.startsWith('mix/')&&l.size<=150){
    // Leave room for the drawing above/below each editable headline.
    c.font=size+'px '+family
    const parts=l.value.split('\n')
    const width=Math.max(...parts.map(s=>c.measureText(s).width),1)
    size=Math.max(14,Math.floor(Math.min(size,740*size/width,300/parts.length)))
  }
  // Reflow long notes before they hit the page edges, while retaining the
  // requested size when the author shortens the message again.
  do{
    c.font=size+'px '+family
    rows=wrap(c,l.value,rainbow?1220:880)
    gap=size*(rainbow?.965:1.15)
    if(rows.length*gap<=1280||size<=14)break
    size=Math.max(14,Math.floor(size*.9))
  }while(true)
  const h=gap*rows.length
  const fontMetrics=c.measureText('Hg')
  let width=0
  rows.forEach((line,i)=>{
    const metric=c.measureText(line)
    const y=gap*(i-(rows.length-1)/2)
    if(rainbow){
      const chars=Array.from(line)
      const colors=i%2?[blue,red,teal,gold,'#eb6584',blue,red,teal,gold]:[red,gold,teal,blue,'#ef708b']
      const advances=chars.map(ch=>c.measureText(ch).width+size*.044)
      const full=advances.reduce((a,b)=>a+b,0)
      const w=Math.min(full,chars.length<=5?612:792)
      const offset=l.align==='left'?(w-880)/2:l.align==='right'?(880-w)/2:0
      width=Math.max(width,w)
      if(measureOnly)return
      let x=-full/2
      chars.forEach((ch,j)=>{
        const mid=(x+advances[j]/2), t=mid/(full/2)
        const arch=size*(i===0?.26:.19)
        c.save()
        c.translate(offset+mid*w/full,y+arch*(t*t-.4)+Math.sin(j*4.5)*size*.021)
        c.rotate(t*arch*3.4/w+Math.sin(j*3.93)*.052)
        c.scale(w/full,1.09)
        c.fillStyle=colors[j%colors.length]
        c.textAlign='center'
        c.fillText(ch,0,c.measureText('H').actualBoundingBoxAscent*.50)
        c.restore()
        x+=advances[j]
      })
    }else{
      c.fillStyle=l.ink
      width=Math.max(width,metric.width)
      if(measureOnly)return
      c.textAlign=l.align
      c.fillText(line,l.align==='left'?-440:l.align==='right'?440:0,y+(fontMetrics.actualBoundingBoxAscent-fontMetrics.actualBoundingBoxDescent)/2)
    }
  })
  return {w:l.align==='center'?Math.max(50,width):880,h,size}
}
// Cache the active illustration on screen. Print and PNG draw original paths.
let designCache
function drawDesign(c,name,width){
  if(width!==1000){illustrate(c,name);return}
  if(designCache?.name!==name){
    const el=canvas(1000,1400)
    illustrate(el.getContext('2d'),name)
    designCache={name,el}
  }
  c.drawImage(designCache.el,0,0)
}
function render(el,page,width=1000,height=width*1.4){
  if(el.width!==width)el.width=width
  if(el.height!==height)el.height=height
  const c=el.getContext('2d')
  c.setTransform(width/1000,0,0,height/1400,0,0)
  c.fillStyle=page.paper;c.fillRect(0,0,1000,1400)
  if(page.pattern)paintPaper(c,page,width,height)
  const bounds=page.layers.map(l=>{
    c.save();c.translate(l.x,l.y)
    const ratio=l.kind==='design'?1:width*1.4/height
    c.scale(1,ratio);c.rotate(l.angle*Math.PI/180)
    let box={w:l.size,h:l.size}
    if(l.kind==='text')box=lettering(c,l,page)
    if(l.kind==='photo'||isPainting(l)){
      const img=l.kind==='photo'?photos.get(l.value):paintings.get(l.value)
      if(img){
        const scale=l.kind==='background'?Math.max(l.size/img.width,l.size*height/width/img.height):l.size/img.width
        box={w:scale*img.width,h:scale*img.height}
        c.drawImage(img,-box.w/2,-box.h/2,box.w,box.h)
        if(l.kind==='background')box={w:Math.min(1000,box.w),h:Math.min(1400/ratio,box.h)}
      }
    }
    if(l.kind==='design'){
      box.h=l.size*1.4;c.scale(l.size/1000,l.size/1000);c.translate(-500,-700);drawDesign(c,l.value,width)
    }
    if(l.kind==='art'){c.scale(l.size/200,l.size/200);illustrate(c,l.value)}
    c.restore()
    return {...box,h:box.h*ratio,x:l.x,y:l.y,angle:l.angle}
  })
  c.save();c.scale(1.25,1.25);c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,800,1120);c.restore()
  return bounds
}
