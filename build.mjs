import {readFileSync as read,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const path=name=>new URL(name,import.meta.url)
const file=name=>read(path(name),'utf8')
const catalog=dir=>JSON.parse(file(dir+'/catalog.json'))
const digest=data=>createHash('sha256').update(data).digest('hex').toUpperCase()
function verified(name,hash){
  const data=read(path(name))
  if(!data.length||digest(data)!==hash)throw Error('Asset differs from verified copy: '+name)
  return data
}
// Without an asset map the build is a portable, fully offline HTML file.
// The server and the hosted site use the same inputs, keeping only explicit,
// versioned URLs. The hosted site passes the path it is served under as base.
export function build(assets,base=''){
  const fonts=catalog('fonts'),works=catalog('artwork')
  for(const list of [fonts,works]){
    if(new Set(list.map(item=>item.id)).size!==list.length)throw Error('Repeated asset ID')
  }
  function asset(name,data,type){
    const url=base+'/assets/'+digest(data).slice(0,24)+'/'+name
    assets.set(url,{data,type})
    return url
  }
  const preload=[]
  const css=fonts.map(({id,file,license,source,sha256})=>{
    if(license!=='CC0-1.0'||!['Typodermic','Pulpweaver'].includes(source))throw Error('Unverified font '+id)
    const adjust=['Sans','Medium'].includes(id)?'size-adjust:115%;':''
    const face=(url,range='')=>'@font-face{font-family:'+id+';'+adjust+'font-display:swap;src:url('+url+');'+range+'}'
    const data=verified('fonts/'+file+'.woff2',sha256)
    if(!assets)return face('data:font/woff2;base64,'+data.toString('base64'))
    const full=asset(id+'.woff2',data,'font/woff2')
    const subset=path('fonts/web/'+sha256+'.woff2')
    if(!existsSync(subset))return face(full)
    const small=asset(id+'-latin.woff2',read(subset),'font/woff2')
    if(['Gargle','Sans','Medium','Garamond'].includes(id))
      preload.push('<link rel="preload" href="'+small+'" as="font" type="font/woff2" crossorigin>')
    return face(small,'unicode-range:U+0-FF,U+2000-206F')+face(full,'unicode-range:U+100-1FFF,U+2070-10FFFF')
  }).join('\n')
  const images=works.map(work=>{
    const {id,license,publicDomain,source,sha256}=work
    if(!publicDomain||license!=='CC0 Public Domain Designation'||!source.startsWith('https://www.artic.edu/artworks/'+id))
      throw Error('Unverified museum work '+id)
    const data=verified('artwork/'+id+'.jpg',sha256)
    if(assets){
      work.url=asset(id+'.jpg',data,'image/jpeg')
      work.preview=asset(id+'-small.jpg',read(path('artwork/previews/'+sha256+'.jpg')),'image/jpeg')
      return ''
    }
    return '<script type="application/octet-stream" id="art-'+id+'">'+data.toString('base64')+'</script>'
  }).join('\n')
  const gallery=verified('motifs/gallery.json',file('motifs/gallery.sha256').trim().toUpperCase())
  const credits=JSON.parse(file('motifs/credits.json'))
  const labels={},geometry={}
  for(const [id,[name,tag,paths]] of Object.entries(JSON.parse(gallery))){
    if(credits[id]?.license!=='CC0-1.0'||credits[id].author!=='AssetPolish')throw Error('Unknown sticker '+id)
    labels[id]=[name,tag]
    geometry[id]=paths
  }
  const vectors=assets?asset('vectors.json',Buffer.from(JSON.stringify(geometry)),'application/json'):geometry
  const manifest=JSON.stringify({fonts,works,labels,vectors}).replaceAll('<','\\u003c')
  const js=['icons.js','art.js','patterns.js','render.js','editor.js','scenes.js','shuffle.js','library.js','images.js','studio.js','output.js'].map(file).join('\n')
  return file('shell.html')
    .replace('<style>',()=>preload.join('')+'<style>')
    .replace('/*FONTS*/',()=>css)
    .replace('/*CSS*/',()=>file('style.css')+file('studio.css')+file('library.css'))
    .replace('<!--ART-->',()=>images)
    .replace('/*WASM*/',()=>read(path('librecard.wasm'),'base64'))
    .replace('/*JS*/',()=>'const library='+manifest+'\n'+js)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  writeFileSync(path('index.html'),build())
