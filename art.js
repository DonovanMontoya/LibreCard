// LibreCard original illustrations, released under CC0 1.0.
// Design art uses 1000 x 1400 units. Individual motifs fit a 200 unit square.
const red='#e94a35', pink='#f68ca5', blue='#3462ad', teal='#13847a', gold='#ffb629', milk='#fffae9', leaf='#386c47'
const festive=[red,blue,gold,teal,pink]
const plates=new Map()
async function loadArtwork(){
  const art=request('plates',{paper:'',layers:[]})
  await Promise.all(Object.entries(art).map(async ([name,body])=>{
    const img=new Image()
    const svg="<svg xmlns='http://www.w3.org/2000/svg' width='1500' height='2100' viewBox='0 0 100 140' stroke-linecap='round'>"+body+"</svg>"
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await img.decode()
    plates.set(name,img)
  }))
}
function illustrate(c, name) {
  if(name.startsWith('mix/'))return sceneArt(c,name)
  if(library.labels[name])return motif(c,name,0,0,200)
  if(plates.has(name)){c.drawImage(plates.get(name),0,0,1000,1400);return}
  c.lineCap='round'; c.lineJoin='round'
  function path(fill,d,line,w=6){
    const p=new Path2D(d)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
  }
  function oval(color,x,y,rx,ry=rx,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill()
  }
  function at(x,y,scale,deg,draw){
    c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);c.scale(scale,scale);draw();c.restore()
  }
  function star(color=gold){
    path(color,'M-9 -83 Q0 -110 11 -80 L26 -30 L85 -28 Q105 -27 90 -13 L43 19 L60 73 Q67 92 48 82 L-1 49 L-54 84 Q-72 93 -65 70 L-46 16 L-91 -15 Q-106 -30 -81 -31 L-27 -31Z')
  }
  function spark(color=gold){path(color,'M-4 -99 Q11 -45 20 -29 Q34 -12 81 -5 Q97 0 81 5 Q16 14 4 90 Q0 106 -5 91 Q-19 15 -82 5 Q-98 0 -81 -5 Q-18 -14 -4 -99')}
  function heart(color=red){path(color,'M0 85 C-27 61 -103 16 -94 -42 C-90 -85 -33 -102 0 -47 C35 -105 103 -86 94 -26 C90 20 36 56 0 85')}
  function bloom(color=milk,center=gold){
    for(let i=0;i<9;i++)at(0,0,1,i*40,()=>oval(color,0,-52,23,45,.06))
    oval(center,0,0,32,30)
  }
  function flame(){
    path('#ff9926','M-6 0 C-44 -12 -14 -55 3 -79 C5 -52 42 -12 6 0Z')
    path('#ffdc46','M0 -1 Q-17 -13 1 -43 Q20 -13 0 -1')
    path(null,'M0 12 L-1 -7','#6c3827',5)
  }
  function candle(color){
    flame()
    path(color,'M-18 10 L17 8 L20 204 Q0 213 -17 204Z')
    for(let i=0;i<5;i++)at(0,30+i*36,1,0,()=>path(milk,'M-17 4 L17 -14 L17 0 L-17 20Z'))
  }
  function cherry(){
    path(null,'M0 0 Q-5 -54 26 -76',leaf,7)
    path('#cd2938','M0 -24 C43 -41 54 32 0 34 C-54 32 -47 -37 0 -24')
    oval('#ff8781',-16,-4,6,11,.55)
  }
  function cake(){
    // Cobalt pedestal and fluted platter
    path(blue,'M452 1100 Q477 1213 350 1246 Q314 1256 328 1281 C343 1318 660 1318 672 1283 Q685 1255 642 1245 Q523 1217 550 1100Z')
    path('#80b8d5','M481 1145 Q484 1223 405 1250 Q486 1238 502 1144Z')
    path(null,'M335 1264 C370 1295 629 1290 666 1266','#b6d9e6',9)
    path(blue,'M139 1054 C145 1134 284 1169 492 1170 Q843 1171 861 1052Z')
    oval('#8ebfdc',500,1046,364,77)
    oval('#e5efe2',500,1042,337,60)
    for(let i=0;i<19;i++)oval('#6995cd',171+i*36.5,1091+41*Math.sin(i*Math.PI/18),8,11)
    // Cake crumb, jam and strawberry frosting
    path('#f39455','M210 800 L792 793 L789 1045 C748 1100 256 1108 209 1041Z')
    path('#ffce74','M211 800 L793 792 L787 1020 C747 1067 272 1083 211 1027Z')
    path('#ec5944','M210 904 C335 954 648 957 790 903 L790 945 C650 997 333 991 209 949Z')
    path('#ffeed0','M210 933 C310 979 679 989 789 931 L790 955 C635 1010 317 996 209 957Z')
    for(let i=0;i<64;i++){
      const t=rand(), y=rand()*60+(i%2?866:960)+Math.sin(t*Math.PI)*39
      oval('#ec9545',222+t*553,y,rand()*4+1,rand()*3+1)
    }
    path('#ec6680','M204 801 C222 735 755 704 796 791 L799 862 Q798 938 747 896 Q728 880 716 912 Q680 985 635 914 Q623 887 606 922 Q551 997 510 923 Q493 897 480 927 Q436 1011 385 915 Q370 893 351 922 Q307 975 279 902 Q268 872 254 890 Q208 923 203 865Z')
    path('#ff9db0','M203 792 C255 726 717 712 797 790 L799 846 Q798 916 751 876 Q725 856 707 898 Q677 951 633 893 Q618 877 600 906 Q546 977 511 905 Q491 879 475 914 Q435 979 389 897 Q367 874 350 899 Q304 960 276 877 Q265 858 248 875 Q208 902 202 842Z')
    oval('#ffc2c5',500,788,299,67)
    // Whipped rosettes
    for(let i=0;i<13;i++){
      const t=i/12
      at(232+t*536,794+Math.sin(t*Math.PI)*44,.96,0,()=>{
        path('#fff3d7','M-27 1 Q-34 -14 -17 -19 Q-19 -30 6 -38 Q-1 -28 14 -24 Q22 -22 19 -14 Q39 -4 19 9 Q-11 20 -27 1')
        path(null,'M-18 1 Q-4 -14 10 -14','#ffcf9c',5)
      })
    }
    at(329,575,1,-5,()=>candle(teal));at(500,537,1.19,0,()=>candle(red));at(673,577,1,6,()=>candle(blue))
    at(241,775,.95,-15,cherry);at(420,795,.94,7,cherry);at(590,797,1,-9,cherry);at(760,770,1,14,cherry)
    for(let i=0;i<24;i++){
      const x=220+rand()*553
      at(x,812+Math.sin((x-210)/580*Math.PI)*51+rand()*25,1,rand()*160,()=>oval(festive[i%4],0,0,3.6,10))
    }
    for(let i=0;i<22;i++)oval('#f68191',222+i*26.5,1035+44*Math.sin(i*Math.PI/21),16,14)
    // Confetti, curling ribbons, stars and glints
    const pieces=[
      [111,156,.40,-14,2],[856,124,.32,13,4],[105,528,.32,-10,1],[892,572,.45,11,2],
      [96,901,.29,15,0],[903,975,.27,-15,3],[202,1240,.32,9,2],[804,1272,.38,-14,4]]
    for(const [x,y,s,a,i] of pieces)at(x,y,s,a,()=>star(festive[i]))
    for(const [x,y,i,s] of [[216,92,3,25],[917,268,0,27],[95,301,4,19],[216,544,2,28],[785,473,3,22],[406,552,4,20],[577,537,2,19],[900,802,4,25],[92,1108,3,29],[735,1172,2,19],[257,1152,0,15],[906,1185,1,26]])at(x,y,s/100,0,()=>spark(festive[i]))
    for(const [x,y,i,a] of [[152,654,0,-30],[845,685,3,22],[119,1186,4,41],[916,1115,0,-37],[833,207,1,25]]){
      at(x,y,1,a,()=>path(null,'M-19 -41 C20 -30 26 -1 3 -5 C-27 -13 -17 21 11 37',festive[i],11))
    }
    for(const [x,y,i,a] of [[63,232,1,-22],[203,205,0,-30],[734,77,2,18],[926,190,3,-28],[62,397,2,31],[930,447,1,-32],[255,639,1,38],[392,469,3,34],[615,474,0,-42],[754,578,4,23],[76,725,2,40],[889,880,2,-18],[92,1001,4,-28],[263,1314,1,47],[738,1328,0,-29],[864,1219,3,45],[160,829,3,-27]])at(x,y,1,a,()=>oval(festive[i],0,0,7,19))
    for(const [x,y,i] of [[135,247,3],[303,62,4],[845,228,2],[175,463,0],[77,623,4],[275,477,1],[400,652,2],[581,646,3],[912,655,0],[819,535,1],[62,819,1],[870,750,0],[92,1296,0],[333,1208,3],[660,1202,4],[916,1321,2]])oval(festive[i],x,y,10)
  }
  let seed=42
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  function garden(holly=false){
    for(let i=0;i<22;i++){
      const a=i*Math.PI/11, x=500+486*Math.cos(a), y=700+649*Math.sin(a)
      at(x,y,1,a*180/Math.PI,()=>{
        for(let j=0;j<3;j++)at(-rand()*130,rand()*132,.9,rand()*110-55,()=>{
          path(holly?'#49845d':'#528960','M0 0 Q-97 -58 8 -150 Q64 -67 0 0')
          path(null,'M0 0 Q-15 -70 7 -136',leaf,5)
        })
        if(holly){
          for(let k=0;k<3;k++) oval('#fe6b53',-8-k%2*47,k*38,31)
          at(-157,45,.32,0,()=>spark(milk))
        }else{
          at(-rand()*100,0,.85+rand()*.49,18,()=>bloom([milk,'#ff9ab4','#ff6844',milk,gold][i%5],i%3?gold:'#843821'))
          at(-174,65,.38,0,()=>bloom([red,milk,blue][i%3]))
        }
      })
    }
  }
  function pine(color){
    path('#995740','M-9 0L10 0L16 -164L-11 -160Z')
    path(color,'M0 -534 L-88 -351 L-48 -364 L-126 -224 L-72 -239 L-161 -68 Q-6 -32 157 -64 L72 -238 L119 -219 L42 -361 L86 -347Z')
    for(let i=0;i<12;i++)oval(i%2?milk:gold,(rand()-.5)*150,-110-rand()*249,7)
  }
  function pines(){
    for(let i=0;i<140;i++)oval(milk,rand()*1000,rand()*1380,rand()*5+2)
    for(let i=0;i<13;i++)at(rand()*920+35,rand()*298,.18+rand()*.17,0,()=>spark(gold))
    path('#a8ccbd','M0 1127 Q799 860 1000 998 V1400 H0Z')
    for(let i=0;i<7;i++)at(i*173,1110+90*rand(),.61+rand()*.47,0,()=>pine(i%2?'#548a7b':'#337161'))
    path(milk,'M0 1090 Q413 1068 1000 1250 V1400 H0Z')
    at(219,1305,1.09,-3,()=>pine('#114b3f'));at(778,1330,1.18,5,()=>pine('#236355'))
    at(500,1212,.81,0,()=>pine('#398567'));at(500,777,.42,6,()=>star(gold))
  }
  function balloon(color){
    path(color,'M0 97 C-130 45 -97 -100 0 -99 C101 -98 116 41 0 97 M0 93 L-10 107 L9 107Z')
    oval('#ffffff88',-51,-41,8,23,.48)
  }
  function balloons(){
    for(let i=0;i<60;i++)at(50+900*rand(),50+900*rand(),.12+rand()*.12,rand()*120,()=>spark(festive[i%5]))
    for(const [x,y,a,i] of [[223,415,-23,1],[698,324,15,4],[455,255,-9,2],[655,571,22,3],[380,556,-14,0]]){
      path(null,'M'+x+' '+y+' Q'+x+' 790 500 879 l'+(rand()*150-80)+' 127','#554776',4)
      at(x,y,1.74,a,()=>balloon(festive[i]))
    }
    path(null,'M503 885 C355 760 341 943 493 882 C638 773 653 938 503 885',red,13)
  }
  function sun(){
    for(let i=0;i<18;i++)at(0,0,1,i*20,()=>path('#ff8929','M-8 -66 L2 -100 L9 -64Z'))
    oval('#ffa62d',0,0,67)
    for(const x of [-24,24]){oval('#753b20',x,-6,4,9);oval('#fa7050',x*1.56,8,11,6)}
    path(null,'M-16 15 Q0 36 16 15','#753b20',4)
  }
  function love(){
    for(let k=0;k<2;k++)at(500,700,1,180*k,()=>{
      for(let j=0;j<10;j++)at(j*90-409,-605,.34,0,()=>heart())
      for(let j=0;j<12;j++)at(-410,j*93-512,.34,0,()=>heart())
    })
    at(500,856,3.13,-8,()=>heart('#d82743'))
    at(498,855,2.5,-8,()=>heart('#ff899a'));at(500,856,1.91,-8,()=>heart('#fff4d7'));at(500,856,1.34,-8,()=>heart('#e53b4d'))
  }
  const motifs={heart,star,bloom,spark,sun,balloon:()=>balloon(blue),cherry:()=>at(0,28,1.59,0,cherry),pine:()=>at(0,97,.37,0,()=>pine(teal))}
  if(motifs[name])return motifs[name]()
  if(name==='cake')cake()
  if(name==='garden'||name==='holly')garden(name==='holly')
  if(name==='pines')pines()
  if(name==='love')love()
  if(name==='balloons')balloons()
  if(name==='sunshine')at(500,471,3.69,0,sun)
  if(name==='stars')for(let i=0;i<48;i++)at(rand()*1000,i%2?rand()*460:945+rand()*466,.13+rand()*.68,rand()*80,()=>i%3?spark(i%2?milk:gold):star())
}
