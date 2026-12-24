// Public-domain path geometry is fetched once, on first use. The standalone
// file already has it. Build native paths lazily and reuse at print resolution.
let vectors=typeof library.vectors==='string'?null:library.vectors,vectorLoad
async function loadVectors(){
  if(vectors)return
  if(!vectorLoad)vectorLoad=fetch(library.vectors).then(r=>{
    if(!r.ok)throw Error('Missing artwork')
    return r.json()
  }).then(v=>{vectors=v}).finally(()=>{vectorLoad=null})
  return vectorLoad
}
const needsVectors=card=>card.pages.some(p=>p.layers.some(l=>l.kind==='art'&&library.labels[l.value]||l.kind==='design'&&l.value.startsWith('mix/')))
const motifPaths=new Map()
function motif(c,id,x,y,size,angle=0,outline=false){
  if(!vectors?.[id])return
  if(!motifPaths.has(id)){
    const [[ox,oy,w,h],...parts]=vectors[id]
    const paths=parts.map(([shape,fill,stroke,width,ops=[],dash=[]])=>{
      const p=new Path2D(typeof shape==='string'?shape:'')
      if(Array.isArray(shape)){
        const [kind,...args]=shape
        if(kind==='e')p.ellipse(...args,0,0,2*Math.PI)
        else p.roundRect(...args)
      }
      const mat=new DOMMatrix()
      for(const [op,a,b,d] of ops){
        if(op==='rotate')mat.translateSelf(b,d).rotateSelf(a).translateSelf(-b,-d)
        if(op==='translate')mat.translateSelf(a,b)
        if(op==='scale')mat.scaleSelf(a)
      }
      const path=new Path2D()
      path.addPath(p,mat)
      return {path,fill,stroke,width:width*Math.hypot(mat.a,mat.b),dash}
    })
    motifPaths.set(id,{ox,oy,w,h,paths})
  }
  const {ox,oy,w,h,paths}=motifPaths.get(id)
  c.save();c.translate(x,y);c.rotate(angle*Math.PI/180)
  c.scale(size/w,size/h);c.translate(-ox-w/2,-oy-h/2)
  c.lineCap=c.lineJoin='round'
  if(outline)for(const {path,width} of paths){
    c.lineWidth=width+w*.055;c.strokeStyle='#fffaf0';c.stroke(path)
  }
  for(const {path,fill,stroke,width,dash} of paths){
    if(fill!=='none'){c.fillStyle=fill;c.fill(path)}
    if(stroke!=='none'){
      c.strokeStyle=stroke;c.lineWidth=width;c.setLineDash(dash);c.stroke(path)
    }
  }
  c.restore()
}
const swatches=request('palettes',{layers:[]}).map(line=>line.split(' ').map(v=>'#'+v))
function sceneArt(c,code){
  const [,scene,palette,hero,friend,extra,seed]=code.split('/')
  const [paper,ink,a,b,d]=swatches[palette],cream='#fff9e9',colors=[a,b,d,ink]
  let state=Number(seed)>>>0
  const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  const turn=(random()-.5)*18
  const tau=Math.PI*2
  const draw=(id,x,y,s,r=0)=>motif(c,id,x,y,s,r,true)
  const stamp=(x,y,s,r=turn)=>draw(hero,x,y,s,r)
  function group(x,y,r,fn){c.save();c.translate(x,y);c.rotate(r);fn();c.restore()}
  function fill(color){c.fillStyle=color;c.fill()}
  function line(color,w){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
  function path(color,str,w=0){const p=new Path2D(str);if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke(p)}else{c.fillStyle=color;c.fill(p)}}
  function box(color,x,y,w,h,r=0,stroke=0){
    c.beginPath();c.roundRect(x,y,w,h,r)
    if(stroke)line(color,stroke);else fill(color)
  }
  function dot(color,x,y,r,h=r){
    c.beginPath();c.ellipse(x,y,r,h,0,0,tau);fill(color)
  }
  function sparkle(x,y,s,color){
    group(x,y,random()*.5,()=>{c.scale(s,s);path(color,'M0 -1 Q.1 -.1 .82 0 Q.1 .1 0 1 Q-.1 .1 -.82 0 Q-.1 -.1 0 -1Z')})
  }
  function scatter(top,bottom,n,stars=false){
    for(let i=0;i<n;i++){
      const x=random()*1000,y=top+random()*(bottom-top),s=7+random()*22,color=colors[i%4]
      if(i%4===1||stars&&i%3===1)sparkle(x,y,s*1.4,color)
      else if(stars||i%3===0)dot(color,x,y,s*(stars?.22:.39))
      else group(x,y,random()*tau,()=>box(color,-s/4,-s*.7,s/2,s*1.4,4))
    }
  }
  function flower(x,y,r,color){
    group(x,y,random(),()=>{
      for(let i=0;i<8;i++)group(0,0,i*tau/8,()=>dot(color,0,r*.6,r*.25,r*.48))
      dot(cream,0,0,r*.35);dot(d,0,0,r*.24)
    })
  }
  function leaf(x,y,size,r,color){
    group(x,y,r,()=>{c.scale(size,size);path(color,'M0 0 Q-1.1 -1.05 0 -2 Q1.1 -1.05 0 0');path(cream,'M0 0 L0 -1.3',.04)})
  }
  function check(width){
    c.save();c.globalAlpha=.21
    for(let i=0;i<1400;i+=width*2){box(a,i,0,width,1400);box(a,0,i,1000,width)}
    c.restore()
  }
  function scallops(x,y,r,count,color){
    for(let i=0;i<count;i++)dot(color,x+r*Math.cos(i*tau/count),y+r*Math.sin(i*tau/count),r*4/count)
    dot(color,x,y,r)
  }
  function fan(y){
    for(let i=0;i<36;i++)group(500,y,i*tau/36,()=>{
      c.globalAlpha=i%2?.13:.26
      path(i%2?b:a,'M0 0 L-77 -1050 L77 -1050 Z')
    })
  }
  function ribbon(y){
    for(const x of [0,1000])group(x,y,x?Math.PI:0,()=>{
      path(a,'M0 -120 H155 L110 0 L155 120 H0Z')
      path(ink,'M106 -118 L164 -78 V120 L106 70Z')
    })
    box(paper,76,y-196,848,392,42)
    box(ink,76,y-196,848,392,42,7)
    for(const k of [-1,1])box(b,165,y+173*k,670,5)
  }
  function duo(y,size=210){
    draw(friend,190,y,size,-17);draw(extra,810,y,size,17)
  }
  c.save();c.beginPath();c.rect(0,0,1000,1400);c.clip()
  c.lineCap=c.lineJoin='round'
  switch(+scene){
    case 0: // sunburst
      fan(440);scatter(0,870,60)
      scallops(500,447,320,24,a);dot(d,500,447,303);dot(cream,500,447,281)
      stamp(500,447,510);duo(729,180);ribbon(1100)
      break
    case 1: // scalloped seal
      check(56)
      for(let i=0;i<2;i++)group(500,700,i*Math.PI,()=>{
        for(let j=-3;j<=3;j++)flower(j*142,-660,49,j%2?a:b)
      })
      scallops(500,700,416,30,ink);scallops(500,700,403,30,paper)
      stamp(500,297,350);duo(367,168)
      draw(extra,500,1075,284);sparkle(273,1040,60,a);sparkle(724,1040,60,a)
      break
    case 2: // meadow
      dot(d,530,930,393)
      path(b,'M0 911 Q319 781 642 1002 T1100 945 V1400 H0Z')
      path(a,'M0 1140 Q659 847 1000 1040 V1400 H0Z')
      for(let i=0;i<18;i++){
        const x=random()*1000,y=1070+random()*340
        leaf(x,y,75+random()*80,random()*1.6-.8,colors[i%3])
      }
      stamp(500,840,610)
      for(let i=0;i<14;i++)flower(i*81,1260+random()*143,45+random()*49,i%3===0?cream:i%3===1?b:d)
      duo(638,192);sparkle(95,483,35,ink);sparkle(905,505,38,b)
      break
    case 3: // gingham shop window
      check(83);box(paper,65,68,870,1264,90);box(ink,65,68,870,1264,90,8)
      for(let i=0;i<10;i++)dot(i%2?a:b,109+i*87,516,44)
      box(paper,71,459,858,57)
      scatter(615,1215,44,true);stamp(500,906,563);duo(1176,191)
      break
    case 4: // star map
      scatter(0,493,147,true);scatter(907,1400,147,true)
      for(let i=0;i<2;i++)group(500,700,i*Math.PI,()=>{
        path(d,'M-513 -413 Q0 -44 513 -413',5)
        path(b,'M-513 -455 Q0 -67 513 -455',3)
        for(let j=-3;j<=3;j++)sparkle(j*128,-225-j*j*12,j%2?24:37,d)
      })
      stamp(500,210,350);draw(friend,273,1157,284,-15);draw(extra,714,1145,289,15)
      break
    case 5: // rainbow arch
      for(const [i,col] of [b,d,a,cream].entries()){
        c.beginPath();c.moveTo(106+i*57,819);c.arc(500,487,394-i*57,Math.PI,tau);c.lineTo(894-i*57,819);line(col,54)
      }
      for(let i=0;i<14;i++)dot(cream,i*79,840,56+random()*40)
      stamp(500,583,483);duo(799,196)
      for(let i=0;i<9;i++)sparkle(75+i*107,1330,19+i%2*11,i%2?a:b)
      break
    case 6: // perforated air mail stamp
      for(let i=-100;i<1100;i+=110){
        path(i%220===10?a:b,'M'+i+' 0h57l-31 44h-57Z')
        path(i%220===10?b:a,'M'+i+' 1400h57l31 -44h-57Z')
      }
      group(500,464,turn*.016,()=>{
        box(cream,-320,-331,640,662)
        for(let i=-304;i<=304;i+=38){
          for(const sign of [-1,1]){dot(cream,i,sign*331,17);dot(cream,sign*320,i,17)}
        }
        box(a,-286,-298,572,596);box(cream,-264,-276,528,552,0,6)
        stamp(0,0,470,0)
      })
      for(let i=0;i<4;i++)path(ink,'M655 '+(123+i*27)+' q75 -43 150 0t150 0',6)
      draw(friend,809,764,207,15);draw(extra,159,221,176,-20)
      break
    case 7: // pinwheel party
      for(let i=0;i<2;i++)group(i*1000,0,i?1.57:0,()=>{
        for(let j=0;j<10;j++)group(0,0,j*.157,()=>box(colors[j%4],0,0,100+random()*39,12,4))
      })
      scatter(469,1400,144)
      for(let i=0;i<8;i++)group(500,903,i*tau/8,()=>dot(i%2?d:a,0,216,146,166))
      dot(cream,500,903,272);stamp(500,895,535);duo(1224,215)
      break
    case 8: // botanical border
      for(let i=0;i<2;i++)group(500,700,i*Math.PI,()=>{
        for(let j=0;j<15;j++){
          const x=-501+j*73,y=-608+Math.cos(j)*45
          leaf(x,y,89,j%2?2.55:3.8,j%3===2?a:b)
          flower(x,y,42+random()*51,j%2?d:a)
        }
      })
      stamp(500,313,351);duo(350,186)
      for(let i=-3;i<=3;i++)leaf(500+i*95,1124,83,i/4,i%2?b:a)
      draw(extra,500,1043,260);break
    case 9: // rolling waves
      dot(d,500,848,357)
      for(let i=0;i<7;i++){
        const y=815+i*102
        path([a,b,cream,a,d,b,a][i],'M-100 '+y+' q125 -90 250 0t250 0t250 0t250 0t250 0v700h-1250Z')
      }
      for(let i=0;i<28;i++){
        c.beginPath();c.arc(random()*1000,533+random()*772,7+random()*24,0,tau);line(cream,5)
      }
      stamp(500,832,574);duo(1150,253)
      break
    case 10: // snowy pines
      scatter(459,1340,170,true)
      dot(d,742,613,126)
      for(let i=0;i<17;i++){
        const x=i*67,h=250+random()*421
        group(x,1155,0,()=>{
          for(let j=0;j<3;j++){
            const y=-h+j*h*.22,w=h*(.16+.037*j)
            path(i%2?a:b,'M0 '+y+'l'+w+' '+h*.57+'h'+(-2*w)+'Z')
            path(cream,'M0 '+y+'l39 111 -36 -18 -42 18Z')
          }
        })
      }
      path(cream,'M0 1125 Q375 1010 652 1112 T1100 1080V1400H0Z')
      stamp(500,834,568);duo(1180,226)
      for(let i=0;i<7;i++)sparkle(146+118*i,62,26,i%2?d:b)
      break
    case 11: // taped photograph
      scatter(0,887,143,true)
      group(500,460,turn*.014-.035,()=>{
        box(ink,-341,-336,711,734,10);box(cream,-357,-356,714,735,8)
        box(a,-315,-314,630,569)
        dot(d,0,-43,253)
        stamp(0,-38,483,0)
        for(let i=-2;i<=2;i++)sparkle(i*62,316,22,i%2?a:b)
        group(-169,-353,-.17,()=>{c.globalAlpha=.86;box(b,-140,-42,280,84)})
      })
      draw(friend,166,698,238,-14);draw(extra,843,209,206,16)
      break
    case 12: // pop comic panels
      fan(700)
      for(let y=35;y<1400;y+=48)for(let x=20;x<1000;x+=48)if(Math.abs(y-700)>230)dot(b,x,y,5)
      for(let i=0;i<2;i++)group(500,700,i*Math.PI,()=>{
        for(let j=-4;j<=4;j++)group(j*109,-213,0,()=>{
          path(ink,'M-91 0L0 -121L91 0Z');path(paper,'M-78 0L0 -102L78 0Z')
        })
      })
      box(paper,0,482,1000,436)
      stamp(500,209,358);draw(friend,298,1185,310,-15);draw(extra,718,1185,310,15)
      for(const x of [120,880])sparkle(x,217,83,a)
      break
    case 13: // woven gingham and linen
      check(74);box(paper,74,64,852,1272,220)
      c.setLineDash([21,18]);box(a,105,95,790,1210,192,6);c.setLineDash([])
      dot(b,500,490,284);dot(cream,500,490,260)
      stamp(500,485,482);duo(761,148)
      for(let i=-2;i<=2;i++)flower(500+i*85,835-i*i*11,24,i%2?a:b)
      break
    case 14: // vertical stripes and rosette
      for(let i=0;i<12;i++)box(i%2?a:d,i*84,580,84,820)
      for(let i=0;i<10;i++)dot(paper,50+i*100,580,60)
      scallops(500,927,345,24,ink);scallops(500,927,331,24,cream)
      dot(b,500,927,291);stamp(500,927,565);duo(604,184)
      break
    case 15: // oval wreath
      c.beginPath();c.ellipse(500,700,438,579,0,0,tau);line(a,10)
      for(let i=0;i<48;i++){
        const r=i*tau/48,x=500+438*Math.cos(r),y=700+579*Math.sin(r)
        if(i%3)leaf(x,y,46,r+Math.PI+(i%2?.62:-.62),i%2?b:a)
        else flower(x,y,38+random()*31,i%2?a:d)
      }
      stamp(500,314,326);draw(friend,389,1050,226,-9);draw(extra,614,1050,226,9)
      break
    case 16: // peaks
      dot(d,715,714,200)
      for(let i=0;i<5;i++)group(i*290-91,560+random()*310,0,()=>{
        path(i%2?a:b,'M0 0L462 800H-462Z')
        path(cream,'M0 0L124 215L52 171L18 217L-48 162L-142 245Z')
      })
      path(a,'M0 1025Q252 921 509 1121T1000 1010V1400H0Z')
      stamp(500,919,551);duo(1199,224)
      for(let i=0;i<3;i++)path(ink,'M'+(145+i*99)+' '+(520-i%2*40)+'q18 -11 31 9q12 -22 32 -9',6)
      break
    case 17: // dance floor
      for(let i=0;i<10;i++)group(500,747,((i-4.5)*.32),()=>{
        c.globalAlpha=.22;path(i%2?a:b,'M0 0 L-111 -1200 H111Z')
      })
      for(let i=0;i<4;i++){c.beginPath();c.arc(500,442,347-i*38,0,tau);line(colors[i],16)}
      scatter(0,883,67,true);stamp(500,442,490);duo(724,218)
      for(let i=0;i<16;i++)box(colors[i%4],i*63,1355,56,45)
      break
    case 18: // haunted hill
      dot(d,500,825,354)
      for(let i=0;i<2;i++)group(500,0,0,()=>{
        if(i)c.scale(-1,1)
        path(ink,'M-500 1250L-396 825L-434 618L-355 811L-291 632L-327 866L-404 1250Z')
        path(ink,'M-381 864L-326 761L-219 712L-319 804Z')
        for(let j=0;j<3;j++)group(-343+j*84,540-j%2*71,turn*.05,()=>{
          path(ink,'M-49 6Q-39 -23 0 0Q28 -23 48 -5Q22 -4 16 16Q0 15 0 29Q-5 7 -24 14Q-35 -5 -49 6Z')
        })
      })
      path(a,'M0 1098Q321 974 509 1071T1000 1087V1400H0Z')
      stamp(500,872,541);duo(1194,234);break
    case 19: // patchwork
      for(let i=0;i<2;i++)group(500,700,i*Math.PI,()=>{
        for(let j=0;j<3;j++){
          box(colors[(j+i)%3],-500+334*j,-700,334,444)
          if((j+i)%2)flower(334*(j-1),-481,126,cream)
          else draw([hero,friend,extra][(j+i)%3],334*(j-1),-481,298,turn*(j-1))
        }
        for(let k=0;k<20;k++)dot(paper,k*50-475,-255,28)
      })
      break
  }
  c.restore()
}
